'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { useChatStore } from '@/store/chat-store';
import { useChatUIStore } from '@/store/chat-ui-store';
import { ChatActionFlag, SOAPNote, CREDIT_COSTS } from '@/types';
import { SOAPModal } from './soap-modal';
import { ChatInputDock } from './chat-input-dock';
import { ChatMessageRow } from './chat-message-row';
import { ChatHeader } from './chat-header';
import { ChatEmptyState } from './chat-empty-state';
import { TypingIndicator } from './typing-indicator';
import { ImageLightbox } from './image-lightbox';
import { useStickToBottom } from '@/hooks/use-stick-to-bottom';
import { jumpPillVariant, dayPillVariant } from '@/lib/animations';
import { IconAlert, IconClose, IconArrowDown, IconImage } from './chat-icons';
import { readAttachment, validateAttachment } from '@/lib/chat-attachment';
import { auth } from '@/lib/firebase';
import { ClinicalResearchLauncher } from '@/components/clinical-research-launcher';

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
  const focusMode = useChatUIStore((s) => s.focusMode);
  const setFocusMode = useChatUIStore((s) => s.setFocusMode);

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

  /* ------------------------------------------------------------------ *
   * Presentation: measured composer height, scroll progress, day rail
   * ------------------------------------------------------------------ */
  const composerWrapRef = useRef<HTMLDivElement>(null);
  const [composerH, setComposerH] = useState(84);

  // The composer floats over the transcript, so the reading column's bottom
  // padding has to track its real height (it grows with the textarea, the
  // staged attachment card and the suggestion chips).
  //
  // `contentRect` reports the *content box*, which excludes the wrapper's own
  // `pb-3`/`sm:pb-4`. Using it left the last message sitting 12–16px under the
  // composer. `offsetHeight` is the border box, which is what actually overlaps
  // the transcript.
  useEffect(() => {
    const el = composerWrapRef.current;
    if (!el) return;

    const read = () => {
      const h = Math.round(el.offsetHeight);
      if (h > 0) setComposerH((prev) => (Math.abs(prev - h) > 1 ? h : prev));
    };

    read();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Scroll progress hairline pinned to the transcript's top edge.
  const { scrollYProgress } = useScroll({ container: scrollRef });
  const progressX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, mass: 0.4 });
  const [overflows, setOverflows] = useState(false);

  // Sticky day pill: shows the topmost visible day while actively scrolling.
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const [scrolling, setScrolling] = useState(false);
  const scrollIdle = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onTranscriptScroll = useCallback(() => {
    handleScroll();

    const el = scrollRef.current;
    if (!el) return;

    setOverflows(el.scrollHeight - el.clientHeight > 24);

    // Topmost row still in view decides the pill's label.
    const markers = el.querySelectorAll<HTMLElement>('[data-day-label]');
    const top = el.getBoundingClientRect().top;
    let current: string | null = null;
    for (const marker of markers) {
      if (marker.getBoundingClientRect().top - top <= 12) {
        current = marker.dataset.dayLabel ?? null;
      } else break;
    }
    setActiveDay(current);

    setScrolling(true);
    if (scrollIdle.current) clearTimeout(scrollIdle.current);
    scrollIdle.current = setTimeout(() => setScrolling(false), 900);
  }, [handleScroll, scrollRef]);

  useEffect(() => () => {
    if (scrollIdle.current) clearTimeout(scrollIdle.current);
  }, []);

  // Recheck overflow when the transcript content changes.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    setOverflows(el.scrollHeight - el.clientHeight > 24);
  }, [messages.length, streamTick, scrollRef]);

  const openAttachmentPicker = useCallback(() => {
    window.dispatchEvent(new Event('mediscan:open-attachment'));
  }, []);

  const toggleFocusMode = useCallback(() => setFocusMode(!focusMode), [focusMode, setFocusMode]);

  const showDayPill = overflows && scrolling && !!activeDay && messages.length > 0;

  return (
    /**
     * No measured height, by design.
     *
     * The dashboard shell is a fixed-height flex column on this route, so
     * `flex-1 min-h-0` resolves to exactly the space left over after the
     * header and nav — a value the browser recalculates on every reflow,
     * including mid-way through the chrome collapse animation. The previous
     * one-shot `getBoundingClientRect()` measurement was what left the console
     * cropped whenever it ran before that animation settled.
     */
    <div
      style={{ '--composer-h': `${composerH}px` } as React.CSSProperties}
      className="relative flex min-h-0 flex-1 flex-col gap-2"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <ChatHeader
        sessionExpiresAt={sessionExpiresAt}
        isPermanent={isPermanent}
        hasSession={!!activeSessionId}
        messageCount={messages.length}
        credits={credits}
        savingPermanent={savingPermanent}
        isExporting={isExporting}
        isSending={isSending}
        onSavePermanent={handleSavePermanent}
        onExportSOAP={handleExportSOAP}
        onNewSession={handleNewSession}
        focusMode={focusMode}
        onToggleFocusMode={toggleFocusMode}
        immersive={focusMode}
        user={user}
      />
      <div className="hidden sm:flex justify-end px-1">
        <ClinicalResearchLauncher compact />
      </div>

      {/* Transcript — the dominant surface; the composer floats inside it */}
      <div className="chat-surface relative min-h-0 flex-1 overflow-hidden rounded-[28px]">
        <div
          ref={scrollRef}
          onScroll={onTranscriptScroll}
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label="Clinical chat transcript"
          className="chat-scroll h-full overflow-y-auto overscroll-contain"
        >
          <div ref={contentRef} className="flex min-h-full flex-col">
            {/* Centered reading column — comfortable line length over a
                full-width scroll surface. */}
            <div
              className="mx-auto flex w-full max-w-[46rem] flex-1 flex-col px-3 pt-4 sm:px-6 sm:pt-6"
              style={{ paddingBottom: 'calc(var(--composer-h) + 28px)' }}
            >
              {messages.length === 0 ? (
                <ChatEmptyState onAttach={openAttachmentPicker} />
              ) : (
                <>
                  <AnimatePresence initial={false} mode="popLayout">
                    {rows.map(({ msg, grouped, divider, label }) => (
                      <div key={msg.id} data-day-label={label}>
                        {divider && (
                          <motion.div
                            className="my-6 flex items-center gap-3 first:mt-0"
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
                      <div className="mt-6">
                        <TypingIndicator
                          hasAttachment={!!lastMessage?.attachments?.length}
                        />
                      </div>
                    )}
                  </AnimatePresence>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Scroll progress hairline — top edge of the transcript */}
        {overflows && (
          <motion.div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] origin-left bg-gradient-to-r from-cyan-400/70 via-cyan-400/50 to-violet-400/70"
            style={{ scaleX: progressX }}
            aria-hidden
          />
        )}

        {/* Sticky day pill */}
        <AnimatePresence>
          {showDayPill && (
            <motion.div
              className="chat-day-pill pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2"
              variants={dayPillVariant}
              initial="initial"
              animate="animate"
              exit="exit"
              aria-hidden
            >
              {activeDay}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Fade masks */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-12 bg-gradient-to-b from-slate-950 via-slate-950/60 to-transparent" />
        <div
          className="pointer-events-none absolute inset-x-0 z-10 h-14 bg-gradient-to-t from-slate-950/95 to-transparent"
          style={{ bottom: 'var(--composer-h)' }}
        />

        {/* Jump to latest — parked above the floating composer */}
        <AnimatePresence>
          {!isPinned && messages.length > 0 && (
            <motion.button
              type="button"
              onClick={() => scrollToBottom()}
              className="absolute left-1/2 z-30 flex min-h-0 -translate-x-1/2 items-center gap-2 rounded-full border border-cyan-400/30 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-cyan-200 shadow-[0_8px_28px_rgba(0,0,0,0.5)] outline-none backdrop-blur-xl focus-visible:ring-2 focus-visible:ring-cyan-400/70"
              style={{ bottom: 'calc(var(--composer-h) + 16px)' }}
              variants={jumpPillVariant}
              initial="initial"
              animate="animate"
              exit="exit"
              whileHover={{ y: -2, borderColor: 'rgba(34,211,238,0.6)' }}
              whileTap={{ scale: 0.95 }}
            >
              <motion.span
                animate={{ y: [0, 2, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <IconArrowDown size={13} strokeWidth={2.3} />
              </motion.span>
              {unreadCount > 0 ? `${unreadCount} new message${unreadCount === 1 ? '' : 's'}` : 'Jump to latest'}
            </motion.button>
          )}
        </AnimatePresence>

        {/* Error toast — floats so appearing/dismissing never reflows the transcript */}
        <AnimatePresence>
          {error && (
            <motion.div
              className="absolute inset-x-3 z-40 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-950/90 px-3.5 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:inset-x-5"
              style={{ bottom: 'calc(var(--composer-h) + 12px)' }}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              role="alert"
            >
              <IconAlert size={15} className="mt-px shrink-0 text-red-400" />
              <span className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-red-200/90">
                {error}
              </span>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
                className="-mr-0.5 flex h-6 w-6 min-h-0 min-w-0 shrink-0 items-center justify-center rounded-md text-red-300/50 outline-none transition-colors hover:bg-red-500/20 hover:text-red-200 focus-visible:ring-2 focus-visible:ring-red-400/60"
              >
                <IconClose size={12} strokeWidth={2.4} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Drop overlay */}
        <AnimatePresence>
          {isDragging && (
            <motion.div
              className="pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-cyan-400/50 bg-slate-950/75 backdrop-blur-md"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.16 }}
            >
              <motion.div
                className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300"
                animate={{ y: [0, -8, 0], scale: [1, 1.06, 1] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <IconImage size={28} />
              </motion.div>
              <p className="mt-4 text-sm font-bold text-cyan-200">Drop image to attach</p>
              <p className="mt-1 text-xs text-white/40">JPEG, PNG or WebP · up to 10 MB</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating composer — sits over the transcript inside the same
            rounded container, which is what buys the extra chat height. */}
        <div ref={composerWrapRef} className="absolute inset-x-0 bottom-0 z-30 px-2 pb-2 sm:px-5 sm:pb-4">
          <ChatInputDock setError={setError} />
        </div>
      </div>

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
