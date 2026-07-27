'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IconStethoscope } from './chat-icons';

const PHASES = [
  'Reviewing presentation',
  'Weighing differentials',
  'Checking interactions',
  'Composing the response',
];

const SKELETON_WIDTHS = ['92%', '78%', '61%'];

/**
 * "Thinking" placeholder shown between send and the first streamed token.
 *
 * Mirrors the borderless assistant turn (same label row, same column width) so
 * the real answer replaces it in place instead of popping a bubble away. The
 * rotating captions are purely cosmetic — they do not reflect or alter any
 * stage of the AI request.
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
      className="chat-turn-ai"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
      aria-live="polite"
      aria-label="MediScan AI is thinking"
    >
      {/* Identity row — identical geometry to a real assistant turn */}
      <div className="mb-2 flex items-center gap-2">
        <span className="relative flex h-5 w-5 items-center justify-center rounded-full border border-violet-400/25 bg-violet-500/15 text-violet-300">
          <motion.span
            className="absolute inset-0 rounded-full border border-violet-400/40"
            animate={{ scale: [1, 1.6], opacity: [0.6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
            aria-hidden
          />
          <IconStethoscope size={11} />
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-300/70">
          MediScan AI
        </span>

        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={label}
            className="text-[11px] font-medium tracking-wide text-white/35"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
          >
            · {label}…
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Shimmering skeleton lines of varying width */}
      <div className="space-y-2.5 pt-0.5">
        {SKELETON_WIDTHS.map((w, i) => (
          <motion.div
            key={w}
            className="chat-skeleton-line"
            style={{ width: w }}
            initial={{ opacity: 0, scaleX: 0.96 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ delay: i * 0.08, type: 'spring', stiffness: 320, damping: 28 }}
          />
        ))}
      </div>
    </motion.div>
  );
}
