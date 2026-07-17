'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: () => void;
  reportId: string;
}

export function ViralUnlockModal({ isOpen, onClose, onUnlock, reportId }: Props) {
  const [waPhone, setWaPhone] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const unlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
    };
  }, []);

  const handleWhatsAppSend = async () => {
    if (!waPhone) return;
    setIsSending(true);
    setStatus(null);
    try {
      const shareUrl = `https://mediscan.ai/report/${reportId}`;
      const summaryText = `MediScan AI Report [${reportId}]\nView full report: ${shareUrl}`;
      
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();
      
      const res = await fetch('/api/whatsapp', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          patientPhone: waPhone,
          messageType: 'report',
          pdfUrl: shareUrl,
          reportId: reportId,
          messagePreview: summaryText,
        })
      });
      
      if (res.ok) {
        setStatus({ type: 'success', text: 'Report link queued! PDF Download Unlocked.' });
        unlockTimerRef.current = setTimeout(() => {
          onUnlock();
          onClose();
        }, 1500);
      } else {
        setStatus({ type: 'error', text: 'Failed to send message. Please try again.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Error sending message.' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0a0e1a] p-6 shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#25D366] to-emerald-500" />
            <button onClick={onClose} className="absolute right-4 top-4 text-white/50 hover:text-white">
              ✕
            </button>
            <h3 className="text-xl font-bold text-white mb-2">Unlock PDF Export</h3>
            <p className="text-sm text-white/70 mb-6">
              Share this report with the patient via WhatsApp to instantly unlock the premium PDF download.
            </p>

            {status && (
              <div className={`mb-4 rounded-lg border px-3 py-2 text-sm ${status.type === 'success' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-red-500/20 bg-red-500/10 text-red-400'}`}>
                {status.text}
              </div>
            )}

            <div className="flex flex-col gap-3">
              <label className="text-xs font-semibold text-white/50 uppercase tracking-wider">Patient WhatsApp Number</label>
              <input 
                type="tel" 
                placeholder="e.g., 9876543210" 
                value={waPhone}
                onChange={e => setWaPhone(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#25D366]/50 transition-colors"
              />
              <button 
                onClick={handleWhatsAppSend}
                disabled={isSending || !waPhone}
                className="mt-2 w-full flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-bold text-black hover:bg-[#25D366]/90 disabled:opacity-50 transition-all shadow-[0_0_20px_rgba(37,211,102,0.3)] hover:shadow-[0_0_30px_rgba(37,211,102,0.4)]"
              >
                {isSending ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
                    </svg>
                    Share & Unlock PDF
                  </>
                )}
              </button>
              <div className="mt-4 flex items-center gap-2">
                 <div className="h-[1px] flex-1 bg-white/10" />
                 <span className="text-xs text-white/40">OR</span>
                 <div className="h-[1px] flex-1 bg-white/10" />
              </div>
              <button 
                onClick={() => {
                  onUnlock();
                  onClose();
                }}
                className="mt-2 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                I am a Premium User (Bypass)
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
