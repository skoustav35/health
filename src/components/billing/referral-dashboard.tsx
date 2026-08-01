'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import {
  staggerContainer,
  staggerItem,
  progressBarVariants,
} from '@/lib/animations';

type Tier = 'bronze' | 'silver' | 'gold' | 'platinum';

interface TierConfig {
  label: string;
  min: number;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: string;
  gradient: string;
}

const TIER_CONFIG: Record<Tier, TierConfig> = {
  bronze: {
    label: 'Bronze',
    min: 0,
    color: 'text-amber-400',
    bgColor: 'bg-amber-400/10',
    borderColor: 'border-amber-400/30',
    icon: '🥉',
    gradient: 'from-amber-400/20 to-amber-600/5',
  },
  silver: {
    label: 'Silver',
    min: 5,
    color: 'text-slate-300',
    bgColor: 'bg-slate-300/10',
    borderColor: 'border-slate-300/30',
    icon: '🥈',
    gradient: 'from-slate-300/20 to-slate-500/5',
  },
  gold: {
    label: 'Gold',
    min: 15,
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-400/10',
    borderColor: 'border-yellow-400/30',
    icon: '🥇',
    gradient: 'from-yellow-400/20 to-yellow-600/5',
  },
  platinum: {
    label: 'Platinum',
    min: 30,
    color: 'text-violet-400',
    bgColor: 'bg-violet-400/10',
    borderColor: 'border-violet-400/30',
    icon: '💎',
    gradient: 'from-violet-400/20 to-violet-600/5',
  },
};

const TIER_ORDER: Tier[] = ['bronze', 'silver', 'gold', 'platinum'];

function getTierForCount(count: number): Tier {
  if (count >= 30) return 'platinum';
  if (count >= 15) return 'gold';
  if (count >= 5) return 'silver';
  return 'bronze';
}

function getNextTier(current: Tier): Tier | null {
  const idx = TIER_ORDER.indexOf(current);
  return idx < TIER_ORDER.length - 1 ? TIER_ORDER[idx + 1] : null;
}

