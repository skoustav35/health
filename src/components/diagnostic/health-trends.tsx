'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

const trendIcons: Record<string, React.ReactNode> = {
  bp: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19.5 12.572l-7.5 7.428-7.5-7.428A5 5 0 1 1 12 2a5 5 0 0 1 7.5 10.572" />
      <path d="M12 6v2" /><path d="m7.5 10.5 2-2" /><path d="m14.5 10.5-2-2" />
    </svg>
  ),
  bg: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
    </svg>
  ),
  hr: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  ),
  spo2: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22a5 5 0 0 0 5-5c0-3-2.5-6-5-8-2.5 2-5 5-5 8a5 5 0 0 0 5 5z" />
      <path d="M12 13V6" /><path d="M9 9l3-3 3 3" />
    </svg>
  ),
  weight: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="5" r="3" />
      <path d="M6.5 8a2 2 0 0 0-1.905 1.46L2.1 18.23A2 2 0 0 0 4 21h16a2 2 0 0 0 1.9-2.77l-2.5-8.77A2 2 0 0 0 17.5 8z" />
    </svg>
  ),
  temp: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
    </svg>
  ),
};

const MOCK_TRENDS = [
  { id: 'bp', name: 'Blood Pressure', value: '120/80', unit: 'mmHg', status: 'normal' as const, trend: 'stable' as const, gradient: 'from-rose-500 to-pink-500', glow: 'rgba(244,63,94,0.12)', bars: [65, 72, 68, 75, 70, 78, 74, 72, 76, 71] },
  { id: 'bg', name: 'Blood Sugar', value: '95', unit: 'mg/dL', status: 'normal' as const, trend: 'down' as const, gradient: 'from-amber-500 to-orange-500', glow: 'rgba(245,158,11,0.12)', bars: [80, 75, 70, 68, 65, 62, 58, 55, 52, 50] },
  { id: 'hr', name: 'Heart Rate', value: '72', unit: 'bpm', status: 'normal' as const, trend: 'stable' as const, gradient: 'from-red-500 to-rose-500', glow: 'rgba(239,68,68,0.12)', bars: [60, 62, 58, 65, 63, 60, 64, 61, 63, 62] },
  { id: 'spo2', name: 'SpO2', value: '98', unit: '%', status: 'normal' as const, trend: 'up' as const, gradient: 'from-cyan-500 to-blue-500', glow: 'rgba(34,211,238,0.12)', bars: [85, 87, 88, 90, 91, 92, 93, 94, 95, 96] },
  { id: 'weight', name: 'Weight', value: '75.2', unit: 'kg', status: 'warning' as const, trend: 'up' as const, gradient: 'from-violet-500 to-purple-500', glow: 'rgba(139,92,246,0.12)', bars: [70, 71, 72, 73, 73.5, 74, 74.5, 74.8, 75, 75.2] },
  { id: 'temp', name: 'Temperature', value: '98.6', unit: '°F', status: 'normal' as const, trend: 'stable' as const, gradient: 'from-teal-500 to-emerald-500', glow: 'rgba(20,184,166,0.12)', bars: [50, 52, 51, 53, 52, 51, 52, 53, 52, 51] },
];

const trendLabels = { up: 'Rising', down: 'Falling', stable: 'Stable' };

