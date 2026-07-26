import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';
import { FieldValue } from 'firebase-admin/firestore';

interface VitalRanges {
  systolicBP: { min: number; max: number; optimal: [number, number] };
  diastolicBP: { min: number; max: number; optimal: [number, number] };
  fastingBloodSugar: { min: number; max: number; optimal: [number, number] };
  heartRate: { min: number; max: number; optimal: [number, number] };
  hba1c: { min: number; max: number; optimal: [number, number] };
  spo2: { min: number; max: number; optimal: [number, number] };
  bodyTemperature: { min: number; max: number; optimal: [number, number] };
  respiratoryRate: { min: number; max: number; optimal: [number, number] };
  weightKg: { min: number; max: number; optimal: [number, number] | null };
}

const VITAL_RANGES: VitalRanges = {
  systolicBP: { min: 70, max: 200, optimal: [90, 120] },
  diastolicBP: { min: 40, max: 130, optimal: [60, 80] },
  fastingBloodSugar: { min: 50, max: 500, optimal: [70, 100] },
  heartRate: { min: 30, max: 220, optimal: [60, 100] },
  hba1c: { min: 3, max: 15, optimal: [4, 5.7] },
  spo2: { min: 70, max: 100, optimal: [95, 100] },
  bodyTemperature: { min: 35, max: 42, optimal: [36.1, 37.2] },
  respiratoryRate: { min: 8, max: 40, optimal: [12, 20] },
  weightKg: { min: 20, max: 300, optimal: null }, // weight is BMI-dependent
};

function scoreVital(value: number | null, range: { min: number; max: number; optimal: [number, number] | null }): number {
  if (value === null) return 50; // neutral if missing
  if (!range.optimal) return 70; // weight gets neutral base

  const [optLow, optHigh] = range.optimal;
  if (value >= optLow && value <= optHigh) return 100;

  const rangeSize = range.max - range.min;
  if (value < optLow) {
    const deviation = optLow - value;
    const maxDeviation = optLow - range.min;
    return Math.max(0, 100 - (deviation / maxDeviation) * 80);
  }
  const deviation = value - optHigh;
  const maxDeviation = range.max - optHigh;
  return Math.max(0, 100 - (deviation / maxDeviation) * 80);
}

function computeRiskFactors(vitals: Record<string, unknown>): string[] {
  const risks: string[] = [];
  const sbp = vitals.systolicBP as number | null;
  const dbp = vitals.diastolicBP as number | null;
  const fbs = vitals.fastingBloodSugar as number | null;
  const hba1c = vitals.hba1c as number | null;
  const spo2 = vitals.spo2 as number | null;
  const hr = vitals.heartRate as number | null;

  if (sbp !== null && sbp >= 140) risks.push('Hypertension Stage 2');
  else if (sbp !== null && sbp >= 130) risks.push('Hypertension Stage 1');
  if (fbs !== null && fbs >= 126) risks.push('Diabetic Range Fasting Sugar');
  else if (fbs !== null && fbs >= 100) risks.push('Pre-Diabetic Fasting Sugar');
  if (hba1c !== null && hba1c >= 6.5) risks.push('Diabetic HbA1c');
  else if (hba1c !== null && hba1c >= 5.7) risks.push('Pre-Diabetic HbA1c');
  if (spo2 !== null && spo2 < 94) risks.push('Low Oxygen Saturation');
  if (hr !== null && (hr > 100 || hr < 50)) risks.push('Abnormal Heart Rate');
  if (sbp !== null && dbp !== null && sbp >= 180) risks.push('Hypertensive Crisis');

  return risks;
}

function getScoreLabel(score: number): string {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 60) return 'Fair';
  if (score >= 40) return 'Needs Attention';
  return 'Critical';
}

function getScoreColor(score: number): string {
  if (score >= 90) return '#10b981';
  if (score >= 75) return '#22d3ee';
  if (score >= 60) return '#f59e0b';
  if (score >= 40) return '#f97316';
  return '#ef4444';
}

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

    const rateLimitResponse = await rateLimitByUser(uid, 'health-score', 10);
    if (rateLimitResponse) return rateLimitResponse;

    // Fetch recent reports
    const reportsSnap = await adminDb.collection('reports')
      .where('userId', '==', uid)
      .orderBy('timestamp', 'desc')
      .limit(20)
      .get();

    if (reportsSnap.empty) {
      return withSecurityHeaders(NextResponse.json({
        score: null,
        label: 'No Data',
        color: '#6b7280',
        message: 'Run your first diagnostic to get a health score.',
        vitalScores: {},
        riskFactors: [],
        trend: [],
        recommendations: [],
      }));
    }

    // Extract and score vitals from most recent report
    const latestReport = reportsSnap.docs[0].data();
    const latestVitals = latestReport.inputParameters?.numericVitals || {};

    const vitalScores: Record<string, number> = {};
    let totalScore = 0;
    let vitalCount = 0;

    for (const [key, range] of Object.entries(VITAL_RANGES)) {
      const value = latestVitals[key] as number | null;
      const score = scoreVital(value, range);
      vitalScores[key] = Math.round(score);
      totalScore += score;
      vitalCount++;
    }

    const overallScore = Math.round(totalScore / vitalCount);
    const riskFactors = computeRiskFactors(latestVitals);

    // Build trend from recent reports
    const trend = reportsSnap.docs.slice(0, 10).reverse().map(doc => {
      const data = doc.data();
      const vitals = data.inputParameters?.numericVitals || {};
      return {
        timestamp: data.timestamp?.toDate?.() || new Date(),
        overallScore: Math.round(
          Object.entries(VITAL_RANGES).reduce((sum, [key, range]) =>
            sum + scoreVital(vitals[key] as number | null, range), 0) / vitalCount
        ),
      };
    });

    // Generate recommendations
    const recommendations: string[] = [];
    if (vitalScores.systolicBP < 70) recommendations.push('Blood pressure is critically low - seek medical attention');
    if (vitalScores.systolicBP < 80 && latestVitals.systolicBP >= 130) recommendations.push('Monitor blood pressure regularly - consider lifestyle changes');
    if (vitalScores.fastingBloodSugar < 60) recommendations.push('Blood sugar levels need medical review');
    if (vitalScores.hba1c < 60) recommendations.push('HbA1c indicates diabetes risk - consult endocrinologist');
    if (vitalScores.spo2 < 70) recommendations.push('Oxygen levels concerning - respiratory evaluation recommended');
    if (riskFactors.length === 0) recommendations.push('Continue maintaining healthy vitals');
    if (overallScore >= 90) recommendations.push('Excellent health metrics - maintain current lifestyle');

    // Compute score delta (if previous reports exist)
    let scoreDelta = 0;
    if (trend.length >= 2) {
      scoreDelta = trend[trend.length - 1].overallScore - trend[0].overallScore;
    }

    return withSecurityHeaders(NextResponse.json({
      score: overallScore,
      label: getScoreLabel(overallScore),
      color: getScoreColor(overallScore),
      vitalScores,
      riskFactors,
      trend,
      recommendations,
      scoreDelta,
      reportCount: reportsSnap.size,
      lastUpdated: latestReport.timestamp?.toDate?.() || new Date(),
    }));
  } catch (e) {
    console.error('[HealthScore] Error:', e);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to compute health score' }, { status: 500 }));
  }
};

export async function OPTIONS() {
  return handleCorsPreflight();
}
