'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const CIRCUMFERENCE = 2 * Math.PI * 44;
const WARN_THRESHOLD = 0.33;
const CRITICAL_THRESHOLD = 0.66;

interface Props {
  durationSeconds?: number;
  onComplete?: () => void;
}

export default function UpsellCountdownTimer({
  durationSeconds = 300,
  onComplete,
}: Props) {
  const [remaining, setRemaining] = useState(durationSeconds);

  useEffect(() => {
    if (remaining <= 0) {
      onComplete?.();
      return;
    }

    const id = setInterval(() => {
      setRemaining((prev) => {
        const next = Math.max(prev - 1, 0);
        if (next <= 0) clearInterval(id);
        return next;
      });
    }, 1000);

    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onComplete]);

  const elapsed = durationSeconds - remaining;
  const progress = elapsed / durationSeconds;
  const offset = progress * CIRCUMFERENCE;

  const minutes = String(Math.floor(remaining / 60)).padStart(2, '0');
  const seconds = String(remaining % 60).padStart(2, '0');

  const ringColor =
    progress >= CRITICAL_THRESHOLD
      ? '#ef4444'
      : progress >= WARN_THRESHOLD
        ? '#f59e0b'
        : '#22d3ee';

  const glowIntensity = Math.round(progress * 20);

  const expired = remaining <= 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-white/[0.08] bg-black/40 p-6 shadow-2xl backdrop-blur-xl"
    >
      <AnimatePresence mode="wait">
        {expired ? (
          <motion.div
            key="expired"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3 py-4"
          >
            <div className="relative flex h-24 w-24 items-center justify-center">
              <svg height="100" width="100" className="-rotate-90">
                <circle
                  r="44"
                  cx="50"
                  cy="50"
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="6"
                />
              </svg>
              <span className="absolute text-xs font-medium text-white/40">
                00:00
              </span>
            </div>
            <span className="text-sm font-medium text-white/40">
              Offer expired
            </span>
          </motion.div>
        ) : (
          <motion.div
            key="active"
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3"
          >
            <div
              className="relative flex h-28 w-28 items-center justify-center"
              style={{ filter: `drop-shadow(0 0 ${glowIntensity}px ${ringColor})` }}
            >
              <svg height="112" width="112" className="-rotate-90">
                <circle
                  r="44"
                  cx="56"
                  cy="56"
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="6"
                />
                <motion.circle
                  r="44"
                  cx="56"
                  cy="56"
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={offset}
                  initial={false}
                  animate={{ strokeDashoffset: offset }}
                  transition={{ duration: 0.8, ease: 'easeInOut' }}
                />
              </svg>
              <span className="absolute font-mono text-2xl font-bold text-white">
                {minutes}:{seconds}
              </span>
            </div>

            <motion.p
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="text-xs font-semibold uppercase tracking-widest text-amber-400"
            >
              Limited Time Offer
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
