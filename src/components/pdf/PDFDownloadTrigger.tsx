'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedReportDocument } from '@/types';

import { ViralUnlockModal } from './viral-unlock-modal';

type ButtonState = 'IDLE' | 'GENERATING' | 'SUCCESS';

interface Props {
  report: UnifiedReportDocument;
  clinicName: string;
  doctorName: string;
}

export function PDFDownloadTrigger({ report, clinicName, doctorName }: Props) {
  const [btnState, setBtnState] = useState<ButtonState>('IDLE');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const isUnlockedRef = useRef(false);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoDownloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isUnlockedRef.current = isUnlocked;
  }, [isUnlocked]);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      if (autoDownloadTimerRef.current) clearTimeout(autoDownloadTimerRef.current);
    };
  }, []);

  const handleDownload = useCallback(async () => {
    if (btnState === 'GENERATING') return;
    
    if (!isUnlockedRef.current) {
      setShowModal(true);
      return;
    }

    setBtnState('GENERATING');

    try {
      // Dynamically import to avoid SSR issues and keep main bundle light
      const { pdf } = await import('@react-pdf/renderer');
      const { ClinicalReportPDF } = await import('./ClinicalReportPDF');

      const blob = await pdf(<ClinicalReportPDF report={report} clinicName={clinicName} doctorName={doctorName} />).toBlob();
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeId = report.reportId?.substring(0, 8) || Date.now().toString(36);
      a.download = `MedDiag_${report.reportType}_${safeId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setBtnState('SUCCESS');
      successTimerRef.current = setTimeout(() => setBtnState('IDLE'), 3000);
    } catch (err) {
      console.error('Failed to generate PDF', err);
      setBtnState('IDLE');
    }
  }, [btnState, report, clinicName, doctorName]);

  return (
    <>
      <motion.button
        onClick={handleDownload}
        disabled={btnState === 'GENERATING'}
        whileHover={btnState === 'IDLE' ? { scale: 1.02, backgroundColor: 'rgba(255,255,255,0.1)' } : {}}
        whileTap={btnState === 'IDLE' ? { scale: 0.98 } : {}}
        className={`relative overflow-hidden flex items-center justify-center min-w-[240px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
          btnState === 'SUCCESS' 
            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]' 
            : 'bg-white/5 text-white border border-white/10'
        }`}
      >
        <AnimatePresence mode="wait">
          {btnState === 'IDLE' && (
            <motion.div key="idle" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex items-center gap-2">
              <motion.svg 
                xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                animate={{ y: [0, -3, 0] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </motion.svg>
              Download Official PDF Report
            </motion.div>
          )}
          {btnState === 'GENERATING' && (
            <motion.div key="gen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-cyan-400">
              <div className="h-4 w-4 rounded-full border-2 border-cyan-400/30 border-t-cyan-400 animate-spin" />
              Compiling Clinical Document...
            </motion.div>
          )}
          {btnState === 'SUCCESS' && (
            <motion.div key="succ" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              Success: Saved to Device
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      <ViralUnlockModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
        onUnlock={() => {
          setIsUnlocked(true);
          isUnlockedRef.current = true;
          autoDownloadTimerRef.current = setTimeout(() => handleDownload(), 500);
        }} 
        reportId={report.reportId} 
      />
    </>
  );
}
