import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function GET(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden', message: 'Invalid origin' }, { status: 403 }));
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }

    let uid: string;
    try {
      const decodedToken = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
      uid = decodedToken.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'billing-stats-weekly', 20);
    if (rateLimitResponse) return rateLimitResponse;

    const userDoc = await adminDb.collection('users').doc(uid).get();
    const clinicId = userDoc.data()?.clinicId;

    if (!clinicId) {
      return withSecurityHeaders(NextResponse.json({ error: 'No clinic found' }, { status: 404 }));
    }

    const now = new Date();
    const fourteenDaysAgo = new Date(now);
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const auditSnapshot = await adminDb
      .collection('clinics')
      .doc(clinicId)
      .collection('audit_logs')
      .where('timestamp', '>=', fourteenDaysAgo)
      .orderBy('timestamp', 'asc')
      .get();

    const thisWeekStart = getStartOfWeek(now);
    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);

    let thisWeekTotal = 0;
    let lastWeekTotal = 0;

    // dayCounts index: 0=Mon, 1=Tue, ..., 6=Sun (Mirrors DAY_NAMES order)
    const dayCounts: number[] = new Array(7).fill(0);

    for (const doc of auditSnapshot.docs) {
      const data = doc.data();
      const ts = data.timestamp?.toDate?.() as Date | undefined;
      if (!ts) continue;

      const docDay = ts.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
      // Convert JS day (Sun=0) to Mon-start index (Mon=0, Sun=6)
      const monStartIndex = docDay === 0 ? 6 : docDay - 1;

      if (ts >= thisWeekStart) {
        thisWeekTotal++;
        dayCounts[monStartIndex]++;
      } else if (ts >= lastWeekStart) {
        lastWeekTotal++;
      }
    }

    const weekData = DAY_NAMES.map((day, i) => ({
      day,
      cases: dayCounts[i],
    }));

    const trend = lastWeekTotal === 0
      ? thisWeekTotal > 0
        ? 100
        : 0
      : Math.round(((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100);

    return withSecurityHeaders(NextResponse.json({
      success: true,
      weekData,
      lastWeekTotal,
      thisWeekTotal,
      trend,
    }));
  } catch (error) {
    console.error('Weekly stats API error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'InternalError' }, { status: 500 }));
  }
}
