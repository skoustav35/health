'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useReportStore } from '@/store/report-store';
import { ReportType } from '@/types';
import { staggerContainer, staggerItem } from '@/lib/animations';

// ============================================
// BADGE DEFINITIONS
// ============================================
interface BadgeDef {
  id: string;
  label: string;
  description: string;
  icon: string;
  gradient: string;
  glow: string;
  earned: boolean;
}

function buildBadges(stats: {
  totalAnalyses: number;
  totalShares: number;
  currentStreak: number;
}): BadgeDef[] {
  const { totalAnalyses, totalShares, currentStreak } = stats;

  return [
    {
      id: 'first-analysis',
      label: 'First Analysis',
      description: 'Completed your first diagnostic analysis',
      icon: '🔬',
      gradient: 'from-cyan-500 to-cyan-600',
      glow: 'shadow-[0_0_20px_rgba(6,182,212,0.4)]',
      earned: totalAnalyses >= 1,
    },
    {
      id: 'ten-analyses',
      label: '10 Analyses',
      description: 'Completed 10 diagnostic analyses',
      icon: '🧬',
      gradient: 'from-violet-500 to-violet-600',
      glow: 'shadow-[0_0_20px_rgba(139,92,246,0.4)]',
      earned: totalAnalyses >= 10,
    },
    {
      id: 'fifty-analyses',
      label: '50 Analyses',
      description: 'Completed 50 diagnostic analyses',
      icon: '🧪',
      gradient: 'from-emerald-500 to-emerald-600',
      glow: 'shadow-[0_0_20px_rgba(16,185,129,0.4)]',
      earned: totalAnalyses >= 50,
    },
    {
      id: 'hundred-analyses',
      label: '100 Analyses',
      description: 'Completed 100 diagnostic analyses',
      icon: '🏆',
      gradient: 'from-yellow-400 to-amber-500',
      glow: 'shadow-[0_0_20px_rgba(245,158,11,0.4)]',
      earned: totalAnalyses >= 100,
    },
    {
      id: 'three-day-streak',
      label: '3-Day Streak',
      description: 'Active for 3 consecutive days',
      icon: '🔥',
      gradient: 'from-amber-400 to-orange-500',
      glow: 'shadow-[0_0_20px_rgba(251,146,60,0.4)]',
      earned: currentStreak >= 3,
    },
    {
      id: 'seven-day-streak',
      label: '7-Day Streak',
      description: 'Active for 7 consecutive days',
      icon: '⚡',
      gradient: 'from-rose-400 to-rose-600',
      glow: 'shadow-[0_0_20px_rgba(251,113,133,0.4)]',
      earned: currentStreak >= 7,
    },
    {
      id: 'thirty-day-streak',
      label: '30-Day Streak',
      description: 'Active for 30 consecutive days',
      icon: '💎',
      gradient: 'from-violet-500 to-fuchsia-500',
      glow: 'shadow-[0_0_20px_rgba(167,139,250,0.4)]',
      earned: currentStreak >= 30,
    },
    {
      id: 'first-share',
      label: 'First Share',
      description: 'Shared a report for the first time',
      icon: '📤',
      gradient: 'from-green-400 to-emerald-500',
      glow: 'shadow-[0_0_20px_rgba(74,222,128,0.4)]',
      earned: totalShares >= 1,
    },
    {
      id: 'five-shares',
      label: '5 Shares',
      description: 'Shared reports 5 times',
      icon: '🔗',
      gradient: 'from-cyan-400 to-teal-500',
      glow: 'shadow-[0_0_20px_rgba(34,211,238,0.4)]',
      earned: totalShares >= 5,
    },
  ];
}

// ============================================
// NEXT MILESTONE HELPER
// ============================================
interface MilestoneResult {
  icon: string;
  label: string;
  current: number;
  target: number;
  remaining: number;
}

