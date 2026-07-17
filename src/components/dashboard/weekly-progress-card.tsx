'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';

interface DayData {
  day: string;
  cases: number;
}

const DEFAULT_WEEK: DayData[] = [
  { day: 'Mon', cases: 0 },
  { day: 'Tue', cases: 0 },
  { day: 'Wed', cases: 0 },
  { day: 'Thu', cases: 0 },
  { day: 'Fri', cases: 0 },
  { day: 'Sat', cases: 0 },
  { day: 'Sun', cases: 0 },
];

const barVariants = {
  hidden: { scaleY: 0 },
  visible: (i: number) => ({
    scaleY: 1,
    transition: { delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  }),
};

export default function WeeklyProgressCard() {
  const user = useAuthStore((s) => s.user);
  const [weekData, setWeekData] = useState<DayData[]>(DEFAULT_WEEK);
  const [lastWeekTotal, setLastWeekTotal] = useState(0);
  const [thisWeekTotal, setThisWeekTotal] = useState(0);
  const [trend, setTrend] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchWeekly() {
      try {
        const token = await user?.getIdToken();
        const res = await fetch('/api/billing/stats/weekly', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const json = await res.json();
        if (cancelled || !json.success) return;
        setWeekData(json.weekData ?? DEFAULT_WEEK);
        setLastWeekTotal(json.lastWeekTotal ?? 0);
        setThisWeekTotal(json.thisWeekTotal ?? 0);
        setTrend(json.trend ?? 0);
      } catch {
        // fall back to zeros — already the default state
      }
    }

    fetchWeekly();
    return () => { cancelled = true; };
  }, [user]);

  const total = thisWeekTotal || weekData.reduce((s, d) => s + d.cases, 0);
  const maxCases = Math.max(...weekData.map((d) => d.cases), 1);
  const pctChange = lastWeekTotal > 0 ? Math.round(trend) : 0;
  const trending = pctChange >= 0;

  const message =
    total === 0
      ? 'No cases yet this week \u2014 get started!'
      : total < 10
        ? 'Nice start! Keep the momentum going.'
        : total < 20
          ? 'Great week so far! You\'re on fire.'
          : 'Outstanding productivity!';

  return (
    <div className="w-full rounded-2xl border border-white/[0.08] bg-black/40 p-5 shadow-xl backdrop-blur-xl">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white/90">Weekly Activity</h3>
        <span
          className={`flex items-center gap-1 text-xs font-medium ${
            trending ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          {trending ? (
            <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
              <path d="M6 2L10 7H2L6 2Z" fill="currentColor" />
            </svg>
          ) : (
            <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
              <path d="M6 10L2 5H10L6 10Z" fill="currentColor" />
            </svg>
          )}
          {Math.abs(pctChange)}% vs last week
        </span>
      </div>

      {/* Bar chart */}
      <div className="mb-4 flex h-28 items-end gap-2">
        {weekData.map((d, i) => {
          const heightPct = d.cases === 0 ? 0 : (d.cases / maxCases) * 100;
          const active = d.cases > 0;

          return (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
              <motion.div
                custom={i}
                initial="hidden"
                animate="visible"
                variants={barVariants}
                style={{ height: `${heightPct}%` }}
                className={`w-full origin-bottom rounded-t-sm ${
                  active
                    ? 'bg-gradient-to-t from-cyan-500 to-violet-500 shadow-[0_0_10px_rgba(34,211,238,0.25)]'
                    : 'bg-white/5'
                }`}
              />
              <span className="text-[10px] text-white/40">{d.day}</span>
            </div>
          );
        })}
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between border-t border-white/[0.06] pt-3">
        <span className="text-xs text-white/50">
          <span className="font-semibold text-white/90">{total}</span> cases
          this week
        </span>
        <p className="max-w-[50%] text-right text-[11px] leading-tight text-white/40">
          {message}
        </p>
      </div>
    </div>
  );
}
