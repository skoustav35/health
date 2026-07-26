'use client';

import { motion } from 'framer-motion';
import { useChatUIStore } from '@/store/chat-ui-store';
import { starterGridVariant, starterCardVariant } from '@/lib/animations';
import {
  IconStethoscope,
  IconMicroscope,
  IconClipboardList,
  IconShieldCheck,
  IconChevronRight,
  IconPulse,
} from './chat-icons';

const STARTERS = [
  {
    Icon: IconStethoscope,
    title: 'Work up symptoms',
    hint: 'Structured differential from a presentation',
    prompt: 'My patient presents with these symptoms — what should I be considering?',
    tint: 'text-cyan-300 border-cyan-500/20 bg-cyan-500/[0.07] group-hover:border-cyan-400/45',
  },
  {
    Icon: IconMicroscope,
    title: 'Second opinion',
    hint: 'Stress-test your latest report',
    prompt: 'Give me a strict second opinion on my latest diagnostic report.',
    tint: 'text-violet-300 border-violet-500/20 bg-violet-500/[0.07] group-hover:border-violet-400/45',
  },
  {
    Icon: IconClipboardList,
    title: 'Differentials & ICD-10',
    hint: 'Ranked list with billable codes',
    prompt: 'Build a ranked differential diagnosis list with matching ICD-10 codes.',
    tint: 'text-amber-300 border-amber-500/20 bg-amber-500/[0.07] group-hover:border-amber-400/45',
  },
  {
    Icon: IconShieldCheck,
    title: 'Preventive plan',
    hint: 'Evidence-based follow-up schedule',
    prompt: 'Recommend evidence-based preventive measures and a follow-up schedule.',
    tint: 'text-emerald-300 border-emerald-500/20 bg-emerald-500/[0.07] group-hover:border-emerald-400/45',
  },
] as const;

export function ChatEmptyState() {
  const requestPrompt = useChatUIStore((s) => s.requestPrompt);

  return (
    <motion.div
      className="flex flex-1 flex-col items-center justify-center px-2 py-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      {/* Mark */}
      <motion.div
        className="relative mb-5 flex h-16 w-16 items-center justify-center"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
      >
        <motion.span
          className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-500/25 to-violet-600/25 blur-2xl"
          animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          className="absolute inset-0 rounded-2xl border border-cyan-400/20"
          animate={{ scale: [1, 1.35], opacity: [0.55, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeOut' }}
        />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.09] bg-gradient-to-br from-slate-900/90 to-slate-950/90">
          <IconPulse size={28} className="text-cyan-300" strokeWidth={1.9} />
        </div>
      </motion.div>

      <motion.h3
        className="text-lg font-semibold tracking-tight text-white/90"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.07, type: 'spring', stiffness: 300, damping: 26 }}
      >
        How can I help with this case?
      </motion.h3>
      <motion.p
        className="mt-1.5 max-w-sm text-center text-[13px] leading-relaxed text-white/40"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, type: 'spring', stiffness: 300, damping: 26 }}
      >
        Describe a presentation, attach imaging, or pick a starting point below.
      </motion.p>

      <motion.div
        className="mt-7 grid w-full max-w-xl gap-2.5 sm:grid-cols-2"
        variants={starterGridVariant}
        initial="initial"
        animate="animate"
      >
        {STARTERS.map(({ Icon, title, hint, prompt, tint }) => (
          <motion.button
            key={title}
            type="button"
            onClick={() => requestPrompt(prompt)}
            variants={starterCardVariant}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            className="starter-card group"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${tint}`}
            >
              <Icon size={15} />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block truncate text-[13px] font-medium text-white/85">{title}</span>
              <span className="mt-0.5 block truncate text-[11px] text-white/35">{hint}</span>
            </span>
            <IconChevronRight
              size={13}
              className="shrink-0 text-white/15 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-white/45"
            />
          </motion.button>
        ))}
      </motion.div>

      <motion.p
        className="mt-6 text-[10.5px] text-white/20"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45 }}
      >
        <kbd className="kbd-hint">Enter</kbd> to send · <kbd className="kbd-hint">Shift</kbd>
        <kbd className="kbd-hint">Enter</kbd> for a new line
      </motion.p>
    </motion.div>
  );
}
