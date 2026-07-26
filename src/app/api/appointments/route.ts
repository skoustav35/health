import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';
import { FieldValue } from 'firebase-admin/firestore';

interface AppointmentSuggestion {
  patientName: string;
  patientId: string;
  suggestedDate: string;
  reason: string;
  urgency: 'immediate' | 'soon' | 'routine';
  reportId: string;
  daysOverdue: number;
}

interface FollowUpRule {
  condition: string;
  followUpDays: number;
  urgency: AppointmentSuggestion['urgency'];
}

const DEFAULT_FOLLOW_UP_RULES: FollowUpRule[] = [
  { condition: 'hypertension', followUpDays: 30, urgency: 'routine' },
  { condition: 'diabetes', followUpDays: 90, urgency: 'routine' },
  { condition: 'post-surgical', followUpDays: 7, urgency: 'soon' },
  { condition: 'fever', followUpDays: 3, urgency: 'soon' },
  { condition: 'pneumonia', followUpDays: 14, urgency: 'soon' },
  { condition: 'chest pain', followUpDays: 3, urgency: 'immediate' },
  { condition: 'stroke', followUpDays: 1, urgency: 'immediate' },
  { condition: 'pregnancy', followUpDays: 30, urgency: 'routine' },
];

function suggestFollowUp(
  diagnoses: string[],
  reportTimestamp: Date,
  patientName: string,
  patientId: string,
  reportId: string,
): AppointmentSuggestion | null {
  const now = new Date();
  let bestMatch: FollowUpRule | null = null;

  for (const diagnosis of diagnoses) {
    const lower = diagnosis.toLowerCase();
    for (const rule of DEFAULT_FOLLOW_UP_RULES) {
      if (lower.includes(rule.condition)) {
        if (!bestMatch || rule.urgency === 'immediate' ||
          (rule.urgency === 'soon' && bestMatch.urgency !== 'immediate')) {
          bestMatch = rule;
        }
      }
    }
  }

  if (!bestMatch) return null;

  const suggestedDate = new Date(reportTimestamp);
  suggestedDate.setDate(suggestedDate.getDate() + bestMatch.followUpDays);

  const daysOverdue = Math.max(0, Math.floor((now.getTime() - suggestedDate.getTime()) / (1000 * 60 * 60 * 24)));

  return {
    patientName,
    patientId,
    suggestedDate: suggestedDate.toISOString().split('T')[0],
    reason: `Follow-up for ${diagnoses[0]}`,
    urgency: daysOverdue > 0 ? 'immediate' : bestMatch.urgency,
    reportId,
    daysOverdue,
  };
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

    const rateLimitResponse = await rateLimitByUser(uid, 'appointments', 10);
    if (rateLimitResponse) return rateLimitResponse;

    // Get user's clinic
    const userDoc = await adminDb.collection('users').doc(uid).get();
    const clinicId = userDoc.data()?.clinicId;

    if (!clinicId) {
      return withSecurityHeaders(NextResponse.json({
        success: true,
        suggestions: [],
        upcoming: [],
        message: 'No clinic associated',
      }));
    }

    // Fetch recent reports for the clinic
    const reportsSnap = await adminDb.collection('reports')
      .where('clinicId', '==', clinicId)
      .orderBy('timestamp', 'desc')
      .limit(100)
      .get();

    // Generate suggestions
    const suggestions: AppointmentSuggestion[] = [];
    const seenPatients = new Set<string>();

    for (const doc of reportsSnap.docs) {
      const data = doc.data();
      const patientId = data.userId;
      const diagnoses = data.diagnosticData?.currentDiagnoses?.map((d: { condition: string }) => d.condition) ||
        data.clinicData?.clinicalAssessment?.suspectedPrimaryEtiology
          ? [data.clinicData.clinicalAssessment.suspectedPrimaryEtiology]
          : [];

      if (diagnoses.length === 0 || seenPatients.has(patientId)) continue;
      seenPatients.add(patientId);

      // Fetch patient name
      const patientDoc = await adminDb.collection('users').doc(patientId).get();
      const patientName = patientDoc.data()?.displayName || patientDoc.data()?.email || 'Unknown Patient';

      const suggestion = suggestFollowUp(
        diagnoses,
        data.timestamp?.toDate?.() || new Date(),
        patientName,
        patientId,
        doc.id,
      );

      if (suggestion) suggestions.push(suggestion);
    }

    // Sort: overdue first, then by urgency
    const urgencyOrder = { immediate: 0, soon: 1, routine: 2 };
    suggestions.sort((a, b) => {
      if (a.daysOverdue > 0 && b.daysOverdue === 0) return -1;
      if (a.daysOverdue === 0 && b.daysOverdue > 0) return 1;
      return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
    });

    // Fetch existing appointments
    let upcoming: { date: string; patientName: string; reason: string }[] = [];
    try {
      const apptsSnap = await adminDb.collection('clinics').doc(clinicId).collection('appointments')
        .where('date', '>=', new Date().toISOString().split('T')[0])
        .orderBy('date', 'asc')
        .limit(20)
        .get();
      upcoming = apptsSnap.docs.map(doc => doc.data() as { date: string; patientName: string; reason: string });
    } catch {
      // Collection may not exist
    }

    return withSecurityHeaders(NextResponse.json({
      success: true,
      suggestions: suggestions.slice(0, 20),
      upcoming,
      overdueCount: suggestions.filter(s => s.daysOverdue > 0).length,
    }));
  } catch (e) {
    console.error('[Appointments] Error:', e);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to load appointments' }, { status: 500 }));
  }
};

export async function OPTIONS() {
  return handleCorsPreflight();
}