function getProgressToNextTier(count: number): number {
  const current = getTierForCount(count);
  const next = getNextTier(current);
  if (!next) return 100;
  const currentMin = TIER_CONFIG[current].min;
  const nextMin = TIER_CONFIG[next].min;
  return Math.round(((count - currentMin) / (nextMin - currentMin)) * 100);
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return '';
  const now = Date.now();
  let then: number;
  try {
    then = new Date(dateStr).getTime();
  } catch {
    return dateStr;
  }
  if (isNaN(then)) return dateStr;
  const diffMs = now - then;
  if (diffMs < 0) return 'just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

interface LeaderboardEntry {
  rank: number;
  name: string;
  tier: Tier;
  referrals: number;
  isCurrentUser?: boolean;
}

interface ActivityItem {
  id: string;
  doctorName: string;
  timestamp: string;
  action: string;
}

interface ReferralStats {
  referralCode: string;
  referralCount: number;
  totalCreditsEarned: number;
  leaderboard: { uid: string; name: string; referralCount: number }[];
  recentActivity: { referredUserName: string; date: string }[];
}

export function ReferralDashboard() {
  const { user } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const [totalReferrals, setTotalReferrals] = useState(0);
  const [creditsEarned, setCreditsEarned] = useState(0);
  const [animatedProgress, setAnimatedProgress] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const referralCode = user?.uid ? user.uid.substring(0, 8).toUpperCase() : 'DEMO-CODE';
  const referralLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://mediscan-pink.vercel.app'}/join?ref=${referralCode}`;

  useEffect(() => {
    let cancelled = false;

    async function fetchStats() {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/billing/referral/stats', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();

        if (cancelled) return;

        if (!res.ok || !data.success) {
          setError(data.error || 'Failed to load referral stats');
          setLoading(false);
          return;
        }

        const stats: ReferralStats = data;
        setTotalReferrals(stats.referralCount);
        setCreditsEarned(stats.totalCreditsEarned);

        const uid = user.uid;
        const mappedLeaderboard: LeaderboardEntry[] = stats.leaderboard.map(
          (entry, idx) => ({
            rank: idx + 1,
            name: entry.uid === uid ? 'You' : entry.name,
            tier: getTierForCount(entry.referralCount),
            referrals: entry.referralCount,
            isCurrentUser: entry.uid === uid,
          })
        );

        // If the current user isn't in the top 10 leaderboard, append them
        if (!mappedLeaderboard.some((e) => e.isCurrentUser)) {
          mappedLeaderboard.push({
            rank: mappedLeaderboard.length + 1,
            name: 'You',
            tier: getTierForCount(stats.referralCount),
            referrals: stats.referralCount,
            isCurrentUser: true,
          });
        }

        setLeaderboard(mappedLeaderboard);

        const mappedActivity: ActivityItem[] = stats.recentActivity.map(
          (item, idx) => ({
            id: `${idx}`,
            doctorName: item.referredUserName,
            timestamp: timeAgo(item.date),
            action: 'signed up using your link',
          })
        );
        setActivity(mappedActivity);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load referral stats');
          setLoading(false);
        }
      }
    }

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!loading && !error) {
      const timer = setTimeout(() => setAnimatedProgress(true), 400);
      return () => clearTimeout(timer);
    }
  }, [loading, error]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      console.error('Failed to copy referral link');
    }
  }, [referralLink]);

  const handleWhatsApp = useCallback(() => {
    const text = encodeURIComponent(
      `Join MediScan AI with my referral link and get bonus credits! ${referralLink}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }, [referralLink]);

  const handleEmail = useCallback(() => {
    const subject = encodeURIComponent('Join MediScan AI — Referral Invite');
    const body = encodeURIComponent(
      `Hi,\n\nI've been using MediScan AI for clinical diagnostics and it's been a game-changer. Use my referral link to get started with bonus credits:\n\n${referralLink}\n\nBest regards`
    );
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  }, [referralLink]);

  const currentTier = getTierForCount(totalReferrals);
  const nextTier = getNextTier(currentTier);
  const tierConfig = TIER_CONFIG[currentTier];
  const nextTierConfig = nextTier ? TIER_CONFIG[nextTier] : null;
  const progressPercent = getProgressToNextTier(totalReferrals);

  const userRank =
    leaderboard.find((e) => e.isCurrentUser)?.rank ?? null;

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-center p-4 md:p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-red-500/20 bg-[#0b1324] p-12 text-center shadow-[0_0_50px_rgba(239,68,68,0.08)]"
        >
          <div className="mb-4 text-4xl">⚠️</div>
          <h2 className="mb-2 text-xl font-bold text-white">
            Unable to Load Referral Data
          </h2>
          <p className="mx-auto max-w-sm text-sm text-white/50">
            {error}. Please try refreshing the page or contact support if this
            persists.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl border border-white/10 bg-white/10 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            Retry
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-[#0b1324] shadow-[0_0_50px_rgba(34,211,238,0.08)]"
      >
        <div className="relative overflow-hidden border-b border-white/5 bg-gradient-to-r from-cyan-900/40 via-violet-900/30 to-emerald-900/30 p-8 text-center">
          <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-48 w-48 -translate-x-1/4 translate-y-1/2 rounded-full bg-violet-500/10 blur-3xl" />

          <h2 className="relative z-10 mb-2 text-3xl font-bold text-white">
            Referral Dashboard
          </h2>
          <p className="relative z-10 mx-auto max-w-md text-cyan-200/80">
            Track your referral impact, climb the tiers, and earn exclusive rewards.
          </p>

          {/* Current Tier Badge */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.3 }}
            className={`relative z-10 mx-auto mt-5 inline-flex items-center gap-2 rounded-full border ${tierConfig.borderColor} ${tierConfig.bgColor} px-5 py-2.5 backdrop-blur-md`}
          >
            <span className="text-xl">{tierConfig.icon}</span>
            <span className={`text-sm font-bold ${tierConfig.color}`}>
              {tierConfig.label} Tier
            </span>
          </motion.div>
        </div>
      </motion.div>

      {/* ── Stats Cards ── */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {[
          {
            label: 'Total Referrals',
            value: loading ? '—' : totalReferrals,
            trend: userRank ? `Rank #${userRank} globally` : 'Climbing the ranks',
            trendUp: true,
            icon: '👥',
            color: 'text-cyan-400',
          },
          {
            label: 'Credits Earned',
            value: loading ? '—' : creditsEarned,
            trend: `${totalReferrals} sign-ups × 5 credits`,
            trendUp: true,
            icon: '💰',
            color: 'text-emerald-400',
          },
          {
            label: 'Leaderboard Rank',
            value: loading ? '—' : userRank ? `#${userRank}` : '—',
            trend:
              leaderboard.length > 0
                ? `Out of ${leaderboard.length} referrers`
                : 'No data yet',
            trendUp: !!userRank && userRank <= 3,
            icon: '🏆',
            color: 'text-violet-400',
          },
          {
            label: 'Next Tier',
            value: loading ? '—' : nextTier ? `${progressPercent}%` : 'Max',
            trend: nextTier
              ? `${TIER_CONFIG[nextTier].min - totalReferrals} more to ${TIER_CONFIG[nextTier].label}`
              : 'You reached the top!',
            trendUp: true,
            icon: nextTierConfig?.icon ?? '🏆',
            color: nextTierConfig ? nextTierConfig.color : 'text-yellow-400',
          },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            variants={staggerItem}
            className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] p-5 backdrop-blur-xl transition-all hover:border-white/[0.15] hover:bg-white/[0.07]"
          >
            <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/[0.02] blur-2xl transition-all group-hover:bg-white/[0.04]" />
            <div className="relative z-10">
              <div className="mb-3 flex items-center gap-2">
                <span className="text-lg">{stat.icon}</span>
                <span className="text-[11px] uppercase tracking-[0.15em] text-white/40">
                  {stat.label}
                </span>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                className={`text-2xl font-bold ${stat.color}`}
              >
                {stat.value}
              </motion.div>
              <div className="mt-2 flex items-center gap-1.5">
                {stat.trendUp && (
                  <span className="text-[10px] text-emerald-400">↑</span>
                )}
                <span className="text-xs text-white/40">{stat.trend}</span>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* ── Tier Progress Bar ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.6 }}
        className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] p-6 backdrop-blur-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Tier Progress</h3>
          <span className={`text-sm font-medium ${tierConfig.color}`}>
            {tierConfig.icon} {tierConfig.label}
          </span>
        </div>

        {/* Bar Track */}
        <div className="relative h-4 w-full overflow-hidden rounded-full bg-white/[0.06]">
          {/* Milestone Markers */}
          {TIER_ORDER.map((t, i) => {
            if (i === 0) return null;
            const threshold = TIER_CONFIG[t].min;
            const maxReferrals = 40;
            const markerPosition = (threshold / maxReferrals) * 100;
            return (
              <div
                key={t}
                className="absolute top-0 z-10 h-full w-px bg-white/20"
                style={{ left: `${Math.min(markerPosition, 100)}%` }}
              />
            );
          })}

          {/* Filled Bar */}
          {animatedProgress && (
            <motion.div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-cyan-400 via-violet-400 to-emerald-400"
              variants={progressBarVariants}
              initial="initial"
              animate="animate"
              custom={Math.min((totalReferrals / 40) * 100, 100)}
            />
          )}
        </div>

        {/* Tier Labels */}
        <div className="relative mt-3 flex justify-between">
          {TIER_ORDER.map((t) => {
            const cfg = TIER_CONFIG[t];
            const isActive = t === currentTier;
            const isPast = TIER_ORDER.indexOf(t) < TIER_ORDER.indexOf(currentTier);
            return (
              <div key={t} className="flex flex-col items-center">
                <span
                  className={`text-lg ${
                    isActive || isPast ? cfg.color : 'text-white/25'
                  }`}
                >
                  {cfg.icon}
                </span>
                <span
                  className={`mt-1 text-[10px] uppercase tracking-wider ${
                    isActive
                      ? `${cfg.color} font-bold`
                      : isPast
                        ? 'text-white/50'
                        : 'text-white/25'
                  }`}
                >
                  {cfg.label}
                </span>
                <span className="text-[9px] text-white/30">
                  {cfg.min}+
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* ── Referral Link Section ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
        className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 to-violet-500/5 p-6 backdrop-blur-xl"
      >
        <div className="absolute -left-8 -top-8 h-40 w-40 rounded-full bg-cyan-500/10 blur-[60px]" />
        <div className="absolute -bottom-8 -right-8 h-40 w-40 rounded-full bg-violet-500/10 blur-[60px]" />

        <div className="relative z-10">
          <h3 className="mb-1 text-lg font-semibold text-white">
            Your Referral Link
          </h3>
          <p className="mb-4 text-sm text-white/50">
            Share this link to earn 5 credits for each new doctor sign-up.
          </p>

          {/* Referral Code Badge */}
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2">
            <span className="text-[10px] uppercase tracking-[0.15em] text-white/40">
              Code
            </span>
            <span className="font-mono text-sm font-bold tracking-wider text-cyan-300">
              {referralCode}
            </span>
          </div>

          {/* Link Display + Copy */}
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-2 backdrop-blur-md">
            <div className="flex-1 truncate px-4 py-2 font-mono text-sm text-white/80">
              {referralLink}
            </div>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleCopyLink}
              className={`shrink-0 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all ${
                copied
                  ? 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {copied ? '✓ Copied' : 'Copy Link'}
            </motion.button>
          </div>

          {/* Share Buttons */}
          <div className="mt-4 flex gap-3">
            <motion.button
              whileTap={{ scale: 0.95 }}
              whileHover={{ scale: 1.02 }}
              onClick={handleWhatsApp}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#25D366]/30 bg-[#25D366]/15 px-4 py-3 text-sm font-semibold text-[#25D366] transition-colors hover:bg-[#25D366]/25 hover:shadow-[0_0_20px_rgba(37,211,102,0.15)]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              WhatsApp
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.95 }}
              whileHover={{ scale: 1.02 }}
              onClick={handleEmail}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-4 py-3 text-sm font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/25 hover:shadow-[0_0_20px_rgba(34,211,238,0.15)]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              Email
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.95 }}
              whileHover={{ scale: 1.02 }}
              onClick={() => {
                const text = encodeURIComponent(
                  `Check out MediScan AI for clinical diagnostics: ${referralLink}`
                );
                window.open(
                  `https://twitter.com/intent/tweet?text=${text}`,
                  '_blank'
                );
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-semibold text-white/70 transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              Tweet
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* ── Leaderboard + Activity Feed ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Leaderboard */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] p-6 backdrop-blur-xl"
        >
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-yellow-500/5 blur-[60px]" />

          <div className="relative z-10">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Leaderboard</h3>
              <span className="rounded-full bg-white/[0.06] px-3 py-1 text-[10px] uppercase tracking-wider text-white/40">
                All Time
              </span>
            </div>

            {loading ? (
              <div className="flex h-48 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-cyan-400" />
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-white/30">
                <span className="mb-2 text-3xl">🏆</span>
                <p className="text-sm">No leaderboard data yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((entry, index) => {
                  const entryTier = TIER_CONFIG[entry.tier];
                  return (
                    <motion.div
                      key={entry.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.7 + index * 0.08, duration: 0.4 }}
                      className={`group flex items-center gap-3 rounded-xl p-3 transition-all ${
                        entry.isCurrentUser
                          ? 'border border-cyan-500/20 bg-cyan-500/[0.08]'
                          : 'bg-transparent hover:bg-white/[0.03]'
                      }`}
                    >
                      {/* Rank */}
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          entry.rank === 1
                            ? 'bg-yellow-400/15 text-yellow-400'
                            : entry.rank === 2
                              ? 'bg-slate-300/10 text-slate-300'
                              : entry.rank === 3
                                ? 'bg-amber-400/10 text-amber-400'
                                : 'bg-white/[0.05] text-white/40'
                        }`}
                      >
                        {entry.rank}
                      </div>

                      {/* Pulsing dot for current user */}
                      <div className="relative flex h-7 w-7 shrink-0 items-center justify-center">
                        <span className="text-lg">{entryTier.icon}</span>
                        {entry.isCurrentUser && (
                          <motion.div
                            animate={{
                              scale: [1, 1.8, 1],
                              opacity: [0.6, 0, 0.6],
                            }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                            className="absolute inset-0 rounded-full border-2 border-cyan-400/50"
                          />
                        )}
                      </div>

                      {/* Name + Tier */}
                      <div className="flex min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`truncate text-sm font-medium ${
                              entry.isCurrentUser ? 'text-cyan-300' : 'text-white/80'
                            }`}
                          >
                            {entry.name}
                          </span>
                          {entry.isCurrentUser && (
                            <span className="shrink-0 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-300">
                              You
                            </span>
                          )}
                        </div>
                        <span className={`text-[10px] font-medium ${entryTier.color}`}>
                          {entryTier.label}
                        </span>
                      </div>

                      {/* Referral Count */}
                      <div className="text-right">
                        <span className="text-sm font-bold text-white/80">
                          {entry.referrals}
                        </span>
                        <span className="ml-1 text-[10px] text-white/35">referrals</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>

        {/* Recent Activity Feed */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.7, duration: 0.6 }}
          className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] p-6 backdrop-blur-xl"
        >
          <div className="absolute -left-12 -bottom-12 h-48 w-48 rounded-full bg-emerald-500/5 blur-[60px]" />

          <div className="relative z-10">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Recent Activity</h3>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-emerald-400">
                Live
              </span>
            </div>

            {loading ? (
              <div className="flex h-48 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-emerald-400" />
              </div>
            ) : activity.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-white/30">
                <span className="mb-2 text-3xl">📭</span>
                <p className="text-sm">No referral activity yet</p>
              </div>
            ) : (
              <div className="space-y-1">
                {activity.map((item, index) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 + index * 0.08, duration: 0.4 }}
                    className="flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-white/[0.03]"
                  >
                    {/* Timeline dot */}
                    <div className="relative flex shrink-0 flex-col items-center pt-1">
                      <div className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                      {index < activity.length - 1 && (
                        <div className="mt-1 h-full w-px bg-white/10" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-white/80">
                        <span className="font-medium text-white">{item.doctorName}</span>{' '}
                        <span className="text-white/50">{item.action}</span>
                      </p>
                      <span className="mt-0.5 text-[11px] text-white/30">
                        {item.timestamp}
                      </span>
                    </div>

                    {/* Credit indicator */}
                    {item.action.includes('signed up') && (
                      <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        +5 🪙
                      </span>
                    )}
                  </motion.div>
                ))}
              </div>
            )}

            {/* Summary footer */}
            {!loading && activity.length > 0 && (
              <div className="mt-4 border-t border-white/[0.06] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white/40">
                    Showing last {activity.length} {activity.length === 1 ? 'activity' : 'activities'}
                  </span>
                  <span className="text-xs font-medium text-emerald-400/80">
                    {totalReferrals} total {totalReferrals === 1 ? 'referral' : 'referrals'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* ── Rewards Summary ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 0.6 }}
        className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] p-6 backdrop-blur-xl"
      >
        <div className="absolute right-0 top-0 h-48 w-48 translate-x-1/4 -translate-y-1/4 rounded-full bg-violet-500/5 blur-[60px]" />

        <div className="relative z-10">
          <h3 className="mb-4 text-lg font-semibold text-white">
            Your Rewards Breakdown
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
              <div className="text-[11px] uppercase tracking-[0.15em] text-white/40">
                Credits from Referrals
              </div>
              <div className="mt-2 text-xl font-bold text-emerald-400">
                {creditsEarned}
              </div>
              <div className="mt-1 text-[11px] text-white/35">
                {totalReferrals} sign-ups × 5 credits
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
              <div className="text-[11px] uppercase tracking-[0.15em] text-white/40">
                Current Tier
              </div>
              <div className="mt-2 text-xl font-bold text-yellow-400">
                {tierConfig.icon} {tierConfig.label}
              </div>
              <div className="mt-1 text-[11px] text-white/35">
                {nextTier
                  ? `${TIER_CONFIG[nextTier].min - totalReferrals} referrals to next tier`
                  : 'Maximum tier reached'}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
              <div className="text-[11px] uppercase tracking-[0.15em] text-white/40">
                Potential at Platinum
              </div>
              <div className="mt-2 text-xl font-bold text-yellow-400">
                150+
              </div>
              <div className="mt-1 text-[11px] text-white/35">
                At 30 referrals milestone
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
