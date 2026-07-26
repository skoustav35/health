import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';

interface PatientRecord {
  reportId: string;
  timestamp: Date;
  vitals: Record<string, number | null>;
  diagnoses: string[];
  age?: number;
}

interface RiskStratification {
  tier: 'critical' | 'high' | 'medium' | 'low';
  score: number;
  factors: { name: string; impact: number; description: string }[];
  urgencyMessage: string;
  recommendedActions: string[];
  nextReviewDays: number;
}

function stratifyRisk(vitals: Record<string, number | null>, diagnoses: string[]): RiskStratification {
  const factors: { name: string; impact: number; description: string }[] = [];
  let riskScore = 0;

  const sbp = vitals.systolicBP;
  const dbp = vitals.diastolicBP;
  const fbs = vitals.fastingBloodSugar;
  const hba1c = vitals.hba1c;
  const spo2 = vitals.spo2;
  const hr = vitals.heartRate;

  if (sbp !== null) {
    if (sbp >= 180) { factors.push({ name: 'Hypertensive Crisis', impact: 35, description: `Systolic BP at ${sbp} mmHg - critical` }); riskScore += 35; }
    else if (sbp >= 140) { factors.push({ name: 'Stage 2 Hypertension', impact: 20, description: `Systolic BP at ${sbp} mmHg` }); riskScore += 20; }
    else if (sbp >= 130) { factors.push({ name: 'Stage 1 Hypertension', impact: 10, description: `Systolic BP at ${sbp} mmHg` }); riskScore += 10; }
  }

  if (fbs !== null) {
    if (fbs >= 200) { factors.push({ name: 'Severe Hyperglycemia', impact: 30, description: `Fasting sugar at ${fbs} mg/dL` }); riskScore += 30; }
    else if (fbs >= 126) { factors.push({ name: 'Diabetic Range', impact: 18, description: `Fasting sugar at ${fbs} mg/dL` }); riskScore += 18; }
    else if (fbs >= 100) { factors.push({ name: 'Pre-Diabetic', impact: 8, description: `Fasting sugar at ${fbs} mg/dL` }); riskScore += 8; }
  }

  if (hba1c !== null) {
    if (hba1c >= 9) { factors.push({ name: 'Poorly Controlled Diabetes', impact: 25, description: `HbA1c at ${hba1c}%` }); riskScore += 25; }
    else if (hba1c >= 6.5) { factors.push({ name: 'Diabetic HbA1c', impact: 15, description: `HbA1c at ${hba1c}%` }); riskScore += 15; }
  }

  if (spo2 !== null) {
    if (spo2 < 90) { factors.push({ name: 'Severe Hypoxemia', impact: 30, description: `SpO2 at ${spo2}%` }); riskScore += 30; }
    else if (spo2 < 94) { factors.push({ name: 'Mild Hypoxemia', impact: 12, description: `SpO2 at ${spo2}%` }); riskScore += 12; }
  }

  if (hr !== null) {
    if (hr > 120 || hr < 40) { factors.push({ name: 'Critical Heart Rate', impact: 20, description: `Heart rate at ${hr} bpm` }); riskScore += 20; }
    else if (hr > 100 || hr < 50) { factors.push({ name: 'Abnormal Heart Rate', impact: 8, description: `Heart rate at ${hr} bpm` }); riskScore += 8; }
  }

  // Diagnoses impact
  const highRiskDiagnoses = ['sepsis', 'stroke', 'mi', 'heart failure', 'pulmonary embolism', 'dic'];
  const moderateRiskDiagnoses = ['pneumonia', 'copd', 'ckd', 'liver cirrhosis', 'diabetes'];

  for (const diag of diagnoses) {
    const lower = diag.toLowerCase();
    if (highRiskDiagnoses.some(d => lower.includes(d))) {
      factors.push({ name: `High-Risk Diagnosis: ${diag}`, impact: 20, description: 'Critical condition detected' });
      riskScore += 20;
    } else if (moderateRiskDiagnoses.some(d => lower.includes(d))) {
      factors.push({ name: `Chronic Condition: ${diag}`, impact: 8, description: 'Requires monitoring' });
      riskScore += 8;
    }
  }

  riskScore = Math.min(100, riskScore);

  let tier: RiskStratification['tier'];
  let urgencyMessage: string;
  let nextReviewDays: number;
  const recommendedActions: string[] = [];

  if (riskScore >= 60) {
    tier = 'critical';
    urgencyMessage = 'IMMEDIATE medical attention required';
    nextReviewDays = 1;
    recommendedActions.push('Immediate clinical review', 'Consider ER referral', 'Continuous vital monitoring');
  } else if (riskScore >= 35) {
    tier = 'high';
    urgencyMessage = 'Urgent follow-up within 24-48 hours';
    nextReviewDays = 2;
    recommendedActions.push('Schedule urgent follow-up', 'Order additional labs', 'Review current medications');
  } else if (riskScore >= 15) {
    tier = 'medium';
    urgencyMessage = 'Follow-up within 1-2 weeks';
    nextReviewDays = 14;
    recommendedActions.push('Schedule routine follow-up', 'Lifestyle modifications review', 'Monitor trending vitals');
  } else {
    tier = 'low';
    urgencyMessage = 'Continue routine care';
    nextReviewDays = 30;
    recommendedActions.push('Maintain current regimen', 'Annual comprehensive exam', 'Preventive care counseling');
  }

  return {
    tier,
    score: riskScore,
    factors,
    urgencyMessage,
    recommendedActions,
    nextReviewDays,
  };
}

