import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { razorpay } from '@/lib/razorpay';
import { addCredits } from '@/lib/credits';
import { getUpsellProduct } from '@/lib/billing';
import { FieldValue } from 'firebase-admin/firestore';
import crypto from 'crypto';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status?: string;
  notes?: {
    firebaseUid?: string;
    credits?: string;
    type?: string;
    reportId?: string;
    packId?: string;
  };
}

interface RazorpayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  captured?: boolean;
}

function signaturesMatch(expected: string, actual: string): boolean {
  const expectedBuffer = Buffer.from(expected, 'hex');
  const actualBuffer = Buffer.from(actual, 'hex');
  return expectedBuffer.length === actualBuffer.length && crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

function buildThirtyDaySchedule(report: FirebaseFirestore.DocumentData | undefined) {
  const diagnoses = report?.diagnosticData?.currentDiagnoses ?? [];
  const scans = report?.diagnosticData?.essentialNeededScans ?? [];
  const clinicSummary = report?.clinicData?.clinicalAssessment?.summary;
  const primaryCondition = diagnoses[0]?.condition || clinicSummary || 'current clinical findings';
  const highPriorityScan = scans.find((scan: { urgency?: string }) => scan.urgency === 'High')?.testName || scans[0]?.testName || 'recommended follow-up tests';

  return Array.from({ length: 30 }, (_, index) => {
    const day = index + 1;
    const week = Math.floor(index / 7) + 1;
    const focus = week === 1
      ? 'Baseline stabilization'
      : week === 2
        ? 'Localized diet and medication adherence'
        : week === 3
          ? 'Follow-up diagnostics'
          : 'Review and maintenance';

    return {
      day,
      focus,
      actions: [
        `Review symptoms related to ${primaryCondition}.`,
        day % 3 === 0 ? `Confirm progress on ${highPriorityScan}.` : 'Log vitals, medication adherence, hydration, and sleep.',
        day % 7 === 0 ? 'Schedule clinician review and adjust care plan if symptoms changed.' : 'Use regional, low-glycemic meals with adequate protein and seasonal vegetables.',
      ],
    };
  });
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

    let uid: string;
    try {
      const decodedToken = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
      uid = decodedToken.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'razorpay_verify', 10);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await request.json().catch(() => ({}));
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (
      typeof razorpay_order_id !== 'string' ||
      typeof razorpay_payment_id !== 'string' ||
      typeof razorpay_signature !== 'string'
    ) {
      return withSecurityHeaders(NextResponse.json({ error: 'Missing payment details' }, { status: 400 }));
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      console.error('RAZORPAY_KEY_SECRET is not configured');
      return withSecurityHeaders(NextResponse.json({ error: 'Razorpay not configured' }, { status: 500 }));
    }

    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (!signaturesMatch(generatedSignature, razorpay_signature)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid signature' }, { status: 400 }));
    }

    let order: RazorpayOrder;
    let payment: RazorpayPayment;
    try {
      order = await razorpay.orders.fetch(razorpay_order_id) as RazorpayOrder;
      payment = await (razorpay as unknown as { payments: { fetch: (id: string) => Promise<RazorpayPayment> } }).payments.fetch(razorpay_payment_id);
    } catch (err) {
      console.error('Failed to fetch Razorpay order/payment:', err);
      return withSecurityHeaders(NextResponse.json({ error: 'Order or payment not found' }, { status: 404 }));
    }

    if (payment.order_id !== razorpay_order_id) {
      return withSecurityHeaders(NextResponse.json({ error: 'Payment/order mismatch' }, { status: 400 }));
    }

    if (payment.status !== 'captured' && payment.captured !== true) {
      return withSecurityHeaders(NextResponse.json({ error: 'Payment not captured yet' }, { status: 409 }));
    }

    if (payment.amount !== order.amount || payment.currency !== order.currency) {
      return withSecurityHeaders(NextResponse.json({ error: 'Payment amount mismatch' }, { status: 400 }));
    }

    const orderUid = order.notes?.firebaseUid;
    const addedCredits = Number.parseInt(order.notes?.credits || '0', 10);
    const orderType = order.notes?.type;
    const reportId = order.notes?.reportId;
    const upsellProduct = getUpsellProduct(orderType);

    if (orderUid !== uid) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
    }

    if (!Number.isSafeInteger(addedCredits) || addedCredits < 0) {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid credit amount' }, { status: 400 }));
    }

    // ====== IDEMPOTENCY GATE (FIRST) ======
    const sessionDocRef = adminDb.collection('processed_webhooks').doc(razorpay_order_id);
    const existingProcessed = await sessionDocRef.get();
    if (existingProcessed.exists) {
      const existing = existingProcessed.data();
      return withSecurityHeaders(NextResponse.json({
        success: true,
        message: 'Already processed',
        balance: typeof existing?.balance === 'number' ? existing.balance : 0,
        entitlement: null,
        productId: upsellProduct?.id ?? null,
        idempotent: true,
      }));
    }

    // ====== CREDIT ALLOCATION (idempotent via transactionId) ======
    let mutationResult: { success: boolean; balance: number } = { success: true, balance: 0 };
    if (addedCredits > 0) {
      mutationResult = await addCredits(uid, addedCredits, razorpay_order_id);
      if (!mutationResult.success) {
        return withSecurityHeaders(NextResponse.json({ success: true, message: 'Already processed', balance: 0, entitlement: null }));
      }
    }

    // ====== ENTITLEMENT WRITE (gated behind the idempotency check above) ======
    let entitlement: Record<string, unknown> | null = null;
    if (upsellProduct && reportId) {
      const reportRef = adminDb.collection('reports').doc(reportId);
      const reportSnap = await reportRef.get();
      const reportData = reportSnap.data();

      if (!reportSnap.exists || reportData?.userId !== uid) {
        if (addedCredits > 0) {
          await addCredits(uid, addedCredits, `refund_verify_noreport_${razorpay_order_id}`).catch((e) =>
            console.error('Failed to refund after missing report:', e),
          );
        }
        return withSecurityHeaders(NextResponse.json({ error: 'Report not found' }, { status: 404 }));
      }

      if (upsellProduct.id === 'upsell_schedule_30') {
        const schedule = buildThirtyDaySchedule(reportData);
        entitlement = {
          unlockedAt: new Date().toISOString(),
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          schedule,
        };
        await reportRef.update({
          hasUpsellSchedule: true,
          upsellOrderId: razorpay_order_id,
          'premiumEntitlements.schedule30': entitlement,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      if (upsellProduct.id === 'chat_summary_printout') {
        entitlement = {
          unlockedAt: new Date().toISOString(),
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
        };
        await reportRef.update({
          'chatData.printableSummaryUnlocked': true,
          'premiumEntitlements.chatSummary': entitlement,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      if (upsellProduct.id === 'deep_health_report') {
        const schedule = buildThirtyDaySchedule(reportData);
        entitlement = {
          unlockedAt: new Date().toISOString(),
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          schedule,
          includesLabInterpretation: true,
          includesDrugInteractions: true,
        };
        await reportRef.update({
          hasUpsellSchedule: true,
          upsellOrderId: razorpay_order_id,
          'premiumEntitlements.deepReport': entitlement,
          'premiumEntitlements.schedule30': entitlement,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }

    // ====== PERSIST IDEMPOTENCY LEDGER (last, after all mutations succeeded) ======
    try {
      await sessionDocRef.create({
        processedAt: new Date().toISOString(),
        uid,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        amountTotal: order.amount,
        creditsAdded: addedCredits,
        balance: mutationResult.balance,
        gateway: 'razorpay',
        type: orderType || 'credit_pack',
      });
    } catch (err: unknown) {
      if ((err as { code?: number }).code === 6) {
        return withSecurityHeaders(NextResponse.json({ success: true, message: 'Already processed', balance: mutationResult.balance, entitlement }));
      }
      console.error('Failed to log transaction in processed_webhooks (mutation already applied):', err);
    }

    return withSecurityHeaders(NextResponse.json({
      success: true,
      balance: mutationResult.balance,
      entitlement,
      productId: upsellProduct?.id ?? null,
    }));
  } catch (error) {
    console.error('Razorpay verification endpoint error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'Verification failed' }, { status: 500 }));
  }
}

export async function OPTIONS() {
  const { handleCorsPreflight } = await import('@/lib/security-headers');
  return handleCorsPreflight();
}
