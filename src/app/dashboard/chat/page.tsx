'use client';

import { Suspense, lazy } from 'react';
import { motion, MotionConfig, Variants } from 'framer-motion';

const ChatConsole = lazy(() => import('@/components/chat/chat-console').then(m => ({ default: m.ChatConsole })));

/**
 * A light fade/rise instead of the shared x-slide + blur tab variant.
 *
 * The chat tab is a single full-height flex child: an animated `filter: blur()`
 * on a surface this tall forces a full-surface repaint on every frame, and the
 * horizontal travel fights the measured height. Opacity + a few pixels of y are
 * composited on the GPU and read as "calm" rather than "swipey".
 */
const chatEnterVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

/**
 * Skeleton mirroring the new console geometry (slim status bar → full-bleed
 * transcript → floating composer pill) so the lazy chunk swap doesn't shift.
 */
function TabLoadingFallback() {
  return (
    <div
      className="flex min-h-0 flex-1 animate-pulse flex-col gap-2"
      aria-busy="true"
      aria-label="Loading clinical chat"
    >
      {/* Slim status bar */}
      <div className="flex h-11 flex-shrink-0 items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4">
        <div className="h-6 w-6 rounded-lg bg-cyan-500/10" />
        <div className="h-3 w-28 rounded-full bg-white/[0.05]" />
        <div className="ml-auto h-6 w-24 rounded-lg bg-violet-500/10" />
      </div>

      {/* Full-bleed transcript with the composer floating inside it */}
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[28px] border border-white/[0.07] bg-slate-950/70">
        <div className="flex h-full flex-col items-center justify-center gap-4">
          <motion.div
            className="h-9 w-9 rounded-full border-2 border-cyan-500/25 border-t-cyan-400"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
          <p className="text-xs tracking-wide text-white/35">Preparing clinical workspace…</p>
        </div>
        <div className="absolute inset-x-3 bottom-3 h-[52px] rounded-[26px] border border-white/[0.08] bg-white/[0.04] sm:inset-x-5 sm:bottom-4" />
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="flex min-h-0 flex-1 flex-col"
        variants={chatEnterVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        style={{ willChange: 'transform, opacity' }}
      >
        <Suspense fallback={<TabLoadingFallback />}>
          <ChatConsole />
        </Suspense>
      </motion.div>
    </MotionConfig>
  );
}
