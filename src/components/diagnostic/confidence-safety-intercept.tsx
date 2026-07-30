'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReportStore } from '@/store/report-store';

export function ConfidenceSafetyIntercept() {
  const { activeReport, setDiagnosticSubTab } = useReportStore();
  const [isDismissed, setIsDismissed] = useState(false);

  if (!activeReport || isDismissed) return null;

  // Mock checking missing vitals based on report data
  const missingVitals = ['Blood Pressure', 'Temperature']; // Ideally derived from input
  const confidenceScore = activeReport.diagnosticData?.currentDiagnoses?.[0]?.probability || 0.85;

  const handleRerun = () => {
    setDiagnosticSubTab('entry');
    // In a real implementation, this would pre-fill the form and prompt for missing
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20, height: 0 }}
        className="mb-6 rounded-3xl border border-amber-500/30 bg-[#1a160d] p-6 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-1 h-full bg-amber-500" />
        
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-amber-400 flex items-center gap-2 mb-2">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>
              </svg>
              Confidence & Safety Check
            </h3>
            <p className="text-sm text-amber-200/70 mb-4">
              AI confidence is currently moderate ({Math.round(confidenceScore * 100)}%). Adding missing data can significantly improve accuracy and rule out critical edge cases.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-black/20 rounded-xl p-4 border border-amber-500/10">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-2">Data Quality</h4>
                <div className="space-y-2 text-sm text-white/80">
                  <div className="flex items-center justify-between">
                    <span>Symptom History</span>
                    <span className="text-emerald-400 font-bold">Good</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Vitals Completeness</span>
                    <span className="text-amber-400 font-bold">Partial</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Lab Results</span>
                    <span className="text-red-400 font-bold">Missing</span>
                  </div>
                </div>
              </div>

              <div className="bg-black/20 rounded-xl p-4 border border-amber-500/10">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-2">What would raise confidence?</h4>
                <ul className="space-y-2 text-sm text-white/80">
                  {missingVitals.map(v => (
                    <li key={v} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      Add {v}
                    </li>
                  ))}
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Upload CBC / BMP
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-3 shrink-0 min-w-[200px]">
            <button
              onClick={handleRerun}
              className="w-full px-6 py-3 bg-amber-500 text-amber-950 font-bold rounded-xl hover:bg-amber-400 transition-colors shadow-[0_0_20px_rgba(245,158,11,0.2)]"
            >
              Re-run with Extras
            </button>
            <button
              onClick={() => setIsDismissed(true)}
              className="w-full px-6 py-3 bg-white/5 text-white/70 font-semibold rounded-xl hover:bg-white/10 transition-colors"
            >
              Acknowledge & Proceed
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
