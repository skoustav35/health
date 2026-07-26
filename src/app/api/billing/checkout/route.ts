import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { stripe } from '@/lib/stripe';
import { getRazorpay } from '@/lib/razorpay';
import { getCreditPack } from '@/lib/billing';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import Stripe from 'stripe';
import { withSecurityHeaders } from '@/lib/security-headers';

export async function POST(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden', message: 'Invalid origin' }, { status: 403 }));
    }

    // Verify Firebase auth
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }
    const idToken = authHeader.split('Bearer ')[1];

    let uid: string;
    let email: string | undefined;
    try {
      const decodedToken = await adminAuth.verifyIdToken(idToken);
      uid = decodedToken.uid;
      email = decodedToken.email;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'billing-checkout', 15);
    if (rateLimitResponse) return rateLimitResponse;

    // Get pack details
    const body = await request.json().catch(() => ({}));
    const packId = body.packId;
    const priceId = body.priceId;
    const mode = body.mode || 'payment';
    const gateway = body.gateway || 'stripe'; // Support Razorpay for Sachet Pricing

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');

    if (gateway === 'razorpay') {
      const pack = getCreditPack(packId);
      if (!pack) {
        return withSecurityHeaders(NextResponse.json({ error: 'Invalid package selected' }, { status: 400 }));
      }
      
      const razorpay = getRazorpay();
      const options = {
        amount: pack.priceInSubunits, // amount in smallest currency unit
        currency: "INR",
        receipt: `receipt_order_${uid}_${Date.now()}`,
        notes: {
          firebaseUid: uid,
          packId: pack.id,
          credits: pack.credits.toString()
        }
      };
      
      const order = await razorpay.orders.create(options);
      return withSecurityHeaders(NextResponse.json({ 
        orderId: order.id, 
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
      }));
    }

    // Default to Stripe
    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: ['card'],
      mode: 'payment',
      metadata: {
        firebaseUid: uid,
      },
      customer_email: email,
      success_url: `${appUrl}/dashboard?tab=billing&status=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/dashboard?tab=billing&status=cancelled`,
    };

    if (priceId) {
      sessionConfig.mode = mode === 'subscription' ? 'subscription' : 'payment';
      sessionConfig.line_items = [
        {
          price: priceId,
          quantity: 1,
        },
      ];

      if (sessionConfig.mode === 'subscription') {
        sessionConfig.subscription_data = {
          metadata: { firebaseUid: uid },
        };
      }
      
      if (packId) {
        const pack = getCreditPack(packId);
        if (pack) {
          sessionConfig.metadata = {
            ...(sessionConfig.metadata || {}),
            credits: pack.credits.toString(),
          };
          if (sessionConfig.subscription_data) {
            sessionConfig.subscription_data.metadata = {
              ...(sessionConfig.subscription_data.metadata || {}),
              credits: pack.credits.toString(),
            };
          }
        }
      }
      // SECURITY: Never trust client-sent `body.credits` for credit inflation.
      // Credits must always come from a server-side packId lookup or a valid priceId→packId mapping.
      // If no packId is provided with a priceId, credits default to 0 (no free credits on raw priceId purchases).
    } else if (packId) {
      const pack = getCreditPack(packId);
      if (!pack) {
        return withSecurityHeaders(NextResponse.json({ error: 'Invalid package selected' }, { status: 400 }));
      }
      sessionConfig.line_items = [
        {
          price_data: {
            currency: 'inr',
            product_data: {
              name: `${pack.credits} Credits ${pack.name}`,
              description: `${pack.credits} AI diagnostic analysis credits`,
            },
            unit_amount: pack.priceInSubunits,
          },
          quantity: 1,
        },
      ];
      sessionConfig.metadata = {
        ...(sessionConfig.metadata || {}),
        credits: pack.credits.toString(),
      };
    } else {
      return withSecurityHeaders(NextResponse.json({ error: 'Missing priceId or packId' }, { status: 400 }));
    }

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create(sessionConfig);

    return withSecurityHeaders(NextResponse.json({ url: session.url }));
  } catch (error: unknown) {
    console.error('Checkout error:', error);

    const isBusinessNameError =
      error instanceof Error &&
      'raw' in error &&
      typeof (error as Record<string, unknown>).raw === 'object' &&
      (error as { raw: { message?: string } }).raw?.message?.includes('business name');

    if (isBusinessNameError) {
      return withSecurityHeaders(NextResponse.json(
        {
          error: 'Stripe account setup incomplete',
          message: 'Stripe requires a business name. Please use Razorpay (UPI) instead, or contact support.',
          fallbackTo: 'razorpay',
        },
        { status: 503 }
      ));
    }

    return withSecurityHeaders(NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    ));
  }
}

export async function OPTIONS() {
  const { handleCorsPreflight } = await import('@/lib/security-headers');
  return handleCorsPreflight();
}
