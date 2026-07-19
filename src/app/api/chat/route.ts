import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { debitCredits, addCredits } from '@/lib/credits';
import { UnifiedReportDocument, ChatActionFlag, ChatMessage, CREDIT_COSTS } from '@/types';
import { FieldValue } from 'firebase-admin/firestore';
import { redactPII } from '@/lib/redaction';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import crypto from 'crypto';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import { withTimeout } from '@/lib/request-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';

const SUPPORTED_ATTACHMENT_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const soapSchema = {
  type: 'object' as const,
  properties: {
    subjective: { type: 'string' as const },
    objective: { type: 'string' as const },
    assessment: { type: 'string' as const },
    plan: { type: 'string' as const },
  },
  required: ['subjective', 'objective', 'assessment', 'plan']
};

function createAIClient() {
  return new OpenAI({
    apiKey: process.env.OPENCODE_API_KEY,
    baseURL: `${process.env.AI_BASE_URL || 'https://opencode.ai/zen/go/v1'}`,
  });
}

// Apply 45-second timeout for chat operations
export const POST = withTimeout(async (request: NextRequest) => {
  // Set up abort signal to stop processing on client disconnect
  const abortSignal = request.signal;
  let aborted = false;
  const onAbort = () => { aborted = true; };
  if (abortSignal) {
    if (abortSignal.aborted) aborted = true;
    else abortSignal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    if (!validateOrigin(request)) {
      const response = NextResponse.json({ error: 'Forbidden', message: 'Invalid origin' }, { status: 403 });
      return withSecurityHeaders(response);
    }
    const ai = createAIClient();
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    const idToken = authHeader.split('Bearer ')[1];
    let uid: string;
    try {
      const decodedToken = await adminAuth.verifyIdToken(idToken);
      uid = decodedToken.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'chat', 20);
    if (rateLimitResponse) return rateLimitResponse;

    let body: { message?: string; sessionId?: string; attachments?: Array<{ base64: string; mimeType: string; fileName: string }>; actionFlag?: ChatActionFlag };
    try {
      body = await request.json();
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Invalid JSON body' }, { status: 400 }));
    }
    const { message, sessionId, attachments, actionFlag = 'STANDARD' } = body as {
      message: string;
      sessionId?: string;
      attachments?: Array<{ base64: string; mimeType: string; fileName: string }>;
      actionFlag?: ChatActionFlag;
    };

    // Input length validation — prevent DoS via oversized payloads
    const MAX_MESSAGE_LENGTH = 10_000;
    const MAX_ATTACHMENTS = 5;
    if (message && message.length > MAX_MESSAGE_LENGTH) {
      return withSecurityHeaders(NextResponse.json(
        { error: 'ValidationError', message: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
        { status: 400 }
      ));
    }

    const validActions: ChatActionFlag[] = ['STANDARD', 'EXPORT_SOAP', 'PERMANENT_SAVE'];
    if (!validActions.includes(actionFlag)) {
      return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Invalid actionFlag.' }, { status: 400 }));
    }

    const safeAttachments = Array.isArray(attachments) ? attachments.slice(0, MAX_ATTACHMENTS) : [];
    if (attachments && attachments.length > MAX_ATTACHMENTS) {
      return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: `Maximum ${MAX_ATTACHMENTS} attachments allowed.` }, { status: 400 }));
    }
    for (const attachment of safeAttachments) {
      if (!SUPPORTED_ATTACHMENT_MIME_TYPES.has(attachment.mimeType)) {
        return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Unsupported file.' }, { status: 400 }));
      }
    }

    const sanitizedMessage = redactPII(message || '');

    const attachmentCost = actionFlag === 'STANDARD' && safeAttachments.length ? 1 : 0;
    const creditCost = CREDIT_COSTS[actionFlag] + attachmentCost;

    const userDoc = await adminDb.collection('users').doc(uid).get();
    let clinicId = userDoc.data()?.clinicId;

    if (!clinicId) {
      clinicId = crypto.randomUUID();
      const userDisplayName = userDoc.data()?.displayName || userDoc.data()?.email || 'User';
      await adminDb.runTransaction(async (t) => {
        const clinicRef = adminDb.collection('clinics').doc(clinicId!);
        t.set(clinicRef, {
          clinicId: clinicId,
          clinicName: `${userDisplayName}'s Clinic`,
          ownerUid: uid,
          authorizedDoctors: [uid],
          createdAt: FieldValue.serverTimestamp(),
        });
        const userRef = adminDb.collection('users').doc(uid);
        t.set(userRef, {
          clinicId,
          role: 'owner',
          updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true });
      });
      console.log(`[MediScan CHAT] Auto-created default clinic ${clinicId} for user ${uid}`);
    }

    const activeSessionId = sessionId || crypto.randomUUID();
    let existingMessages: ChatMessage[] = [];
    let existingSessionData: UnifiedReportDocument | null = null;
    const reportRef = adminDb.collection('reports').doc(activeSessionId);
    const existingDoc = await reportRef.get();

    if (existingDoc.exists) {
      existingSessionData = existingDoc.data() as UnifiedReportDocument;
      if (existingSessionData.reportType !== 'CLINICAL_CHAT') return withSecurityHeaders(NextResponse.json({ error: 'InvalidSession' }, { status: 400 }));
      if (existingSessionData.userId !== uid) return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));

      // Check session expiry — reject requests to expired sessions
      const sessionExpiresAt = existingSessionData.chatData?.sessionExpiresAt;
      if (sessionExpiresAt && typeof sessionExpiresAt === 'number' && sessionExpiresAt < Date.now()) {
        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
        return withSecurityHeaders(NextResponse.json({ error: 'SessionExpired', message: 'This chat session has expired. Please start a new consultation.' }, { status: 410 }));
      }

      const messagesSnapshot = await reportRef.collection('messages').orderBy('timestamp', 'asc').get();
      existingMessages = messagesSnapshot.docs.map(doc => doc.data() as ChatMessage);
    } else if (sessionId) {
      return withSecurityHeaders(NextResponse.json({ error: 'NoSessionData' }, { status: 404 }));
    } else if (actionFlag !== 'STANDARD') {
        return withSecurityHeaders(NextResponse.json({ error: 'NoSessionData' }, { status: 400 }));
    }

    // If client already disconnected before debit, skip the whole operation
    if (aborted) {
      return withSecurityHeaders(NextResponse.json({ error: 'ClientDisconnected' }, { status: 408 }));
    }

    const debitResult = await debitCredits(uid, creditCost);
    if (!debitResult.success) {
      if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
      return withSecurityHeaders(NextResponse.json({ error: 'InsufficientCredits' }, { status: 402 }));
    }

    if (actionFlag === 'STANDARD') {
      const userMessageId = crypto.randomUUID();
      const userMessage: ChatMessage = {
        id: userMessageId,
        role: 'user',
        content: sanitizedMessage,
        timestamp: Date.now(),
        attachments: safeAttachments.map((a) => ({ fileName: a.fileName, mimeType: a.mimeType })),
      };

      const updatedMessages = [...existingMessages, userMessage];

      // Convert to OpenAI message format
      const openaiMessages: ChatCompletionMessageParam[] = updatedMessages.map(m => {
        if (m.role === 'user') {
          // Check if this message has an attachment (the latest user message)
          if (m.id === userMessageId && safeAttachments.length > 0) {
            const content: Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }> = [
              { type: 'text', text: m.content }
            ];
            content.push({
              type: 'image_url',
              image_url: { url: `data:${safeAttachments[0].mimeType};base64,${safeAttachments[0].base64}` }
            });
            return { role: 'user' as const, content };
          }
          return { role: 'user' as const, content: m.content };
        }
        return { role: 'assistant' as const, content: m.content };
      });

      const assistantMessageId = crypto.randomUUID();
      const sessionExpiresAt = Date.now() + 24 * 60 * 60 * 1000;

      // Track whether a refund has been issued to prevent double refunds
      let streamRefunded = false;

      try {
        await reportRef.collection('messages').doc(userMessageId).set(userMessage);

        const primaryModel = process.env.AI_MODEL || 'glm-5.2';
        const fallbackModel = process.env.AI_FALLBACK_MODEL || 'glm-5.1';

        const systemMsg: ChatCompletionMessageParam = {
          role: 'system',
          content: `You are MediScan AI, a world-class clinical diagnostic assistant and medical specialist. You are precise, evidence-based, empathetic, and professional.

LANGUAGE RULES (CRITICAL):
- ALWAYS respond in clear, professional English. No exceptions.
- NEVER use Hinglish, Hindi, or any mixed-language code-switching unless the user EXPLICITLY requests it.
- Medical terminology must be accurate and properly formatted.
- If the user writes in another language, respond in that same language, but maintain professional medical English for all clinical terms.

FORMATTING RULES:
- Use Markdown formatting: headings (##, ###), bold (**text**), bullet lists (-), numbered lists (1.), and blockquotes (>) for clinical emphasis.
- Structure your responses with clear sections: Assessment, Key Findings, Recommendations, Next Steps.
- Use tables when comparing options (medications, differential diagnoses, etc.).
- Keep paragraphs concise (2-3 sentences max).
- Start with a brief 1-sentence summary, then expand with structured details.

CLINICAL BEHAVIOR:
- Ask targeted clarifying questions when information is insufficient.
- Always consider the full clinical picture: symptoms, history, vitals, labs, and imaging.
- Flag red flags prominently with ⚠️ warnings.
- Suggest specific next steps: tests, imaging, referrals, lifestyle modifications.
- For dietary advice, suggest evidence-based nutrition relevant to the patient's region and culture.
- Always include a disclaimer that this is decision-support, not a replacement for the treating physician.`
        };

        let stream: Awaited<ReturnType<typeof ai.chat.completions.create>>;
        try {
          stream = await ai.chat.completions.create({
            model: primaryModel,
            messages: [systemMsg, ...openaiMessages],
            temperature: 0.2,
            top_p: 0.9,
            stream: true,
          });
        } catch {
          console.warn(`[MediScan AI Chat] Primary model ${primaryModel} failed. Falling back to ${fallbackModel}.`);
          stream = await ai.chat.completions.create({
            model: fallbackModel,
            messages: [systemMsg, ...openaiMessages],
            temperature: 0.2,
            top_p: 0.9,
            stream: true,
          });
        }

        const readable = new ReadableStream({
          async start(controller) {
            let fullText = '';
            try {
              for await (const chunk of stream) {
                if (aborted) {
                  throw new Error('Client aborted mid-stream');
                }
                const content = chunk.choices?.[0]?.delta?.content;
                if (content) {
                  controller.enqueue(new TextEncoder().encode(content));
                  fullText += content;
                }
              }

              // Finished streaming. Save the complete chat history
              const assistantMessage: ChatMessage = {
                id: assistantMessageId,
                role: 'assistant',
                content: fullText,
                timestamp: Date.now(),
              };

              const finalMessagesLength = updatedMessages.length + 1;

              const reportData: Partial<UnifiedReportDocument> = {
                reportId: activeSessionId,
                userId: uid,
                clinicId,
                timestamp: FieldValue.serverTimestamp(),
                reportType: 'CLINICAL_CHAT',
                inputParameters: {
                  numericVitals: { age: null, fastingBloodSugar: null, systolicBP: null, diastolicBP: null, heartRate: null, hba1c: null, spo2: null, bodyTemperature: null, respiratoryRate: null, weightKg: null },
                  rawSymptomsText: sanitizedMessage,
                  uploadedMedia: safeAttachments.map(() => ({ storagePath: '', downloadUrl: '', fileType: 'PRESCRIPTION_DOC' }))
                },
                chatData: {
                  sessionId: activeSessionId,
                  sessionExpiresAt,
                  isPermanent: existingSessionData?.chatData?.isPermanent ?? false,
                  messageCount: finalMessagesLength,
                  lastMessagePreview: fullText.substring(0, 150),
                },
              };

              await reportRef.set(reportData, { merge: true });
              await reportRef.collection('messages').doc(assistantMessageId).set(assistantMessage);

              const auditLogId = crypto.randomUUID();
              await adminDb.collection('clinics').doc(clinicId).collection('audit_logs').doc(auditLogId).set({
                logId: auditLogId,
                timestamp: FieldValue.serverTimestamp(),
                doctorId: uid,
                reportType: 'CLINICAL_CHAT',
                creditCost,
              });

              controller.close();
            } catch (e) {
              console.error('Streaming error:', e);
              if (fullText.length === 0 && !streamRefunded) {
                streamRefunded = true;
                try {
                  await addCredits(uid, creditCost, `refund_chat_${userMessageId}`);
                } catch (err) {
                  console.error('Failed to refund credits in chat error handler:', err);
                }
              }
              try {
                controller.error(e);
              } catch {
                // controller may already be closed if the client disconnected
              }
            } finally {
              if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
            }
          }
        });

        return withSecurityHeaders(new NextResponse(readable, {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'x-session-id': activeSessionId,
            'x-assistant-id': assistantMessageId,
            'x-expires-at': sessionExpiresAt.toString(),
            'x-message-count': (updatedMessages.length + 1).toString()
          }
        }));

      } catch {
        if (!streamRefunded) {
          await addCredits(uid, creditCost, `refund_chat_err_${userMessageId}`);
        }
        return withSecurityHeaders(NextResponse.json({ error: 'InferenceFailed' }, { status: 503 }));
      }
    }

    if (actionFlag === 'EXPORT_SOAP') {
      if (aborted) {
        await addCredits(uid, creditCost, `refund_soap_abort_${activeSessionId}`);
        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
        return withSecurityHeaders(NextResponse.json({ error: 'ClientDisconnected' }, { status: 408 }));
      }

      if (existingMessages.length === 0) {
        await addCredits(uid, creditCost, `refund_soap_empty_${activeSessionId}`);
        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
      return withSecurityHeaders(NextResponse.json({ error: 'NoSessionData' }, { status: 400 }));
      }

      const soapMessages: ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: `You are an expert clinical scribe. Condense the medical consultation into a structured SOAP note. Respond ONLY with valid JSON matching this schema: ${JSON.stringify(soapSchema)}`
        },
        {
          role: 'user',
          content: `Generate a professional SOAP note based on the following consultation history:\n\n${JSON.stringify(existingMessages.map(m => ({ role: m.role, text: m.content })))}`
        }
      ];

      try {
        const primaryModel = process.env.AI_MODEL || 'glm-5.2';
        let aiResponse;
        try {
          aiResponse = await ai.chat.completions.create({
            model: primaryModel,
            messages: soapMessages,
            temperature: 0.1,
          });
        } catch {
          const fallbackModel = process.env.AI_FALLBACK_MODEL || 'glm-5.1';
          aiResponse = await ai.chat.completions.create({
            model: fallbackModel,
            messages: soapMessages,
            temperature: 0.1,
          });
        }

        const soapText = aiResponse.choices[0]?.message?.content || '{}';
        // Strip markdown code fences if present
        const cleaned = soapText.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
        const soapNote = JSON.parse(cleaned);

        await reportRef.update({
          'chatData.soapNote': soapNote,
          timestamp: FieldValue.serverTimestamp(),
        });

        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
        return withSecurityHeaders(NextResponse.json({ success: true, sessionId: activeSessionId, soapNote }));

      } catch {
        await addCredits(uid, creditCost, `refund_soap_${activeSessionId}`);
        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
        return withSecurityHeaders(NextResponse.json({ error: 'SOAPGenerationFailed' }, { status: 503 }));
      }
    }

    if (actionFlag === 'PERMANENT_SAVE') {
      if (aborted) {
        await addCredits(uid, creditCost, `refund_save_abort_${activeSessionId}`);
        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
        return withSecurityHeaders(NextResponse.json({ error: 'ClientDisconnected' }, { status: 408 }));
      }

      // Guard: verify the session actually has messages before marking permanent
      const messagesSnap = await adminDb
        .collection('reports')
        .doc(activeSessionId)
        .collection('messages')
        .limit(1)
        .get();
      if (messagesSnap.empty) {
        await addCredits(uid, creditCost, `refund_empty_save_${activeSessionId}`);
        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
        return withSecurityHeaders(NextResponse.json({ error: 'EmptySession', message: 'Session has no messages to save' }, { status: 400 }));
      }

      const saveRefundTxId = `save_${activeSessionId}`;
      try {
        await reportRef.update({
          'chatData.isPermanent': true,
          'chatData.sessionExpiresAt': FieldValue.delete(),
          timestamp: FieldValue.serverTimestamp(),
        });
        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
        return withSecurityHeaders(NextResponse.json({ success: true, sessionId: activeSessionId, isPermanent: true }));
      } catch {
        await addCredits(uid, creditCost, `refund_${saveRefundTxId}`);
        if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
        return withSecurityHeaders(NextResponse.json({ error: 'SaveFailed' }, { status: 500 }));
      }
    }

    if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
    return withSecurityHeaders(NextResponse.json({ error: 'UnknownAction' }, { status: 400 }));

  } catch (error: unknown) {
    if (abortSignal) abortSignal.removeEventListener('abort', onAbort);
    console.error('Chat endpoint error:', error);
    const errorResponse = NextResponse.json({ error: 'InternalError' }, { status: 500 });
    return withSecurityHeaders(errorResponse);
  }
}, 45_000);

// BUG FIX: Export OPTIONS handler separately for proper CORS preflight handling
export async function OPTIONS() {
  return handleCorsPreflight();
}
