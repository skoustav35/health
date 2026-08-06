'use client';
import { motion } from 'framer-motion';
import { hapticLight } from '@/hooks/use-haptics';

export function MobileSegment<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1 backdrop-blur-xl border border-white/10">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            onClick={() => {
              hapticLight();
              onChange(opt.id);
            }}
            className={`relative flex-1 rounded-full px-4 py-2.5 text-sm font-bold transition-colors ${active ? 'text-white' : 'text-white/50'}`}
          >
            {active && (
              <motion.div layoutId="mobile-segment" className="absolute inset-0 rounded-full bg-white/12 shadow-sm border border-white/10" transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
            )}
            <span className="relative">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
