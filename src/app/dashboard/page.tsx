'use client';

import { useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function DashboardCockpit() {
  const router = useRouter();
  const { dbUser } = useAuthStore();
  const { credits } = useCreditStore();
  const mounted = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);

  if (!mounted) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Good morning, Dr. {dbUser?.name?.split(' ')[0] || dbUser?.displayName?.split(' ')[0] || 'Clinician'}
          </h1>
          <p className="text-sm text-white/60 mt-1">Here is your clinical overview for today.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-xs font-medium text-white/50 uppercase tracking-widest">Available Credits</span>
            <span className="text-xl font-bold text-cyan-400">{credits}</span>
          </div>
          <button 
            onClick={() => router.push('/dashboard/billing')}
            className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            Top Up
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Quick Start Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="col-span-1 md:col-span-2 rounded-3xl border border-white/10 bg-gradient-to-br from-[#13192b] to-[#0f1423] p-6 shadow-xl"
        >
          <h2 className="text-lg font-semibold text-white mb-4">Quick Start</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => router.push('/dashboard/diagnostic')}
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-6 transition-colors hover:bg-cyan-500/20"
            >
              <span className="text-2xl">🔬</span>
              <span className="font-semibold text-cyan-100">Lab Scan</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => router.push('/dashboard/clinic')}
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-6 transition-colors hover:bg-violet-500/20"
            >
              <span className="text-2xl">🩺</span>
              <span className="font-semibold text-violet-100">Clinic Visit</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => router.push('/dashboard/chat')}
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 transition-colors hover:bg-emerald-500/20"
            >
              <span className="text-2xl">🤖</span>
              <span className="font-semibold text-emerald-100">AI Chat</span>
            </motion.button>
          </div>
        </motion.div>

        {/* Due Follow-ups */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-3xl border border-white/10 bg-[#13192b] p-6 shadow-xl flex flex-col"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Due Follow-ups</h2>
            <button 
              onClick={() => router.push('/dashboard/follow-ups')}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300"
            >
              View All
            </button>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center opacity-60">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-2">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
              <path d="M12 6v6l4 2" />
            </svg>
            <p className="text-sm">No follow-ups due this week.</p>
          </div>
        </motion.div>

        {/* Urgent Findings Queue */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="col-span-1 md:col-span-3 rounded-3xl border border-white/10 bg-[#13192b] p-6 shadow-xl"
        >
          <h2 className="text-lg font-semibold text-white mb-4">Urgent Findings Queue</h2>
          <div className="rounded-2xl border border-white/5 bg-white/5 p-8 text-center text-white/50">
            <p className="text-sm">No urgent critical findings pending review.</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
