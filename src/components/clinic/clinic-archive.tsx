'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/store/auth-store';
import { useReportStore } from '@/store/report-store';
import { UnifiedReportDocument } from '@/types';
import { staggerContainer, staggerItem, floatingAnimation } from '@/lib/animations';
import { toPercent } from '@/lib/normalize-report';

// ============================================
// DATE FORMATTER
// ============================================
function formatDate(timestamp: { seconds: number; nanoseconds: number } | Date | null): string {
  if (!timestamp) return 'Unknown Date';
  const date = 'seconds' in timestamp ? new Date(timestamp.seconds * 1000) : timestamp;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

// ============================================
// CONFIDENCE COLOR UTIL
// ============================================
function getConfidenceColor(score: number) {
  const s = toPercent(score);
  if (s >= 80) return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  if (s >= 60) return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
  return 'bg-red-500/20 text-red-400 border-red-500/30';
}

// ============================================
// DISCLAIMER BANNER
// ============================================
function DisclaimerBanner() {
  return (
    <div className="mt-5 rounded-lg bg-amber-500/5 border border-amber-500/15 px-4 py-2.5">
      <p className="text-[10px] text-amber-400/70 leading-relaxed">
        ⚠️ AI-Generated Clinical Records: Historical consultation data is for reference only. Always
        verify against official medical records maintained by your healthcare provider.
      </p>
    </div>
  );
}

// ============================================
// CLINIC ARCHIVE — Main Export
// ============================================
export function ClinicArchive() {
  const { user } = useAuthStore();
  const { setSelectedHistoricalReport, setClinicSubTab } = useReportStore();
  const [reports, setReports] = useState<UnifiedReportDocument[]>([]);
  const [loading, setLoading] = useState(true);

  // ============================================
  // REAL-TIME FIRESTORE LISTENER
  // ============================================
  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, 'reports'),
      where('userId', '==', user.uid),
      where('reportType', '==', 'CLINIC_VISIT'),
      orderBy('timestamp', 'desc')
    );

    let fellBackToApi = false;

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(
          (doc) => ({ ...doc.data() }) as UnifiedReportDocument
        );
        setReports(docs);
        setLoading(false);
      },
      async (error) => {
        console.error('Firestore onSnapshot error, falling back to API:', error);
        if (fellBackToApi) return;
        fellBackToApi = true;
        try {
          const token = await user.getIdToken();
          const res = await fetch('/api/reports?reportType=CLINIC_VISIT&limit=50', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setReports(data.reports as UnifiedReportDocument[]);
          }
        } catch (apiErr) {
          console.error('API fallback also failed:', apiErr);
        }
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [user?.uid]);

  // ============================================
  // CLICK HANDLER — View Full Report
  // ============================================
  const handleSelectReport = (report: UnifiedReportDocument) => {
    setSelectedHistoricalReport(report);
    setClinicSubTab('results');
  };

  // ============================================
  // LOADING STATE
  // ============================================
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <motion.div
          className="h-12 w-12 rounded-full border-2 border-cyan-500/30 border-t-cyan-400"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
        <p className="text-sm text-white/40 mt-4">Loading clinic archive...</p>
      </div>
    );
  }

  // ============================================
  // EMPTY STATE
  // ============================================
  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <motion.div
          className="text-6xl mb-6"
          animate={floatingAnimation}
        >
          🏥
        </motion.div>
        <h3 className="text-xl font-bold text-white/80 mb-2">No Clinic Visits Yet</h3>
        <p className="text-sm text-white/40 max-w-sm">
          Run your first AI clinical consultation to see archived visits here.
        </p>
        <motion.button
          className="mt-6 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-6 py-2.5 text-sm font-medium text-cyan-400 hover:bg-cyan-500/20 transition-all"
          onClick={() => setClinicSubTab('intake')}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          Start New Consultation →
        </motion.button>

        <DisclaimerBanner />
      </div>
    );
  }

  // ============================================
  // ARCHIVE LIST
  // ============================================
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
          Clinic Archive
        </h2>
        <p className="text-sm text-white/40 mt-1">
          {reports.length} {reports.length === 1 ? 'consultation' : 'consultations'} on file
        </p>
      </div>

      {/* Staggered List */}
      <motion.div
        className="space-y-3"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        <AnimatePresence>
          {reports.map((report) => {
            const assessment = report.clinicData?.clinicalAssessment;
            const etiology = assessment?.suspectedPrimaryEtiology;
            const confidence = assessment?.globalConfidenceScore;
            const medCount = report.clinicData?.therapeuticInterventions?.length ?? 0;

            return (
              <motion.div
                key={report.reportId}
                layout
                variants={staggerItem}
                initial="initial"
                animate="animate"
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                className="group relative rounded-xl border border-white/[0.06] bg-white/[0.03] p-5 backdrop-blur-sm cursor-pointer transition-all duration-300 hover:border-white/[0.15] hover:bg-white/[0.05] hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)]"
                onClick={() => handleSelectReport(report)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.995 }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 pr-4">
                    {/* Top Row: Icon, Type Label, ID, Date */}
                    <div className="flex items-center gap-2.5 mb-2">
                      <motion.span
                        className="text-base flex items-center justify-center"
                        layoutId={`clinic-icon-${report.reportId}`}
                      >
                        👨‍⚕️
                      </motion.span>
                      <p className="text-sm font-semibold text-white/90 truncate flex items-center gap-2">
                        Clinic Visit
                        <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded-full border border-white/5">
                          #{report.reportId?.slice(0, 6)}
                        </span>
                      </p>
                      <span className="text-[10px] text-white/30 ml-auto shrink-0">
                        {formatDate(
                          report.timestamp as { seconds: number; nanoseconds: number }
                        )}
                      </span>
                    </div>

                    {/* Etiology */}
                    {etiology && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-white/40">Etiology:</span>
                        <span className="text-sm text-white/70 font-medium truncate">
                          {etiology}
                        </span>
                      </div>
                    )}

                    {/* Stats Row: Confidence + Medication Count */}
                    <div className="flex items-center gap-3 mt-2.5">
                      {confidence !== undefined && confidence !== null && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getConfidenceColor(confidence)}`}
                        >
                          {toPercent(confidence)}% Confidence
                        </span>
                      )}
                      {medCount > 0 && (
                        <span className="rounded-full bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-400">
                          💊 {medCount} {medCount === 1 ? 'Medication' : 'Medications'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Chevron Arrow */}
                  <motion.div
                    className="flex items-center text-white/20 group-hover:text-cyan-400 transition-colors h-full my-auto"
                    initial={{ x: 0, opacity: 0.5 }}
                    whileHover={{ x: 3 }}
                  >
                    <span className="text-xs mr-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      View
                    </span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </motion.div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>

      {/* Footer Disclaimer */}
      <DisclaimerBanner />
    </div>
  );
}
