import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { initializeStarterCredits, STARTER_FREE_CREDITS, addCredits } from '@/lib/credits';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

// Generate a random 8-character alphanumeric referral code
function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excluding ambiguous chars (I, O, 0, 1)
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function GET(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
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

    const rateLimitResponse = await rateLimitByUser(uid, 'auth_init', 10);
    if (rateLimitResponse) return rateLimitResponse;

    const userSnap = await adminDb.collection('users').doc(uid).get();
    const data = userSnap.data();
    return withSecurityHeaders(NextResponse.json({
      success: true,
      isNewUser: !data?.onboardingComplete,
      onboardingComplete: data?.onboardingComplete ?? false,
    }));
  } catch (error) {
    console.error('Auth status check error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'InternalError' }, { status: 500 }));
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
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

    const rateLimitResponse = await rateLimitByUser(uid, 'auth_init', 10);
    if (rateLimitResponse) return rateLimitResponse;

    let body: { referralCode?: string } = {};
    try {
      body = await request.json();
    } catch {
      // Ignore if no body
    }

    // Initialize onboarding flag if not set
    const userRef = adminDb.collection('users').doc(uid);
    const userSnap = await userRef.get();
    const existingData = userSnap.data();
    const isNewUser = !existingData?.onboardingComplete;
    if (isNewUser) {
      const referralCode = generateReferralCode();
      await userRef.set({ onboardingComplete: false, referralCode }, { merge: true });
    }

    // Ensure referralCode exists for all users (backfill for existing users)
    if (!existingData?.referralCode) {
      const referralCode = generateReferralCode();
      await userRef.set({ referralCode }, { merge: true });
    }

    const result = await initializeStarterCredits(uid);
    let totalCredits = result.balance;

    if (result.initialized && body.referralCode) {
      try {
        const referrerSnapshot = await adminDb.collection('users')
          .where('referralCode', '==', body.referralCode)
          .limit(1)
          .get();

        if (!referrerSnapshot.empty) {
          const referrerDoc = referrerSnapshot.docs[0];
          const referrerUid = referrerDoc.id;

          // Prevent self-referral: user cannot use their own code
          if (referrerUid === uid) {
            // Self-referral blocked
          } else {
            // Check referral cap (max 20 per user)
            const referralCountSnap = await adminDb.collection('users')
              .where('referredBy', '==', referrerUid)
              .count()
              .get();
            if (referralCountSnap.data().count >= 20) {
              // Referral cap reached
            } else {
              // Referrer gets 5 credits
              await addCredits(referrerUid, 5, `referral_${uid}`);
              
              // Referee gets 2 bonus credits
              const bonusRes = await addCredits(uid, 2, `referred_by_${referrerUid}`);
              totalCredits = bonusRes.balance;

              // Mark who referred this user
              await userRef.set({ referredBy: referrerUid }, { merge: true });
            }
          }
        }
      } catch (err) {
        console.error('Failed to process referral code', err);
      }
    }

    return withSecurityHeaders(NextResponse.json({
      success: true,
      initialized: result.initialized,
      credits: totalCredits,
      starterCredits: STARTER_FREE_CREDITS,
      isNewUser,
      onboardingComplete: existingData?.onboardingComplete ?? false,
    }));
  } catch (error) {
    console.error('Auth init error:', error);
    return withSecurityHeaders(NextResponse.json(
      { error: 'InternalError', message: 'An unexpected error occurred.' },
      { status: 500 }
    ));
  }
}

export async function OPTIONS() {
  const { handleCorsPreflight } = await import('@/lib/security-headers');
  return handleCorsPreflight();
}
