'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dashboard error:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0e1a] p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md rounded-3xl border border-red-500/20 bg-gradient-to-b from-red-500/5 to-transparent p-8 text-center backdrop-blur-xl"
      >
        <div className="text-5xl mb-4">⚠️</div>
        <h2 className="text-2xl font-bold text-white mb-2">Something went wrong</h2>
        <p className="text-sm text-white/50 mb-6">
          An unexpected error occurred in the dashboard.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-6 py-3 font-bold text-white shadow-lg hover:shadow-cyan-500/20 transition-all hover:scale-105"
          >
            Try Again
          </button>
          <a
            href="/dashboard"
            className="rounded-xl border border-white/20 px-6 py-3 font-bold text-white hover:bg-white/5 transition-all"
          >
            Go to Dashboard
          </a>
        </div>
      </motion.div>
    </div>
  );
}
