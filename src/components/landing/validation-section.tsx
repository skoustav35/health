'use client';

import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect, useRef } from 'react';

const stats = [
  { value: 500, suffix: '+', label: 'Reports Generated', color: 'from-cyan-400 to-blue-500' },
  { value: 4.8, suffix: '★', label: 'Average Rating', color: 'from-amber-400 to-orange-500', decimals: 1 },
  { value: 50, suffix: '+', label: 'Clinics Onboarded', color: 'from-violet-400 to-fuchsia-500' },
  { value: 99.9, suffix: '%', label: 'Platform Uptime', color: 'from-emerald-400 to-teal-500', decimals: 1 },
];

const features = [
  'Google Cloud Vertex AI Integration',
  'Role-Based Clinic Workspaces',
  'PII Redaction Before AI Chat',
  'High-Fidelity 3D Visual Interfaces',
];

function AnimatedCounter({ value, suffix = '', decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => {
    if (decimals > 0) return v.toFixed(decimals) + suffix;
    return Math.round(v) + suffix;
  });
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(count, value, {
      duration: 2,
      ease: [0.22, 1, 0.36, 1],
    });
    return controls.stop;
  }, [count, value]);

  useEffect(() => {
    const unsubscribe = rounded.on('change', (v) => {
      if (ref.current) ref.current.textContent = v;
    });
    return unsubscribe;
  }, [rounded]);

  return <span ref={ref}>{decimals > 0 ? '0.' + '0'.repeat(decimals) + suffix : '0' + suffix}</span>;
}

export function ValidationSection() {
  return (
    <div className="relative z-10 py-28 border-y border-white/[0.04] bg-transparent overflow-hidden">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/4 h-[300px] w-[400px] rounded-full bg-violet-500/[0.04] blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-[300px] w-[400px] rounded-full bg-cyan-500/[0.04] blur-[120px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-violet-500/20 bg-violet-500/[0.08] text-violet-400 text-xs font-semibold uppercase tracking-widest mb-6">
              Architecture
            </div>
            <h2 className="text-3xl md:text-5xl font-bold mb-6 leading-tight">
              Clinical Workflow{' '}
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400">
                Architecture
              </span>
            </h2>
            <p className="text-lg text-white/45 mb-8 leading-relaxed">
              Built for clinicians who need AI assistance with guardrails. MediScan AI combines Firebase authentication, server-side credit accounting, Stripe checkout, and clinic audit trails so every generated output stays reviewable.
            </p>

            <ul className="space-y-4 mb-8">
              {features.map((item, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, type: 'spring', stiffness: 300, damping: 25 }}
                  className="flex items-center gap-3 text-white/70 group"
                >
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/25 transition-colors duration-300">
                    <svg className="h-3 w-3 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="group-hover:text-white/90 transition-colors duration-300">{item}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          <div className="grid grid-cols-2 gap-5">
            {stats.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }}
                whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                viewport={{ once: true }}
                transition={{ type: 'spring', stiffness: 260, damping: 24, delay: i * 0.1 }}
                whileHover={{ y: -4, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
                className="group relative rounded-[1.5rem] p-6 text-center border border-white/[0.06] bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent backdrop-blur-2xl transition-all duration-500 hover:border-white/[0.12] hover:shadow-[0_15px_40px_rgba(0,0,0,0.3)]"
              >
                {/* Top highlight */}
                <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                <div className={`text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br ${stat.color} mb-2 tabular-nums`}>
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} decimals={stat.decimals} />
                </div>
                <div className="text-xs font-medium text-white/35 uppercase tracking-wider group-hover:text-white/50 transition-colors duration-300">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
