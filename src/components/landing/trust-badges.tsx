'use client';

import { motion } from 'framer-motion';

const trustBadges = [
  { label: 'Powered by Z.AI GLM', icon: (
    <svg className="h-3.5 w-3.5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
  )},
  { label: 'Stripe Secure Payments', icon: (
    <svg className="h-3.5 w-3.5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
  )},
  { label: 'Firebase Authentication', icon: (
    <svg className="h-3.5 w-3.5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
  )},
];

export function TrustBadges() {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-center gap-4 border-t border-white/[0.04] pt-8">
      {trustBadges.map((badge, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.08, type: 'spring', stiffness: 300, damping: 25 }}
          whileHover={{ y: -2, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
          className="flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.02] px-4 py-2 text-xs text-white/35 hover:border-white/[0.12] hover:text-white/50 transition-all duration-300 cursor-default"
        >
          {badge.icon}
          {badge.label}
        </motion.div>
      ))}
    </div>
  );
}
