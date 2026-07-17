import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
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
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 100);

  try {
    let q: FirebaseFirestore.Query = adminDb.collection('reports');

    if (clinicId) {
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

function validateOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const allowed = new URL(appUrl);

  if (origin) {
    const originUrl = new URL(origin);
    if (originUrl.hostname === allowed.hostname) return true;
  }
  if (host && host === allowed.host) return true;
  return false;
}

export async function OPTIONS() {
  return handleCorsPreflight();
}
