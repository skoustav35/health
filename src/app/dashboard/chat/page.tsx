'use client';

import { Suspense, lazy } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { tabContentVariants, springTransition } from '@/lib/animations';

const ChatConsole = lazy(() => import('@/components/chat/chat-console').then(m => ({ default: m.ChatConsole })));

/**
 * Skeleton that mirrors the real console layout (banner → session bar →
 * transcript → composer) so the lazy chunk swap doesn't shift the page.
 */
function TabLoadingFallback() {
  return (
    <div className="flex h-[70vh] min-h-[520px] animate-pulse flex-col gap-3" aria-busy="true" aria-label="Loading clinical chat">
      <div className="h-10 flex-shrink-0 rounded-xl bg-amber-500/[0.06]" />
      <div className="flex flex-shrink-0 items-center gap-2.5">
        <div className="h-9 w-40 rounded-full bg-white/[0.04]" />
        <div className="ml-auto h-9 w-44 rounded-xl bg-violet-500/10" />
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl border border-white/[0.08] bg-slate-950/70">
        <div className="flex h-full flex-col items-center justify-center gap-4">
          <motion.div
            className="h-9 w-9 rounded-full border-2 border-cyan-500/25 border-t-cyan-400"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
          <p className="text-xs tracking-wide text-white/35">Preparing clinical workspace…</p>
        </div>
      </div>
      <div className="h-16 flex-shrink-0 rounded-3xl bg-white/[0.04]" />
    </div>
  );
}

export default function ChatPage() {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        variants={tabContentVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={springTransition}
        style={{ willChange: 'transform, opacity' }}
      >
        <Suspense fallback={<TabLoadingFallback />}>
          <ChatConsole />
        </Suspense>
      </motion.div>
    </MotionConfig>
  );
}
