'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { IconStethoscope } from './chat-icons';

const PHASES = [
  'Reading your case notes',
  'Cross-checking clinical markers',
  'Weighing differentials',
  'Composing the response',
];

/**
 * "Thinking" placeholder shown between send and first streamed token.
 * The rotating captions are purely cosmetic — they do not reflect or alter
 * any stage of the AI request.
 */
export function TypingIndicator({ hasAttachment = false }: { hasAttachment?: boolean }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setPhase((p) => (p + 1) % PHASES.length), 2200);
    return () => clearInterval(id);
  }, []);

  const label = hasAttachment && phase === 0 ? 'Examining the attached image' : PHASES[phase];

  return (
    <motion.div
      className="flex justify-start"
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
    >
      <div className="flex items-center gap-3 rounded-2xl rounded-tl-md border border-violet-500/20 bg-violet-500/[0.09] px-4 py-3 backdrop-blur-md">
        <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
          <motion.span
            className="absolute inset-0 rounded-full border border-violet-400/40"
            animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
          />
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full border border-violet-400/25 bg-violet-500/20 text-violet-300">
            <IconStethoscope size={12} />
          </span>
        </span>

        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-violet-300/80"
              animate={{ y: [0, -5, 0], opacity: [0.45, 1, 0.45] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.14, ease: 'easeInOut' }}
            />
          ))}
        </div>

        <motion.span
          key={label}
          className="text-[11px] font-medium tracking-wide text-violet-200/70"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {label}…
        </motion.span>
      </div>
    </motion.div>
  );
}
