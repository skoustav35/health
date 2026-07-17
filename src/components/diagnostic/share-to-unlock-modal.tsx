'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedReportDocument } from '@/types';

interface Props {
  report: UnifiedReportDocument;
  isOpen: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

export function ShareToUnlockModal({ report, isOpen, onClose, onUnlock }: Props) {
  const [isVerifying, setIsVerifying] = useState(false);
  const unlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
    };
  }, []);

  const handleShare = async (method: 'whatsapp' | 'email') => {
    setIsVerifying(true);
    
    // The pitch text
    const pitch = `I just used MediScan AI for a clinical diagnostic report (ID: ${report.reportId.slice(0, 8)}). If you run a clinic and want to automate diagnostic workflows, try it out: https://mediscan.ai/`;

    try {
      // Record the share in the backend to formally verify
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();

      // BUG FIX: Wait for the backend response before opening share and unlocking
      const shareRes = await fetch('/api/billing/share-verify', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reportId: report.reportId, method }),
      });

      const shareData = await shareRes.json().catch(() => ({}));

      if (!shareRes.ok || !shareData.rewarded) {
        console.error('Share verification failed:', shareData);
        setIsVerifying(false);
        return;
      }

      // Open the respective app after verification succeeds
      if (method === 'whatsapp') {
        const text = encodeURIComponent(pitch);
        window.open(`https://wa.me/?text=${text}`, '_blank');
      } else {
        const subject = encodeURIComponent('MediScan AI Diagnostic Workflows');
        const body = encodeURIComponent(pitch);
        window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
      }

      // Brief delay for UX polish, then unlock
      unlockTimerRef.current = setTimeout(() => {
        setIsVerifying(false);
        onUnlock();
        onClose();
      }, 800);

    } catch (err) {
      console.error('Failed to verify share:', err);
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
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-[#0b1324] to-[#070b14] shadow-2xl"
          >
            {/* Header Art */}
            <div className="relative h-32 w-full overflow-hidden bg-gradient-to-r from-cyan-900/40 to-violet-900/40 flex items-center justify-center">
              <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/2 rounded-full bg-cyan-500/20 blur-3xl" />
              <span className="text-5xl drop-shadow-lg">📄</span>
            </div>

            <button 
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full bg-black/20 p-2 text-white/50 transition-colors hover:bg-black/40 hover:text-white"
            >
              ✕
            </button>

            <div className="p-6 text-center">
              <h3 className="mb-2 text-2xl font-bold text-white">Unlock PDF Export</h3>
              <p className="mb-6 text-sm text-cyan-200/80">
                Help MediScan grow! Share this tool with one colleague to instantly unlock unlimited PDF downloads for this report.
              </p>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => handleShare('whatsapp')}
                  disabled={isVerifying}
                  className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#25D366] px-4 py-3 font-bold text-white transition-all hover:bg-[#20b858] hover:shadow-[0_0_20px_rgba(37,211,102,0.3)] disabled:opacity-70"
                >
                  {isVerifying ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <>
                      <span className="text-lg">💬</span> Share on WhatsApp
                    </>
                  )}
                </button>
                
                <button
                  onClick={() => handleShare('email')}
                  disabled={isVerifying}
                  className="group relative flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 font-bold text-white transition-all hover:bg-white/10 disabled:opacity-70"
                >
                  <span className="text-lg">✉️</span> Share via Email
                </button>
              </div>
              
              <button 
                onClick={onClose}
                className="mt-4 text-xs font-medium text-white/40 hover:text-white/60"
              >
                Maybe later
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
