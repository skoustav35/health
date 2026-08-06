'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CREDIT_COSTS } from '@/types';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  IconStethoscope,
  IconClock,
  IconLock,
  IconFileText,
  IconPlus,
  IconShieldCheck,
  IconExpand,
  IconCollapse,
  IconMore,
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
  /** Presentation-only immersive toggle owned by chat-ui-store. */
  focusMode: boolean;
  onToggleFocusMode: () => void;
  /** When true, the dashboard chrome is collapsed — render a compact
   *  credits + profile capsule so the user never loses access. */
  immersive?: boolean;
  /** Firebase user — needed for the compact capsule initials + email. */
  user?: FirebaseUser | null;
}

const COMPLIANCE_TEXT =
  'Clinical simulation — educational use only. All output requires licensed verification.';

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
  focusMode,
  onToggleFocusMode,
  immersive = false,
  user = null,
}: ChatHeaderProps) {
  const { label, ratio, urgent } = useCountdown(sessionExpiresAt);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const overflowRef = useRef<HTMLDivElement>(null);

  const canSave = !isPermanent && hasSession && !savingPermanent && credits >= CREDIT_COSTS.PERMANENT_SAVE;
  const canExport = hasSession && messageCount > 0 && !isExporting && credits >= CREDIT_COSTS.EXPORT_SOAP;

  const status = isSending
    ? { text: 'Analysing', tone: 'text-cyan-300', dot: 'bg-cyan-400' }
    : { text: 'Ready', tone: 'text-emerald-300/90', dot: 'bg-emerald-400' };

  // Dismiss the mobile overflow popover on outside click / Esc.
  useEffect(() => {
    if (!overflowOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!overflowRef.current?.contains(e.target as Node)) setOverflowOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverflowOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [overflowOpen]);

  const saveTitle =
    credits < CREDIT_COSTS.PERMANENT_SAVE
      ? `Needs ${CREDIT_COSTS.PERMANENT_SAVE} credits`
      : 'Keep this conversation beyond the 24-hour window';

  const exportTitle =
    credits < CREDIT_COSTS.EXPORT_SOAP
      ? `Needs ${CREDIT_COSTS.EXPORT_SOAP} credits`
      : 'Generate a professional SOAP note from this conversation';

  return (
    <div className="chat-header relative z-30 flex-shrink-0 overflow-visible rounded-2xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-2xl">
      {/* Session lifetime progress — hairline along the very top edge */}
      {hasSession && !isPermanent && (
        <motion.div
          className={`absolute inset-x-0 top-0 h-[2px] origin-left rounded-t-2xl ${
            urgent ? 'bg-gradient-to-r from-amber-500/70 to-amber-400/40' : 'bg-gradient-to-r from-cyan-400/60 to-violet-400/40'
          }`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: ratio }}
          transition={{ type: 'spring', stiffness: 60, damping: 20 }}
          aria-hidden
        />
      )}

      <div className="flex min-h-[40px] items-center gap-1.5 px-2 py-1 sm:min-h-[44px] sm:gap-3 sm:px-3.5 sm:py-1.5">
        {/* Identity + live status — hidden in immersive to reclaim space */}
        {!immersive && (
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-gradient-to-br from-cyan-500/15 to-violet-600/15">
              <IconStethoscope size={14} className="text-cyan-300" />
              {isSending && (
                <motion.span
                  className="absolute inset-0 rounded-lg border border-cyan-400/40"
                  animate={{ scale: [1, 1.22], opacity: [0.7, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
                  aria-hidden
                />
              )}
            </div>

            <div className="flex min-w-0 items-center gap-2">
              <h2 className="hidden truncate text-[13px] font-semibold tracking-tight text-white/90 sm:block">
                Clinical Chat
              </h2>
              <span className="hidden h-3 w-px bg-white/[0.08] sm:block" aria-hidden />
              <span className="flex shrink-0 items-center gap-1.5">
                <motion.span
                  className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                  animate={isSending ? { opacity: [0.4, 1, 0.4] } : { opacity: 1 }}
                  transition={{ duration: 1.2, repeat: isSending ? Infinity : 0 }}
                  aria-hidden
                />
                <span className={`text-[11px] font-medium ${status.tone}`}>{status.text}</span>
              </span>
              {messageCount > 0 && (
                <span className="hidden shrink-0 text-[11px] tabular-nums text-white/25 lg:inline">
                  · {messageCount} message{messageCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
          </div>
        )}

        {/* In immersive mode, status indicator at the leading edge */}
        {immersive && (
          <span className="flex shrink-0 items-center gap-1.5">
            <motion.span
              className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
              animate={isSending ? { opacity: [0.4, 1, 0.4] } : { opacity: 1 }}
              transition={{ duration: 1.2, repeat: isSending ? Infinity : 0 }}
              aria-hidden
            />
            <span className={`text-[11px] font-medium ${status.tone}`}>{status.text}</span>
          </span>
        )}

        {/* Session state chip */}
        <div
          className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${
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
          {isPermanent ? <IconLock size={11} /> : <IconClock size={11} />}
          <span className="tabular-nums">
            {isPermanent ? 'Saved' : hasSession ? `${label} left` : 'New session'}
          </span>
        </div>

        {/* Compliance chip — hidden in immersive mode for space; always safe to hide */}
        {!immersive && (
          <div className="chat-compliance-chip group/comp" tabIndex={0} aria-label={COMPLIANCE_TEXT}>
            <IconShieldCheck size={11} className="shrink-0" />
            <span className="hidden xl:inline">Educational use only</span>
            <span className="chat-compliance-tip" role="tooltip">
              {COMPLIANCE_TEXT}
            </span>
          </div>
        )}

        {/* Compact credits + profile capsule — visible only in immersive mode
            so the user never loses access to their identity or balance while the
            dashboard chrome is collapsed. */}
        {immersive && credits != null && user && (
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {/* Credits chip */}
            <div className="flex items-center gap-1.5 rounded-lg border border-cyan-500/20 bg-cyan-500/[0.07] px-2 py-1">
              <span className="text-[10px]">✦</span>
              <span className="text-[11px] font-bold tabular-nums text-cyan-300">{credits}</span>
            </div>
            {/* Profile avatar */}
            <motion.div
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-600 text-[10px] font-bold shadow-[0_0_8px_rgba(139,92,246,0.2)]"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              title={user.displayName || user.email || 'User'}
            >
              {user.displayName
                ? user.displayName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
                : user.email?.[0]?.toUpperCase() || '?'}
            </motion.div>
          </div>
        )}

        {/* Actions — no ml-auto in immersive mode (compact capsule owns it) */}
        <div className={`${immersive ? '' : 'ml-auto '}flex shrink-0 items-center gap-1.5`}>
          {/* Segmented group (sm and up) */}
          <div className="hidden items-center gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1 sm:flex">
            <AnimatePresence initial={false}>
              {!isPermanent && hasSession && (
                <motion.button
                  key="keep"
                  type="button"
                  onClick={onSavePermanent}
                  disabled={!canSave}
                  className="chat-btn-ghost text-emerald-300 hover:border-emerald-400/35 hover:bg-emerald-500/[0.12] disabled:hover:border-white/[0.07] disabled:hover:bg-white/[0.03]"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  whileHover={canSave ? { y: -1 } : undefined}
                  whileTap={canSave ? { scale: 0.97 } : undefined}
                  title={saveTitle}
                >
                  <IconShieldCheck size={12} />
                  <span className="hidden lg:inline">{savingPermanent ? 'Saving…' : 'Keep'}</span>
                </motion.button>
              )}
            </AnimatePresence>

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
                  <span className="hidden lg:inline">New</span>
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
              title={exportTitle}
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
                <span className="hidden md:inline">Export SOAP</span>
                <span className="md:hidden">SOAP</span>
              </span>
              <span className="relative rounded bg-black/25 px-1.5 py-px text-[10px] tabular-nums opacity-80">
                {CREDIT_COSTS.EXPORT_SOAP}
              </span>
            </motion.button>
          </div>

          {/* Mobile overflow */}
          <div className="relative sm:hidden" ref={overflowRef}>
            <motion.button
              type="button"
              onClick={() => setOverflowOpen((v) => !v)}
              aria-label="Session actions"
              aria-expanded={overflowOpen}
              aria-haspopup="menu"
              className="chat-icon-btn"
              whileTap={{ scale: 0.92 }}
            >
              <IconMore size={15} />
            </motion.button>

            <AnimatePresence>
              {overflowOpen && (
                <motion.div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-white/[0.09] bg-slate-950/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                >
                  {!isPermanent && hasSession && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOverflowOpen(false);
                        onSavePermanent();
                      }}
                      disabled={!canSave}
                      className="chat-menu-item text-emerald-300"
                      title={saveTitle}
                    >
                      <IconShieldCheck size={13} />
                      <span className="flex-1 text-left">{savingPermanent ? 'Saving…' : 'Keep permanently'}</span>
                      <span className="text-[10px] tabular-nums text-white/30">{CREDIT_COSTS.PERMANENT_SAVE}</span>
                    </button>
                  )}

                  {messageCount > 0 && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOverflowOpen(false);
                        onNewSession();
                      }}
                      disabled={isSending}
                      className="chat-menu-item"
                      title="Clear the transcript and start fresh"
                    >
                      <IconPlus size={13} />
                      <span className="flex-1 text-left">New session</span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOverflowOpen(false);
                      onExportSOAP();
                    }}
                    disabled={!canExport}
                    className="chat-menu-item text-violet-200"
                    title={exportTitle}
                  >
                    <IconFileText size={13} />
                    <span className="flex-1 text-left">{isExporting ? 'Exporting…' : 'Export SOAP note'}</span>
                    <span className="text-[10px] tabular-nums text-white/30">{CREDIT_COSTS.EXPORT_SOAP}</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Focus mode */}
          <motion.button
            type="button"
            onClick={onToggleFocusMode}
            aria-pressed={focusMode}
            aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
            title={focusMode ? 'Exit focus mode (Esc)' : 'Focus mode — hide dashboard chrome'}
            className={`chat-icon-btn ${focusMode ? 'is-active' : ''}`}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.92 }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={focusMode ? 'collapse' : 'expand'}
                className="flex"
                initial={{ opacity: 0, scale: 0.7, rotate: -20 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.7, rotate: 20 }}
                transition={{ type: 'spring', stiffness: 520, damping: 28 }}
              >
                {focusMode ? <IconCollapse size={14} /> : <IconExpand size={14} />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
