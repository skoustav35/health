'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CREDIT_COSTS } from '@/types';

const HOUR_MS = 60 * 60 * 1000;
const SESSION_WINDOW_MS = 24 * HOUR_MS;

function useCountdown(expiresAt: number | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    // Resync immediately (the mount-time value may be stale if the session
    // started long after this bar rendered), then tick at minute resolution.
    const sync = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(sync);
      clearInterval(id);
    };
  }, [expiresAt]);

  return useMemo(() => {
    if (!expiresAt) return { label: '--:--', ratio: 1, urgent: false, remaining: null as number | null };
    const remaining = Math.max(0, expiresAt - now);
    const hours = Math.floor(remaining / HOUR_MS);
    const minutes = Math.floor((remaining % HOUR_MS) / (60 * 1000));
    return {
      label: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
      ratio: Math.min(1, Math.max(0, remaining / SESSION_WINDOW_MS)),
      urgent: remaining <= 2 * HOUR_MS,
      remaining,
    };
  }, [expiresAt, now]);
}

interface ChatSessionBarProps {
  sessionExpiresAt: number | null;
  isPermanent: boolean;
  hasSession: boolean;
  messageCount: number;
  credits: number;
  savingPermanent: boolean;
  isExporting: boolean;
  onSavePermanent: () => void;
  onExportSOAP: () => void;
  onNewSession: () => void;
}

export function ChatSessionBar({
  sessionExpiresAt,
  isPermanent,
  hasSession,
  messageCount,
  credits,
  savingPermanent,
  isExporting,
  onSavePermanent,
  onExportSOAP,
  onNewSession,
}: ChatSessionBarProps) {
  const { label, ratio, urgent } = useCountdown(sessionExpiresAt);

  const canSave = !isPermanent && hasSession && !savingPermanent && credits >= CREDIT_COSTS.PERMANENT_SAVE;
  const canExport = hasSession && messageCount > 0 && !isExporting && credits >= CREDIT_COSTS.EXPORT_SOAP;

  const accent = isPermanent
    ? { text: 'text-emerald-300', ring: 'border-emerald-500/25 bg-emerald-500/[0.07]', bar: 'bg-emerald-400/70' }
    : urgent
      ? { text: 'text-amber-300', ring: 'border-amber-500/25 bg-amber-500/[0.07]', bar: 'bg-amber-400/70' }
      : { text: 'text-white/70', ring: 'border-white/[0.08] bg-white/[0.03]', bar: 'bg-cyan-400/60' };

  return (
    <motion.div
      className="flex flex-shrink-0 flex-wrap items-center gap-2.5"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05, type: 'spring', stiffness: 280, damping: 26 }}
    >
      {/* Session lifetime pill */}
      <div
        className={`relative flex items-center gap-2.5 overflow-hidden rounded-full border px-3.5 py-2 backdrop-blur-sm ${accent.ring}`}
      >
        {!isPermanent && sessionExpiresAt && (
          <motion.span
            className={`absolute bottom-0 left-0 h-[2px] ${accent.bar}`}
            initial={{ width: 0 }}
            animate={{ width: `${ratio * 100}%` }}
            transition={{ type: 'spring', stiffness: 60, damping: 20 }}
            aria-hidden
          />
        )}

        <motion.span
          className={`flex h-4 w-4 items-center justify-center ${accent.text}`}
          animate={urgent && !isPermanent ? { scale: [1, 1.14, 1] } : { scale: 1 }}
          transition={{ duration: 2, repeat: urgent && !isPermanent ? Infinity : 0, ease: 'easeInOut' }}
          aria-hidden
        >
          {isPermanent ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15.5 14" />
            </svg>
          )}
        </motion.span>

        <span className={`text-xs font-semibold tabular-nums tracking-wide ${accent.text}`}>
          {isPermanent ? 'Saved permanently' : hasSession ? `${label} left` : 'New session'}
        </span>

        {!isPermanent && hasSession && (
          <motion.button
            type="button"
            onClick={onSavePermanent}
            disabled={!canSave}
            title={
              credits < CREDIT_COSTS.PERMANENT_SAVE
                ? 'Not enough credits to save permanently'
                : 'Keep this conversation beyond the 24-hour window'
            }
            className="min-h-0 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 outline-none transition-colors hover:bg-emerald-500/25 focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-40"
            whileHover={canSave ? { scale: 1.04 } : undefined}
            whileTap={canSave ? { scale: 0.96 } : undefined}
          >
            {savingPermanent ? (
              <motion.span animate={{ opacity: [0.45, 1, 0.45] }} transition={{ duration: 1.2, repeat: Infinity }}>
                Saving…
              </motion.span>
            ) : (
              `Keep · ${CREDIT_COSTS.PERMANENT_SAVE} cr`
            )}
          </motion.button>
        )}
      </div>

      {/* Message counter */}
      {messageCount > 0 && (
        <motion.span
          className="hidden rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[11px] font-medium tabular-nums text-white/40 backdrop-blur-sm sm:inline-flex"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 26 }}
        >
          {messageCount} message{messageCount === 1 ? '' : 's'}
        </motion.span>
      )}

      <div className="ml-auto flex items-center gap-2.5">
        {messageCount > 0 && (
          <motion.button
            type="button"
            onClick={onNewSession}
            className="flex min-h-0 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/55 outline-none backdrop-blur-sm transition-colors hover:border-white/20 hover:text-white/90 focus-visible:ring-2 focus-visible:ring-cyan-400/60"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            title="Clear the transcript and start a fresh session"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span className="hidden sm:inline">New chat</span>
          </motion.button>
        )}

        <motion.button
          type="button"
          onClick={onExportSOAP}
          disabled={!canExport}
          className="group relative flex min-h-0 items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-[0_6px_20px_rgba(99,102,241,0.25)] outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-violet-300/70 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          whileHover={canExport ? { scale: 1.03, boxShadow: '0 8px 30px rgba(139,92,246,0.4)' } : undefined}
          whileTap={canExport ? { scale: 0.97 } : undefined}
          title={
            credits < CREDIT_COSTS.EXPORT_SOAP
              ? 'Not enough credits to export a SOAP note'
              : 'Generate a professional SOAP note from this conversation'
          }
        >
          {canExport && (
            <motion.span
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent"
              animate={{ x: ['-200%', '200%'] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'linear', repeatDelay: 1.2 }}
              aria-hidden
            />
          )}
          <span className="relative flex items-center gap-2">
            {isExporting ? (
              <motion.span
                className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                aria-hidden
              />
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" /><line x1="9" y1="15" x2="15" y2="15" /><line x1="9" y1="11" x2="13" y2="11" />
              </svg>
            )}
            <span className="hidden sm:inline">Export SOAP Note</span>
            <span className="sm:hidden">SOAP</span>
            <span className="rounded-md bg-black/20 px-1.5 py-0.5 text-[10px] tabular-nums opacity-80">
              {CREDIT_COSTS.EXPORT_SOAP} cr
            </span>
          </span>
        </motion.button>
      </div>
    </motion.div>
  );
}
