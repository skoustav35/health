'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';

const steps = [
  {
    step: '01',
    title: 'Input Clinical Data',
    description: 'Enter patient vitals, medical history, and imaging data (X-Ray, MRI, CT) in an authenticated clinical workspace.',
    icon: (
      <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2z" />
      </svg>
    ),
    color: 'from-cyan-400 to-blue-500',
    glow: 'rgba(34,211,238,0.2)',
  },
  {
    step: '02',
    title: 'AI Processing',
    description: 'The configured AI workflow analyzes multimodal inputs and returns structured decision-support output.',
    icon: (
      <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h3v3h-3v-3zm-3 0h3v3h-3v-3zm6 0h3v3h-3v-3z" />
      </svg>
    ),
    color: 'from-violet-400 to-fuchsia-500',
    glow: 'rgba(139,92,246,0.2)',
  },
  {
    step: '03',
    title: 'Diagnostic Insights',
    description: 'Review differential considerations, risk flags, and recommended follow-up tests before clinical sign-off.',
    icon: (
      <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
    color: 'from-emerald-400 to-teal-500',
    glow: 'rgba(52,211,153,0.2)',
  },
];

export function HowItWorksSection() {
  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 py-28 sm:px-6 border-t border-white/[0.05]">
      <motion.div
        initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="text-center mb-20"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-400 text-xs font-semibold uppercase tracking-widest mb-6">
          Process
        </div>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          How It{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-400">
            Works
          </span>
        </h2>
        <p className="text-lg text-white/45 max-w-2xl mx-auto">
          A streamlined, three-step process designed to integrate seamlessly into your clinical workflow without adding overhead.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-8 relative">
        {/* Animated connecting line */}
        <div className="hidden md:block absolute top-[72px] left-[16.5%] right-[16.5%] h-[2px] z-0">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-emerald-500/20 rounded-full" />
          <motion.div
            className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-cyan-400/60 via-blue-400/40 to-transparent rounded-full"
            animate={{ x: ['0%', '200%'] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        {steps.map((step, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 50, filter: 'blur(8px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: index * 0.15 }}
            className="relative z-20 flex flex-col items-center text-center group"
          >
            <div className="relative mb-8">
              {/* Glow ring */}
              <div className="absolute -inset-3 rounded-3xl bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-xl" style={{ background: step.glow }} />

              <div className={`relative w-20 h-20 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center text-white shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:shadow-xl border border-white/[0.1]`}>
                {step.icon}
              </div>

              {/* Step number badge */}
              <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 border border-white/[0.1] flex items-center justify-center text-[10px] font-bold text-white/80 shadow-lg">
                {step.step}
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-white/[0.06] bg-gradient-to-br from-white/[0.04] to-white/[0.01] p-8 backdrop-blur-xl transition-all duration-500 group-hover:border-white/[0.12] group-hover:bg-white/[0.06]">
              <h3 className="text-xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors duration-300">
                {step.title}
              </h3>
              <p className="text-sm text-white/45 leading-relaxed max-w-sm group-hover:text-white/60 transition-colors duration-300">
                {step.description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ type: 'spring', stiffness: 300, damping: 25, delay: 0.3 }}
        className="mt-20 text-center"
      >
        <Link href="/dashboard" className="inline-block">
          <motion.div
            whileHover={{ scale: 1.04, boxShadow: '0 0 40px rgba(34,211,238,0.25)' }}
            whileTap={{ scale: 0.97 }}
            className="rounded-2xl border border-white/[0.12] bg-white/[0.05] px-10 py-4 text-base font-medium text-white/80 backdrop-blur-xl transition-all hover:bg-white/[0.08] hover:border-cyan-500/30 cursor-pointer"
          >
            Try It Now — No Credit Card Required
            <svg className="inline-block ml-2 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </motion.div>
        </Link>
      </motion.div>
    </div>
  );
}
