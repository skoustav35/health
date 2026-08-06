'use client';
import { motion } from 'framer-motion';
import { appleGentle } from '@/lib/animations.mobile';

export function AppleCard({ children, className = '', onClick, ...props }: { children: React.ReactNode; className?: string; onClick?: () => void } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={appleGentle}
      onClick={onClick}
      className={`apple-card p-5 ${onClick ? 'cursor-pointer active:scale-[0.98] transition-transform' : ''} ${className}`}
      {...(props as any)}
    >
      {children}
    </motion.div>
  );
}
