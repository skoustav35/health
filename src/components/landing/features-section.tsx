'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import Link from 'next/link';
import { useRef, useCallback } from 'react';

const features = [
  {
    icon: (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v6m0 0H3m6 0h12M3 9v10a2 2 0 0 0 2 2h4m-6-12h12m0 0v12a2 2 0 0 1-2 2h-4m6 0H9m6 0v-6" />
      </svg>
    ),
    title: 'AI Diagnostic Lab',
    description: 'Input structured vitals and imaging to receive a reviewable differential, risk profile, and follow-up suggestions.',
    gradient: 'from-cyan-400 to-blue-500',
    glowColor: 'rgba(34,211,238,0.15)',
  },
  {
    icon: (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2z" />
      </svg>
    ),
    title: 'Structured Clinic Intake',
    description: 'Combine symptom narratives, vitals, and attachments in one flow so consultations are more consistent and actionable.',
    gradient: 'from-violet-400 to-fuchsia-500',
    glowColor: 'rgba(139,92,246,0.15)',
  },
  {
    icon: (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
      </svg>
    ),
    title: 'Case History',
    description: 'Track reports over time with clinic-scoped access, audit logs, and clear separation of diagnostic, clinic, and chat records.',
    gradient: 'from-amber-400 to-orange-500',
    glowColor: 'rgba(251,191,36,0.15)',
  },
  {
    icon: (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
        <path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
      </svg>
    ),
    title: 'India-Ready Billing',
    description: 'Use local pricing and an in-app monthly usage planner to choose the right credit pack for your clinic workload.',
    gradient: 'from-emerald-400 to-teal-500',
    glowColor: 'rgba(52,211,153,0.15)',
  },
];

function FeatureCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [8, -8]), { stiffness: 300, damping: 30 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-8, 8]), { stiffness: 300, damping: 30 });

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  }, [x, y]);

  const handleMouseLeave = useCallback(() => {
    x.set(0);
    y.set(0);
  }, [x, y]);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 60, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, delay: index * 0.1 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      whileHover={{ y: -8 }}
      className="group relative rounded-[1.75rem] p-[1px] transition-shadow duration-500"
    >
      {/* Gradient border */}
      <div className="absolute inset-0 rounded-[1.75rem] bg-gradient-to-br from-white/[0.12] via-white/[0.04] to-white/[0.08] opacity-60 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Hover glow */}
      <div
        className="absolute -inset-1 rounded-[1.75rem] opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-xl -z-10"
        style={{ background: feature.glowColor }}
      />

      <div className="relative rounded-[1.75rem] bg-gradient-to-br from-[#080c18] to-[#0a0f1e] p-8 backdrop-blur-2xl overflow-hidden">
        {/* Top edge highlight */}
        <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent" />

        <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.gradient} text-white shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:shadow-xl`}>
          {feature.icon}
        </div>

        <h3 className="mb-3 text-xl font-bold text-white transition-colors duration-300 group-hover:text-cyan-300">
          {feature.title}
        </h3>

        <p className="leading-relaxed text-white/45 text-sm group-hover:text-white/60 transition-colors duration-300">
          {feature.description}
        </p>

        {/* Bottom corner accent */}
        <div className="absolute -bottom-8 -right-8 h-24 w-24 rounded-full bg-white/[0.02] group-hover:bg-white/[0.04] transition-colors duration-500 blur-2xl" />
      </div>
    </motion.div>
  );
}

export function FeaturesSection() {
  return (
    <div id="features" className="relative z-10 mx-auto max-w-7xl px-4 py-32 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="mb-20 text-center"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-violet-500/20 bg-violet-500/[0.08] text-violet-400 text-xs font-semibold uppercase tracking-widest mb-6">
          Features
        </div>
        <h2 className="mb-6 text-3xl font-bold md:text-5xl">
          Intelligence that{' '}
          <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
            Supports Real Clinics
          </span>
        </h2>
        <p className="mx-auto max-w-3xl text-lg text-white/45">
          Practical tools for AI-assisted clinical workflows, built around reviewability, traceability, and better day-to-day operations.
        </p>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {features.map((feature, index) => (
          <FeatureCard key={feature.title} feature={feature} index={index} />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ type: 'spring', stiffness: 300, damping: 25, delay: 0.3 }}
        className="mt-16 text-center"
      >
        <Link href="/dashboard" className="inline-block">
          <motion.div
            whileHover={{ scale: 1.04, boxShadow: '0 0 40px rgba(34,211,238,0.35)' }}
            whileTap={{ scale: 0.97 }}
            className="rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 px-10 py-4 text-base font-bold text-white shadow-[0_0_30px_rgba(34,211,238,0.25)] transition-shadow cursor-pointer"
          >
            Start Your First Diagnostic Free
            <svg className="inline-block ml-2 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </motion.div>
        </Link>
      </motion.div>
    </div>
  );
}
