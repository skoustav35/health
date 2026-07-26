import { NextRequest, NextResponse } from 'next/server';
import { getRazorpay } from '@/lib/razorpay';
import { adminDb } from '@/lib/firebase-admin';
import { addCredits } from '@/lib/credits';
import { withSecurityHeaders } from '@/lib/security-headers';
import crypto from 'crypto';

// Disable body parsing for raw body access (required for HMAC verification)
export const runtime = 'nodejs';

function verifyRazorpaySignature(body: string, signature: string, secret: string): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');
  // Validate signature length before comparison (SHA-256 hex = 64 chars)
  if (signature.length !== 64 || expectedSignature.length !== 64) return false;
  return crypto.timingSafeEqual(Buffer.from(expectedSignature, 'hex'), Buffer.from(signature, 'hex'));
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get('x-razorpay-signature');

    if (!signature) {
      return withSecurityHeaders(NextResponse.json({ error: 'Missing signature' }, { status: 400 }));
    }

    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return withSecurityHeaders(NextResponse.json({ error: 'Webhook not configured' }, { status: 500 }));
    }

    // Verify HMAC signature
    if (!verifyRazorpaySignature(body, signature, webhookSecret)) {
      console.error('Razorpay webhook signature verification failed');
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid signature' }, { status: 400 }));
    }

    const event = JSON.parse(body);

    // Handle payment.captured event (Razorpay's equivalent of checkout.session.completed)
    if (event.event === 'payment.captured') {
      const payment = event.payload?.payment?.entity;
      if (!payment) {
        return withSecurityHeaders(NextResponse.json({ error: 'Missing payment entity' }, { status: 400 }));
      }

      const orderId = String(payment.order_id);
      if (!orderId) {
        return withSecurityHeaders(NextResponse.json({ error: 'Missing order_id' }, { status: 400 }));
      }

      // Fetch order details to get firebaseUid and credits
      const razorpay = getRazorpay();
      let order;
      try {
        order = await razorpay.orders.fetch(orderId);
      } catch (err) {
        console.error('Failed to fetch Razorpay order:', err);
        return withSecurityHeaders(NextResponse.json({ error: 'Order fetch failed' }, { status: 500 }));
      }

      const uid = String(order.notes?.firebaseUid ?? '');
      if (!uid) {
        return withSecurityHeaders(NextResponse.json({ error: 'Missing firebaseUid' }, { status: 400 }));
      }

      const addedCredits = Number.parseInt(String(order.notes?.credits || ''), 10);
      if (!Number.isSafeInteger(addedCredits) || addedCredits <= 0) {
        return withSecurityHeaders(NextResponse.json({ error: 'Invalid credit amount' }, { status: 400 }));
      }

      // Credit the user FIRST — the idempotency key in addCredits prevents double-crediting
      const creditResult = await addCredits(uid, addedCredits, orderId);
      if (!creditResult.success) {
        return withSecurityHeaders(NextResponse.json({ error: 'Credit allocation failed' }, { status: 500 }));
      }

      // Write idempotency record AFTER credits succeed (matches Stripe webhook pattern)
      const sessionDocRef = adminDb.collection('processed_webhooks').doc(`razorpay_${orderId}`);
      try {
        await sessionDocRef.create({
          processedAt: new Date().toISOString(),
          uid,
          orderId,
          paymentId: payment.id,
          amount: payment.amount,
          creditsAdded: addedCredits,
          gateway: 'razorpay_webhook',
          eventType: event.event,
        });
      } catch (err: unknown) {
        if ((err as { code?: number }).code !== 6) {
          console.error('Failed to write idempotency record (credits already applied):', err);
        }
      }
    }

    // Acknowledge all events (Razorpay retries on non-2xx responses)
    return withSecurityHeaders(NextResponse.json({ received: true }));
  } catch (error) {
    console.error('Razorpay webhook handler error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 }));
  }
}
