import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { addCredits } from '@/lib/credits';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';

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

    const rateLimitResponse = await rateLimitByUser(uid, 'streak-reward', 15);
    if (rateLimitResponse) return rateLimitResponse;

    const userRef = adminDb.collection('users').doc(uid);
    const doc = await userRef.get();

    if (!doc.exists) {
      return withSecurityHeaders(NextResponse.json({ dailyStreak: 0, lastStreakReward: 0 }));
    }

    const data = doc.data();
    return withSecurityHeaders(NextResponse.json({
      dailyStreak: data?.dailyStreak || 0,
      lastStreakReward: data?.lastStreakReward || 0,
    }));
  } catch (error) {
    console.error('Get streak error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to fetch streak data' }, { status: 500 }));
  }
}

export async function POST(request: NextRequest) {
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

    const rateLimitResponse = await rateLimitByUser(uid, 'streak-reward-claim', 10);
    if (rateLimitResponse) return rateLimitResponse;

    const userRef = adminDb.collection('users').doc(uid);

    // We must run this in a transaction to prevent race conditions on streak rewards
    const result = await adminDb.runTransaction(async (t) => {
      const doc = await t.get(userRef);
      if (!doc.exists) {
        throw new Error('User not found');
      }

      const data = doc.data();
      const dailyStreak = data?.dailyStreak || 0;
      const lastStreakReward = data?.lastStreakReward || 0;

      let creditsToAward = 0;
      let newRewardTier = lastStreakReward;

      if (dailyStreak >= 30 && lastStreakReward < 30) {
        creditsToAward = 5;
        newRewardTier = 30;
      } else if (dailyStreak >= 15 && lastStreakReward < 15) {
        creditsToAward = 3;
        newRewardTier = 15;
      } else if (dailyStreak >= 5 && lastStreakReward < 5) {
        creditsToAward = 1;
        newRewardTier = 5;
      }

      if (creditsToAward > 0) {
        // Update lastStreakReward atomically INSIDE the transaction to prevent double-claim
        t.update(userRef, { lastStreakReward: newRewardTier });
        return { success: true, awarded: creditsToAward, tier: newRewardTier };
      }

      return { success: false, awarded: 0 };
    });

    if (result.success && result.awarded > 0) {
      // Add credits using idempotent transactionId to prevent double-crediting
      const creditResult = await addCredits(uid, result.awarded, `streak_${uid}_tier${result.tier}`);
      if (!creditResult.success) {
        // If credit fails, attempt to roll back the Firestore milestone update
        try {
          const rollbackDoc = await userRef.get();
          const currentData = rollbackDoc.data();
          await userRef.update({ lastStreakReward: currentData?.lastStreakReward === result.tier ? 0 : currentData?.lastStreakReward });
        } catch {
          console.error('Failed to rollback streak milestone after credit failure');
        }
        return withSecurityHeaders(NextResponse.json({ error: 'Failed to award credits' }, { status: 500 }));
      }

      return withSecurityHeaders(NextResponse.json({ success: true, awarded: result.awarded, tier: result.tier }));
    }

    return withSecurityHeaders(NextResponse.json({ success: false, message: 'No new streak milestones reached' }));
  } catch (error) {
    console.error('Streak reward error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to process streak reward' }, { status: 500 }));
  }
}

export async function OPTIONS() {
  return handleCorsPreflight();
}
