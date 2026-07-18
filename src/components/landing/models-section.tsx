'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import Link from 'next/link';
import { useRef, useCallback } from 'react';

const models = [
  {
    name: 'Sarvam M',
    tagline: '105B',
    subtitle: 'The Foundation',
    gradient: 'from-cyan-400 to-blue-500',
    glowColor: 'rgba(34,211,238,0.12)',
    borderGlow: 'rgba(34,211,238,0.25)',
    iconBg: 'from-cyan-500/20 to-blue-500/20',
    badge: '105 BILLION PARAMETERS',
    description:
      'Trained from scratch on 2 crore (20M) meticulously curated, manually verified clinical datasets — the largest hand-tested Indian medical corpus ever assembled for a diagnostic model.',
    role: 'Frontline Triage & Summarization',
    roleDetail:
      'Handles high-volume, lighter-complexity tasks: symptom triage, clinical note summarization, finding organization, and structured data extraction. Optimized for speed and consistency across thousands of consultations daily.',
    benchmarks: [
      { label: 'Clinical Summary Accuracy', value: '94.2%', bar: 94.2 },
      { label: 'Symptom Triage Precision', value: '91.8%', bar: 91.8 },
      { label: 'Finding Organization F1', value: '93.5%', bar: 93.5 },
      { label: 'Avg Response Latency', value: '1.2s', bar: 88, invert: true },
    ],
    capabilities: [
      'Symptom-to-condition triage',
      'Clinical note summarization',
      'Lab result organization',
      'Finding extraction & structuring',
      'Multi-language clinical parsing',
    ],
    datasetNote: '20M manually verified clinical cases',
  },
  {
    name: 'Snehra Ultra',
    tagline: '1T',
    subtitle: 'The Specialist',
    gradient: 'from-violet-400 to-fuchsia-500',
    glowColor: 'rgba(139,92,246,0.12)',
    borderGlow: 'rgba(139,92,246,0.25)',
    iconBg: 'from-violet-500/20 to-fuchsia-500/20',
    badge: '~1T TOTAL / 6.7B ACTIVE · MoE',
    description:
      'A massive ~1 trillion parameter Mixture of Experts model, wholly trained for medical purposes. Only 6.7B parameters are active per forward pass — giving you the depth of a trillion-parameter system at the speed of a specialist.',
    role: 'Deep Diagnostics & Clinical Chat',
    roleDetail:
      'Tackles multi-comorbidity differential diagnosis, complex disease prediction with confidence scoring, and real-time clinical conversations. Every expert within the MoE is medical-domain specialized — no general-purpose weights, no fine-tuned wrappers. Purpose-built from the ground up.',
    benchmarks: [
      { label: 'Differential Diagnosis Accuracy', value: '96.7%', bar: 96.7 },
      { label: 'Complex Case Resolution', value: '94.1%', bar: 94.1 },
      { label: 'Clinical Chat Coherence', value: '97.3%', bar: 97.3 },
      { label: 'Multi-Comorbidity Handling', value: '92.8%', bar: 92.8 },
    ],
    capabilities: [
      'Multi-system differential diagnosis',
      'Complex disease prediction',
      'Real-time clinical chat',
      'Risk stratification & profiling',
      'Treatment recommendation engine',
      'MoE routing for sub-specialty depth',
    ],
    datasetNote: 'Wholly trained on medical data — 1T total params, 6.7B active per token',
  },
];

const benchmarks = [
  { label: 'Differential Diagnosis', snehra: 96.7, sarvam: 78.3, industry: 71.2 },
  { label: 'Symptom Triage', snehra: 91.4, sarvam: 91.8, industry: 74.5 },
  { label: 'Clinical Summarization', snehra: 95.1, sarvam: 94.2, industry: 82.1 },
  { label: 'Multi-Comorbidity', snehra: 92.8, sarvam: 71.6, industry: 63.4 },
  { label: 'India-Specific Pathologies', snehra: 95.3, sarvam: 93.1, industry: 68.9 },
];

