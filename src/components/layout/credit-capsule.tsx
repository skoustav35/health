'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useCreditStore } from '@/store/credit-store';
import { creditBounceVariants, ringPulseVariants } from '@/lib/animations';

export function CreditCapsule() {
  const { credits, loading, animating } = useCreditStore();

  return (
    <motion.div
      className="relative flex items-center gap-2.5 rounded-full border border-cyan-500/20 bg-[#07111f]/98 px-4 py-1.5 backdrop-blur-[180px] shadow-[inset_0_0_34px_rgba(0,0,0,0.62),0_8px_24px_rgba(0,0,0,0.35)]"
      variants={creditBounceVariants}
      animate={animating ? 'bounce' : 'idle'}
    >
      {/* Ring pulse expansion effect */}
      <AnimatePresence>
        {animating && (
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-cyan-400/60 pointer-events-none"
            variants={ringPulseVariants}
            initial="initial"
            animate="pulse"
            exit={{ opacity: 0 }}
            style={{ willChange: 'transform, opacity' }}
          />
        )}
      </AnimatePresence>

      {/* Animated background glow */}
      <AnimatePresence>
        {animating && (
          <motion.div
            className="absolute inset-0 rounded-full bg-cyan-400/10 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.6, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
          />
        )}
      </AnimatePresence>

      {/* Coin icon */}
      <motion.div
        className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-xs font-bold text-black shadow-[0_0_8px_rgba(251,191,36,0.3)]"
        animate={animating ? { rotateY: [0, 360], scale: [1, 1.2, 1] } : {}}
        transition={{ duration: 0.8 }}
        style={{ willChange: 'transform' }}
      >
        ✦
      </motion.div>

      {/* Credit count */}
      <div className="flex flex-col">
        <span className="text-[10px] uppercase tracking-wider text-cyan-300/50 font-medium">Credits</span>
        <motion.span
          className="text-sm font-bold text-cyan-300"
          style={{ fontVariantNumeric: 'tabular-nums' }}
          key={credits}
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        >
          {loading ? '...' : credits}
        </motion.span>
      </div>
    </motion.div>
  );
}
