'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedReportDocument } from '@/types';
import { useCreditStore } from '@/store/credit-store';
import { auth } from '@/lib/firebase';

interface Props {
  report: UnifiedReportDocument;
  isOpen: boolean;
  onClose: () => void;
}

interface ShareStats {
  sharesToday: number;
  maxShares: number;
  message: string;
}

export function PatientShareCard({ report, isOpen, onClose }: Props) {
  const [isSharing, setIsSharing] = useState(false);
  const [shareResult, setShareResult] = useState<{ success: boolean; message: string } | null>(null);
  const [stats, setStats] = useState<ShareStats | null>(null);
  const refreshCredits = useCreditStore((s) => s.refresh);
  const cardRef = useRef<HTMLDivElement>(null);

  const prevOpen = useRef(isOpen);
  useEffect(() => {
    if (isOpen && !prevOpen.current) {
      setShareResult(null);
      setStats(null);
    }
    prevOpen.current = isOpen;
  }, [isOpen, report.reportId]);

  const doShare = useCallback(async (method: string) => {
    if (isSharing) return;
    setIsSharing(true);
    setShareResult(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/billing/share-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ reportId: report.reportId, method, viralLoop: false }),
      });

      const data = await res.json();
      setStats({ sharesToday: data.sharesToday ?? 0, maxShares: data.maxShares ?? 5, message: data.message ?? '' });

      if (res.ok && data.rewarded) {
        setShareResult({ success: true, message: `Reward earned! +${data.creditsAwarded ?? 1} credits` });
        await refreshCredits(auth.currentUser?.uid ?? '');
      } else {
        setShareResult({ success: false, message: data.message ?? 'Share recorded' });
        return;
      }

      // Execute share after successful verification
      const diagnoses = report.diagnosticData?.currentDiagnoses ?? [];
      const primaryCondition = diagnoses[0]?.condition ?? 'health assessment';
      const shareText = `I just used MediScan AI for a free AI-powered ${primaryCondition} analysis! 🏥\n\nGet your own AI health report at: https://mediscan.ai`;

      if (method === 'whatsapp') {
        window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
      } else if (method === 'email') {
        window.open(`mailto:?subject=Try MediScan AI - Free Health Analysis&body=${encodeURIComponent(shareText)}`, '_blank');
      } else {
        await navigator.clipboard.writeText(shareText);
      }
    } catch {
      setShareResult({ success: false, message: 'Share failed. Please try again.' });
    } finally {
      setIsSharing(false);
    }
  }, [isSharing, report, refreshCredits]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[#0f1a2e] to-[#0a0f1a] shadow-2xl"
        >
          {/* Close */}
          <button onClick={onClose} className="absolute right-4 top-4 z-10 text-white/30 hover:text-white/70">
            ✕
          </button>

          {/* Share Card Preview */}
          <div ref={cardRef} className="p-6 pb-4">
            <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-cyan-500/5 via-violet-500/5 to-emerald-500/5 p-5">
              {/* Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-lg">
                  🩺
                </div>
                <div>
                  <p className="text-sm font-bold text-white">MediScan AI</p>
                  <p className="text-[10px] text-white/40">AI-Powered Health Analysis</p>
                </div>
              </div>

              {/* Report Summary */}
              <div className="mb-4 space-y-2">
                <p className="text-xs text-white/50">Your AI Health Report Summary</p>
                <p className="text-sm font-medium text-white leading-relaxed">
                  {report.clinicData?.clinicalAssessment?.summary?.slice(0, 200) || 'AI-powered clinical analysis completed.'}
                </p>
              </div>

              {/* Key Findings */}
              {(report.diagnosticData?.currentDiagnoses?.length ?? 0) > 0 && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {report.diagnosticData!.currentDiagnoses!.slice(0, 3).map((d, i) => (
                    <span key={i} className="rounded-full bg-cyan-500/10 px-3 py-1 text-[10px] text-cyan-300 border border-cyan-500/20">
                      {d.condition}
                    </span>
                  ))}
                  {(report.diagnosticData!.currentDiagnoses!.length) > 3 && (
                    <span className="rounded-full bg-white/5 px-3 py-1 text-[10px] text-white/40">
                      +{report.diagnosticData!.currentDiagnoses!.length - 3} more
                    </span>
                  )}
                </div>
              )}

              {/* Referral Hook */}
              <div className="rounded-xl bg-gradient-to-r from-cyan-500/10 to-emerald-500/10 border border-emerald-500/15 p-3 text-center">
                <p className="text-xs font-bold text-emerald-300">🏆 Share & Earn Credits</p>
                <p className="mt-1 text-[10px] text-white/50">Share this report with colleagues and earn free AI credits</p>
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          {stats && (
            <div className="px-6 pb-2">
              <div className="flex items-center justify-between text-[10px] text-white/40">
                <span>Today: {stats.sharesToday}/{stats.maxShares} rewards</span>
                <span>{stats.message}</span>
              </div>
            </div>
          )}

          {/* Share Buttons */}
          <div className="px-6 pb-6 space-y-2">
            <p className="text-[10px] uppercase tracking-widest text-white/30 text-center">Share to earn credits</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => doShare('whatsapp')}
                disabled={isSharing}
                className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.04] border border-white/[0.06] py-3 transition-all hover:bg-white/[0.08] hover:border-white/20 disabled:opacity-50"
              >
                <span className="text-lg">💬</span>
                <span className="text-[10px] text-white/60">WhatsApp</span>
              </button>
              <button
                onClick={() => doShare('email')}
                disabled={isSharing}
                className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.04] border border-white/[0.06] py-3 transition-all hover:bg-white/[0.08] hover:border-white/20 disabled:opacity-50"
              >
                <span className="text-lg">✉️</span>
                <span className="text-[10px] text-white/60">Email</span>
              </button>
              <button
                onClick={() => doShare('link')}
                disabled={isSharing}
                className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.04] border border-white/[0.06] py-3 transition-all hover:bg-white/[0.08] hover:border-white/20 disabled:opacity-50"
              >
                <span className="text-lg">🔗</span>
                <span className="text-[10px] text-white/60">Copy Link</span>
              </button>
            </div>

            {/* Result message */}
            {isSharing && (
              <div className="text-center py-2">
                <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400" />
                <p className="mt-1 text-[10px] text-white/40">Processing...</p>
              </div>
            )}
            {shareResult && !isSharing && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`text-center py-2 text-xs ${shareResult.success ? 'text-emerald-400' : 'text-white/50'}`}
              >
                {shareResult.message}
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
