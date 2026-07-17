'use client';

import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';

export function AnimatedBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { margin: '100px' });

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <div className="absolute inset-0 bg-[#0a0e1a] bg-mesh" />
      
      {/* Top Left Blob */}
      <motion.div
        className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-cyan-500/20 blur-[120px] mix-blend-screen"
        animate={isInView ? {
          x: [0, 50, 0],
          y: [0, 30, 0],
          scale: [1, 1.1, 1],
        } : {}}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      {/* Bottom Right Blob */}
      <motion.div
        className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] rounded-full bg-violet-600/20 blur-[120px] mix-blend-screen"
        animate={isInView ? {
          x: [0, -40, 0],
          y: [0, -50, 0],
          scale: [1, 1.2, 1],
        } : {}}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 2
        }}
      />
      
      {/* Center Pulse Blob */}
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40%] h-[40%] rounded-full bg-emerald-500/10 blur-[100px] mix-blend-screen"
        animate={isInView ? {
          scale: [0.8, 1.2, 0.8],
          opacity: [0.3, 0.6, 0.3],
        } : {}}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      {/* Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_10%,transparent_100%)]" />
    </div>
  );
}