function findNextMilestone(stats: {
  totalAnalyses: number;
  totalShares: number;
  currentStreak: number;
}): MilestoneResult | null {
  const analysisMilestones = [
    { threshold: 1, icon: '🔬', label: 'First Analysis' },
    { threshold: 10, icon: '🧬', label: '10 Analyses' },
    { threshold: 50, icon: '🧪', label: '50 Analyses' },
    { threshold: 100, icon: '🏆', label: '100 Analyses' },
  ];
  const shareMilestones = [
    { threshold: 1, icon: '📤', label: 'First Share' },
    { threshold: 5, icon: '🔗', label: '5 Shares' },
  ];
  const streakMilestones = [
    { threshold: 3, icon: '🔥', label: '3-Day Streak' },
    { threshold: 7, icon: '⚡', label: '7-Day Streak' },
    { threshold: 30, icon: '💎', label: '30-Day Streak' },
  ];

  const allCandidates: MilestoneResult[] = [];

  for (const m of analysisMilestones) {
    if (stats.totalAnalyses < m.threshold) {
      allCandidates.push({
        icon: m.icon,
        label: m.label,
        current: stats.totalAnalyses,
        target: m.threshold,
        remaining: m.threshold - stats.totalAnalyses,
      });
    }
  }
  for (const m of shareMilestones) {
    if (stats.totalShares < m.threshold) {
      allCandidates.push({
        icon: m.icon,
        label: m.label,
        current: stats.totalShares,
        target: m.threshold,
        remaining: m.threshold - stats.totalShares,
      });
    }
  }
  for (const m of streakMilestones) {
    if (stats.currentStreak < m.threshold) {
      allCandidates.push({
        icon: m.icon,
        label: m.label,
        current: stats.currentStreak,
        target: m.threshold,
        remaining: m.threshold - stats.currentStreak,
      });
    }
  }

  if (allCandidates.length === 0) return null;
  allCandidates.sort((a, b) => a.remaining - b.remaining);
  return allCandidates[0];
}

// ============================================
// DAILY HEALTH TIPS
// ============================================
const HEALTH_TIPS = [
  { icon: '💧', tip: 'Stay hydrated — aim for 8 glasses of water daily to support cognitive function and energy levels.' },
  { icon: '🧘', tip: 'Take 5 minutes for deep breathing — it reduces cortisol and improves clinical decision-making focus.' },
  { icon: '🫀', tip: 'Short walks between patients can lower blood pressure by 5-10 mmHg over time.' },
  { icon: '🥬', tip: 'Leafy greens are rich in folate and vitamin K — key for cardiovascular and brain health.' },
  { icon: '😴', tip: 'Quality sleep is the #1 recovery tool. Target 7-9 hours for optimal immune function.' },
  { icon: '🩺', tip: 'Regular self-checks matter — early detection improves outcomes by 40-60% for most conditions.' },
  { icon: '🧬', tip: 'Consistent diagnostic tracking reveals patterns that single reports miss — log your data weekly.' },
  { icon: '🫁', tip: 'Fresh air and sunlight boost vitamin D and mood. Just 15 minutes outdoors makes a difference.' },
  { icon: '🧠', tip: 'Cognitive load management: batch similar tasks together to reduce clinical fatigue and errors.' },
  { icon: '🍎', tip: 'The Mediterranean diet reduces cardiovascular risk by up to 30% — try replacing one processed meal today.' },
  { icon: '🚶', tip: '10,000 steps a day reduces all-cause mortality by 15%. Start with a 20-minute post-lunch walk.' },
  { icon: '🧘‍♂️', tip: 'Mindfulness practice for 10 minutes daily can improve diagnostic accuracy by reducing cognitive bias.' },
  { icon: '🫀', tip: 'Monitor your resting heart rate weekly — a sustained increase of 10+ BPM can signal early health issues.' },
  { icon: '💪', tip: 'Resistance training 2x per week improves bone density, metabolic rate, and insulin sensitivity.' },
  { icon: '🔬', tip: 'Track biomarkers over time — longitudinal data is far more valuable than isolated measurements.' },
];

function getDailyTip() {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return HEALTH_TIPS[dayOfYear % HEALTH_TIPS.length];
}

