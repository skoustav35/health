'use client';
import { motion } from 'framer-motion';
import { mobilePageVariant } from '@/lib/animations.mobile';

export function MobilePage({ children }: { children: React.ReactNode }) {
  return (
    <motion.div variants={mobilePageVariant} initial="initial" animate="animate" exit="exit" className="space-y-4">
      {children}
    </motion.div>
  );
}
