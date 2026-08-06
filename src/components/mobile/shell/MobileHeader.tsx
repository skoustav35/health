'use client';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { CreditCapsule } from '@/components/layout/credit-capsule';
import { ProfileCard } from '@/components/layout/profile-card';

export function MobileHeader() {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 mobile-safe-top" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
      <div className="glass-luxury-shell flex h-[56px] items-center justify-between rounded-[22px] px-4 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-2.5">
          <motion.div whileTap={{ scale: 0.92 }} className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 shadow-lg">
            <span className="text-sm font-black text-white">M</span>
          </motion.div>
          <div>
            <p className="text-[13px] font-extrabold tracking-tight leading-none bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent">MediScan AI</p>
            <p className="text-[9px] font-bold uppercase tracking-widest text-white/40">by Koustav</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CreditCapsule />
          <button onClick={() => router.push('/dashboard/notifications')} className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white/70" aria-label="Notifications">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 01-6 0v-1m6 0H9" /></svg>
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[9px] font-bold text-black">4</span>
          </button>
          <ProfileCard />
        </div>
      </div>
    </header>
  );
}
