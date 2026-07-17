'use client';

import { useCreditStore } from '@/store/credit-store';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

export function LowCreditAlert() {
  const { credits, loading } = useCreditStore();

  if (loading || credits > 10) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="fixed bottom-6 right-6 z-50 p-4 bg-amber-500/10 backdrop-blur-xl border border-amber-500/30 rounded-2xl shadow-2xl flex flex-col items-center gap-3 w-72"
      >
        <div className="flex items-center gap-2 text-amber-400 font-semibold">
          <span className="text-xl">⚠️</span>
          Low Credits Warning
        </div>
        <p className="text-sm text-amber-500/80 text-center">
          You only have <span className="font-bold tabular-nums">{credits}</span> credits remaining. 
          Avoid disruptions to your AI workflow.
        </p>
        <Link href="/dashboard/billing" className="w-full">
          <button className="w-full py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white rounded-xl font-medium shadow-md transition-all">
            Recharge Now
          </button>
        </Link>
      </motion.div>
    </AnimatePresence>
  );
}
