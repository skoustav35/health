'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedReportDocument } from '@/types';
import { useAuthStore } from '@/store/auth-store';

interface Props {
  report: UnifiedReportDocument;
  isOpen: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

const DAILY_SHARE_LIMIT = 3;

const CONFETTI_COLORS = ['#25D366', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#10b981'];

function ConfettiParticle({ color, delay, seed }: { color: string; delay: number; seed: number }) {
  const left = (seed * 100) % 100;
  const drift = ((seed * 7 + 0.3) - 0.5) * 400;
  const rotation = (seed * 360 * 4) % 720 - 360;
  const size = (seed * 8 + 4) % 12 + 4;
  const isCircle = seed > 0.5;

  return (
    <motion.div
      className="absolute top-0 pointer-events-none"
      style={{
        left: `${left}%`,
        width: size,
        height: size * 0.6,
        backgroundColor: color,
        borderRadius: isCircle ? '50%' : '2px',
      }}
      initial={{ opacity: 1, y: -20, x: 0, rotate: 0 }}
      animate={{
        opacity: [1, 1, 0],
        y: [0, 400],
        x: [0, drift],
        rotate: rotation,
      }}
      transition={{
        duration: 2.5 + (seed * 1.5),
        delay,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
    />
  );
}

function ConfettiExplosion() {
  const particles = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    delay: (i * 0.13) % 0.5,
    seed: ((i * 7 + 3) % 100) / 100,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-50">
      {particles.map((p) => (
        <ConfettiParticle key={p.id} color={p.color} delay={p.delay} seed={p.seed} />
      ))}
    </div>
  );
}

export function WhatsAppViralLoop({ report, isOpen, onClose, onUnlock }: Props) {
  const [isVerifying, setIsVerifying] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [shareCount, setShareCount] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const unlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
      if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setIsVerifying(false);
        setIsUnlocked(false);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen, report.reportId]);

  useEffect(() => {
    if (!isOpen || !user) return;
    let cancelled = false;

    async function fetchShareStreak() {
      try {
        const token = await user!.getIdToken();
        const res = await fetch('/api/billing/stats/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!cancelled && data.success && data.stats) {
          setShareCount(data.stats.totalShares ?? 0);
        }
      } catch {
        // silent
      }
    }

    fetchShareStreak();
    return () => { cancelled = true; };
  }, [isOpen, user]);

  const dailySharesToday = shareCount % DAILY_SHARE_LIMIT;
  const dailyLimitReached = dailySharesToday >= DAILY_SHARE_LIMIT;

  const triggerConfetti = useCallback(() => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3500);
  }, []);

  const handleShare = async (method: 'whatsapp' | 'linkedin') => {
    if (isVerifying) return;
    setIsVerifying(true);

    try {
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();

      const shareRes = await fetch('/api/billing/share-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          reportId: report.reportId,
          method,
          viralLoop: true
        }),
      });

      const shareData = await shareRes.json().catch(() => ({}));

      if (!shareRes.ok || !shareData.rewarded) {
        console.error('Viral loop share verification failed:', shareData);
        setIsVerifying(false);
        return;
      }

      if (method === 'whatsapp') {
        const whatsappPitch = `I just got an AI-powered clinical diagnostic report from MediScan AI (Report ID: ${report.reportId.slice(0, 8)}). This could revolutionize how clinics handle diagnostics!\n\nhttps://mediscan.ai/`;
        const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappPitch)}`;
        window.open(whatsappUrl, '_blank');
      } else {
        const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://mediscan.ai/')}`;
        window.open(linkedinUrl, '_blank');
      }

      setShareCount((prev) => prev + 1);

      unlockTimerRef.current = setTimeout(() => {
        setIsVerifying(false);
        setIsUnlocked(true);
        triggerConfetti();
        onUnlock();

        autoCloseTimerRef.current = setTimeout(() => {
          onClose();
        }, 3000);
      }, 800);

    } catch (error) {
      console.error('Viral loop share failed:', error);
      setIsVerifying(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-b from-[#0b1324] to-[#070b14] shadow-2xl"
        >
          {showConfetti && <ConfettiExplosion />}

          {/* Header Art */}
          <div className="relative h-32 w-full overflow-hidden bg-gradient-to-r from-emerald-900/40 to-cyan-900/40 flex items-center justify-center">
            <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/2 rounded-full bg-emerald-500/20 blur-3xl" />
            <span className="text-5xl drop-shadow-lg">🚀</span>
          </div>

          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full bg-black/20 p-2 text-white/50 transition-colors hover:bg-black/40 hover:text-white"
          >
            ✕
          </button>

          {/* Share Streak Counter */}
          <div className="px-6 pt-4">
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-emerald-500/[0.06] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-base">📊</span>
                <span className="text-xs font-semibold text-emerald-300/80">Share Streak</span>
              </div>
              <span className="text-sm font-black text-emerald-400">
                {dailySharesToday}/{DAILY_SHARE_LIMIT}
              </span>
            </div>
            <AnimatePresence>
              {dailyLimitReached && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-2.5">
                    <motion.span
                      className="text-base"
                      animate={{ rotate: [0, -10, 10, -10, 0], scale: [1, 1.2, 1] }}
                      transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 2 }}
                    >
                      🎉
                    </motion.span>
                    <span className="text-xs font-bold text-violet-300">
                      {DAILY_SHARE_LIMIT}/{DAILY_SHARE_LIMIT} shares today — bonus credits unlocked!
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="p-6 text-center">
            {!isUnlocked ? (
              <>
                <h3 className="mb-2 text-2xl font-bold text-white">Share to Unlock Free PDF Export</h3>
                <p className="mb-6 text-sm text-emerald-200/80">
                  Share this diagnostic report with a colleague to instantly unlock premium PDF export.
                </p>

                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs uppercase tracking-wider text-emerald-400">Report ID</span>
                    <span className="font-mono text-xs text-white/60">{report.reportId.slice(0, 12)}...</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-emerald-400">Report Type</span>
                    <span className="text-xs text-white/60 capitalize">
                      {report.reportType === 'LAB_DIAGNOSTIC' ? 'Lab Diagnostic' : 'Clinic Visit'}
                    </span>
                  </div>
                </div>

                {/* WhatsApp Share Button (Primary) */}
                <button
                  onClick={() => handleShare('whatsapp')}
                  disabled={isVerifying}
                  className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#25D366] px-4 py-3 font-bold text-white transition-all hover:bg-[#20b858] hover:shadow-[0_0_20px_rgba(37,211,102,0.3)] disabled:opacity-70"
                >
                  {isVerifying ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <>
                      <span className="text-lg">💬</span>
                      Share on WhatsApp to Unlock
                    </>
                  )}
                </button>

                {/* LinkedIn Share Button (Secondary) */}
                <button
                  onClick={() => handleShare('linkedin')}
                  disabled={isVerifying}
                  className="group relative mt-3 flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl border border-[#0A66C2]/40 bg-[#0A66C2]/10 px-4 py-3 font-bold text-[#0A66C2] transition-all hover:bg-[#0A66C2]/20 hover:shadow-[0_0_20px_rgba(10,102,194,0.2)] hover:border-[#0A66C2]/60 disabled:opacity-70"
                >
                  {isVerifying ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#0A66C2]/30 border-t-[#0A66C2]" />
                  ) : (
                    <>
                      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                      </svg>
                      Share on LinkedIn
                    </>
                  )}
                </button>

                <p className="mt-4 text-xs text-white/40">
                  One share = One free PDF export • Share daily for bonus credits
                </p>
              </>
            ) : (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="py-8"
              >
                <div className="text-6xl mb-4">✅</div>
                <h3 className="mb-2 text-2xl font-bold text-white">Unlocked!</h3>
                <p className="text-sm text-emerald-200/80">
                  PDF export is now available. Check your report!
                </p>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
}
