'use client';

import { motion } from 'framer-motion';

const testimonials = [
  {
    name: 'Dr. Priya Sharma',
    role: 'Cardiologist',
    clinic: 'Apollo Clinics, Mumbai',
    initials: 'PS',
    gradient: 'from-cyan-500 to-blue-600',
    stars: 5,
    quote:
      'MediScan AI has transformed how I review patient vitals. The structured diagnostic reports save me 30 minutes per consultation and the differential diagnosis suggestions are remarkably thorough.',
  },
  {
    name: 'Dr. Rajesh Patel',
    role: 'General Physician',
    clinic: 'City Health Centre, Hyderabad',
    initials: 'RP',
    gradient: 'from-violet-500 to-fuchsia-600',
    stars: 5,
    quote:
      'The clinic intake engine is brilliant. My patients get faster assessments, and I have a clear audit trail for every case. The SOAP note export is a game-changer for record keeping.',
  },
  {
    name: 'Dr. Ananya Gupta',
    role: 'Pulmonologist',
    clinic: 'AIIMS, Delhi',
    initials: 'AG',
    gradient: 'from-emerald-500 to-teal-600',
    stars: 5,
    quote:
      'The imaging analysis paired with structured vitals gives me confidence in my differential diagnoses. A must-have tool for any modern medical practice in India.',
  },
];

function StarRating({ count, delay }: { count: number; delay: number }) {
  return (
    <div className="mb-6 flex gap-0.5">
      {Array.from({ length: count }).map((_, i) => (
        <motion.svg
          key={i}
          initial={{ opacity: 0, scale: 0, rotate: -30 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={{ once: true }}
          transition={{ delay: delay + i * 0.06, type: 'spring', stiffness: 500, damping: 15 }}
          className="h-4.5 w-4.5 text-amber-400"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </motion.svg>
      ))}
    </div>
  );
}

export function TestimonialsSection() {
  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-32 sm:px-6">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[800px] rounded-full bg-amber-500/[0.03] blur-[150px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="mb-20 text-center relative z-10"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-500/20 bg-amber-500/[0.08] text-amber-400 text-xs font-semibold uppercase tracking-widest mb-6">
          Testimonials
        </div>
        <h2 className="mb-6 text-3xl font-bold md:text-5xl">
          Trusted by{' '}
          <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 bg-clip-text text-transparent">
            Clinicians Across India
          </span>
        </h2>
        <p className="mx-auto max-w-3xl text-lg text-white/45">
          Hear from doctors who use MediScan AI to enhance their clinical workflows every day.
        </p>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-3 relative z-10">
        {testimonials.map((t, index) => (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, y: 60, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: index * 0.12 }}
            whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
            className="group relative flex flex-col rounded-[1.75rem] border border-white/[0.06] bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent p-8 backdrop-blur-2xl transition-all duration-500 hover:border-white/[0.12] hover:shadow-[0_20px_60px_rgba(0,0,0,0.3)]"
          >
            {/* Top edge highlight */}
            <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-white/[0.1] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

            {/* Quote mark */}
            <div className="absolute right-6 top-6 text-6xl font-black text-white/[0.03] leading-none select-none group-hover:text-white/[0.06] transition-colors duration-500">&ldquo;</div>

            <StarRating count={t.stars} delay={index * 0.12} />

            <p className="mb-8 flex-1 text-sm leading-relaxed text-white/50 group-hover:text-white/65 transition-colors duration-300 italic">
              &ldquo;{t.quote}&rdquo;
            </p>

            <div className="flex items-center gap-3 border-t border-white/[0.06] pt-6">
              <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br ${t.gradient} text-xs font-bold text-white shadow-lg ring-2 ring-white/[0.08]`}>
                {t.initials}
              </div>
              <div>
                <p className="text-sm font-semibold text-white/90">{t.name}</p>
                <p className="text-xs text-white/35">
                  {t.role} &middot; {t.clinic}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