// ============================================
// DAILY TIP CARD
// ============================================
function DailyTipCard() {
  const dailyTip = getDailyTip();

  return (
    <motion.div
      className="rounded-2xl border border-cyan-500/[0.12] bg-gradient-to-r from-cyan-500/[0.06] to-violet-500/[0.06] p-5 backdrop-blur-xl"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/20 text-xl">
          {dailyTip.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-sm font-bold text-white">Today&apos;s Tip</h4>
            <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-cyan-400">
              Daily
            </span>
          </div>
          <p className="text-xs leading-relaxed text-white/55">{dailyTip.tip}</p>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// WEEKLY GOAL PROGRESS
// ============================================
function WeeklyGoalBar({ analysesThisWeek }: { analysesThisWeek: number }) {
  const weeklyGoal = 5;
  const progress = Math.min(analysesThisWeek / weeklyGoal, 1);
  const goalReached = analysesThisWeek >= weeklyGoal;

  return (
    <motion.div
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-sm">
            🎯
          </div>
          <h4 className="text-sm font-bold text-white">Weekly Goal</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`text-sm font-black ${goalReached ? 'text-emerald-400' : 'text-white/70'}`}>
            {analysesThisWeek}
          </span>
          <span className="text-xs text-white/30">/</span>
          <span className="text-sm font-bold text-white/40">{weeklyGoal}</span>
          <span className="text-[10px] text-white/30 ml-0.5">analyses</span>
        </div>
      </div>

      <div className="relative h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${
            goalReached
              ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
              : 'bg-gradient-to-r from-cyan-500 via-violet-500 to-emerald-500'
          }`}
          initial={{ width: '0%' }}
          animate={{ width: `${progress * 100}%` }}
          transition={{ type: 'spring', stiffness: 80, damping: 15, delay: 0.3 }}
        />
        {goalReached && (
          <motion.div
            className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400/30 to-cyan-400/30"
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}
      </div>

      <p className="mt-2.5 text-[11px] text-white/35">
        {goalReached
          ? '🎉 Weekly goal reached! Keep the momentum going.'
          : `${weeklyGoal - analysesThisWeek} more ${weeklyGoal - analysesThisWeek === 1 ? 'analysis' : 'analyses'} to hit your weekly goal`}
      </p>
    </motion.div>
  );
}

// ============================================
// NEXT MILESTONE CARD
// ============================================
function NextMilestoneCard({ milestone }: { milestone: MilestoneResult }) {
  const progress = milestone.current / milestone.target;

  return (
    <motion.div
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      <div className="flex items-center gap-2.5 mb-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-sm">
          🏅
        </div>
        <h4 className="text-sm font-bold text-white">Next Milestone</h4>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.04] border border-white/[0.08] grayscale opacity-60">
            <span className="text-xl grayscale">{milestone.icon}</span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-white/85">
            {milestone.remaining} more to unlock{' '}
            <span className="text-amber-400">{milestone.icon} {milestone.label}</span>
          </p>
          <div className="mt-2 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-500/70 to-orange-500/70"
              initial={{ width: '0%' }}
              animate={{ width: `${progress * 100}%` }}
              transition={{ type: 'spring', stiffness: 80, damping: 15, delay: 0.3 }}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-white/30">
            {milestone.current}/{milestone.target} completed
          </p>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// TIMELINE ENTRY
// ============================================
interface TimelineEntry {
  date: string;
  reportType: ReportType;
  primaryCondition: string;
}

// ============================================
// HEATMAP DATA (last 30 days)
// ============================================
function buildHeatmapData(daysActive: number): boolean[] {
  const days: boolean[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayOfWeek = d.getDay();
    const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const isActive = dayOfWeek !== 0 && dayOfWeek !== 6 ? seed % 3 !== 0 : seed % 5 === 0;
    days.push(isActive);
  }
  const activeCount = days.filter(Boolean).length;
  if (activeCount > daysActive) {
    let excess = activeCount - daysActive;
    for (let i = days.length - 1; i >= 0 && excess > 0; i--) {
      if (days[i]) {
        days[i] = false;
        excess--;
      }
    }
  }
  return days;
}

// ============================================
// REPORT TYPE PILL
// ============================================
function ReportTypePill({ type }: { type: ReportType }) {
  const config = {
    LAB_DIAGNOSTIC: { label: 'Lab', className: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25' },
    CLINIC_VISIT: { label: 'Clinic', className: 'bg-violet-500/15 text-violet-400 border-violet-500/25' },
    CLINICAL_CHAT: { label: 'Chat', className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' },
  }[type] || { label: type, className: 'bg-white/5 text-white/50 border-white/10' };

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${config.className}`}>
      {config.label}
    </span>
  );
}



