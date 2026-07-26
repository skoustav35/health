'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore } from '@/store/chat-store';
import { useChatUIStore } from '@/store/chat-ui-store';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { ChatActionFlag, CREDIT_COSTS } from '@/types';
import { auth } from '@/lib/firebase';
import { chipHoverVariant, composerVariant } from '@/lib/animations';
import {
  ATTACHMENT_ACCEPT,
  formatBytes,
  readAttachment,
  validateAttachment,
} from '@/lib/chat-attachment';

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

const defaultChips = [
  'What are my symptoms suggesting?',
  'Get a strict second opinion on my latest report',
  'Recommend preventive measures',
  'Explain treatment options',
];

const attachmentChips = [
  'Analyze differential diagnoses',
  'List matching ICD-10 codes',
  'Identify anomalies',
];

const MAX_MESSAGE_LENGTH = 10_000;
const MAX_TEXTAREA_HEIGHT = 168;

export function ChatInputDock({ setError }: { setError: (err: string | null) => void }) {
  const { user } = useAuthStore();
  const { credits } = useCreditStore();
  const {
    activeSessionId,
    messages,
    sessionExpiresAt,
    addMessage,
    loadSession,
    setMessages,
    setActiveSessionId,
    isSending,
    setIsSending,
  } = useChatStore();

  const {
    draft: inputValue,
    setDraft: setInputValue,
    attachment,
    setAttachment,
    pendingPrompt,
    clearPendingPrompt,
    isDragging,
  } = useChatUIStore();

  const [isFocused, setIsFocused] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const chips = attachment ? attachmentChips : defaultChips;
  const trimmed = inputValue.trim();
  const canSend = !isSending && (trimmed.length > 0 || !!attachment);
  const cost = CREDIT_COSTS.STANDARD + (attachment ? 1 : 0);
  const nearLimit = inputValue.length > MAX_MESSAGE_LENGTH * 0.9;

  /* ---------------------------------------------------------------- *
   * Auto-growing textarea
   * ---------------------------------------------------------------- */
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
    el.style.overflowY = el.scrollHeight > MAX_TEXTAREA_HEIGHT ? 'auto' : 'hidden';
  }, [inputValue, interimTranscript]);

  /* ---------------------------------------------------------------- *
   * Attachment intake (picker + clipboard paste; drop is handled by the
   * console shell so the whole workspace is a drop target)
   * ---------------------------------------------------------------- */
  const acceptFile = useCallback(
    async (file: File) => {
      const problem = validateAttachment(file);
      if (problem) {
        setError(problem);
        return;
      }
      try {
        const next = await readAttachment(file);
        setAttachment(next);
        setError(null);
        textareaRef.current?.focus();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not read that file.');
      }
    },
    [setAttachment, setError],
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) void acceptFile(file);
      e.target.value = '';
    },
    [acceptFile],
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const imageItem = Array.from(e.clipboardData.items).find((i) => i.type.startsWith('image/'));
      if (!imageItem) return;
      const file = imageItem.getAsFile();
      if (file) {
        e.preventDefault();
        void acceptFile(file);
      }
    },
    [acceptFile],
  );

  const removeAttachment = useCallback(() => setAttachment(null), [setAttachment]);

  /* ---------------------------------------------------------------- *
   * SEND — AI pipeline. Request shape, streaming read loop and credit
   * gating are intentionally unchanged.
   * ---------------------------------------------------------------- */
  const sendMessage = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? useChatUIStore.getState().draft).trim();
      const currentAttachment = useChatUIStore.getState().attachment;
      if (!text && !currentAttachment) return;
      if (!user) return;

      const actionFlag: ChatActionFlag = 'STANDARD';
      const sendCost = CREDIT_COSTS[actionFlag] + (currentAttachment ? 1 : 0);

      if (credits < sendCost) {
        setError(`Insufficient credits. This action requires ${sendCost} credit(s). Please top up.`);
        return;
      }

      setIsSending(true);
      setError(null);
      setInputValue('');

      const userMessage = {
        id: generateId(),
        role: 'user' as const,
        content: text,
        timestamp: Date.now(),
        attachments: currentAttachment
          ? [{
              fileName: currentAttachment.fileName,
              mimeType: currentAttachment.mimeType,
              thumbnailBase64: currentAttachment.thumbnailBase64,
            }]
          : undefined,
      };

      addMessage(userMessage);
      const sentAttachment = currentAttachment;
      setAttachment(null);

      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) throw new Error('Not authenticated');

        const body: Record<string, unknown> = {
          message: text,
          sessionId: activeSessionId,
          actionFlag,
        };

        if (sentAttachment) {
          body.attachments = [
            {
              base64: sentAttachment.base64,
              mimeType: sentAttachment.mimeType,
              fileName: sentAttachment.fileName,
            },
          ];
        }

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          setMessages(useChatStore.getState().messages.filter(m => m.id !== userMessage.id));
          setInputValue(text);
          setAttachment(sentAttachment);
          if (response.status === 402) {
            setError(data.message || 'Insufficient credits. Please top up to continue.');
          } else {
            setError(data.message || 'Failed to get AI response.');
          }
          return;
        }

        const newSessionId = response.headers.get('x-session-id');
        const assistantMsgId = response.headers.get('x-assistant-id') || generateId();
        const expiresAt = Number(response.headers.get('x-expires-at')) || sessionExpiresAt;

        if (!activeSessionId && newSessionId) {
          setActiveSessionId(newSessionId);
        }
        if (expiresAt && !sessionExpiresAt) {
          loadSession(
            newSessionId || activeSessionId || '',
            [...messages, userMessage],
            expiresAt,
            false,
          );
        }

        const aiMessage = {
          id: assistantMsgId,
          role: 'assistant' as const,
          content: '',
          timestamp: Date.now(),
        };

        addMessage(aiMessage);

        const reader = response.body?.getReader();
        if (!reader) throw new Error('Failed to read stream');
        const decoder = new TextDecoder();
        let currentText = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          currentText += decoder.decode(value, { stream: true });

          useChatStore.setState((state) => ({
            messages: state.messages.map((m) =>
              m.id === assistantMsgId ? { ...m, content: currentText } : m
            ),
          }));
        }
      } catch (err) {
        setMessages(useChatStore.getState().messages.filter(m => m.id !== userMessage.id));
        setInputValue(text);
        setAttachment(sentAttachment);
        setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      } finally {
        setIsSending(false);
      }
    },
    [
      user, credits, activeSessionId, sessionExpiresAt, messages, addMessage, loadSession,
      setActiveSessionId, setError, setMessages, setIsSending, setInputValue, setAttachment,
    ],
  );

  /* ---------------------------------------------------------------- *
   * Prompts requested from the empty state / suggestion chips
   * ---------------------------------------------------------------- */
  useEffect(() => {
    if (!pendingPrompt) return;
    clearPendingPrompt();
    if (isSending) {
      setInputValue(pendingPrompt);
      textareaRef.current?.focus();
      return;
    }
    void sendMessage(pendingPrompt);
  }, [pendingPrompt, clearPendingPrompt, isSending, sendMessage, setInputValue]);

  const handleChipClick = useCallback(
    (chip: string) => {
      if (isSending) return;
      void sendMessage(chip);
    },
    [isSending, sendMessage],
  );

  /* ---------------------------------------------------------------- *
   * Dictation
   * ---------------------------------------------------------------- */
  const toggleRecording = useCallback(() => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      setInterimTranscript('');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech Recognition is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setInterimTranscript(interim);
      if (finalTranscript) {
        const prev = useChatUIStore.getState().draft;
        setInputValue((prev ? `${prev} ` : '') + finalTranscript.trim());
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setError(`Speech recognition error: ${event.error}`);
      setIsRecording(false);
      setInterimTranscript('');
    };

    recognition.onend = () => {
      setIsRecording(false);
      setInterimTranscript('');
    };

    recognition.start();
    setIsRecording(true);
  }, [isRecording, setError, setInputValue]);

  // Stop dictation if the component unmounts mid-recording.
  useEffect(() => () => recognitionRef.current?.stop(), []);

  /* ---------------------------------------------------------------- *
   * Keyboard
   * ---------------------------------------------------------------- */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault();
        void sendMessage();
      }
      if (e.key === 'Escape' && attachment) {
        e.preventDefault();
        removeAttachment();
      }
    },
    [sendMessage, attachment, removeAttachment],
  );

  // Global "/" focus shortcut.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        textareaRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const composerState = isDragging ? 'drag' : isFocused ? 'focus' : 'idle';

  return (
    <div className="flex-shrink-0 space-y-2.5">
      {/* Suggestion chips */}
      <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
        <AnimatePresence initial={false} mode="popLayout">
          {chips.map((chip, idx) => (
            <motion.button
              key={chip}
              type="button"
              onClick={() => handleChipClick(chip)}
              disabled={isSending}
              layout
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.12 } }}
              transition={{ delay: idx * 0.04, type: 'spring', stiffness: 420, damping: 28 }}
              className="min-h-0 flex-shrink-0 rounded-full border border-white/[0.08] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/50 outline-none backdrop-blur-sm transition-colors hover:border-cyan-400/30 hover:bg-cyan-500/[0.08] hover:text-cyan-200/90 focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-35"
              variants={chipHoverVariant}
              whileHover={isSending ? undefined : 'hover'}
              whileTap={isSending ? undefined : 'tap'}
            >
              {chip}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {/* Staged attachment */}
      <AnimatePresence initial={false}>
        {attachment && (
          <motion.div
            className="flex items-center gap-3 overflow-hidden rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.06] px-3 py-2.5 backdrop-blur-sm"
            initial={{ opacity: 0, height: 0, y: 8 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: 8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          >
            <motion.div
              className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-lg border border-white/[0.12]"
              initial={{ scale: 0.8, filter: 'blur(6px)' }}
              animate={{ scale: 1, filter: 'blur(0px)' }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={attachment.thumbnailBase64} alt={attachment.fileName} className="h-full w-full object-cover" />
            </motion.div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-white/75">{attachment.fileName}</p>
              <p className="mt-0.5 text-[10px] text-cyan-300/60">
                {formatBytes(attachment.sizeBytes)} · vision analysis adds 1 credit
              </p>
            </div>
            <motion.button
              type="button"
              onClick={removeAttachment}
              aria-label="Remove attachment"
              className="flex h-7 w-7 min-h-0 min-w-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.05] text-white/45 outline-none focus-visible:ring-2 focus-visible:ring-red-400/60"
              whileHover={{ scale: 1.12, backgroundColor: 'rgba(239,68,68,0.2)', color: 'rgb(248,113,113)' }}
              whileTap={{ scale: 0.9 }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <motion.div
        className="relative flex items-end gap-2 rounded-3xl border bg-white/[0.04] p-2 backdrop-blur-2xl"
        variants={composerVariant}
        initial="idle"
        animate={composerState}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ATTACHMENT_ACCEPT}
          className="hidden"
          onChange={handleFileSelect}
          tabIndex={-1}
        />

        <motion.button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center self-end rounded-xl border border-white/[0.08] bg-white/[0.05] text-white/40 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400/60"
          whileHover={{ scale: 1.08, backgroundColor: 'rgba(34,211,238,0.15)', color: 'rgba(34,211,238,0.95)' }}
          whileTap={{ scale: 0.92 }}
          aria-label="Attach an image"
          title="Attach an image (or paste from clipboard)"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
          </svg>
        </motion.button>

        <motion.button
          type="button"
          onClick={toggleRecording}
          className={`relative flex h-10 w-10 flex-shrink-0 items-center justify-center self-end rounded-xl border outline-none transition-colors focus-visible:ring-2 focus-visible:ring-violet-400/60 ${
            isRecording
              ? 'border-red-500/50 bg-red-500/20 text-red-300'
              : 'border-white/[0.08] bg-white/[0.05] text-white/40 hover:border-violet-500/30 hover:bg-violet-500/15 hover:text-violet-300'
          }`}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          aria-label={isRecording ? 'Stop dictation' : 'Dictate your message'}
          aria-pressed={isRecording}
          title={isRecording ? 'Stop dictation' : 'Dictate your message'}
        >
          {isRecording && (
            <motion.span
              className="absolute inset-0 rounded-xl border border-red-400/60"
              animate={{ scale: [1, 1.28], opacity: [0.7, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
              aria-hidden
            />
          )}
          <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
        </motion.button>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={
              attachment
                ? 'Add context for this image (optional)…'
                : 'Describe symptoms, ask a clinical question, or paste an image…'
            }
            disabled={isSending}
            aria-label="Message MediScan AI"
            className="max-h-[168px] w-full resize-none bg-transparent px-2 py-2.5 text-sm leading-relaxed text-white placeholder-white/25 outline-none disabled:opacity-50"
          />

          <AnimatePresence>
            {isRecording && interimTranscript && (
              <motion.p
                className="truncate px-2 pb-1 text-[11px] italic text-red-300/70"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                {interimTranscript}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {nearLimit && (
            <motion.span
              className={`self-end pb-3 text-[10px] tabular-nums ${
                inputValue.length >= MAX_MESSAGE_LENGTH ? 'text-red-400' : 'text-amber-400/70'
              }`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              {inputValue.length.toLocaleString()}/{MAX_MESSAGE_LENGTH.toLocaleString()}
            </motion.span>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={() => sendMessage()}
          disabled={!canSend}
          className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center self-end overflow-hidden rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 text-white shadow-[0_4px_16px_rgba(99,102,241,0.3)] outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-cyan-300/70 disabled:cursor-not-allowed disabled:opacity-30 disabled:shadow-none"
          whileHover={canSend ? { scale: 1.08, boxShadow: '0 6px 24px rgba(139,92,246,0.45)' } : undefined}
          whileTap={canSend ? { scale: 0.9 } : undefined}
          aria-label={isSending ? 'Sending message' : 'Send message'}
          title={canSend ? `Send · ${cost} credit${cost === 1 ? '' : 's'}` : 'Send message'}
        >
          <AnimatePresence mode="wait" initial={false}>
            {isSending ? (
              <motion.span
                key="spin"
                className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.85, repeat: Infinity, ease: 'linear' }}
                exit={{ opacity: 0, scale: 0.6 }}
              />
            ) : (
              <motion.svg
                key="send"
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ opacity: 0, scale: 0.6, rotate: -30 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: 'spring', stiffness: 500, damping: 26 }}
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </motion.svg>
            )}
          </AnimatePresence>
        </motion.button>
      </motion.div>

      {/* Footer hints */}
      <div className="flex items-center justify-between gap-3 px-1.5 text-[10px] text-white/25">
        <span className="hidden sm:inline">
          <kbd className="kbd-hint">Enter</kbd> send · <kbd className="kbd-hint">Shift</kbd>+
          <kbd className="kbd-hint">Enter</kbd> newline · <kbd className="kbd-hint">/</kbd> focus
        </span>
        <motion.span
          className="ml-auto tabular-nums"
          animate={credits < cost ? { color: 'rgb(248,113,113)' } : { color: 'rgba(255,255,255,0.25)' }}
        >
          {credits < cost ? 'Not enough credits' : `${cost} credit${cost === 1 ? '' : 's'} per message`}
        </motion.span>
      </div>
    </div>
  );
}
