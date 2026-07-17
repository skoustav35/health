'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';

interface StreakData {
    dailyStreak: number;
    lastStreakReward: number;
}

export function StreakRewardTracker() {
    const { user } = useAuthStore();
    const [streakData, setStreakData] = useState<StreakData | null>(null);
    const [loading, setLoading] = useState(true);
    const [claiming, setClaiming] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

    useEffect(() => {
        if (!user) return;

        const fetchStreakData = async () => {
            try {
                const { getAuth } = await import('firebase/auth');
                const auth = getAuth();
                const token = await auth.currentUser?.getIdToken();

                if (!token) return;

                const res = await fetch('/api/billing/streak-reward', {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (res.ok) {
                    const data = await res.json();
                    setStreakData(data);
                }
            } catch (error) {
                console.error('Failed to fetch streak data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchStreakData();
    }, [user, user?.uid]);

    const claimReward = async () => {
        if (claiming || !user) return;
        setClaiming(true);

        try {
            const { getAuth } = await import('firebase/auth');
            const auth = getAuth();
            const token = await auth.currentUser?.getIdToken();

            if (!token) return;

            const res = await fetch('/api/billing/streak-reward', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await res.json();

            if (res.ok && data.success) {
                setStreakData(prev => prev ? {
                    ...prev,
                    lastStreakReward: data.tier,
                } : null);

                setStatus({ type: 'success', text: `Claimed ${data.awarded} bonus credits for your ${data.tier}-day streak!` });
                setTimeout(() => setStatus(null), 4000);
            } else {
                setStatus({ type: 'info', text: data.message || 'No new rewards available' });
                setTimeout(() => setStatus(null), 3000);
            }
        } catch (error) {
            console.error('Failed to claim streak reward:', error);
            setStatus({ type: 'error', text: 'Failed to claim reward. Please try again.' });
            setTimeout(() => setStatus(null), 4000);
        } finally {
            setClaiming(false);
        }
    };

    if (loading) {
        return (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <div className="animate-pulse">
                    <div className="h-4 bg-white/10 rounded w-1/2 mb-4"></div>
                    <div className="h-8 bg-white/10 rounded w-3/4"></div>
                </div>
            </div>
        );
    }

    if (!streakData || streakData.dailyStreak === 0) {
        return null;
    }

    const { dailyStreak, lastStreakReward } = streakData;
    const nextMilestone = dailyStreak >= 30 ? null : dailyStreak >= 15 ? 30 : dailyStreak >= 5 ? 15 : 5;
    const canClaim = nextMilestone && dailyStreak >= nextMilestone && lastStreakReward < nextMilestone;

    return (
        <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-orange-500/10 p-6 backdrop-blur-xl">
            <div className="flex items-start justify-between mb-4">
                <div>
                    <h3 className="text-lg font-bold text-white mb-1">Daily Streak</h3>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black text-amber-400">{dailyStreak}</span>
                        <span className="text-sm text-white/60">{dailyStreak === 1 ? 'day' : 'days'}</span>
                    </div>
                </div>

                <div className="text-4xl">🔥</div>
            </div>

            <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-white/60">5-Day Reward</span>
                    <span className={dailyStreak >= 5 && lastStreakReward < 5 ? 'text-emerald-400' : 'text-white/40'}>
                        {lastStreakReward >= 5 ? '✓ Claimed' : '1 credit'}
                    </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                    <span className="text-white/60">15-Day Reward</span>
                    <span className={dailyStreak >= 15 && lastStreakReward < 15 ? 'text-emerald-400' : 'text-white/40'}>
                        {lastStreakReward >= 15 ? '✓ Claimed' : '3 credits'}
                    </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                    <span className="text-white/60">30-Day Reward</span>
                    <span className={dailyStreak >= 30 && lastStreakReward < 30 ? 'text-emerald-400' : 'text-white/40'}>
                        {lastStreakReward >= 30 ? '✓ Claimed' : '5 credits'}
                    </span>
                </div>
            </div>

            {canClaim && (
                <motion.button
                    onClick={claimReward}
                    disabled={claiming}
                    className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 font-bold text-white shadow-lg transition-all hover:scale-105 disabled:scale-100 disabled:opacity-70"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                >
                    {claiming ? (
                        <span className="flex items-center justify-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></div>
                            Claiming...
                        </span>
                    ) : (
                        `Claim ${nextMilestone === 5 ? '1' : nextMilestone === 15 ? '3' : '5'} Credits`
                    )}
                </motion.button>
            )}

            {!canClaim && nextMilestone && (
                <div className="text-center">
                    <p className="text-xs text-white/50">
                        {nextMilestone - dailyStreak} more {nextMilestone - dailyStreak === 1 ? 'day' : 'days'} to next reward
                    </p>
                </div>
            )}

            <AnimatePresence>
              {status && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium backdrop-blur-xl ${
                    status.type === 'success' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' :
                    status.type === 'error' ? 'border-red-500/30 bg-red-500/10 text-red-300' :
                    'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                  }`}
                >
                  {status.text}
                </motion.div>
              )}
            </AnimatePresence>
        </div>
    );
}