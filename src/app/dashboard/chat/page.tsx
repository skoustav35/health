'use client';

import { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { tabContentVariants, springTransition } from '@/lib/animations';

const ChatConsole = lazy(() => import('@/components/chat/chat-console').then(m => ({ default: m.ChatConsole })));

function TabLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <motion.div
        className="h-10 w-10 rounded-full border-2 border-cyan-500/30 border-t-cyan-400"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />
      <p className="mt-4 text-sm text-white/40">Loading module...</p>
    </div>
  );
}

export default function ChatPage() {
  return (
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
  );
}
