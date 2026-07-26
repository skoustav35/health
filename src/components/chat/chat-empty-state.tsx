'use client';

import { motion } from 'framer-motion';
import { useChatUIStore } from '@/store/chat-ui-store';
import { starterGridVariant, starterCardVariant } from '@/lib/animations';

const STARTERS: Array<{ icon: string; title: string; prompt: string; accent: string }> = [
  {
    icon: '🩺',
    title: 'Work up symptoms',
    prompt: 'My patient presents with these symptoms — what should I be considering?',
    accent: 'from-cyan-500/15 to-cyan-500/[0.02] border-cyan-500/20 hover:border-cyan-400/45',
  },
  {
    icon: '🔬',
    title: 'Second opinion on a report',
    prompt: 'Give me a strict second opinion on my latest diagnostic report.',
    accent: 'from-violet-500/15 to-violet-500/[0.02] border-violet-500/20 hover:border-violet-400/45',
  },
  {
    icon: '🧾',
    title: 'Differentials & ICD-10',
    prompt: 'Build a ranked differential diagnosis list with matching ICD-10 codes.',
    accent: 'from-amber-500/15 to-amber-500/[0.02] border-amber-500/20 hover:border-amber-400/45',
  },
  {
    icon: '🛡️',
    title: 'Preventive plan',
    prompt: 'Recommend evidence-based preventive measures and a follow-up schedule.',
    accent: 'from-emerald-500/15 to-emerald-500/[0.02] border-emerald-500/20 hover:border-emerald-400/45',
  },
];

export function ChatEmptyState() {
  const requestPrompt = useChatUIStore((s) => s.requestPrompt);

  return (
    <motion.div
      className="flex flex-1 flex-col items-center justify-center px-2 py-10 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Orb */}
      <motion.div
        className="relative mb-6 flex h-20 w-20 items-center justify-center"
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 20 }}
      >
        <motion.span
          className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-500/25 to-violet-600/25 blur-xl"
          animate={{ scale: [1, 1.18, 1], opacity: [0.55, 0.9, 0.55] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          className="absolute inset-0 rounded-full border border-cyan-400/25"
          animate={{ scale: [1, 1.45], opacity: [0.5, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeOut' }}
        />
        <motion.span
          className="relative text-5xl"
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          🧬
        </motion.span>
      </motion.div>

      <motion.h3
        className="bg-gradient-to-r from-cyan-300 via-white to-violet-300 bg-clip-text text-xl font-bold text-transparent"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, type: 'spring', stiffness: 300, damping: 26 }}
      >
        Clinical Chat
      </motion.h3>
      <motion.p
        className="mt-2 max-w-md text-sm leading-relaxed text-white/45"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14, type: 'spring', stiffness: 300, damping: 26 }}
      >
        Describe a presentation, attach imaging, or explore differentials. Pick a starting point
        below or just start typing.
      </motion.p>

      <motion.div
        className="mt-8 grid w-full max-w-2xl gap-3 sm:grid-cols-2"
        variants={starterGridVariant}
        initial="initial"
        animate="animate"
      >
        {STARTERS.map((s) => (
          <motion.button
            key={s.title}
            type="button"
            onClick={() => requestPrompt(s.prompt)}
            variants={starterCardVariant}
            whileHover={{ y: -3, scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            className={`group flex items-start gap-3 rounded-2xl border bg-gradient-to-br ${s.accent} p-4 text-left outline-none backdrop-blur-sm transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400/60`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-lg">
              {s.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white/90">{s.title}</span>
              <span className="mt-1 block text-xs leading-relaxed text-white/45">{s.prompt}</span>
            </span>
            <motion.span
              className="ml-auto self-center text-white/20 transition-colors group-hover:text-white/60"
              aria-hidden
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </motion.span>
          </motion.button>
        ))}
      </motion.div>

      <motion.p
        className="mt-7 text-[11px] text-white/25"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        Press <kbd className="kbd-hint">Enter</kbd> to send ·{' '}
        <kbd className="kbd-hint">Shift</kbd>+<kbd className="kbd-hint">Enter</kbd> for a new line
      </motion.p>
    </motion.div>
  );
}
