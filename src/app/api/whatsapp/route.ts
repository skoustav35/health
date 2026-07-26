import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { debitCredits } from '@/lib/credits';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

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

    const rateLimitResponse = await rateLimitByUser(uid, 'whatsapp', 20);
    if (rateLimitResponse) return rateLimitResponse;

    let body: { patientPhone?: string; messageType?: string; pdfUrl?: string; messagePreview?: string; reportId?: string };
    try {
      body = await request.json();
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Invalid JSON body' }, { status: 400 }));
    }
    const { patientPhone, messageType, pdfUrl, messagePreview, reportId } = body;

    if (!patientPhone || !messageType) {
      return withSecurityHeaders(NextResponse.json({ error: 'Missing required parameters' }, { status: 400 }));
    }

    // BUG FIX: Validate phone number format — must contain at least 7 digits
    const digitsOnly = String(patientPhone).replace(/\D/g, '');
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Invalid phone number format' }, { status: 400 }));
    }

    const validMessageTypes = ['prescription', 'appointment', 'report', 'followup'];
    if (!validMessageTypes.includes(messageType)) {
      return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Invalid message type' }, { status: 400 }));
    }

    // Log the transaction for billing purposes (transactional revenue feature)
    const whatsappTxId = `whatsapp_${uid}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const debitResult = await debitCredits(uid, 1, whatsappTxId);
    if (!debitResult.success) {
      return withSecurityHeaders(NextResponse.json({ error: 'InsufficientCredits', message: 'You need at least 1 credit.' }, { status: 402 }));
    }

    // Mock WhatsApp integration
    const maskedPhone = patientPhone.replace(/\d(?=\d{4})/g, '*');

    try {
      await adminDb.collection('whatsapp_logs').add({
      doctorId: uid,
      patientPhone: maskedPhone,
      messageType,
      messagePreview: typeof messagePreview === 'string' ? messagePreview.slice(0, 500) : null,
      reportId: typeof reportId === 'string' ? reportId : null,
      pdfUrl: typeof pdfUrl === 'string' ? pdfUrl : null,
      sentAt: new Date().toISOString(),
      status: 'sent',
      cost: 1.00 // Assuming Rs. 1 charged per message
    });
    } catch (logErr) {
      // Refund the credit if logging fails, since the message wasn't actually sent
      console.error('WhatsApp log write failed, refunding credit:', logErr);
      try {
        const { addCredits } = await import('@/lib/credits');
        await addCredits(uid, 1, `refund_${whatsappTxId}`);
      } catch (refundErr) {
        console.error('Failed to refund WhatsApp credit:', refundErr);
      }
      return withSecurityHeaders(NextResponse.json({ error: 'Failed to log message' }, { status: 500 }));
    }

    return withSecurityHeaders(NextResponse.json({ success: true, message: 'Message sent successfully' }));
  } catch (error) {
    console.error('WhatsApp API Error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to send message' }, { status: 500 }));
  }
}

export async function OPTIONS() {
  const { handleCorsPreflight } = await import('@/lib/security-headers');
  return handleCorsPreflight();
}