export const HealthTrends = () => {
  const [period, setPeriod] = useState('30D');

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Health Trends</h2>
          <p className="text-sm text-white/35 mt-1">Track your vital signs over time</p>
        </div>
        
        <div className="flex bg-white/[0.03] p-1 rounded-xl border border-white/[0.06]">
          {['7D', '30D', '90D', 'ALL'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`relative px-4 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 ${
                period === p
                  ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-white/[0.08] text-white'
                  : 'text-white/35 hover:text-white/60'
              }`}
            >
              <span className="relative z-10">{p}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Vital Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {MOCK_TRENDS.map((trend, i) => {
          const isWarning = trend.status === 'warning';
          const maxBar = Math.max(...trend.bars);
          const normalizedBars = trend.bars.map((b) => (b / maxBar) * 100);

          return (
            <motion.div
              key={trend.id}
              initial={{ opacity: 0, y: 30, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: i * 0.08, type: 'spring', stiffness: 260, damping: 24 }}
              whileHover={{ y: -4, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
              className="group relative rounded-2xl p-[1px] transition-shadow duration-500"
            >
              {/* Gradient border */}
              <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${trend.gradient} opacity-[0.08] group-hover:opacity-[0.2] transition-opacity duration-500`} />

              {/* Hover glow */}
              <div
                className="absolute -inset-1 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-xl -z-10"
                style={{ background: trend.glow }}
              />

              <div className="relative rounded-2xl bg-gradient-to-br from-[#0c1120] to-[#0a0e1a] p-5 backdrop-blur-2xl overflow-hidden">
                {/* Top highlight */}
                <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                {/* Header row */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${trend.gradient} text-white/90 shadow-lg transition-all duration-500 group-hover:scale-110`}
                      style={{ boxShadow: `0 4px 15px ${trend.glow}` }}
                    >
                      {trendIcons[trend.id]}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white/50 uppercase tracking-wider">{trend.name}</p>
                    </div>
                  </div>
                  <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isWarning ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'
                  }`}>
                    {trend.trend === 'up' ? (
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M12 19V5m0 0l-5 5m5-5l5 5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    ) : trend.trend === 'down' ? (
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14m0 0l5-5m-5 5l-5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    ) : (
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M5 12h14" strokeLinecap="round" /></svg>
                    )}
                    {trendLabels[trend.trend]}
                  </div>
                </div>

                {/* Value */}
                <div className="flex items-baseline gap-2 mb-5">
                  <span className={`text-3xl font-extrabold tracking-tight ${isWarning ? 'text-amber-400' : 'text-white'}`}>
                    {trend.value}
                  </span>
                  <span className="text-sm text-white/30 font-medium">{trend.unit}</span>
                </div>

                {/* Animated Sparkline */}
                <div className="h-10 flex items-end gap-[3px]">
                  {normalizedBars.map((h, idx) => (
                    <motion.div
                      key={idx}
                      className={`flex-1 rounded-t-sm bg-gradient-to-t ${trend.gradient}`}
                      initial={{ height: 0 }}
                      animate={{ height: `${h}%` }}
                      transition={{ delay: 0.3 + idx * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      style={{ opacity: 0.4 + (h / 100) * 0.6 }}
                    />
                  ))}
                </div>

                {/* Time labels */}
                <div className="flex justify-between mt-1.5">
                  <span className="text-[9px] text-white/15">{period === '7D' ? '7d ago' : period === '30D' ? '30d ago' : period === '90D' ? '90d ago' : 'Start'}</span>
                  <span className="text-[9px] text-white/15">Now</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Premium: Full Health Trends & Predictions */}
      <a
        href="/dashboard/premium?feature=health-trends"
        className="flex items-center justify-center gap-2 py-3 rounded-xl border border-cyan-500/20 bg-gradient-to-r from-cyan-500/5 to-violet-500/5 text-sm text-cyan-400 hover:text-cyan-300 hover:border-cyan-500/40 transition-all"
      >
        <span>📈</span>
        <span>Full AI Predictions & 90-Day Forecast</span>
        <span className="text-[10px] text-white/30">→</span>
      </a>

      {/* Connect Wearables CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 24 }}
        className="relative rounded-2xl p-[1px] border border-dashed border-white/[0.08]"
      >
        <div className="relative rounded-2xl bg-gradient-to-br from-white/[0.02] to-transparent p-8 text-center overflow-hidden">
          {/* Background glow */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[200px] w-[300px] rounded-full bg-cyan-500/[0.04] blur-[80px]" />
          </div>

          <div className="relative z-10">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/15 to-blue-500/15 border border-cyan-500/10 mb-4">
              <svg className="w-6 h-6 text-cyan-400/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Connect Wearables</h3>
            <p className="text-sm text-white/35 mb-5 max-w-md mx-auto leading-relaxed">
              Sync data automatically from Apple Health, Google Fit, and supported smartwatches for real-time vital tracking.
            </p>
            <button className="px-6 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm font-semibold text-white/60 hover:text-white/80 hover:bg-white/[0.1] hover:border-white/[0.15] transition-all duration-300">
              Coming Soon
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
