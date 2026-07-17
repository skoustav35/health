'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { useChatStore } from '@/store/chat-store';
import { ChatActionFlag, SOAPNote, CREDIT_COSTS } from '@/types';
import { SOAPModal } from './soap-modal';
import { ChatInputDock } from './chat-input-dock';
import { MarkdownRenderer } from './markdown-renderer';
import {
  chatBubbleUserVariant,
  chatBubbleAIVariant,
  evidenceDrawerVariant,
  sessionCountdownPulse,
  staggerContainer,
} from '@/lib/animations';
import { auth } from '@/lib/firebase';

function formatCountdown(expiresAt: number | null): string {
  if (!expiresAt) return '--:--';
  const remaining = expiresAt - Date.now();
  if (remaining <= 0) return '00:00';
  const hours = Math.floor(remaining / (1000 * 60 * 60));
  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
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

  const [expandedEvidence, setExpandedEvidence] = useState<Set<string>>(new Set());
  const [countdown, setCountdown] = useState('--:--');

  const [soapModalOpen, setSoapModalOpen] = useState(false);
  const [soapNote, setSoapNote] = useState<SOAPNote | null>(null);
  const [soapLoading, setSoapLoading] = useState(false);

  const [savingPermanent, setSavingPermanent] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  useEffect(() => {
    if (!sessionExpiresAt) return;
    const tick = () => setCountdown(formatCountdown(sessionExpiresAt));
    tick();
    const interval = setInterval(tick, 60_000);
    return () => clearInterval(interval);
  }, [sessionExpiresAt]);

  useEffect(() => {
    if (sessionExpiresAt && sessionExpiresAt <= Date.now() && !isPermanent) {
      clearSession();
      setError('Session expired. Your 24-hour window has elapsed and messages have been cleared.');
    }
  }, [sessionExpiresAt, isPermanent, clearSession, setError]);

  const toggleEvidence = useCallback((messageId: string) => {
    setExpandedEvidence((prev) => {
      const next = new Set(prev);
      if (next.has(messageId)) {
        next.delete(messageId);
      } else {
        next.add(messageId);
      }
      return next;
    });
  }, []);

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

  return (
    <div className="relative flex h-full flex-col">
      <motion.div
        className="flex-shrink-0 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] backdrop-blur-xl px-5 py-3 mb-4"
        initial={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className="flex items-center gap-2">
          <span className="text-amber-400 text-sm">⚕️</span>
          <p className="text-xs text-amber-400/80 font-medium tracking-wide">
            Clinical Simulation Workspace: Educational Tool Only. All predictions require licensed clinical verification.
          </p>
        </div>
      </motion.div>

      <motion.div
        className="flex-shrink-0 flex flex-wrap items-center justify-between gap-3 mb-4"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, type: 'spring', stiffness: 280, damping: 26 }}
      >
        <motion.div
          className="flex items-center gap-3 rounded-full border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm px-4 py-2"
          variants={sessionCountdownPulse}
          initial="idle"
          animate={sessionExpiresAt && !isPermanent ? 'active' : 'idle'}
        >
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/40">⏱️</span>
            <span className="text-sm font-mono font-semibold text-white/70">
              {isPermanent ? '∞ Saved' : `${countdown} remaining`}
            </span>
          </div>
          {!isPermanent && activeSessionId && (
            <motion.button
              onClick={handleSavePermanent}
              disabled={savingPermanent || credits < CREDIT_COSTS.PERMANENT_SAVE}
              className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed"
              whileHover={{ scale: 1.05, backgroundColor: 'rgba(16,185,129,0.25)' }}
              whileTap={{ scale: 0.95 }}
            >
              {savingPermanent ? (
                <motion.span
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                >
                  Saving...
                </motion.span>
              ) : (
                `Save Permanently (${CREDIT_COSTS.PERMANENT_SAVE} Credits)`
              )}
            </motion.button>
          )}
        </motion.div>

        <motion.button
          onClick={handleExportSOAP}
          disabled={isExporting || !activeSessionId || messages.length === 0 || credits < CREDIT_COSTS.EXPORT_SOAP}
          className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          whileHover={{ scale: 1.03, boxShadow: '0 0 25px rgba(139,92,246,0.3)' }}
          whileTap={{ scale: 0.97 }}
        >
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            animate={{ x: ['-200%', '200%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          />
          <span className="relative flex items-center gap-2">
            <span>📋</span>
            Export Professional SOAP Note
            <span className="opacity-60">(Cost: {CREDIT_COSTS.EXPORT_SOAP} Credits)</span>
          </span>
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {error && (
          <motion.div
            className="flex-shrink-0 rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-3 text-sm text-red-400 backdrop-blur-sm mb-4"
            initial={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
          >
            <div className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{error}</span>
              <button
                onClick={() => setError(null)}
                className="ml-auto text-red-400/60 hover:text-red-400 transition-colors"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto rounded-3xl border border-white/[0.1] bg-slate-950/80 chat-container-bg shadow-[0_8px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl p-6 mb-4 scroll-smooth transition-all"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.15) transparent' }}
      >
        {messages.length === 0 ? (
          <motion.div
            className="flex flex-col items-center justify-center h-full text-center py-20"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 25 }}
          >
            <motion.div
              className="text-6xl mb-6"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              🧬
            </motion.div>
            <h3 className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent mb-2">
              MediScan AI Clinical Chat
            </h3>
            <p className="text-sm text-white/40 max-w-md">
              Start a clinical simulation session. Ask about symptoms, attach medical imaging, or explore differential diagnoses.
            </p>
          </motion.div>
        ) : (
          <motion.div
            className="space-y-4"
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            {messages.map((msg, idx) => {
              const isStreamingThisMessage = isSending && msg.role === 'assistant' && idx === messages.length - 1;
              return (
              <div key={msg.id}>
                {msg.role === 'user' && (
                  <motion.div
                    className="flex justify-end group/bubble relative"
                    variants={chatBubbleUserVariant}
                    initial="initial"
                    animate="animate"
                    whileHover={{ scale: 1.01 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    layout
                  >
                    <div className="chat-bubble-user">
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mb-3 flex flex-wrap gap-2">
                          {msg.attachments.map((att, i) => (
                            <motion.div
                              key={i}
                              className="relative h-20 w-20 rounded-lg overflow-hidden border border-white/[0.1]"
                              initial={{ opacity: 0, scale: 0.8, filter: 'blur(8px)' }}
                              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                            >
                              {att.thumbnailBase64 ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={att.thumbnailBase64}
                                  alt={att.fileName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-white/[0.05] text-lg">
                                  📎
                                </div>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      )}
                      <p className="text-sm text-white/90 leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      <span className="mt-2 block text-[10px] text-white/25 text-right">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </motion.div>
                )}

                {msg.role === 'assistant' && (
                  <motion.div
                    className="flex justify-start group/bubble relative"
                    variants={chatBubbleAIVariant}
                    initial="initial"
                    animate="animate"
                    whileHover={{ scale: 1.01 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    layout
                  >
                    <div className="chat-bubble-ai">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-[10px]">🤖</span>
                        <span className="text-[10px] font-semibold text-violet-400/60 tracking-wider uppercase">MediScan AI</span>
                      </div>
                      {isStreamingThisMessage ? (
                        <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <MarkdownRenderer content={msg.content} />
                      )}

                      {msg.evidenceChecklist && msg.evidenceChecklist.length > 0 && (
                        <div className="mt-3">
                          <motion.button
                            onClick={() => toggleEvidence(msg.id)}
                            className="flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/[0.08] px-3 py-1.5 text-xs font-semibold text-cyan-400 transition-colors"
                            whileHover={{ scale: 1.03, backgroundColor: 'rgba(34,211,238,0.15)' }}
                            whileTap={{ scale: 0.97 }}
                          >
                            <motion.span
                              animate={{ rotate: expandedEvidence.has(msg.id) ? 90 : 0 }}
                              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            >
                              ▶
                            </motion.span>
                            Review AI Evidence Checklist
                            <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.5 text-[10px]">
                              {msg.evidenceChecklist.length}
                            </span>
                          </motion.button>

                          <AnimatePresence>
                            {expandedEvidence.has(msg.id) && (
                              <motion.div
                                className="evidence-drawer mt-2 overflow-hidden rounded-xl border border-cyan-500/15 bg-cyan-500/[0.04] backdrop-blur-sm"
                                variants={evidenceDrawerVariant}
                                initial="collapsed"
                                animate="expanded"
                                exit="collapsed"
                              >
                                <div className="p-3 space-y-2">
                                  {msg.evidenceChecklist.map((item, idx) => (
                                    <motion.div
                                      key={idx}
                                      className="flex items-start gap-3 rounded-lg bg-white/[0.03] border border-white/[0.05] px-3 py-2"
                                      initial={{ opacity: 0, x: -10 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ delay: idx * 0.04 }}
                                    >
                                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-[10px] text-amber-400 font-bold">
                                        !
                                      </span>
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-white/70">{item.anomaly}</p>
                                        <p className="text-[11px] text-white/40 mt-0.5">{item.marker}</p>
                                      </div>
                                    </motion.div>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}

                      <span className="mt-2 block text-[10px] text-white/25">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </motion.div>
                )}
              </div>
              );
            })}

            <AnimatePresence>
              {isSending && (
                <motion.div
                  className="flex justify-start"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                >
                  <div className="rounded-2xl rounded-tl-md border border-violet-500/20 bg-violet-500/10 px-5 py-3 backdrop-blur-sm">
                    <div className="flex items-center gap-1.5">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          className="h-2 w-2 rounded-full bg-violet-400/60"
                          animate={{ y: [0, -6, 0] }}
                          transition={{
                            duration: 0.8,
                            repeat: Infinity,
                            delay: i * 0.15,
                            ease: 'easeInOut',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <ChatInputDock setError={setError} />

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
