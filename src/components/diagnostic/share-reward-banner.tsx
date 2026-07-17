'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CelebrationParticles } from '@/components/ui/visual-enhancements';

const MAX_DAILY_SHARES = 3;

interface ShareStats {
  sharesToday: number;
  creditsEarned: number;
}

/**
 * ShareRewardBanner — Viral Loop Monetization Widget
 *
 * Prominently displayed on every report result, this widget:
 * 1. Shows a progress bar toward the daily share cap (3 shares = 3 credits)
 * 2. Provides one-click WhatsApp + Email sharing
 * 3. Animates on reward to reinforce the sharing habit
 * 4. Tracks daily progress to encourage return visits
 *
 * Revenue impact: Each share = free organic distribution + 1 credit costs us ~₹0
 * but drives signups worth ₹699+ in LTV per referred doctor.
 */
export function ShareRewardBanner({ reportId }: { reportId: string }) {
  const [stats, setStats] = useState<ShareStats>({ sharesToday: 0, creditsEarned: 0 });
  const initTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rewardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (initTimerRef.current) clearTimeout(initTimerRef.current);
      if (rewardTimerRef.current) clearTimeout(rewardTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    try {
      const stored = localStorage.getItem(`mediscan_share_stats_${todayStr}`);
      if (stored) {
        const parsed = JSON.parse(stored) as ShareStats;
        initTimerRef.current = setTimeout(() => setStats(parsed), 0);
      }
    } catch { /* ignore */ }
  }, []);
  const [isSharing, setIsSharing] = useState(false);
  const [lastReward, setLastReward] = useState<{ credits: number } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const updateLocalStats = useCallback((earned: number) => {
    const todayStr = new Date().toISOString().split('T')[0];
    setStats(prev => {
      const next = {
        sharesToday: prev.sharesToday + 1,
        creditsEarned: prev.creditsEarned + earned,
      };
      try {
        localStorage.setItem(`mediscan_share_stats_${todayStr}`, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  }, []);

  const syncLocalStats = useCallback((sharesToday: number, creditsEarned: number) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const next = { sharesToday, creditsEarned };
    setStats(next);
    try {
      localStorage.setItem(`mediscan_share_stats_${todayStr}`, JSON.stringify(next));
    } catch { /* ignore */ }
  }, []);

  const handleShare = async (method: 'whatsapp' | 'email') => {
    if (isSharing || !reportId || stats.sharesToday >= MAX_DAILY_SHARES) return;
    setIsSharing(true);

    const pitch = `I just used MediScan AI for a clinical diagnostic report (ID: ${reportId.slice(0, 8)}). If you run a clinic and want AI-powered diagnostics, try it: https://mediscan.ai/`;

    try {
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();

      const res = await fetch('/api/billing/share-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ reportId, method }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        // Open share target
        if (method === 'whatsapp') {
          window.open(`https://wa.me/?text=${encodeURIComponent(pitch)}`, '_blank');
        } else {
          window.open(`mailto:?subject=${encodeURIComponent('MediScan AI - Clinical Diagnostics')}&body=${encodeURIComponent(pitch)}`, '_blank');
        }

        if (typeof data.sharesToday === 'number') {
          syncLocalStats(data.sharesToday, stats.creditsEarned + (data.rewarded ? data.creditsAwarded || 1 : 0));
        } else if (data.rewarded) {
          updateLocalStats(data.creditsAwarded || 1);
        }

        if (data.rewarded) {
          setLastReward({ credits: data.creditsAwarded || 1 });
          rewardTimerRef.current = setTimeout(() => setLastReward(null), 3000);
        }
      }
    } catch (err) {
      console.error('Share reward error:', err);
    } finally {
      setIsSharing(false);
    }
  };

  if (dismissed) return null;

  const progress = Math.min((stats.sharesToday / MAX_DAILY_SHARES) * 100, 100);
  const isCapped = stats.sharesToday >= MAX_DAILY_SHARES;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.5, duration: 0.6 }}
      className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 to-cyan-500/5 p-5 backdrop-blur-xl"
    >
      {/* Dismiss button */}
      <button
        onClick={() => setDismissed(true)}
        className="absolute right-3 top-3 text-white/30 hover:text-white/60 transition-colors text-xs"
      >
        ✕
      </button>

      {/* Background glow */}
      <div className="absolute -left-10 -bottom-10 h-32 w-32 rounded-full bg-emerald-500/10 blur-[60px]" />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-lg">
            🎁
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">
              Share to Earn Free Credits
            </h4>
            <p className="text-xs text-white/50">
              {isCapped
                ? `${MAX_DAILY_SHARES}/${MAX_DAILY_SHARES} shares today — come back tomorrow!`
                : `${stats.sharesToday}/${MAX_DAILY_SHARES} shares today • +1 credit each`}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        {!isCapped && (
          <div className="mb-4 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
        )}

        {/* Reward animation */}
        <CelebrationParticles
          active={!!lastReward}
          particleCount={12}
          colors={['#10b981', '#06b6d4', '#22d3ee', '#34d399']}
        />
        <AnimatePresence>
          {lastReward && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center"
            >
              <span className="text-sm font-bold text-emerald-300">
                ✨ +{lastReward.credits} Credit Earned!
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => handleShare('whatsapp')}
            disabled={isSharing || isCapped}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366]/90 px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-[#25D366] hover:shadow-[0_0_20px_rgba(37,211,102,0.25)] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSharing ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <>
                <span>💬</span>
                WhatsApp
              </>
            )}
          </button>

          <button
            onClick={() => handleShare('email')}
            disabled={isSharing || isCapped}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-white/80 transition-all hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>✉️</span>
            Email
          </button>
        </div>

        {/* Micro-copy */}
        <p className="mt-3 text-center text-[10px] text-white/30">
          Share with a colleague to earn. {MAX_DAILY_SHARES} shares/day max. Each share = +1 AI credit.
        </p>
      </div>
    </motion.div>
  );
}
