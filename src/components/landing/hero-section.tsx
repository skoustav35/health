'use client';

import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';
import Link from 'next/link';
import { useRef, useCallback } from 'react';
import { heroContainer, heroFadeUp, heroScaleIn } from '@/lib/animations';

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [6, -6]), { stiffness: 300, damping: 30 });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-6, 6]), { stiffness: 300, damping: 30 });

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  }, [mouseX, mouseY]);

  const handleMouseLeave = useCallback(() => {
    mouseX.set(0);
    mouseY.set(0);
  }, [mouseX, mouseY]);

  return (
    <div className="relative z-10 min-h-screen flex items-center px-4 sm:px-6 lg:px-12 pt-20 overflow-hidden">
      {/* Animated gradient orbs */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <motion.div
          className="absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-cyan-500/[0.07] blur-[120px]"
          animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-violet-500/[0.06] blur-[120px]"
          animate={{ x: [0, -25, 0], y: [0, 25, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-1/3 left-1/2 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-emerald-500/[0.04] blur-[100px]"
          animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Left Column */}
        <motion.div
          ref={containerRef}
          variants={heroContainer}
          initial="hidden"
          animate="visible"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
          className="relative z-20 space-y-8 p-8 sm:p-12 rounded-[2rem] border border-white/[0.08] bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent shadow-[0_8px_60px_rgba(0,0,0,0.4)] backdrop-blur-3xl"
        >
          {/* Glow accent on card */}
          <div className="pointer-events-none absolute -top-px left-12 right-12 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
          <div className="pointer-events-none absolute -bottom-px left-16 right-16 h-px bg-gradient-to-r from-transparent via-violet-400/30 to-transparent" />

          <motion.div variants={heroScaleIn} className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] text-cyan-400 text-sm font-medium backdrop-blur-xl">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
            </span>
            Clinical Decision Support Workflow
          </motion.div>

          <motion.h1 variants={heroFadeUp} className="text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.05]">
            Smarter{' '}
            <br className="hidden md:block" />
            <span className="relative inline-block mt-2">
              <span className="relative z-10 bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                Clinical Decision Support
              </span>
              <motion.span
                className="absolute -bottom-2 left-0 h-[3px] bg-gradient-to-r from-cyan-400 to-violet-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ delay: 1.2, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
          </motion.h1>

          <motion.div variants={heroFadeUp}>
            <span className="inline-block px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-white/50 tracking-widest uppercase text-xs font-semibold backdrop-blur-md">
              by Koustav Sarkar
            </span>
          </motion.div>

          <motion.p variants={heroFadeUp} className="text-lg md:text-xl text-white/50 max-w-xl leading-relaxed">
            Upload vitals and medical imaging, then review structured AI-assisted insights that clinicians can verify before use.
          </motion.p>

          <motion.div variants={heroFadeUp} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-4">
            <Link href="/dashboard">
              <motion.div
                whileHover={{ scale: 1.04, boxShadow: '0 0 40px rgba(34,211,238,0.4), 0 0 80px rgba(139,92,246,0.2)' }}
                whileTap={{ scale: 0.97 }}
                className="relative px-8 py-4 bg-gradient-to-r from-cyan-500 to-violet-600 rounded-2xl text-white font-bold text-lg shadow-[0_0_30px_rgba(34,211,238,0.3)] transition-shadow flex items-center gap-3 group overflow-hidden cursor-pointer"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-violet-500 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <span className="relative z-10 flex items-center gap-3">
                  Open Dashboard
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              </motion.div>
            </Link>

            <Link href="#features">
              <motion.div
                whileHover={{ scale: 1.04, backgroundColor: 'rgba(255,255,255,0.08)' }}
                whileTap={{ scale: 0.97 }}
                className="px-8 py-4 rounded-2xl text-white font-semibold text-lg border border-white/[0.1] bg-white/[0.04] backdrop-blur-xl transition-all cursor-pointer text-center"
              >
                Explore Features
              </motion.div>
            </Link>
          </motion.div>

          {/* Social proof strip */}
          <motion.div variants={heroFadeUp} className="flex items-center gap-4 pt-2 text-xs text-white/30">
            <div className="flex items-center gap-1.5">
              <span className="flex -space-x-1.5">
                {['from-cyan-400 to-blue-500', 'from-violet-400 to-fuchsia-500', 'from-emerald-400 to-teal-500'].map((g, i) => (
                  <span key={i} className={`h-5 w-5 rounded-full bg-gradient-to-br ${g} border border-slate-950 flex items-center justify-center text-[7px] font-bold text-white`}>
                    {['PS', 'RG', 'AK'][i]}
                  </span>
                ))}
              </span>
              <span>Trusted by 50+ clinics across India</span>
            </div>
            <span className="hidden sm:inline text-white/10">|</span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              99.9% uptime
            </span>
          </motion.div>
        </motion.div>

        {/* Right Column / Mobile Spacer for 3D Doctor Buddy */}
        <div className="w-full h-[40vh] lg:h-full pointer-events-none" />
      </div>
    </div>
  );
}
