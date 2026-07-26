'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CREDIT_COSTS } from '@/types';
import {
  IconStethoscope,
  IconClock,
  IconLock,
  IconFileText,
  IconPlus,
  IconShieldCheck,
} from './chat-icons';

const HOUR_MS = 60 * 60 * 1000;
const SESSION_WINDOW_MS = 24 * HOUR_MS;

function useCountdown(expiresAt: number | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    // Resync on mount (the initial value can be stale if this bar rendered long
    // before the session started), then tick at minute resolution.
    const sync = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(sync);
      clearInterval(id);
    };
  }, [expiresAt]);

  return useMemo(() => {
    if (!expiresAt) return { label: '--:--', ratio: 1, urgent: false };
    const remaining = Math.max(0, expiresAt - now);
    const hours = Math.floor(remaining / HOUR_MS);
    const minutes = Math.floor((remaining % HOUR_MS) / (60 * 1000));
    return {
      label: hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`,
      ratio: Math.min(1, Math.max(0, remaining / SESSION_WINDOW_MS)),
      urgent: remaining <= 2 * HOUR_MS,
    };
  }, [expiresAt, now]);
}

interface ChatHeaderProps {
  sessionExpiresAt: number | null;
  isPermanent: boolean;
  hasSession: boolean;
  messageCount: number;
  credits: number;
  savingPermanent: boolean;
  isExporting: boolean;
  isSending: boolean;
  onSavePermanent: () => void;
  onExportSOAP: () => void;
  onNewSession: () => void;
}

export function ChatHeader({
  sessionExpiresAt,
  isPermanent,
  hasSession,
  messageCount,
  credits,
  savingPermanent,
  isExporting,
  isSending,
  onSavePermanent,
  onExportSOAP,
  onNewSession,
}: ChatHeaderProps) {
  const { label, ratio, urgent } = useCountdown(sessionExpiresAt);

  const canSave = !isPermanent && hasSession && !savingPermanent && credits >= CREDIT_COSTS.PERMANENT_SAVE;
  const canExport = hasSession && messageCount > 0 && !isExporting && credits >= CREDIT_COSTS.EXPORT_SOAP;

  const status = isSending
    ? { text: 'Analysing', tone: 'text-cyan-300', dot: 'bg-cyan-400' }
    : { text: 'Ready', tone: 'text-emerald-300/90', dot: 'bg-emerald-400' };

  return (
    <div className="chat-header relative flex-shrink-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-2xl">
      {/* Session lifetime progress — hairline along the very top edge */}
      {hasSession && !isPermanent && (
        <motion.div
          className={`absolute inset-x-0 top-0 h-[2px] origin-left ${
            urgent ? 'bg-gradient-to-r from-amber-500/70 to-amber-400/40' : 'bg-gradient-to-r from-cyan-400/60 to-violet-400/40'
          }`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: ratio }}
          transition={{ type: 'spring', stiffness: 60, damping: 20 }}
          aria-hidden
        />
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-5">
        {/* Identity */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/15 to-violet-600/15">
            <IconStethoscope size={17} className="text-cyan-300" />
            {isSending && (
              <motion.span
                className="absolute inset-0 rounded-xl border border-cyan-400/40"
                animate={{ scale: [1, 1.22], opacity: [0.7, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
                aria-hidden
              />
            )}
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold tracking-tight text-white/90">
              Clinical Chat
            </h2>
            <div className="mt-0.5 flex items-center gap-1.5">
              <motion.span
                className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                animate={isSending ? { opacity: [0.4, 1, 0.4] } : { opacity: 1 }}
                transition={{ duration: 1.2, repeat: isSending ? Infinity : 0 }}
                aria-hidden
              />
              <span className={`text-[11px] font-medium ${status.tone}`}>{status.text}</span>
              {messageCount > 0 && (
                <span className="text-[11px] tabular-nums text-white/25">
                  · {messageCount} message{messageCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Session state chip */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
              isPermanent
                ? 'border-emerald-500/25 bg-emerald-500/[0.08] text-emerald-300'
                : urgent
                  ? 'border-amber-500/25 bg-amber-500/[0.08] text-amber-300'
                  : 'border-white/[0.07] bg-white/[0.03] text-white/50'
            }`}
            title={
              isPermanent
                ? 'This conversation is stored permanently'
                : hasSession
                  ? 'Time left before this session is auto-cleared'
                  : 'A session starts with your first message'
            }
          >
            {isPermanent ? <IconLock size={12} /> : <IconClock size={12} />}
            <span className="tabular-nums">
              {isPermanent ? 'Saved' : hasSession ? `${label} left` : 'New session'}
            </span>
          </div>

          {!isPermanent && hasSession && (
            <motion.button
              type="button"
              onClick={onSavePermanent}
              disabled={!canSave}
              className="chat-btn-ghost text-emerald-300 hover:border-emerald-400/35 hover:bg-emerald-500/[0.12] disabled:hover:border-white/[0.07] disabled:hover:bg-white/[0.03]"
              whileHover={canSave ? { y: -1 } : undefined}
              whileTap={canSave ? { scale: 0.97 } : undefined}
              title={
                credits < CREDIT_COSTS.PERMANENT_SAVE
                  ? `Needs ${CREDIT_COSTS.PERMANENT_SAVE} credits`
                  : 'Keep this conversation beyond the 24-hour window'
              }
            >
              <IconShieldCheck size={12} />
              <span className="hidden md:inline">
                {savingPermanent ? 'Saving…' : 'Keep'}
              </span>
            </motion.button>
          )}
        </div>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-2">
          <AnimatePresence initial={false}>
            {messageCount > 0 && (
              <motion.button
                key="new"
                type="button"
                onClick={onNewSession}
                disabled={isSending}
                className="chat-btn-ghost"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                whileHover={!isSending ? { y: -1 } : undefined}
                whileTap={!isSending ? { scale: 0.97 } : undefined}
                title="Clear the transcript and start fresh"
              >
                <IconPlus size={12} />
                <span className="hidden md:inline">New</span>
              </motion.button>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            onClick={onExportSOAP}
            disabled={!canExport}
            className="chat-btn-primary group"
            whileHover={canExport ? { y: -1 } : undefined}
            whileTap={canExport ? { scale: 0.97 } : undefined}
            title={
              credits < CREDIT_COSTS.EXPORT_SOAP
                ? `Needs ${CREDIT_COSTS.EXPORT_SOAP} credits`
                : 'Generate a professional SOAP note from this conversation'
            }
          >
            {canExport && <span className="chat-btn-sheen" aria-hidden />}
            {isExporting ? (
              <motion.span
                className="h-3 w-3 rounded-full border-2 border-white/30 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.85, repeat: Infinity, ease: 'linear' }}
                aria-hidden
              />
            ) : (
              <IconFileText size={13} />
            )}
            <span className="relative">
              <span className="hidden sm:inline">Export SOAP</span>
              <span className="sm:hidden">SOAP</span>
            </span>
            <span className="relative rounded bg-black/25 px-1.5 py-px text-[10px] tabular-nums opacity-80">
              {CREDIT_COSTS.EXPORT_SOAP}
            </span>
          </motion.button>
        </div>
      </div>

      {/* Compliance strip — legally required, folded into the header so it costs
          one hairline row instead of a whole stacked card. */}
      <div className="flex items-center gap-2 border-t border-white/[0.05] bg-amber-500/[0.035] px-4 py-1.5 sm:px-5">
        <IconShieldCheck size={11} className="shrink-0 text-amber-400/70" />
        <p className="truncate text-[10.5px] leading-relaxed tracking-wide text-amber-400/60">
          Clinical simulation — educational use only. All output requires licensed verification.
        </p>
      </div>
    </div>
  );
}