export const POST = async (request: NextRequest) => {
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

    const rateLimitResponse = await rateLimitByUser(uid, 'risk-strat', 10);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await request.json();
    const { reportId } = body as { reportId?: string };

    let vitals: Record<string, number | null> = {};
    let diagnoses: string[] = [];
    let reportTimestamp: Date = new Date();

    if (reportId) {
      // Fetch specific report
      const reportDoc = await adminDb.collection('reports').doc(reportId).get();
      if (!reportDoc.exists) {
        return withSecurityHeaders(NextResponse.json({ error: 'Report not found' }, { status: 404 }));
      }
      const reportData = reportDoc.data()!;
      if (reportData.userId !== uid) {
        return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
      }
      vitals = reportData.inputParameters?.numericVitals || {};
      diagnoses = reportData.diagnosticData?.currentDiagnoses?.map((d: { condition: string }) => d.condition) || [];
      reportTimestamp = reportData.timestamp?.toDate?.() || new Date();
    } else {
      // Use latest report
      const latestSnap = await adminDb.collection('reports')
        .where('userId', '==', uid)
        .orderBy('timestamp', 'desc')
        .limit(1)
        .get();

      if (latestSnap.empty) {
        return withSecurityHeaders(NextResponse.json({
          tier: 'low',
          score: 0,
          factors: [],
          urgencyMessage: 'No patient data available for risk assessment',
          recommendedActions: ['Run first diagnostic to enable risk stratification'],
          nextReviewDays: 0,
        }));
      }

      const latestData = latestSnap.docs[0].data();
      vitals = latestData.inputParameters?.numericVitals || {};
      diagnoses = latestData.diagnosticData?.currentDiagnoses?.map((d: { condition: string }) => d.condition) || [];
      reportTimestamp = latestData.timestamp?.toDate?.() || new Date();
    }

    const stratification = stratifyRisk(vitals, diagnoses);

    return withSecurityHeaders(NextResponse.json({
      success: true,
      ...stratification,
      reportTimestamp,
      assessedAt: new Date(),
    }));
  } catch (e) {
    console.error('[RiskStratification] Error:', e);
    return withSecurityHeaders(NextResponse.json({ error: 'Risk assessment failed' }, { status: 500 }));
  }
};

export async function OPTIONS() {
  return handleCorsPreflight();
}
