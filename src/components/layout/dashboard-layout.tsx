'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { CreditCapsule } from './credit-capsule';
import { ProfileCard } from './profile-card';
import { LowCreditAlert } from '@/components/billing/low-credit-alert';
import { ErrorBoundary } from '@/components/layout/error-boundary';
import { DailyStreakTracker } from '@/components/dashboard/daily-streak-tracker';
import { TabId } from '@/types';
import { springTransition } from '@/lib/animations';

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

  return (
    <div className="min-h-screen bg-transparent text-white">
      <header className="sticky top-4 z-50 mx-auto max-w-7xl px-4 sm:px-6 mb-6">
        <div className="flex h-16 items-center justify-between rounded-2xl border border-white/[0.05] bg-white/[0.02] px-5 sm:px-6 backdrop-blur-3xl shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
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
      </header>

      <nav className="sticky top-[88px] z-40 mx-auto max-w-7xl px-4 sm:px-6 mb-8">
        <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] px-3 sm:px-4 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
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
      </nav>

      <main
        id="main-content"
        className="mx-auto h-full w-full max-w-7xl px-4 py-8 sm:px-6"
      >
        <div className="mb-6">
          <DailyStreakTracker />
        </div>
        
        {!dbUser?.clinicId && (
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

        <AnimatePresence>
          {showAuthPrompt && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] p-4 bg-violet-600/90 backdrop-blur-xl border border-violet-400/30 rounded-2xl shadow-2xl flex items-center gap-4 w-[90%] max-w-sm"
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
      </main>
    </div>
  );
}
