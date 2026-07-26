import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';

interface AuditEntry {
  id: string;
  timestamp: Date;
  reportId: string;
  reportType: string;
  aiConfidence: number;
  aiTokens: number;
  decisionFactors: {
    vitalContributions: Record<string, { value: number; impact: number }>;
    symptomWeight: number;
    imageAnalysis: boolean;
    confidenceBreakdown: {
      tokenConfidence: number;
      structuralConfidence: number;
      overallConfidence: number;
    };
  };
  diagnoses: { name: string; probability: number; confidence: number }[];
  clinicalRationale: string;
  safetyInterceptTriggered: boolean;
  creditCost: number;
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

    const rateLimitResponse = await rateLimitByUser(uid, 'audit-trail', 10);
    if (rateLimitResponse) return rateLimitResponse;

    const url = new URL(request.url);
    const reportId = url.searchParams.get('reportId');
    const parsedLimit = parseInt(url.searchParams.get('limit') || '20', 10);
    const limit = Number.isFinite(parsedLimit) ? Math.max(1, Math.min(parsedLimit, 50)) : 20;

    // Get user's clinic
    const userDoc = await adminDb.collection('users').doc(uid).get();
    const clinicId = userDoc.data()?.clinicId;

    if (!clinicId) {
      return withSecurityHeaders(NextResponse.json({
        success: true,
        audits: [],
        total: 0,
      }));
    }

    if (reportId) {
      // Fetch audit for specific report
      const reportDoc = await adminDb.collection('reports').doc(reportId).get();
      if (!reportDoc.exists) {
        return withSecurityHeaders(NextResponse.json({ error: 'Report not found' }, { status: 404 }));
      }

      const reportData = reportDoc.data()!;
      if (reportData.userId !== uid && reportData.clinicId !== clinicId) {
        return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
      }

      // Build audit entry from report data
      const inputVitals = reportData.inputParameters?.numericVitals || {};
      const diagnoses = reportData.diagnosticData?.currentDiagnoses ||
        (reportData.clinicData?.clinicalAssessment ? [{
          name: reportData.clinicData.clinicalAssessment.suspectedPrimaryEtiology,
          probability: reportData.clinicData.clinicalAssessment.globalConfidenceScore,
          confidence: reportData.clinicData.clinicalAssessment.globalConfidenceScore,
        }] : []);

      // Compute vital contributions based on deviation from normal
      const vitalContributions: Record<string, { value: number; impact: number }> = {};
      const normalRanges: Record<string, [number, number]> = {
        systolicBP: [90, 120],
        diastolicBP: [60, 80],
        fastingBloodSugar: [70, 100],
        heartRate: [60, 100],
        hba1c: [4, 5.7],
        spo2: [95, 100],
        bodyTemperature: [36.1, 37.2],
        respiratoryRate: [12, 20],
      };

      for (const [key, range] of Object.entries(normalRanges)) {
        const value = inputVitals[key] as number | null;
        if (value !== null && value !== undefined) {
          let impact = 0;
          if (value < range[0]) impact = Math.round(((range[0] - value) / range[0]) * 100);
          else if (value > range[1]) impact = Math.round(((value - range[1]) / range[1]) * 100);
          vitalContributions[key] = { value, impact: Math.min(100, impact) };
        }
      }

      const audit: AuditEntry = {
        id: reportId,
        timestamp: reportData.timestamp?.toDate?.() || new Date(),
        reportId,
        reportType: reportData.reportType || 'UNKNOWN',
        aiConfidence: reportData.aiConfidence || 0,
        aiTokens: reportData.aiTokens || 0,
        decisionFactors: {
          vitalContributions,
          symptomWeight: reportData.inputParameters?.rawSymptomsText ? 30 : 0,
          imageAnalysis: (reportData.inputParameters?.uploadedMedia?.length || 0) > 0,
          confidenceBreakdown: {
            tokenConfidence: reportData.aiConfidence || 0,
            structuralConfidence: reportData.diagnosticData ? 92 : reportData.clinicData ? 88 : 0,
            overallConfidence: reportData.aiConfidence || 0,
          },
        },
        diagnoses,
        clinicalRationale: reportData.diagnosticData?.essentialNeededScans?.[0]?.rationale ||
          reportData.clinicData?.clinicalAssessment?.summary ||
          'Analysis completed',
        safetyInterceptTriggered: false,
        creditCost: 1,
      };

      return withSecurityHeaders(NextResponse.json({
        success: true,
        audit,
      }));
    }

    // List audits for clinic
    const auditLogsSnap = await adminDb.collection('clinics').doc(clinicId).collection('audit_logs')
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    const audits = auditLogsSnap.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        timestamp: data.timestamp?.toDate?.() || new Date(),
        reportId: data.reportId || doc.id,
        reportType: data.reportType,
        aiConfidence: data.aiConfidence || 0,
        aiTokens: data.aiTokens || 0,
        creditCost: data.creditCost || 1,
        doctorId: data.doctorId,
      };
    });

    return withSecurityHeaders(NextResponse.json({
      success: true,
      audits,
      total: audits.length,
    }));
  } catch (e) {
    console.error('[AuditTrail] Error:', e);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to load audit trail' }, { status: 500 }));
  }
};

export async function OPTIONS() {
  return handleCorsPreflight();
}