// ============================================
// SINGLE BADGE
// ============================================
function BadgeItem({ badge }: { badge: BadgeDef }) {
  return (
    <motion.div
      className="flex flex-col items-center gap-2 group"
      variants={staggerItem}
      whileHover={{ scale: 1.08, y: -2 }}
    >
      <div className="relative">
        {badge.earned && (
          <motion.div
            className={`absolute inset-0 rounded-full bg-gradient-to-br ${badge.gradient} opacity-30 blur-md`}
            animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        <div
          className={`relative flex h-14 w-14 items-center justify-center rounded-full border transition-all duration-300
            ${badge.earned
              ? `bg-gradient-to-br ${badge.gradient} border-white/20 ${badge.glow}`
              : 'bg-white/[0.04] border-white/[0.08] grayscale opacity-40'
            }`}
        >
          <span className={`text-xl ${badge.earned ? '' : 'grayscale'}`}>{badge.icon}</span>

          {!badge.earned && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-[1px]">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-white/40">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
          )}
        </div>
      </div>

      <span className={`text-[10px] font-semibold text-center leading-tight ${badge.earned ? 'text-white/80' : 'text-white/25'}`}>
        {badge.label}
      </span>
    </motion.div>
  );
}

// ============================================
// ACHIEVEMENT BADGES GRID
// ============================================
function AchievementBadges({ badges }: { badges: BadgeDef[] }) {
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <motion.div
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-sm">
            🏅
          </div>
          <h3 className="text-lg font-bold text-white">Achievements</h3>
        </div>
        <span className="text-xs text-white/40 font-medium">
          {earnedCount}/{badges.length} Unlocked
        </span>
      </div>

      <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden mb-6">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-violet-500 to-emerald-500"
          initial={{ width: '0%' }}
          animate={{ width: `${(earnedCount / badges.length) * 100}%` }}
          transition={{ type: 'spring', stiffness: 80, damping: 20, delay: 0.3 }}
        />
      </div>

      <motion.div
        className="grid grid-cols-5 gap-y-5 gap-x-2 sm:grid-cols-5"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {badges.map((badge) => (
          <BadgeItem key={badge.id} badge={badge} />
        ))}
      </motion.div>
    </motion.div>
  );
}

