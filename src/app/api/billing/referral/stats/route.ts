import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

export async function GET(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden', message: 'Invalid origin' }, { status: 403 }));
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }
    const idToken = authHeader.split('Bearer ')[1];

    let uid: string;
    try {
      const decodedToken = await adminAuth.verifyIdToken(idToken);
      uid = decodedToken.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    // 1. Get user doc for referralCode
    const userDoc = await adminDb.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return withSecurityHeaders(NextResponse.json({ error: 'User not found' }, { status: 404 }));
    }
    const userData = userDoc.data();
    const referralCode = userData?.referralCode || '';

    // 2. Count referred users
    const referredSnap = await adminDb
      .collection('users')
      .where('referredBy', '==', uid)
      .count()
      .get();
    const referralCount = referredSnap.data().count;

    // 3. Total credits earned (5 per referral)
    const totalCreditsEarned = referralCount * 5;

    // 4. Leaderboard: top 10 referrers
    //    Query users who have a referralCode (i.e. are referrers), order by a simple approach.
    //    Since Firestore can't sort by count, we store a referralCount field on each user doc
    //    that gets incremented by a Cloud Function / trigger. Fallback: return empty if not available.
    let leaderboard: { uid: string; name: string; referralCount: number }[] = [];
    try {
      const leaderboardSnap = await adminDb
        .collection('users')
        .where('referralCount', '>', 0)
        .orderBy('referralCount', 'desc')
        .limit(10)
        .get();
      leaderboard = leaderboardSnap.docs.map((doc) => {
        const d = doc.data();
        return {
          uid: doc.id,
          name: d?.name || 'Anonymous',
          referralCount: d?.referralCount || 0,
        };
      });
    } catch {
      // Firestore composite index may not exist — graceful fallback
      leaderboard = [];
    }

    // 5. Recent activity: last 10 referrals
    let recentActivity: { referredUserName: string; date: string }[] = [];
    try {
      const recentSnap = await adminDb
        .collection('users')
        .where('referredBy', '==', uid)
        .orderBy('createdAt', 'desc')
        .limit(10)
        .get();
      recentActivity = recentSnap.docs.map((doc) => {
        const d = doc.data();
        return {
          referredUserName: d?.name || 'Anonymous',
          date: d?.createdAt || '',
        };
      });
    } catch {
      // createdAt index may not exist — graceful fallback
      recentActivity = [];
    }

    return withSecurityHeaders(NextResponse.json({
      success: true,
      referralCode,
      referralCount,
      totalCreditsEarned,
      leaderboard,
      recentActivity,
    }));
  } catch (error) {
    console.error('Referral stats error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'InternalError' }, { status: 500 }));
  }
}
