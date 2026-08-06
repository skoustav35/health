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
  { id: 'research', path: '/dashboard/research', label: 'Research Tools', icon: 'R&D' },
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
            className={`z-50 mx-auto w-full max-w-7xl px-2 sm:px-6 ${
              isChat ? 'mt-2 mb-2 shrink-0 sm:mt-4 sm:mb-3' : 'sticky top-4 mb-6'
            } ${chromeClip}`}
            initial={isChat ? { opacity: 0, height: 0, filter: 'blur(8px)' } : false}
            animate={{ opacity: 1, height: 'auto', filter: 'blur(0px)' }}
            exit={{ opacity: 0, height: 0, filter: 'blur(8px)', transition: { duration: 0.22 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="glass-luxury-shell glass-chrome-sweep relative flex h-14 items-center justify-between rounded-xl px-3 sm:h-16 sm:rounded-2xl sm:px-6 shadow-[0_16px_48px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.22),inset_0_-1px_1px_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.08)] transition-all duration-500 hover:shadow-[0_20px_56px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.3),inset_0_-1px_1px_rgba(255,255,255,0.08),0_0_28px_rgba(34,211,238,0.12)]">
              <div className="absolute top-0 inset-x-6 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent pointer-events-none" />
              <div className="flex items-center gap-3">
                <motion.div
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 via-violet-600 to-indigo-600 shadow-[0_0_24px_rgba(34,211,238,0.3),inset_0_1px_1px_rgba(255,255,255,0.4)] border border-white/20 sm:h-11 sm:w-11 sm:rounded-2xl"
                  whileHover={{ scale: 1.06, rotate: 6 }}
                  whileTap={{ scale: 0.94 }}
                >
                  <span className="text-lg font-black tracking-tight text-white drop-shadow-md sm:text-xl">M</span>
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-slate-950 animate-pulse sm:h-2.5 sm:w-2.5" />
                </motion.div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <h1 className="bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-300 bg-clip-text text-base font-extrabold text-transparent tracking-tight sm:text-lg">
                      MediScan AI
                    </h1>
                    <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.15)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      AI Online
                    </span>
                  </div>
                  <p className="hidden sm:block text-[10px] uppercase tracking-widest text-white/50 font-medium">by Koustav Sarkar</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <CreditCapsule />

                {/* Notifications Bell */}
                <button
                  onClick={() => router.push('/dashboard/notifications')}
                  className="group relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/70 transition-all hover:bg-white/10 hover:text-white"
                  aria-label="Notifications"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 01-6 0v-1m6 0H9" />
                  </svg>
                  {/* Live unread badge */}
                  <div className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[9px] font-bold text-black ring-2 ring-[#0a0e1a]">
                    4
                  </div>
                </button>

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
            className={`z-40 mx-auto w-full max-w-7xl px-2 sm:px-6 ${
              isChat ? 'mb-2 shrink-0 sm:mb-3' : 'sticky top-[88px] mb-8'
            } ${chromeClip}`}
            initial={isChat ? { opacity: 0, height: 0, filter: 'blur(8px)' } : false}
            animate={{ opacity: 1, height: 'auto', filter: 'blur(0px)' }}
            exit={{ opacity: 0, height: 0, filter: 'blur(8px)', transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="glass-luxury-shell glass-chrome-sweep relative rounded-xl px-2 sm:rounded-2xl sm:px-4 shadow-[0_12px_36px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.2),inset_0_-1px_1px_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.08)] transition-all duration-500 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.28),inset_0_-1px_1px_rgba(255,255,255,0.07),0_0_24px_rgba(139,92,246,0.1)]">
              <div className="absolute top-0 inset-x-8 h-[1px] bg-gradient-to-r from-transparent via-violet-400/35 to-transparent pointer-events-none" />
              <div role="tablist" aria-label="Main Navigation" className="scrollbar-none flex items-center gap-1.5 overflow-x-auto py-1.5">
                {tabs.map((tab) => (
                  <motion.button
                    key={tab.id}
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => handleTabChange(tab.path)}
                    className={`relative isolate overflow-hidden whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:rounded-xl sm:px-6 sm:py-2.5 sm:text-sm ${
                      activeTab === tab.id ? 'text-white' : 'text-white/45 hover:text-white/80'
                    }`}
                    whileHover={{ y: -1, scale: 1.02 }}
                    whileTap={{ y: 0, scale: 0.98 }}
                  >
                    <span className="relative z-10 flex items-center gap-2.5">
                      <span className={`inline-flex min-w-9 items-center justify-center rounded-lg border px-2 py-1 text-[10px] font-bold tracking-wide shadow-sm transition-all ${
                        tab.premium
                          ? 'border-cyan-400/40 bg-gradient-to-r from-cyan-500/25 via-violet-500/25 to-indigo-500/25 text-cyan-200 shadow-[0_0_15px_rgba(34,211,238,0.2)]'
                          : activeTab === tab.id
                          ? 'border-white/20 bg-white/10 text-white'
                          : 'border-white/10 bg-white/5 text-white/70'
                      }`}>
                        {tab.icon}
                      </span>
                      <span className="hidden sm:inline font-bold tracking-tight">{tab.label}</span>
                      {tab.premium && (
                        <span className="hidden md:inline-flex items-center rounded-full bg-gradient-to-r from-cyan-500/30 to-violet-500/30 border border-cyan-400/30 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest text-cyan-300">
                          PRO
                        </span>
                      )}
                    </span>
                    {activeTab === tab.id && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        className="pointer-events-none absolute inset-[2px] z-0 rounded-[0.65rem] border border-cyan-300/45 bg-gradient-to-r from-cyan-500/22 via-violet-500/24 to-cyan-500/22 shadow-[0_0_18px_rgba(34,211,238,0.18),inset_0_1px_1px_rgba(255,255,255,0.24)] backdrop-blur-md"
                        transition={springTransition}
                        style={{ willChange: 'transform', transformOrigin: 'center' }}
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
            <div className="glass-luxury-shell flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full p-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.25)] backdrop-blur-3xl scrollbar-none">
              <motion.button
                type="button"
                onClick={exitFocusMode}
                className="flex min-h-0 min-w-0 shrink-0 items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-bold text-cyan-200 outline-none transition-colors hover:bg-cyan-500/30 focus-visible:ring-2 focus-visible:ring-cyan-400/70 shadow-sm"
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
        className={`mx-auto w-full max-w-7xl px-2 sm:px-6 ${
          isChat
            ? `flex min-h-0 flex-1 flex-col ${immersive ? 'pb-2 pt-1.5' : 'pb-2 pt-0 sm:pb-3'}`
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