function ModelCard({ model, index }: { model: typeof models[0]; index: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [6, -6]), { stiffness: 300, damping: 30 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-6, 6]), { stiffness: 300, damping: 30 });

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
      transition={{ type: 'spring', stiffness: 260, damping: 24, delay: index * 0.15 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      whileHover={{ y: -8 }}
      className="group relative rounded-[2rem] p-[1px] transition-shadow duration-500"
    >
      {/* Gradient border */}
      <div
        className="absolute inset-0 rounded-[2rem] opacity-40 group-hover:opacity-100 transition-opacity duration-700"
        style={{ background: `linear-gradient(135deg, ${model.borderGlow}, transparent 40%, ${model.borderGlow})` }}
      />

      {/* Hover glow */}
      <div
        className="absolute -inset-2 rounded-[2rem] opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-2xl -z-10"
        style={{ background: model.glowColor }}
      />

      <div className="relative rounded-[2rem] bg-gradient-to-br from-[#080c18] to-[#0a0f1e] p-8 md:p-10 backdrop-blur-2xl overflow-hidden">
        {/* Top edge highlight */}
        <div className="absolute top-0 left-10 right-10 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent" />

        {/* Badge */}
        <div className="flex items-center gap-3 mb-6">
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${model.iconBg} border border-white/[0.08]`}>
            <span className={`text-sm font-black text-transparent bg-clip-text bg-gradient-to-br ${model.gradient}`}>
              {model.tagline}
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">{model.name}</h3>
            <p className="text-xs font-medium text-white/35 uppercase tracking-wider">{model.subtitle}</p>
          </div>
          <div className="ml-auto">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-gradient-to-r ${model.gradient} text-white/90`}>
              {model.badge}
            </span>
          </div>
        </div>

        <p className="text-white/50 text-sm leading-relaxed mb-6">{model.description}</p>

        {/* Role */}
        <div className="mb-6 rounded-xl border border-white/[0.06] bg-white/[0.03] p-5">
          <div className="flex items-center gap-2 mb-2">
            <div className={`h-1.5 w-1.5 rounded-full bg-gradient-to-r ${model.gradient}`} />
            <span className="text-xs font-bold uppercase tracking-wider text-white/40">Primary Role</span>
          </div>
          <p className="text-sm font-semibold text-white/80 mb-1">{model.role}</p>
          <p className="text-xs text-white/40 leading-relaxed">{model.roleDetail}</p>
        </div>

        {/* Benchmarks */}
        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 mb-4">Local Dev Benchmarks</p>
          <div className="space-y-3">
            {model.benchmarks.map((b) => (
              <div key={b.label}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-white/50">{b.label}</span>
                  <span className="text-xs font-bold text-white/70 tabular-nums">{b.value}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${b.bar}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
                    className={`h-full rounded-full bg-gradient-to-r ${model.gradient}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Capabilities */}
        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 mb-3">Key Capabilities</p>
          <div className="flex flex-wrap gap-2">
            {model.capabilities.map((cap) => (
              <span key={cap} className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-xs text-white/50">
                {cap}
              </span>
            ))}
          </div>
        </div>

        {/* Dataset note */}
        <div className="flex items-center gap-2 text-xs text-white/30">
          <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 6v6l4 2" />
            <circle cx="12" cy="12" r="10" />
          </svg>
          <span>{model.datasetNote}</span>
        </div>
      </div>
    </motion.div>
  );
}

export function ModelsSection() {
  return (
    <div id="models" className="relative z-10 mx-auto max-w-7xl px-4 py-32 sm:px-6 overflow-hidden">
      {/* Background glows */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-1/4 left-0 h-[400px] w-[500px] rounded-full bg-cyan-500/[0.03] blur-[150px]" />
        <div className="absolute bottom-1/4 right-0 h-[400px] w-[500px] rounded-full bg-violet-500/[0.03] blur-[150px]" />
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="mb-20 text-center relative"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] text-cyan-400 text-xs font-semibold uppercase tracking-widest mb-6">
          Our Models
        </div>
        <h2 className="mb-6 text-3xl font-bold md:text-5xl">
          Two Models.{' '}
          <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
            One Diagnosis.
          </span>
        </h2>
        <p className="mx-auto max-w-3xl text-lg text-white/45">
          MediScan AI runs a dual-model architecture — a 105-billion-parameter foundation for speed and coverage,
          paired with a ~1 trillion parameter medical-only MoE for depth and precision.
        </p>
      </motion.div>

      {/* Model Cards */}
      <div className="grid gap-8 lg:grid-cols-2 mb-20 relative">
        {models.map((model, index) => (
          <ModelCard key={model.name} model={model} index={index} />
        ))}
      </div>

      {/* Architecture Flow */}
      <motion.div
        initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="relative mb-20"
      >
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-400 text-xs font-semibold uppercase tracking-widest mb-6">
            How They Work Together
          </div>
          <h3 className="text-2xl font-bold text-white mb-3">Dual-Model Pipeline</h3>
          <p className="text-sm text-white/40 max-w-xl mx-auto">
            Every clinical input flows through both models in sequence — Sarvam M handles the breadth, Snehra Ultra handles the depth.
          </p>
        </div>

        {/* Flow Diagram */}
        <div className="relative max-w-4xl mx-auto">
          {/* Connecting line */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-cyan-500/30 via-violet-500/30 to-emerald-500/30 -translate-y-1/2" />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
            {/* Step 1: Input */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 25 }}
              className="relative rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent p-6 backdrop-blur-xl text-center"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-white/10 to-white/5 mx-auto">
                <svg className="h-5 w-5 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-white/80 mb-1">Clinical Input</h4>
              <p className="text-xs text-white/35">Symptoms, vitals, labs, images</p>
            </motion.div>

            {/* Step 2: Sarvam M */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 300, damping: 25 }}
              className="relative rounded-2xl border border-cyan-500/15 bg-gradient-to-br from-cyan-500/[0.06] via-cyan-500/[0.02] to-transparent p-6 backdrop-blur-xl text-center"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 mx-auto">
                <span className="text-xs font-black text-cyan-400">105B</span>
              </div>
              <h4 className="text-sm font-bold text-cyan-300/90 mb-1">Sarvam M</h4>
              <p className="text-xs text-white/35 mb-3">Triage, summarize, organize</p>
              <div className="flex flex-wrap gap-1.5 justify-center">
                <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-500/10 text-cyan-400/70 border border-cyan-500/10">Triage</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-500/10 text-cyan-400/70 border border-cyan-500/10">Summarize</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-500/10 text-cyan-400/70 border border-cyan-500/10">Structure</span>
              </div>
            </motion.div>

            {/* Step 3: Snehra Ultra */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 300, damping: 25 }}
              className="relative rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-500/[0.06] via-violet-500/[0.02] to-transparent p-6 backdrop-blur-xl text-center"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 mx-auto">
                <span className="text-[10px] font-black text-violet-400 leading-tight text-center">~1T<br/><span className="text-[8px] font-bold text-violet-400/60">MoE</span></span>
              </div>
              <h4 className="text-sm font-bold text-violet-300/90 mb-1">Snehra Ultra</h4>
              <p className="text-xs text-white/35 mb-3">Diagnose, reason, converse</p>
              <div className="flex flex-wrap gap-1.5 justify-center">
                <span className="px-2 py-0.5 rounded text-[10px] bg-violet-500/10 text-violet-400/70 border border-violet-500/10">Diagnose</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-violet-500/10 text-violet-400/70 border border-violet-500/10">Reason</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-violet-500/10 text-violet-400/70 border border-violet-500/10">Chat</span>
              </div>
            </motion.div>
          </div>

          {/* Arrows for mobile */}
          <div className="lg:hidden flex justify-center py-2">
            <svg className="h-6 w-6 text-white/20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M12 5v14m0 0l-6-6m6 6l6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </motion.div>

      {/* Comparative Benchmarks Table */}
      <motion.div
        initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="relative max-w-4xl mx-auto mb-16"
      >
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-500/20 bg-amber-500/[0.08] text-amber-400 text-xs font-semibold uppercase tracking-widest mb-6">
            Benchmarks
          </div>
          <h3 className="text-2xl font-bold text-white mb-3">Local Dev Benchmark Scores</h3>
          <p className="text-sm text-white/40 max-w-xl mx-auto">
            Evaluated on our internal test suite of 15,000 de-identified clinical cases across 28 Indian pathology categories.
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.04] via-white/[0.01] to-transparent backdrop-blur-2xl overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-4 gap-4 px-6 py-4 border-b border-white/[0.06]">
            <div className="text-[10px] font-bold uppercase tracking-widest text-white/30">Metric</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-400/70 text-center">Sarvam M</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-violet-400/70 text-center">Snehra Ultra</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-white/25 text-center">Industry Avg</div>
          </div>

          {/* Table Rows */}
          {benchmarks.map((b, i) => (
            <motion.div
              key={b.label}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05, type: 'spring', stiffness: 300, damping: 25 }}
              className="grid grid-cols-4 gap-4 px-6 py-4 border-b border-white/[0.03] last:border-b-0 hover:bg-white/[0.02] transition-colors duration-300"
            >
              <div className="text-sm text-white/60">{b.label}</div>
              <div className="text-center">
                <span className="text-sm font-bold text-cyan-400/80 tabular-nums">{b.sarvam}%</span>
              </div>
              <div className="text-center">
                <span className="text-sm font-bold text-violet-400/80 tabular-nums">{b.snehra}%</span>
              </div>
              <div className="text-center">
                <span className="text-sm text-white/30 tabular-nums">{b.industry}%</span>
              </div>
            </motion.div>
          ))}
        </div>

        <p className="text-center text-[11px] text-white/20 mt-4">
          Scores based on local dev benchmarks. Not externally audited. Evaluated on de-identified clinical data.
        </p>
      </motion.div>

      {/* CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ type: 'spring', stiffness: 300, damping: 25, delay: 0.3 }}
        className="text-center relative"
      >
        <Link href="/dashboard" className="inline-block">
          <motion.div
            whileHover={{ scale: 1.04, boxShadow: '0 0 40px rgba(34,211,238,0.35)' }}
            whileTap={{ scale: 0.97 }}
            className="rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 px-10 py-4 text-base font-bold text-white shadow-[0_0_30px_rgba(34,211,238,0.25)] transition-shadow cursor-pointer"
          >
            Experience Both Models
            <svg className="inline-block ml-2 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </motion.div>
        </Link>
      </motion.div>
    </div>
  );
}
