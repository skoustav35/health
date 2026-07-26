'use client';

import { memo, useId, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EvidenceChecklistItem } from '@/types';
import { evidenceDrawerVariant } from '@/lib/animations';

/**
 * Collapsible "AI evidence" audit trail attached to an assistant message.
 * Purely presentational — renders whatever checklist the pipeline returned.
 */
export const EvidenceDrawer = memo(function EvidenceDrawer({
  items,
}: {
  items: EvidenceChecklistItem[];
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  if (!items.length) return null;

  return (
    <div className="mt-3.5">
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="group/ev flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/[0.08] px-3 py-1.5 text-xs font-semibold text-cyan-300/90 outline-none transition-colors hover:border-cyan-400/40 hover:bg-cyan-500/[0.14] focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 400, damping: 24 }}
      >
        <motion.svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ rotate: open ? 90 : 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        >
          <polyline points="9 18 15 12 9 6" />
        </motion.svg>
        Evidence checklist
        <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.5 text-[10px] tabular-nums">
          {items.length}
        </span>
      </motion.button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            className="evidence-drawer mt-2 overflow-hidden"
            variants={evidenceDrawerVariant}
            initial="collapsed"
            animate="expanded"
            exit="collapsed"
          >
            <ul className="space-y-1.5 p-3">
              {items.map((item, idx) => (
                <motion.li
                  key={`${item.marker}-${idx}`}
                  className="flex items-start gap-3 rounded-lg border border-white/[0.05] bg-white/[0.03] px-3 py-2 transition-colors hover:border-cyan-400/20 hover:bg-white/[0.05]"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.28), type: 'spring', stiffness: 400, damping: 30 }}
                >
                  <span
                    aria-hidden
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-[10px] font-bold text-amber-400"
                  >
                    !
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white/75">{item.anomaly}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-white/40">{item.marker}</p>
                  </div>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