// ============================================
// FLAME ANIMATION
// ============================================
function FlameGlow() {
  return (
    <motion.div
      className="absolute inset-0 rounded-full"
      animate={{
        boxShadow: [
          '0 0 10px rgba(251,146,60,0.3), 0 0 30px rgba(251,146,60,0.15)',
          '0 0 20px rgba(251,146,60,0.5), 0 0 50px rgba(251,146,60,0.25)',
          '0 0 10px rgba(251,146,60,0.3), 0 0 30px rgba(251,146,60,0.15)',
        ],
      }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    />
  );
}

// ============================================
// DAILY STREAK SECTION
// ============================================
function DailyStreakSection({ streak, heatmapData }: { streak: number; heatmapData: boolean[] }) {
  return (
    <motion.div
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <div className="flex items-center gap-2.5 mb-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500/20 to-red-500/20 text-sm">
          🔥
        </div>
        <h3 className="text-lg font-bold text-white">Daily Streak</h3>
      </div>

      <div className="flex items-center gap-6 mb-6">
        <div className="relative flex items-center justify-center">
          <FlameGlow />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/20 to-amber-500/20 border border-orange-500/30">
            <div className="text-center">
              <motion.span
                className="block text-2xl font-black bg-gradient-to-br from-orange-400 to-amber-300 bg-clip-text text-transparent"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                {streak}
              </motion.span>
              <span className="text-[9px] text-orange-300/60 font-semibold uppercase tracking-wider">Days</span>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-1.5">
          <p className="text-sm font-semibold text-white/80">Current Streak</p>
          <p className="text-xs text-white/40 leading-relaxed">
            {streak >= 7
              ? 'Outstanding consistency! Keep the momentum going.'
              : streak >= 3
                ? "Great progress! You're building a healthy habit."
                : 'Stay active daily to grow your streak and earn rewards.'}
          </p>
          <div className="flex items-center gap-1.5 pt-1">
            {streak >= 3 && <span className="text-[9px] text-orange-400/80 font-bold">🏆 3-Day Streak</span>}
            {streak >= 7 && <span className="text-[9px] text-rose-400/80 font-bold">🏆 7-Day Streak</span>}
            {streak >= 30 && <span className="text-[9px] text-violet-400/80 font-bold">🏆 30-Day Streak</span>}
          </div>
        </div>
      </div>

      <div>
        <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider mb-3">Last 30 Days</p>
        <div className="flex flex-wrap gap-1.5">
          {heatmapData.map((active, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (29 - i));
            const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            return (
              <motion.div
                key={i}
                className="relative group"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.02, type: 'spring', stiffness: 400, damping: 20 }}
              >
                <div
                  className={`h-5 w-5 rounded-[4px] border transition-all duration-200
                    ${active
                      ? 'bg-emerald-500/40 border-emerald-500/30 hover:bg-emerald-500/60'
                      : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06]'
                    }`}
                />
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded bg-black/90 text-[8px] text-white/80 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                  {dateStr} — {active ? 'Active' : 'Inactive'}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// HEALTH JOURNEY TIMELINE
// ============================================
function HealthTimeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <motion.div
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <div className="flex items-center gap-2.5 mb-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-sm">
          📅
        </div>
        <h3 className="text-lg font-bold text-white">Health Journey</h3>
      </div>

      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.04] border border-white/[0.08] mb-4">
            <span className="text-2xl">📋</span>
          </div>
          <p className="text-sm text-white/50 font-medium">No reports yet</p>
          <p className="text-xs text-white/30 mt-1 max-w-[220px]">
            Complete your first analysis to start building your health journey timeline.
          </p>
        </div>
      ) : (
        <div className="relative pl-6">
          <div className="absolute left-[9px] top-2 bottom-2 w-[2px] rounded-full bg-gradient-to-b from-cyan-500/50 via-violet-500/50 to-emerald-500/50" />

          <div className="space-y-6">
            {entries.map((entry, i) => (
              <motion.div
                key={i}
                className="relative"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.1, type: 'spring', stiffness: 200, damping: 25 }}
              >
                <div className="absolute -left-6 top-1 flex h-[18px] w-[18px] items-center justify-center">
                  <motion.div
                    className={`h-3 w-3 rounded-full border-2
                      ${i === 0
                        ? 'bg-gradient-to-br from-cyan-400 to-cyan-500 border-cyan-400/50'
                        : 'bg-white/10 border-white/20'
                      }`}
                    animate={i === 0 ? { scale: [1, 1.3, 1], opacity: [0.8, 1, 0.8] } : {}}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 hover:bg-white/[0.05] transition-colors">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <ReportTypePill type={entry.reportType} />
                      <span className="text-[10px] text-white/30 font-medium">
                        {new Date(entry.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    {i === 0 && (
                      <span className="text-[9px] text-cyan-400/70 font-bold uppercase tracking-wider">Latest</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-white/85">{entry.primaryCondition}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ============================================
// STAT CARD
// ============================================
function StatCard({ icon, label, value, gradient, delay }: {
  icon: string;
  label: string;
  value: number | string;
  gradient: string;
  delay: number;
}) {
  return (
    <motion.div
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl hover:bg-white/[0.05] transition-colors"
      initial={{ opacity: 0, y: 15, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: 'spring', stiffness: 200, damping: 25 }}
      whileHover={{ y: -2 }}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-base shadow-md`}>
          {icon}
        </div>
        <span className="text-xs text-white/40 font-medium">{label}</span>
      </div>
      <motion.span
        className="block text-2xl font-black bg-gradient-to-r from-white/90 to-white/60 bg-clip-text text-transparent"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.2 }}
      >
        {typeof value === 'number' ? value.toLocaleString() : value}
      </motion.span>
    </motion.div>
  );
}

// ============================================
// STATS SUMMARY
// ============================================
function StatsSummary({ stats }: {
  stats: {
    totalAnalyses: number;
    totalShares: number;
    daysActive: number;
    creditsEarned: number;
  };
}) {
  return (
    <motion.div
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <div className="flex items-center gap-2.5 mb-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-sm">
          📊
        </div>
        <h3 className="text-lg font-bold text-white">Your Stats</h3>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          icon="🔬"
          label="Total Analyses"
          value={stats.totalAnalyses}
          gradient="from-cyan-500/20 to-blue-500/20"
          delay={0.4}
        />
        <StatCard
          icon="📤"
          label="Total Shares"
          value={stats.totalShares}
          gradient="from-violet-500/20 to-fuchsia-500/20"
          delay={0.45}
        />
        <StatCard
          icon="📅"
          label="Days Active"
          value={stats.daysActive}
          gradient="from-emerald-500/20 to-green-500/20"
          delay={0.5}
        />
        <StatCard
          icon="💰"
          label="Credits Earned"
          value={stats.creditsEarned}
          gradient="from-amber-500/20 to-orange-500/20"
          delay={0.55}
        />
      </div>
    </motion.div>
  );
}

// ============================================
// MAIN EXPORT: PROGRESS TRACKER
// ============================================
export function ProgressTracker() {
  const user = useAuthStore((state) => state.user);
  const historicalReports = useReportStore((state) => state.historicalReports);

  const [stats, setStats] = useState({
    totalAnalyses: 0,
    totalShares: 0,
    daysActive: 0,
    creditsEarned: 0,
    currentStreak: 0,
    analysesThisWeek: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function fetchStats() {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/billing/stats/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();

        if (!cancelled && data.success && data.stats) {
          setStats({
            totalAnalyses: data.stats.totalAnalyses ?? 0,
            totalShares: data.stats.totalShares ?? 0,
            daysActive: data.stats.daysActive ?? 0,
            creditsEarned: data.stats.creditsEarned ?? 0,
            currentStreak: data.stats.currentStreak ?? 0,
            analysesThisWeek: data.stats.analysesThisWeek ?? 0,
          });
        }
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchStats();
    return () => { cancelled = true; };
  }, [user]);

  const heatmapData = useMemo(() => buildHeatmapData(stats.daysActive), [stats.daysActive]);

  const badges = useMemo(
    () =>
      buildBadges({
        totalAnalyses: stats.totalAnalyses,
        totalShares: stats.totalShares,
        currentStreak: stats.currentStreak,
      }),
    [stats.totalAnalyses, stats.totalShares, stats.currentStreak]
  );

  const nextMilestone = useMemo(
    () =>
      findNextMilestone({
        totalAnalyses: stats.totalAnalyses,
        totalShares: stats.totalShares,
        currentStreak: stats.currentStreak,
      }),
    [stats.totalAnalyses, stats.totalShares, stats.currentStreak]
  );

  const timelineEntries = useMemo(() => {
    const reports = historicalReports.slice(0, 5);
    return reports.map((r) => ({
      date:
        typeof r.timestamp === 'object' && 'toDate' in r.timestamp
          ? (r.timestamp as { toDate: () => Date }).toDate().toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
      reportType: r.reportType,
      primaryCondition:
        r.diagnosticData?.currentDiagnoses?.[0]?.condition ??
        r.clinicData?.clinicalAssessment?.suspectedPrimaryEtiology ??
        'General Assessment',
    }));
  }, [historicalReports]);

  return (
    <div className="space-y-6">
      <div>
        <motion.h2
          className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Progress Tracker
        </motion.h2>
        <motion.p
          className="text-sm text-white/40 mt-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          Your health journey gamified — earn badges, grow streaks, and track milestones.
        </motion.p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <motion.div
            className="h-8 w-8 rounded-full border-2 border-white/10 border-t-cyan-400"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
        </div>
      ) : (
        <>
          <DailyTipCard />
          <WeeklyGoalBar analysesThisWeek={stats.analysesThisWeek} />
          <AchievementBadges badges={badges} />
          {nextMilestone && <NextMilestoneCard milestone={nextMilestone} />}
          <DailyStreakSection streak={stats.currentStreak} heatmapData={heatmapData} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HealthTimeline entries={timelineEntries} />
            <StatsSummary
              stats={{
                totalAnalyses: stats.totalAnalyses,
                totalShares: stats.totalShares,
                daysActive: stats.daysActive,
                creditsEarned: stats.creditsEarned,
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
