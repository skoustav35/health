import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { razorpay } from '@/lib/razorpay';
import { getCreditPack } from '@/lib/billing';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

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

    const rateLimitResponse = await rateLimitByUser(uid, 'razorpay_checkout', 10);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await request.json().catch(() => ({}));
    const packId = body.packId || 'starter';
    const pack = getCreditPack(packId);

    if (!pack) {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid package selected' }, { status: 400 }));
    }

    // Create Razorpay Order
    const order = await razorpay.orders.create({
      amount: pack.priceInSubunits, // in paise
      currency: 'INR',
      receipt: `receipt_rzp_${Date.now()}_${uid.substring(0, 5)}`,
      notes: {
        firebaseUid: uid,
        credits: pack.credits.toString(),
        packId,
      },
    });

    return withSecurityHeaders(NextResponse.json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
    }));
  } catch (error) {
    console.error('Razorpay checkout error:', error);
    return withSecurityHeaders(NextResponse.json(
      { error: 'Failed to create Razorpay order' },
      { status: 500 }
    ));
  }
}

export async function OPTIONS() {
  const { handleCorsPreflight } = await import('@/lib/security-headers');
  return handleCorsPreflight();
}
