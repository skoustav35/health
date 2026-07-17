'use client';

import { useMemo, useSyncExternalStore, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { CREDIT_PACKS } from '@/lib/billing';
import { trackConversion } from '@/components/layout/analytics';
import { formatPriceRaw, getCurrency, type Currency } from '@/lib/currency';

const noopSubscribe = () => () => {};
const getServerCurrency = () => 'INR' as Currency;

const CITY_ASSUMPTIONS = {
  mumbai: { label: 'Mumbai', consultFee: 900, minuteValue: 16, followUpLift: 0.12 },
  delhi: { label: 'Delhi', consultFee: 820, minuteValue: 14, followUpLift: 0.11 },
  hyderabad: { label: 'Hyderabad', consultFee: 720, minuteValue: 12, followUpLift: 0.1 },
} as const;

type CityKey = keyof typeof CITY_ASSUMPTIONS;

export function RoiCalculatorSection() {
  const [city, setCity] = useState<CityKey>('mumbai');
  const [monthlyPatients, setMonthlyPatients] = useState(180);
  const [aiAssistRate, setAiAssistRate] = useState(35);
  const [minutesSavedPerCase, setMinutesSavedPerCase] = useState(7);

  const mountedCurrency = useSyncExternalStore(
    noopSubscribe,
    () => getCurrency(),
    getServerCurrency,
  );

  const fmt = (amountInInr: number) => formatPriceRaw(amountInInr, mountedCurrency);

  const model = CITY_ASSUMPTIONS[city];

  const metrics = useMemo(() => {
    const aiCases = Math.round(monthlyPatients * (aiAssistRate / 100));
    const monthlyTimeSavedMinutes = aiCases * minutesSavedPerCase;
    const opsValue = Math.round(monthlyTimeSavedMinutes * model.minuteValue);
    const followUpRevenue = Math.round(aiCases * model.followUpLift * model.consultFee);
    const estimatedValue = opsValue + followUpRevenue;
    const recommendedPack = CREDIT_PACKS.find((pack) => pack.credits >= Math.max(aiCases, 1)) ?? CREDIT_PACKS[CREDIT_PACKS.length - 1];
    const paybackMultiple = recommendedPack.priceInInr > 0 ? (estimatedValue / recommendedPack.priceInInr).toFixed(1) : '0.0';

    return { aiCases, monthlyTimeSavedMinutes, opsValue, followUpRevenue, estimatedValue, recommendedPack, paybackMultiple };
  }, [aiAssistRate, minutesSavedPerCase, model, monthlyPatients]);

  return (
    <section id="roi-calculator" className="relative z-10 mx-auto max-w-7xl px-4 py-28 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="grid gap-0 rounded-[2rem] border border-white/[0.06] bg-gradient-to-br from-white/[0.04] via-white/[0.01] to-transparent shadow-[0_30px_90px_rgba(2,6,23,0.45)] backdrop-blur-2xl lg:grid-cols-[1fr_0.95fr] overflow-hidden"
      >
        {/* Left panel */}
        <div className="space-y-6 p-8 lg:p-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-300/80">
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              Clinic ROI Planner
            </div>
            <h2 className="mt-5 text-3xl font-bold text-white md:text-4xl leading-tight">
              Estimate what MediScan can return before you buy credits
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/40 md:text-lg">
              Model time saved, follow-up recovery, and the best-fit pack for your city-level workflow. Tuned for Indian private clinics, not generic SaaS math.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 hover:border-white/[0.12] transition-colors duration-300">
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/35 font-semibold">City</span>
              <select
                value={city}
                onChange={(event) => setCity(event.target.value as CityKey)}
                className="mt-3 w-full rounded-xl border border-white/[0.08] bg-black/30 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/20"
              >
                {Object.entries(CITY_ASSUMPTIONS).map(([value, details]) => (
                  <option key={value} value={value} className="bg-slate-950">{details.label}</option>
                ))}
              </select>
            </label>

            <label className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 hover:border-white/[0.12] transition-colors duration-300">
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/35 font-semibold">Monthly patients</span>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-3xl font-bold text-white">{monthlyPatients}</span>
                <span className="text-[10px] text-white/35">patients/month</span>
              </div>
              <input type="range" min={40} max={800} step={10} value={monthlyPatients} onChange={(e) => setMonthlyPatients(Number(e.target.value))} className="mt-4 w-full accent-cyan-400 h-1.5" />
            </label>

            <label className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 hover:border-white/[0.12] transition-colors duration-300">
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/35 font-semibold">AI-assisted share</span>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-3xl font-bold text-white">{aiAssistRate}%</span>
                <span className="text-[10px] text-white/35">of visits</span>
              </div>
              <input type="range" min={10} max={100} step={5} value={aiAssistRate} onChange={(e) => setAiAssistRate(Number(e.target.value))} className="mt-4 w-full accent-violet-400 h-1.5" />
            </label>

            <label className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 hover:border-white/[0.12] transition-colors duration-300">
              <span className="text-[10px] uppercase tracking-[0.22em] text-white/35 font-semibold">Minutes saved per case</span>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-3xl font-bold text-white">{minutesSavedPerCase}</span>
                <span className="text-[10px] text-white/35">minutes</span>
              </div>
              <input type="range" min={3} max={15} step={1} value={minutesSavedPerCase} onChange={(e) => setMinutesSavedPerCase(Number(e.target.value))} className="mt-4 w-full accent-emerald-400 h-1.5" />
            </label>
          </div>
        </div>

        {/* Right panel — results */}
        <div className="relative p-8 lg:p-10 bg-gradient-to-br from-cyan-500/[0.08] via-slate-950/60 to-violet-500/[0.08] border-t lg:border-t-0 lg:border-l border-white/[0.06]">
          {/* Top highlight */}
          <div className="absolute top-0 left-10 right-10 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />

          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-cyan-200/60 font-semibold">Estimated monthly value</div>
              <div className="mt-3 text-4xl font-black text-white md:text-5xl tabular-nums">
                {fmt(metrics.estimatedValue)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-right backdrop-blur-xl">
              <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">Recommended pack</div>
              <div className="mt-2 text-sm font-semibold text-white">{metrics.recommendedPack.name}</div>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              { label: 'AI-assisted cases', value: String(metrics.aiCases) },
              { label: 'Time saved', value: `${metrics.monthlyTimeSavedMinutes.toLocaleString('en-IN')} min` },
              { label: 'Ops capacity value', value: fmt(metrics.opsValue) },
              { label: 'Follow-up recovery', value: fmt(metrics.followUpRevenue) },
            ].map((item, i) => (
              <div key={i} className="rounded-2xl border border-white/[0.06] bg-black/20 p-4">
                <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">{item.label}</div>
                <div className="mt-2 text-xl font-bold text-white tabular-nums">{item.value}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.06] p-4">
            <div className="text-[10px] uppercase tracking-[0.18em] text-emerald-200/60 font-semibold">Pack economics</div>
            <p className="mt-2 text-sm leading-6 text-white/55">
              Recommended spend: {fmt(metrics.recommendedPack.priceInInr)} for {metrics.recommendedPack.credits} credits.
              That implies roughly {metrics.paybackMultiple}x estimated monthly value on the modeled workflow.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="#pricing"
              onClick={() => trackConversion('roi_pricing_viewed', { city: model.label, monthly_patients: monthlyPatients, ai_cases: metrics.aiCases })}
            >
              <motion.div
                whileHover={{ scale: 1.03, boxShadow: '0 0 30px rgba(34,211,238,0.3)' }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-[0_0_20px_rgba(34,211,238,0.2)] cursor-pointer"
              >
                View matching pricing
              </motion.div>
            </Link>
            <div className="inline-flex items-center rounded-2xl border border-white/[0.06] px-5 py-3 text-[11px] text-white/35">
              Assumes assisted cases improve documentation throughput and follow-up conversion, not clinical outcomes.
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
