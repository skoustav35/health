import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { adminDb } from '@/lib/firebase-admin';
import { addCredits } from '@/lib/credits';
import { withSecurityHeaders } from '@/lib/security-headers';
import { checkRateLimit } from '@/lib/rate-limit';
import Stripe from 'stripe';

// Disable body parsing for raw body access
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    // Rate limit: 100 webhook deliveries per minute per IP
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rl = await checkRateLimit({ maxTokens: 100, refillRate: 1.67, identifier: `stripe_webhook_${ip}` });
    if (!rl.success) {
      return withSecurityHeaders(NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 }));
    }

    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      return withSecurityHeaders(NextResponse.json({ error: 'Missing signature' }, { status: 400 }));
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return withSecurityHeaders(NextResponse.json({ error: 'Webhook not configured' }, { status: 500 }));
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid signature' }, { status: 400 }));
    }

    // Handle only checkout.session.completed
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.payment_status !== 'paid') {
        return withSecurityHeaders(NextResponse.json({ received: true, status: 'unpaid' }));
      }

      const uid = session.metadata?.firebaseUid;

      if (!uid) {
        return withSecurityHeaders(NextResponse.json({ error: 'Missing firebaseUid' }, { status: 400 }));
      }

      const addedCredits = Number.parseInt(session.metadata?.credits || '', 10);
      if (!Number.isSafeInteger(addedCredits) || addedCredits <= 0) {
        return withSecurityHeaders(NextResponse.json({ error: 'Invalid credit amount' }, { status: 400 }));
      }

      // BUG FIX: Credit FIRST, then log. If credit fails, session won't be marked as processed
      // so Stripe's retry mechanism will redeliver the webhook.
      const creditResult = await addCredits(uid, addedCredits, session.id);

      if (!creditResult.success) {
        return withSecurityHeaders(NextResponse.json({ error: 'Credit allocation failed' }, { status: 500 }));
      }

      // Idempotency log: only write after credits are confirmed
      const sessionDocRef = adminDb.collection('processed_webhooks').doc(session.id);
      try {
        await sessionDocRef.create({
          processedAt: new Date().toISOString(),
          uid,
          sessionId: session.id,
          amountTotal: session.amount_total,
          creditsAdded: addedCredits,
          gateway: 'stripe',
        });
      } catch (err: unknown) {
        if ((err as { code?: number }).code === 6) {
          return withSecurityHeaders(NextResponse.json({ received: true }));
        }
        console.error('Failed to log webhook in processed_webhooks (credits already applied):', err);
      }
    }

    return withSecurityHeaders(NextResponse.json({ received: true }));
  } catch (error) {
    console.error('Webhook handler error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 }));
  }
}
