import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';

export const GET = async (request: NextRequest) => {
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

  const url = new URL(request.url);
  const reportType = url.searchParams.get('reportType');
  const clinicId = url.searchParams.get('clinicId');
  const parsedLimit = parseInt(url.searchParams.get('limit') || '50', 10);
  const limit = Number.isFinite(parsedLimit) ? Math.max(1, Math.min(parsedLimit, 100)) : 50;

  try {
    let q: FirebaseFirestore.Query = adminDb.collection('reports');

    if (clinicId) {
      // Verify the user is authorized to access this clinic's reports
      const clinicDoc = await adminDb.collection('clinics').doc(clinicId).get();
      if (!clinicDoc.exists) {
        return withSecurityHeaders(NextResponse.json({ error: 'Clinic not found' }, { status: 404 }));
      }
      const authorizedDoctors = clinicDoc.data()?.authorizedDoctors;
      if (!Array.isArray(authorizedDoctors) || !authorizedDoctors.includes(uid)) {
        return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
      }
      q = q.where('clinicId', '==', clinicId);
    } else {
      q = q.where('userId', '==', uid);
    }

    if (reportType) {
      q = q.where('reportType', '==', reportType);
    }

    const snapshot = await q.orderBy('timestamp', 'desc').limit(limit).get();
    const reports = snapshot.docs.map(doc => doc.data());

    return withSecurityHeaders(NextResponse.json({ reports }));
  } catch (e) {
    console.error('[API /reports] Error fetching reports:', e);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 }));
  }
};

export async function OPTIONS() {
  return handleCorsPreflight();
}
