import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { getCreditBalance, initializeStarterCredits } from '@/lib/credits';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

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

    const rateLimitResponse = await rateLimitByUser(uid, 'billing-credits', 30);
    if (rateLimitResponse) return rateLimitResponse;

    // Try to read the current balance
    let credits = await getCreditBalance(uid);

    // If no credits exist yet, initialize starter credits for this user.
    // This handles the case where the /api/auth/init call failed or was skipped.
    if (credits === 0) {
      const result = await initializeStarterCredits(uid);
      credits = result.balance;
    }

    return withSecurityHeaders(NextResponse.json(
      { success: true, credits },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } },
    ));
  } catch (error) {
    console.error('Credits API error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'InternalError' }, { status: 500 }));
  }
}
