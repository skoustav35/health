'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { useChatUIStore } from '@/store/chat-ui-store';
import { CreditCapsule } from './credit-capsule';
import { ProfileCard } from './profile-card';
import { LowCreditAlert } from '@/components/billing/low-credit-alert';
import { ErrorBoundary } from '@/components/layout/error-boundary';
import { DailyStreakTracker } from '@/components/dashboard/daily-streak-tracker';
import { useViewportHeight } from '@/hooks/use-viewport-height';
import { TabId } from '@/types';
import { springTransition, focusRailVariant } from '@/lib/animations';

const tabs: { id: TabId; path: string; label: string; icon: string; premium?: boolean }[] = [
  { id: 'diagnostic', path: '/dashboard/diagnostic', label: 'Diagnostic Lab', icon: 'LAB' },
  { id: 'clinic', path: '/dashboard/clinic', label: 'Virtual Clinic', icon: 'CLN' },
  { id: 'chat', path: '/dashboard/chat', label: 'Clinical Chat', icon: 'AI' },
  { id: 'history', path: '/dashboard/history', label: 'Case History', icon: 'LOG' },
  { id: 'analytics', path: '/dashboard/analytics', label: 'Analytics', icon: 'DATA' },
  { id: 'premium', path: '/dashboard/premium', label: 'AI Suite', icon: '✦', premium: true },
  { id: 'billing', path: '/dashboard/billing', label: 'Top-Up Hub', icon: 'PAY' },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const { user, dbUser } = useAuthStore();
  const { subscribe } = useCreditStore();
  const router = useRouter();
  const pathname = usePathname();

  // Determine active tab from pathname
  const activeTab = tabs.find(t => pathname.startsWith(t.path))?.id || 'diagnostic';

  /**
   * The Clinical Chat tab is a full-height workspace: it needs every vertical
   * pixel it can get. On that route only, the shell drops the motivational
   * widgets and tightens its own chrome. Every other route renders exactly as
   * before.
   */
  const isChat = pathname.startsWith('/dashboard/chat');
  const focusMode = useChatUIStore((s) => s.focusMode);
  const setFocusMode = useChatUIStore((s) => s.setFocusMode);
  const immersive = isChat && focusMode;

  // Publishes `--app-vh` so the chat shell can size itself against the real
  // visual viewport (mobile chrome / on-screen keyboard aware) instead of a
  // one-shot measurement that goes stale when the chrome above it collapses.
  useViewportHeight();

  /**
   * `overflow: hidden` is only needed *while* the chrome height animates —
   * leaving it on permanently would clip the profile dropdown and the header's
   * glow shadow, so it is scoped to the transition window.
   */
  const [chromeAnimating, setChromeAnimating] = useState(false);
  const firstFocusRun = useRef(true);
  useEffect(() => {
    if (firstFocusRun.current) {
      firstFocusRun.current = false;
      return;
    }
    setChromeAnimating(true);
    const t = setTimeout(() => setChromeAnimating(false), 480);
    return () => clearTimeout(t);
  }, [focusMode]);
  const chromeClip = isChat && chromeAnimating ? 'overflow-hidden' : '';

  const handleTabChange = (path: string) => {
    router.push(path);
  };

  useEffect(() => {
    if (user?.uid) {
      const unsubscribe = subscribe(user.uid);
      return unsubscribe;
    } else if (user === null) {
      const timer = setTimeout(() => setShowAuthPrompt(true), 60000);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => setShowAuthPrompt(false), 0);
      return () => clearTimeout(timer);
    }
  }, [user, subscribe]);

  // Focus mode is chat-only and never survives a route change.
  useEffect(() => {
    if (!pathname.startsWith('/dashboard/chat')) setFocusMode(false);
  }, [pathname, setFocusMode]);

  // Auto-enter focus mode when navigating to the chat tab so the transcript
  // claims every vertical pixel immediately. The floating focus rail keeps
  // the other tabs one click away.
  useEffect(() => {
    if (pathname.startsWith('/dashboard/chat')) setFocusMode(true);
  }, [pathname, setFocusMode]);

  // Esc always returns the chrome, from anywhere on the page.
  useEffect(() => {
    if (!immersive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [immersive, setFocusMode]);

  const exitFocusMode = useCallback(() => setFocusMode(false), [setFocusMode]);

  return (
    /**
     * On the chat route the shell becomes a fixed-height flex column so the
     * transcript can claim "whatever is left" via `flex-1` — a value the
     * browser recomputes on every reflow, including while the header/nav
     * collapse animation is still running. Every other route keeps the old
     * `min-h-screen` document flow and scrolls normally.
     */
    <div
      className={`bg-transparent text-white ${
        isChat ? 'flex h-[var(--app-vh,100dvh)] flex-col overflow-hidden' : 'min-h-screen'
      }`}
    >
      <AnimatePresence initial={false}>
        {!immersive && (
          <motion.header
            key="dash-header"
            className={`z-50 mx-auto w-full max-w-7xl px-4 sm:px-6 ${
              isChat ? 'mt-4 mb-3 shrink-0' : 'sticky top-4 mb-6'
            } ${chromeClip}`}
            initial={isChat ? { opacity: 0, height: 0, filter: 'blur(8px)' } : false}
            animate={{ opacity: 1, height: 'auto', filter: 'blur(0px)' }}
            exit={{ opacity: 0, height: 0, filter: 'blur(8px)', transition: { duration: 0.22 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="glass-chrome-sweep relative flex h-16 items-center justify-between rounded-2xl border border-white/[0.07] bg-white/[0.025] px-5 sm:px-6 backdrop-blur-[28px] saturate-150 shadow-[0_12px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.02)] transition-shadow duration-500 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.08),0_0_24px_rgba(34,211,238,0.06)]">
              <div className="flex items-center gap-3">
                <motion.div
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 shadow-[0_0_20px_rgba(34,211,238,0.2)]"
                  whileHover={{ scale: 1.05, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="text-xl font-bold">M</span>
                </motion.div>
                <div>
                  <h1 className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-lg font-bold text-transparent">
                    MediScan AI
                  </h1>
                  <p className="text-[10px] uppercase tracking-wider text-white/40">by Koustav Sarkar</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <CreditCapsule />
                <ProfileCard />
              </div>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {!immersive && (
          <motion.nav
            key="dash-nav"
            className={`z-40 mx-auto w-full max-w-7xl px-4 sm:px-6 ${
              isChat ? 'mb-3 shrink-0' : 'sticky top-[88px] mb-8'
            } ${chromeClip}`}
            initial={isChat ? { opacity: 0, height: 0, filter: 'blur(8px)' } : false}
            animate={{ opacity: 1, height: 'auto', filter: 'blur(0px)' }}
            exit={{ opacity: 0, height: 0, filter: 'blur(8px)', transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="glass-chrome-sweep relative rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3 sm:px-4 backdrop-blur-[28px] saturate-150 shadow-[0_8px_32px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.02)] transition-shadow duration-500 hover:shadow-[0_12px_40px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08),0_0_20px_rgba(139,92,246,0.05)]">
              <div role="tablist" aria-label="Main Navigation" className="scrollbar-thin flex gap-1 overflow-x-auto py-2">
                {tabs.map((tab) => (
                  <motion.button
                    key={tab.id}
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => handleTabChange(tab.path)}
                    className={`relative whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors sm:px-6 ${
                      activeTab === tab.id ? 'text-white' : 'text-white/40 hover:text-white/70'
                    }`}
                    whileHover={{ y: -1, scale: 1.02 }}
                    whileTap={{ y: 0, scale: 0.98 }}
                  >
                    <span className="relative z-10 flex items-center gap-2.5">
                      <span className={`inline-flex min-w-9 items-center justify-center rounded-md border px-2 py-1 text-[10px] font-bold tracking-wide ${
                        tab.premium
                          ? 'border-cyan-500/30 bg-gradient-to-r from-cyan-500/20 to-violet-500/20 text-cyan-300'
                          : 'border-white/10 bg-white/5'
                      }`}>
                        {tab.icon}
                      </span>
                      <span className="hidden sm:inline">{tab.label}</span>
                    </span>
                    {activeTab === tab.id && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        className="absolute inset-0 rounded-xl border border-cyan-500/30 bg-white/[0.05] shadow-[0_0_15px_rgba(34,211,238,0.1)]"
                        transition={springTransition}
                        style={{ willChange: 'transform' }}
                      />
                    )}
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Focus-mode restore rail — keeps tab switching one click away while the
          full chrome is collapsed. */}
      <AnimatePresence>
        {immersive && (
          <motion.div
            key="focus-rail"
            className="fixed inset-x-0 top-2 z-[70] flex justify-center px-3"
            variants={focusRailVariant}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-slate-950/85 p-1 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-2xl scrollbar-none">
              <motion.button
                type="button"
                onClick={exitFocusMode}
                className="flex min-h-0 min-w-0 shrink-0 items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/[0.12] px-3 py-1.5 text-[11px] font-semibold text-cyan-200 outline-none transition-colors hover:bg-cyan-500/20 focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                title="Show tabs (Esc)"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 9 7 7 7-7" />
                </svg>
                Show tabs
              </motion.button>

              <span className="mx-0.5 h-5 w-px shrink-0 bg-white/[0.08]" aria-hidden />

              {tabs.map((tab) => (
                <motion.button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.path)}
                  aria-label={tab.label}
                  title={tab.label}
                  className={`flex min-h-0 min-w-0 shrink-0 items-center justify-center rounded-full px-2.5 py-1.5 text-[10px] font-bold tracking-wide outline-none transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400/70 ${
                    activeTab === tab.id
                      ? 'bg-white/[0.10] text-white'
                      : 'text-white/35 hover:bg-white/[0.06] hover:text-white/70'
                  }`}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.94 }}
                >
                  {tab.icon}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main
        id="main-content"
        className={`mx-auto w-full max-w-7xl px-4 sm:px-6 ${
          isChat
            ? `flex min-h-0 flex-1 flex-col ${immersive ? 'pb-2 pt-1.5' : 'pb-3 pt-0'}`
            : 'py-8'
        }`}
      >
        {!isChat && (
          <div className="mb-6">
            <DailyStreakTracker />
          </div>
        )}

        {!isChat && !dbUser?.clinicId && (
          <div className="mb-10 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 sm:p-8 backdrop-blur-3xl shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-400">Activation Checklist</p>
                <h2 className="mt-2 text-3xl font-extrabold text-white tracking-tight">Finish clinic setup to unlock workspace</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/60">
                  Your account is ready with starter credits, but diagnostic and clinic features require an active virtual clinic space.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => {
                    handleTabChange('/dashboard/clinic');
                  }}
                  className="rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 text-sm font-bold text-white shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-all hover:scale-105 hover:shadow-[0_0_30px_rgba(34,211,238,0.5)]"
                >
                  Create Clinic
                </button>
                <button
                  onClick={() => handleTabChange('/dashboard/billing')}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white/90 transition-colors hover:bg-white/[0.08]"
                >
                  Review Credits
                </button>
              </div>
            </div>
            <div className="mt-6 grid gap-4 text-sm text-white/70 md:grid-cols-3">
              <div className="rounded-2xl border border-white/5 bg-white/[0.02] px-5 py-4 backdrop-blur-md">
                <span className="mb-2 inline-block rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-white">Step 1</span>
                <p>Create your clinic workspace</p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/[0.02] px-5 py-4 backdrop-blur-md">
                <span className="mb-2 inline-block rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-white">Step 2</span>
                <p>Invite another doctor (optional)</p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/[0.02] px-5 py-4 backdrop-blur-md">
                <span className="mb-2 inline-block rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-white">Step 3</span>
                <p>Run your first AI diagnostic scan</p>
              </div>
            </div>
          </div>
        )}

        {/* BUG FIX: Wrap children in ErrorBoundary to catch unhandled render crashes */}
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </main>

      {/* Viewport-level overlays.
          These are `position: fixed` and must stay OUTSIDE <main>: on the chat
          route <main> is a flex child of an `overflow-hidden` column, which
          would clip them. As siblings they always resolve against the viewport. */}
      <AnimatePresence>
        {showAuthPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex w-[90%] max-w-sm items-center gap-4 rounded-2xl border border-violet-400/30 bg-violet-600/90 p-4 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex-1">
              <h4 className="text-white font-bold text-sm mb-1">Sign in to save progress</h4>
              <p className="text-white/70 text-xs leading-relaxed">Guest sessions are temporary. Create an account to permanently store your reports and unlock cloud sync.</p>
            </div>
            <button
              onClick={() => router.push('/login')}
              className="px-4 py-2 bg-white text-violet-600 font-bold text-xs rounded-xl hover:bg-violet-50 transition-colors shadow-lg"
            >
              Sign In
            </button>
            <button
              onClick={() => setShowAuthPrompt(false)}
              className="absolute -top-2 -right-2 w-6 h-6 flex items-center justify-center bg-black/50 hover:bg-black/80 rounded-full text-white/50 hover:text-white transition-colors"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <LowCreditAlert />
    </div>
  );
}
