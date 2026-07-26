'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { useChatStore } from '@/store/chat-store';
import { useChatUIStore } from '@/store/chat-ui-store';
import { ChatActionFlag, SOAPNote, CREDIT_COSTS } from '@/types';
import { SOAPModal } from './soap-modal';
import { ChatInputDock } from './chat-input-dock';
import { ChatMessageRow } from './chat-message-row';
import { ChatSessionBar } from './chat-session-bar';
import { ChatEmptyState } from './chat-empty-state';
import { TypingIndicator } from './typing-indicator';
import { ImageLightbox } from './image-lightbox';
import { useStickToBottom } from '@/hooks/use-stick-to-bottom';
import { useFillViewport } from '@/hooks/use-fill-viewport';
import { jumpPillVariant } from '@/lib/animations';
import { readAttachment, validateAttachment } from '@/lib/chat-attachment';
import { auth } from '@/lib/firebase';

const GROUPING_WINDOW_MS = 3 * 60 * 1000;

function dayLabel(ts: number): string {
  const date = new Date(ts);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function ChatConsole() {
  const { user } = useAuthStore();
  const { credits } = useCreditStore();

  const {
    activeSessionId,
    messages,
    sessionExpiresAt,
    isExporting,
    isPermanent,
    error,
    isSending,
    clearSession,
    setExporting,
    setPermanent,
    setError,
  } = useChatStore();

  const { setAttachment, isDragging, setDragging, resetComposer, requestPrompt } = useChatUIStore();

  const [soapModalOpen, setSoapModalOpen] = useState(false);
  const [soapNote, setSoapNote] = useState<SOAPNote | null>(null);
  const [soapLoading, setSoapLoading] = useState(false);
  const [savingPermanent, setSavingPermanent] = useState(false);
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(null);

  const dragDepth = useRef(0);
  const lastMessage = messages[messages.length - 1];

  // Track the streamed tail so scroll anchoring follows token-by-token growth.
  const streamTick = lastMessage?.role === 'assistant' ? lastMessage.content.length : 0;
  const { scrollRef, contentRef, isPinned, unreadCount, scrollToBottom, handleScroll } =
    useStickToBottom<HTMLDivElement>({ messageCount: messages.length, contentKey: streamTick });

  // Fit the workspace to the space actually left below the dashboard chrome.
  const { ref: shellRef, height: shellHeight } = useFillViewport<HTMLDivElement>({ minHeight: 520 });

  /* ------------------------------------------------------------------ *
   * Session expiry watchdog (unchanged behaviour)
   * ------------------------------------------------------------------ */
  useEffect(() => {
    if (sessionExpiresAt && sessionExpiresAt <= Date.now() && !isPermanent) {
      clearSession();
      setError('Session expired. Your 24-hour window has elapsed and messages have been cleared.');
    }
  }, [sessionExpiresAt, isPermanent, clearSession, setError]);

  /* ------------------------------------------------------------------ *
   * Workspace-wide drag & drop
   * ------------------------------------------------------------------ */
  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types || []).includes('Files');

  const onDragEnter = useCallback((e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  }, [setDragging]);

  const onDragOver = useCallback((e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  }, [setDragging]);

  const onDrop = useCallback(async (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const problem = validateAttachment(file);
    if (problem) {
      setError(problem);
      return;
    }
    try {
      setAttachment(await readAttachment(file));
      setError(null);
    } catch {
      setError('Could not read that file. Please try again.');
    }
  }, [setAttachment, setDragging, setError]);

  /* ------------------------------------------------------------------ *
   * SOAP export — request payload unchanged
   * ------------------------------------------------------------------ */
  const handleExportSOAP = useCallback(async () => {
    if (!user || !activeSessionId) return;
    if (credits < CREDIT_COSTS.EXPORT_SOAP) {
      setError(`Insufficient credits. Exporting a SOAP note costs ${CREDIT_COSTS.EXPORT_SOAP} credits.`);
      return;
    }

    setSoapLoading(true);
    setSoapModalOpen(true);
    setExporting(true);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: activeSessionId,
          actionFlag: 'EXPORT_SOAP' as ChatActionFlag,
          message: '',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to generate SOAP note.');
        setSoapModalOpen(false);
        return;
      }

      setSoapNote(data.soapNote || data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setSoapModalOpen(false);
    } finally {
      setSoapLoading(false);
      setExporting(false);
    }
  }, [user, activeSessionId, credits, setExporting, setError]);

  /* ------------------------------------------------------------------ *
   * Permanent save — request payload unchanged
   * ------------------------------------------------------------------ */
  const handleSavePermanent = useCallback(async () => {
    if (!user || !activeSessionId) return;
    if (credits < CREDIT_COSTS.PERMANENT_SAVE) {
      setError(`Insufficient credits. Permanent save costs ${CREDIT_COSTS.PERMANENT_SAVE} credits.`);
      return;
    }

    setSavingPermanent(true);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: activeSessionId,
          actionFlag: 'PERMANENT_SAVE' as ChatActionFlag,
          message: '',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to save session permanently.');
        return;
      }

      setPermanent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setSavingPermanent(false);
    }
  }, [user, activeSessionId, credits, setPermanent, setError]);

  const handleNewSession = useCallback(() => {
    if (isSending) return;
    clearSession();
    resetComposer();
  }, [isSending, clearSession, resetComposer]);

  /* ------------------------------------------------------------------ *
   * Derived render model — grouping + day dividers
   * ------------------------------------------------------------------ */
  const rows = useMemo(
    () =>
      messages.map((msg, idx) => {
        const prev = messages[idx - 1];
        const grouped =
          !!prev &&
          prev.role === msg.role &&
          msg.timestamp - prev.timestamp < GROUPING_WINDOW_MS &&
          !(msg.attachments && msg.attachments.length);
        const divider = !prev || dayLabel(prev.timestamp) !== dayLabel(msg.timestamp);
        return { msg, grouped, divider, label: dayLabel(msg.timestamp) };
      }),
    [messages],
  );

  const streamingId =
    isSending && lastMessage?.role === 'assistant' ? lastMessage.id : null;
  const awaitingFirstToken = isSending && lastMessage?.role === 'user';
  const lastUserMessage = useMemo(
    () => [...messages].reverse().find((m) => m.role === 'user'),
    [messages],
  );

  return (
    <div
      ref={shellRef}
      style={shellHeight ? { height: shellHeight } : undefined}
      className="relative flex min-h-[520px] flex-col gap-3"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Compliance banner */}
      <motion.div
        className="flex flex-shrink-0 items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-2.5 backdrop-blur-xl"
        initial={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        role="note"
      >
        <span className="text-sm text-amber-400" aria-hidden>⚕️</span>
        <p className="text-[11px] font-medium leading-relaxed tracking-wide text-amber-400/80">
          Clinical Simulation Workspace — educational tool only. All output requires licensed
          clinical verification.
        </p>
      </motion.div>

      <ChatSessionBar
        sessionExpiresAt={sessionExpiresAt}
        isPermanent={isPermanent}
        hasSession={!!activeSessionId}
        messageCount={messages.length}
        credits={credits}
        savingPermanent={savingPermanent}
        isExporting={isExporting}
        onSavePermanent={handleSavePermanent}
        onExportSOAP={handleExportSOAP}
        onNewSession={handleNewSession}
      />

      {/* Errors */}
      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            className="flex flex-shrink-0 items-start gap-2.5 overflow-hidden rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-sm text-red-300 backdrop-blur-sm"
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            role="alert"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span className="min-w-0 flex-1 text-[13px] leading-relaxed">{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="-mr-1 flex h-6 w-6 min-h-0 min-w-0 shrink-0 items-center justify-center rounded-md text-red-400/60 outline-none transition-colors hover:bg-red-500/15 hover:text-red-300 focus-visible:ring-2 focus-visible:ring-red-400/60"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transcript */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label="Clinical chat transcript"
          className="chat-scroll chat-container-bg h-full overflow-y-auto overscroll-contain rounded-3xl border border-white/[0.1] bg-slate-950/80 p-4 shadow-[0_8px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl sm:p-6"
        >
          <div ref={contentRef} className="flex min-h-full flex-col">
          {messages.length === 0 ? (
            <ChatEmptyState />
          ) : (
            <div className="mx-auto w-full max-w-3xl">
              <AnimatePresence initial={false} mode="popLayout">
                {rows.map(({ msg, grouped, divider, label }) => (
                  <div key={msg.id}>
                    {divider && (
                      <motion.div
                        className="my-5 flex items-center gap-3 first:mt-0"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      >
                        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10" />
                        <span className="rounded-full border border-white/[0.06] bg-white/[0.03] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/30">
                          {label}
                        </span>
                        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10" />
                      </motion.div>
                    )}
                    <ChatMessageRow
                      message={msg}
                      isStreaming={msg.id === streamingId}
                      isGrouped={grouped && !divider}
                      onPreviewImage={(src, alt) => setPreview({ src, alt })}
                      onRetry={
                        msg.id === lastUserMessage?.id && !isSending
                          ? () => requestPrompt(msg.content)
                          : undefined
                      }
                    />
                  </div>
                ))}
              </AnimatePresence>

              <AnimatePresence>
                {awaitingFirstToken && (
                  <div className="mt-4">
                    <TypingIndicator
                      hasAttachment={!!lastMessage?.attachments?.length}
                    />
                  </div>
                )}
              </AnimatePresence>

              <div className="h-2" />
            </div>
          )}
          </div>
        </div>

        {/* Top fade mask */}
        <div className="pointer-events-none absolute inset-x-3 top-0 h-8 rounded-t-3xl bg-gradient-to-b from-slate-950/90 to-transparent" />

        {/* Jump to latest */}
        <AnimatePresence>
          {!isPinned && messages.length > 0 && (
            <motion.button
              type="button"
              onClick={() => scrollToBottom()}
              className="absolute bottom-4 left-1/2 z-20 flex min-h-0 -translate-x-1/2 items-center gap-2 rounded-full border border-cyan-400/30 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-cyan-200 shadow-[0_8px_28px_rgba(0,0,0,0.5)] outline-none backdrop-blur-xl focus-visible:ring-2 focus-visible:ring-cyan-400/70"
              variants={jumpPillVariant}
              initial="initial"
              animate="animate"
              exit="exit"
              whileHover={{ y: -2, borderColor: 'rgba(34,211,238,0.6)' }}
              whileTap={{ scale: 0.95 }}
            >
              <motion.svg
                xmlns="http://www.w3.org/2000/svg"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                animate={{ y: [0, 2, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <line x1="12" y1="5" x2="12" y2="19" /><polyline points="19 12 12 19 5 12" />
              </motion.svg>
              {unreadCount > 0 ? `${unreadCount} new message${unreadCount === 1 ? '' : 's'}` : 'Jump to latest'}
            </motion.button>
          )}
        </AnimatePresence>

        {/* Drop overlay */}
        <AnimatePresence>
          {isDragging && (
            <motion.div
              className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-cyan-400/50 bg-slate-950/70 backdrop-blur-md"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.16 }}
            >
              <motion.div
                className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-3xl"
                animate={{ y: [0, -8, 0], scale: [1, 1.06, 1] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                🖼️
              </motion.div>
              <p className="mt-4 text-sm font-bold text-cyan-200">Drop image to attach</p>
              <p className="mt-1 text-xs text-white/40">JPEG, PNG or WebP · up to 10 MB</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ChatInputDock setError={setError} />

      <ImageLightbox
        src={preview?.src ?? null}
        alt={preview?.alt ?? 'Attachment'}
        onClose={() => setPreview(null)}
      />

      <SOAPModal
        isOpen={soapModalOpen}
        soapNote={soapNote}
        isLoading={soapLoading}
        onClose={() => {
          setSoapModalOpen(false);
          setSoapNote(null);
        }}
      />
    </div>
  );
}
