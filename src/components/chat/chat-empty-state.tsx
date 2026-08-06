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
  IconImage,
} from './chat-icons';

const STARTERS = [
  {
    Icon: IconStethoscope,
    title: 'Work up symptoms',
    hint: 'Structured differential from a presentation',
    prompt: 'My patient presents with these symptoms — what should I be considering?',
    tint: 'text-cyan-300 border-cyan-500/20 bg-cyan-500/[0.07] group-hover:border-cyan-400/45',
    glow: 'from-cyan-400/40 to-cyan-400/0',
  },
  {
    Icon: IconMicroscope,
    title: 'Second opinion',
    hint: 'Stress-test your latest report',
    prompt: 'Give me a strict second opinion on my latest diagnostic report.',
    tint: 'text-violet-300 border-violet-500/20 bg-violet-500/[0.07] group-hover:border-violet-400/45',
    glow: 'from-violet-400/40 to-violet-400/0',
  },
  {
    Icon: IconClipboardList,
    title: 'Differentials & ICD-10',
    hint: 'Ranked list with billable codes',
    prompt: 'Build a ranked differential diagnosis list with matching ICD-10 codes.',
    tint: 'text-amber-300 border-amber-500/20 bg-amber-500/[0.07] group-hover:border-amber-400/45',
    glow: 'from-amber-400/40 to-amber-400/0',
  },
  {
    Icon: IconShieldCheck,
    title: 'Preventive plan',
    hint: 'Evidence-based follow-up schedule',
    prompt: 'Recommend evidence-based preventive measures and a follow-up schedule.',
    tint: 'text-emerald-300 border-emerald-500/20 bg-emerald-500/[0.07] group-hover:border-emerald-400/45',
    glow: 'from-emerald-400/40 to-emerald-400/0',
  },
] as const;

/**
 * @param onAttach Opens the composer's file picker via the shared attachment
 *                 path — the same one drag-drop and paste already use.
 */
export function ChatEmptyState({ onAttach }: { onAttach?: () => void }) {
  const requestPrompt = useChatUIStore((s) => s.requestPrompt);

  return (
    <motion.div
      className="flex flex-1 flex-col items-center justify-center px-3 py-4 sm:px-2 sm:py-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      {/* Aurora mark */}
      <motion.div
        className="relative mb-4 flex h-16 w-16 items-center justify-center sm:mb-6 sm:h-20 sm:w-20"
        initial={{ scale: 0.82, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
      >
        <motion.span
          className="chat-aurora absolute -inset-8 rounded-full blur-3xl sm:-inset-10"
          animate={{ scale: [1, 1.14, 1], opacity: [0.45, 0.8, 0.45] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden
        />
        <motion.span
          className="absolute inset-0 rounded-3xl bg-gradient-to-br from-cyan-500/25 to-violet-600/25 blur-2xl"
          animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden
        />
        <motion.span
          className="absolute inset-0 rounded-3xl border border-cyan-400/20"
          animate={{ scale: [1, 1.4], opacity: [0.55, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeOut' }}
          aria-hidden
        />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-3xl border border-white/[0.09] bg-gradient-to-br from-slate-900/90 to-slate-950/90 shadow-[0_10px_40px_rgba(0,0,0,0.4)] sm:h-20 sm:w-20">
          <IconPulse size={28} className="text-cyan-300 sm:hidden" strokeWidth={1.9} />
          <IconPulse size={34} className="hidden text-cyan-300 sm:block" strokeWidth={1.9} />
        </div>
      </motion.div>

      <motion.h3
        className="text-center text-[22px] font-semibold leading-tight tracking-tight text-white/92 sm:text-[30px]"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.07, type: 'spring', stiffness: 300, damping: 26 }}
      >
        How can I help with this case?
      </motion.h3>
      <motion.p
        className="mt-2 max-w-md text-center text-[13px] leading-relaxed text-white/40 sm:mt-2.5 sm:text-[14px]"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, type: 'spring', stiffness: 300, damping: 26 }}
      >
        Describe a presentation, attach imaging, or pick a starting point below.
      </motion.p>

      <motion.div
        className="mt-8 grid w-full max-w-2xl gap-3 grid-cols-1 sm:grid-cols-2"
        variants={starterGridVariant}
        initial="initial"
        animate="animate"
      >
        {STARTERS.map(({ Icon, title, hint, prompt, tint, glow }) => (
          <motion.button
            key={title}
            type="button"
            onClick={() => requestPrompt(prompt)}
            variants={starterCardVariant}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            className="starter-card group"
          >
            {/* Gradient border sweep on hover */}
            <span className={`starter-card-sweep bg-gradient-to-r ${glow}`} aria-hidden />

            <span
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${tint}`}
            >
              <Icon size={18} />
            </span>
            <span className="relative min-w-0 flex-1 text-left">
              <span className="block truncate text-[14px] font-semibold text-white/88">{title}</span>
              <span className="mt-1 block truncate text-[11.5px] leading-relaxed text-white/35">{hint}</span>
            </span>
            <IconChevronRight
              size={15}
              className="relative shrink-0 text-white/15 transition-all duration-200 group-hover:translate-x-1 group-hover:text-white/55"
            />
          </motion.button>
        ))}
      </motion.div>

      {/* Fifth affordance — routes into the existing attachment path */}
      {onAttach && (
        <motion.button
          type="button"
          onClick={onAttach}
          className="group mt-2 flex min-h-0 w-full max-w-2xl items-center justify-center gap-2.5 rounded-2xl border border-dashed border-white/[0.10] bg-white/[0.015] px-3 py-2.5 text-[12px] font-medium text-white/40 outline-none transition-colors hover:border-cyan-400/35 hover:bg-cyan-500/[0.05] hover:text-cyan-200/85 focus-visible:ring-2 focus-visible:ring-cyan-400/60 sm:mt-3 sm:px-4 sm:py-3 sm:text-[12.5px]"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.42, type: 'spring', stiffness: 300, damping: 26 }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
        >
          <motion.span
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-white/35 transition-colors group-hover:border-cyan-400/30 group-hover:text-cyan-300"
            whileHover={{ rotate: -6 }}
          >
            <IconImage size={14} />
          </motion.span>
          <span className="hidden sm:inline">Attach imaging — drop a file anywhere, paste, or browse</span>
          <span className="sm:hidden">Attach imaging or drop a file</span>
        </motion.button>
      )}

      <motion.p
        className="mt-4 text-[10px] text-white/20 sm:mt-6 sm:text-[10.5px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <span className="hidden sm:inline">
          <kbd className="kbd-hint">Enter</kbd> to send · <kbd className="kbd-hint">Shift</kbd>
          <kbd className="kbd-hint">Enter</kbd> for a new line · <kbd className="kbd-hint">/</kbd> for clinical presets
        </span>
        <span className="sm:hidden">
          <kbd className="kbd-hint">/</kbd> for clinical presets
        </span>
      </motion.p>
    </motion.div>
  );
}
