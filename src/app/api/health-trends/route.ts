import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';

interface TrendPoint {
  date: string;
  value: number;
}

interface VitalTrend {
  vital: string;
  label: string;
  unit: string;
  history: TrendPoint[];
  forecast: TrendPoint[];
  direction: 'improving' | 'stable' | 'declining';
  slope: number;
  forecastConfidence: number;
}

function linearRegression(points: TrendPoint[]): { slope: number; intercept: number; r2: number } {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: points[0]?.value || 0, r2: 0 };

  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  for (let i = 0; i < n; i++) {
    const x = i;
    const y = points[i].value;
    sumX += x; sumY += y; sumXY += x * y; sumX2 += x * x; sumY2 += y * y;
  }

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // R-squared
  const ssRes = points.reduce((sum, p, i) => {
    const predicted = intercept + slope * i;
    return sum + Math.pow(p.value - predicted, 2);
  }, 0);
  const mean = sumY / n;
  const ssTot = points.reduce((sum, p) => sum + Math.pow(p.value - mean, 2), 0);
  const r2 = ssTot === 0 ? 0 : 1 - ssRes / ssTot;

  return { slope, intercept, r2 };
}

function forecastFuture(points: TrendPoint[], days: number): TrendPoint[] {
  if (points.length < 2) return [];

  const { slope, intercept } = linearRegression(points);
  const lastDate = new Date(points[points.length - 1].date);
  const forecast: TrendPoint[] = [];

  for (let i = 1; i <= days; i += 7) {
    const futureDate = new Date(lastDate);
    futureDate.setDate(futureDate.getDate() + i);
    const predictedValue = intercept + slope * (points.length - 1 + i / 7);
    forecast.push({
      date: futureDate.toISOString().split('T')[0],
      value: Math.round(predictedValue * 10) / 10,
    });
  }

  return forecast;
}

const VITAL_META: Record<string, { label: string; unit: string }> = {
  systolicBP: { label: 'Systolic BP', unit: 'mmHg' },
  diastolicBP: { label: 'Diastolic BP', unit: 'mmHg' },
  fastingBloodSugar: { label: 'Fasting Sugar', unit: 'mg/dL' },
  heartRate: { label: 'Heart Rate', unit: 'bpm' },
  hba1c: { label: 'HbA1c', unit: '%' },
  spo2: { label: 'SpO2', unit: '%' },
  bodyTemperature: { label: 'Temperature', unit: '°C' },
  respiratoryRate: { label: 'Resp. Rate', unit: '/min' },
};

export const GET = async (request: NextRequest) => {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }

    let uid: string;
    try {
      const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
      uid = decoded.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'health-trends', 10);
    if (rateLimitResponse) return rateLimitResponse;

    const url = new URL(request.url);
    const forecastDays = Math.min(parseInt(url.searchParams.get('forecastDays') || '90', 10), 180);
    const parsedLimit = parseInt(url.searchParams.get('limit') || '50', 10);
    const limit = Number.isFinite(parsedLimit) ? Math.max(5, Math.min(parsedLimit, 100)) : 50;

    // Fetch reports
    const reportsSnap = await adminDb.collection('reports')
      .where('userId', '==', uid)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    if (reportsSnap.empty) {
      return withSecurityHeaders(NextResponse.json({
        trends: [],
        message: 'No reports found. Run diagnostics to see health trends.',
      }));
    }

    // Extract vital history
    const vitalHistories: Record<string, TrendPoint[]> = {};
    for (const vitalKey of Object.keys(VITAL_META)) {
      vitalHistories[vitalKey] = [];
    }

    reportsSnap.docs.reverse().forEach(doc => {
      const data = doc.data();
      const vitals = data.inputParameters?.numericVitals || {};
      const date = data.timestamp?.toDate?.()?.toISOString()?.split('T')[0] || '';

      for (const [key, meta] of Object.entries(VITAL_META)) {
        const value = vitals[key] as number | null;
        if (value !== null && value !== undefined) {
          vitalHistories[key].push({ date, value });
        }
      }
    });

    // Compute trends and forecasts
    const trends: VitalTrend[] = [];
    for (const [key, meta] of Object.entries(VITAL_META)) {
      const history = vitalHistories[key];
      if (history.length < 2) continue;

      const { slope, r2 } = linearRegression(history);
      const forecast = forecastFuture(history, forecastDays);

      const avgSlopePerDay = slope;
      let direction: VitalTrend['direction'] = 'stable';
      if (Math.abs(avgSlopePerDay) > 0.1) {
        // For most vitals, positive slope = declining health (except spo2, heart rate)
        const inverted = key === 'spo2';
        direction = (avgSlopePerDay > 0) !== inverted ? 'declining' : 'improving';
      }

      trends.push({
        vital: key,
        label: meta.label,
        unit: meta.unit,
        history,
        forecast,
        direction,
        slope: Math.round(avgSlopePerDay * 1000) / 1000,
        forecastConfidence: Math.round(r2 * 100),
      });
    }

    // Sort by forecast confidence (most reliable first)
    trends.sort((a, b) => b.forecastConfidence - a.forecastConfidence);

    return withSecurityHeaders(NextResponse.json({
      success: true,
      trends,
      reportCount: reportsSnap.size,
      forecastDays,
    }));
  } catch (e) {
    console.error('[HealthTrends] Error:', e);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to compute trends' }, { status: 500 }));
  }
};

export async function OPTIONS() {
  return handleCorsPreflight();
}
