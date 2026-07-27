'use client';

import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { slashMenuVariant } from '@/lib/animations';
import {
  IconStethoscope,
  IconMicroscope,
  IconAlert,
  IconShieldCheck,
  IconFileText,
  IconClipboardList,
  IconSparkle,
} from './chat-icons';

export interface SlashCommand {
  /** Token typed after "/" — matched case-insensitively. */
  id: string;
  label: string;
  hint: string;
  /** Text dropped into the composer. Never auto-sent. */
  prompt: string;
  Icon: (p: { size?: number; className?: string; strokeWidth?: number }) => React.ReactElement;
  tint: string;
}

/**
 * Clinical presets surfaced by the "/" palette.
 *
 * Selecting one only fills the composer draft — it never sends, so no credits
 * are ever spent by opening or browsing this menu.
 */
export const SLASH_COMMANDS: SlashCommand[] = [
  {
    id: 'differential',
    label: 'Differential + ICD-10',
    hint: 'Ranked differential with billable codes',
    prompt: 'Build a ranked differential diagnosis list for this presentation, with matching ICD-10 codes and the discriminating findings for each.',
    Icon: IconClipboardList,
    tint: 'text-amber-300 bg-amber-500/[0.10] border-amber-500/25',
  },
  {
    id: 'second-opinion',
    label: 'Strict second opinion',
    hint: 'Stress-test the current working diagnosis',
    prompt: 'Give me a strict second opinion on this case. Challenge the working diagnosis, name what could be missed, and state what evidence would change your mind.',
    Icon: IconMicroscope,
    tint: 'text-violet-300 bg-violet-500/[0.10] border-violet-500/25',
  },
  {
    id: 'red-flags',
    label: 'Red-flag screen',
    hint: 'Time-critical findings that must be excluded',
    prompt: 'Screen this presentation for red flags. List the time-critical diagnoses that must be excluded first and the immediate steps for each.',
    Icon: IconAlert,
    tint: 'text-red-300 bg-red-500/[0.10] border-red-500/25',
  },
  {
    id: 'preventive',
    label: 'Preventive plan',
    hint: 'Evidence-based follow-up schedule',
    prompt: 'Recommend an evidence-based preventive plan and follow-up schedule for this patient, with the guideline basis for each recommendation.',
    Icon: IconShieldCheck,
    tint: 'text-emerald-300 bg-emerald-500/[0.10] border-emerald-500/25',
  },
  {
    id: 'soap',
    label: 'SOAP-ready summary',
    hint: 'Structure the discussion into S/O/A/P',
    prompt: 'Summarise this consultation as a SOAP-ready note: Subjective, Objective, Assessment and Plan, in clinical shorthand.',
    Icon: IconFileText,
    tint: 'text-cyan-300 bg-cyan-500/[0.10] border-cyan-500/25',
  },
  {
    id: 'interactions',
    label: 'Drug-interaction check',
    hint: 'Cross-check the current medication list',
    prompt: 'Check this medication list for clinically significant interactions, contraindications and dose adjustments, ranked by severity.',
    Icon: IconStethoscope,
    tint: 'text-sky-300 bg-sky-500/[0.10] border-sky-500/25',
  },
  {
    id: 'explain',
    label: 'Patient-friendly explanation',
    hint: 'Plain-language version for the patient',
    prompt: 'Rewrite the assessment in plain language a patient can understand, at roughly an 8th-grade reading level, without losing clinical accuracy.',
    Icon: IconSparkle,
    tint: 'text-fuchsia-300 bg-fuchsia-500/[0.10] border-fuchsia-500/25',
  },
];

/** Filters the preset list by the text typed after the leading slash. */
export function filterSlashCommands(query: string): SlashCommand[] {
  const q = query.trim().toLowerCase();
  if (!q) return SLASH_COMMANDS;
  return SLASH_COMMANDS.filter(
    (c) =>
      c.id.includes(q) ||
      c.label.toLowerCase().includes(q) ||
      c.hint.toLowerCase().includes(q),
  );
}

interface SlashCommandMenuProps {
  commands: SlashCommand[];
  activeIndex: number;
  onHoverIndex: (index: number) => void;
  onSelect: (command: SlashCommand) => void;
  listId: string;
}

/**
 * Anchored popover above the composer. Purely a picker — keyboard state lives
 * in the composer so Enter can be intercepted *before* the untouched send path.
 */
export function SlashCommandMenu({
  commands,
  activeIndex,
  onHoverIndex,
  onSelect,
  listId,
}: SlashCommandMenuProps) {
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the highlighted row in view during ↑/↓ navigation.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const empty = commands.length === 0;
  const header = useMemo(
    () => (empty ? 'No matching command' : `${commands.length} clinical preset${commands.length === 1 ? '' : 's'}`),
    [commands.length, empty],
  );

  return (
    <motion.div
      className="absolute inset-x-0 bottom-[calc(100%+10px)] z-40 overflow-hidden rounded-2xl border border-white/[0.10] bg-slate-950/95 shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
      variants={slashMenuVariant}
      initial="initial"
      animate="animate"
      exit="exit"
      role="listbox"
      id={listId}
      aria-label="Clinical command presets"
    >
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/35">
          {header}
        </span>
        <span className="hidden items-center gap-1 text-[10px] text-white/25 sm:flex">
          <kbd className="kbd-hint">↑</kbd>
          <kbd className="kbd-hint">↓</kbd>
          navigate · <kbd className="kbd-hint">↵</kbd> insert · <kbd className="kbd-hint">esc</kbd> close
        </span>
      </div>

      <div ref={listRef} className="chat-scroll max-h-[min(46vh,300px)] overflow-y-auto p-1.5">
        {empty ? (
          <p className="px-3 py-6 text-center text-xs text-white/30">
            Keep typing to write your own prompt.
          </p>
        ) : (
          commands.map((cmd, i) => {
            const { Icon } = cmd;
            const active = i === activeIndex;
            return (
              <button
                key={cmd.id}
                type="button"
                data-index={i}
                role="option"
                aria-selected={active}
                // Prevent the textarea from losing focus before the click lands.
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => onHoverIndex(i)}
                onClick={() => onSelect(cmd)}
                className={`chat-slash-item ${active ? 'is-active' : ''}`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${cmd.tint}`}>
                  <Icon size={13} />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-[12.5px] font-semibold text-white/85">
                    {cmd.label}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-white/35">{cmd.hint}</span>
                </span>
                <span className="shrink-0 rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9.5px] text-white/30">
                  /{cmd.id}
                </span>
              </button>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
