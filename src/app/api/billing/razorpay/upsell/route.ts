import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { getRazorpay } from '@/lib/razorpay';
import { getUpsellProduct } from '@/lib/billing';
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

    let uid: string;
    try {
      const decodedToken = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
      uid = decodedToken.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'razorpay_upsell', 10);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await request.json().catch(() => ({}));
    const reportId = typeof body.reportId === 'string' ? body.reportId : '';
    const product = getUpsellProduct(
      typeof body.productId === 'string' ? body.productId : typeof body.planType === 'string' ? body.planType : 'upsell_schedule_30',
    );

    if (!product) {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid upsell product' }, { status: 400 }));
    }

    if (!reportId || reportId.length > 128) {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid reportId' }, { status: 400 }));
    }

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: product.priceInSubunits,
      currency: 'INR',
      receipt: `upsell_${product.id}_${Date.now()}`.substring(0, 40),
      notes: {
        type: product.id,
        firebaseUid: uid,
        reportId,
        credits: product.bonusCredits.toString(),
      },
    });

    return withSecurityHeaders(NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      product: {
        id: product.id,
        name: product.name,
        description: product.description,
        priceInInr: product.priceInInr,
        bonusCredits: product.bonusCredits,
      },
    }));
  } catch (error) {
    console.error('Razorpay upsell error:', error);
    return withSecurityHeaders(NextResponse.json(
      { error: 'Failed to create upsell order' },
      { status: 500 },
    ));
  }
}
