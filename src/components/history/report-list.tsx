'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/store/auth-store';
import { useReportStore } from '@/store/report-store';
import { UnifiedReportDocument } from '@/types';
import { staggerContainer, reportRowHover } from '@/lib/animations';
import { toPercent } from '@/lib/normalize-report';

function formatDate(timestamp: { seconds: number; nanoseconds: number } | Date | null): string {
  if (!timestamp) return 'Unknown Date';
  const date = 'seconds' in timestamp ? new Date(timestamp.seconds * 1000) : timestamp;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(date);
}

function getProbabilityColor(probability: number) {
  const p = toPercent(probability);
  if (p > 70) return 'bg-red-500/20 text-red-400 border-red-500/30';
  if (p > 40) return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
  return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
}

function ReportTypeIcon({ reportType }: { reportType: string }) {
  if (reportType === 'LAB_DIAGNOSTIC') {
    return (
      <motion.div
        className="report-type-lab"
        animate={{ boxShadow: ['0 0 10px rgba(34,211,238,0.15)', '0 0 18px rgba(34,211,238,0.3)', '0 0 10px rgba(34,211,238,0.15)'] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="text-sm">🧬</span>
      </motion.div>
    );
  }
  if (reportType === 'CLINIC_VISIT') {
    return (
      <motion.div
        className="report-type-clinic"
        animate={{ boxShadow: ['0 0 10px rgba(168,85,247,0.15)', '0 0 18px rgba(168,85,247,0.3)', '0 0 10px rgba(168,85,247,0.15)'] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="text-sm">✚</span>
      </motion.div>
    );
  }
  if (reportType === 'CLINICAL_CHAT') {
    return (
      <motion.div
        className="report-type-chat"
        animate={{ boxShadow: ['0 0 10px rgba(16,185,129,0.15)', '0 0 18px rgba(16,185,129,0.3)', '0 0 10px rgba(16,185,129,0.15)'] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="text-sm">💬</span>
      </motion.div>
    );
  }
  return null;
}

function getReportLabel(reportType: string): string {
  if (reportType === 'LAB_DIAGNOSTIC') return 'Lab Diagnostic';
  if (reportType === 'CLINIC_VISIT') return 'Clinic Visit';
  if (reportType === 'CLINICAL_CHAT') return 'Clinical Chat';
  return 'Report';
}

export function ReportList() {
  const { user } = useAuthStore();
  const { setSelectedHistoricalReport } = useReportStore();
  const [reports, setReports] = useState<UnifiedReportDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, 'reports'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    let fellBackToApi = false;

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ ...doc.data() }) as UnifiedReportDocument);

      setReports(docs);
      setLoading(false);
    }, async (error) => {
      console.error('Firestore onSnapshot error, falling back to API:', error);
      if (fellBackToApi) return;
      fellBackToApi = true;
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/reports?limit=50', {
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
    });

    return unsubscribe;
  }, [user?.uid]);

  const filteredReports = filterType
    ? reports.filter(r => r.reportType === filterType)
    : reports;

  const reportCounts = {
    all: reports.length,
    LAB_DIAGNOSTIC: reports.filter(r => r.reportType === 'LAB_DIAGNOSTIC').length,
    CLINIC_VISIT: reports.filter(r => r.reportType === 'CLINIC_VISIT').length,
    CLINICAL_CHAT: reports.filter(r => r.reportType === 'CLINICAL_CHAT').length,
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <motion.div
          className="h-12 w-12 rounded-full border-2 border-cyan-500/30 border-t-cyan-400"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
        <p className="text-sm text-white/40 mt-4">Loading case history...</p>
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <motion.div
          className="text-6xl mb-6"
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          📋
        </motion.div>
        <h3 className="text-xl font-bold text-white/80 mb-2">No Case History Yet</h3>
        <p className="text-sm text-white/40 max-w-sm">
          Run your first diagnostic analysis, clinical visit, or chat session to see results here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
          Case History
        </h2>
        <p className="text-sm text-white/40 mt-1">{reports.length} {reports.length === 1 ? 'record' : 'records'} on file</p>
      </div>

      {/* Filter Bar */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: null, label: 'All', count: reportCounts.all },
          { key: 'LAB_DIAGNOSTIC', label: '🧬 Lab', count: reportCounts.LAB_DIAGNOSTIC },
          { key: 'CLINIC_VISIT', label: '✚ Clinic', count: reportCounts.CLINIC_VISIT },
          { key: 'CLINICAL_CHAT', label: '💬 Chat', count: reportCounts.CLINICAL_CHAT },
        ].map((filter) => (
          <motion.button
            key={filter.key ?? 'all'}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
              filterType === filter.key
                ? 'bg-white/[0.1] border-cyan-500/40 text-white shadow-[0_0_10px_rgba(34,211,238,0.1)]'
                : 'bg-white/[0.03] border-white/[0.08] text-white/50 hover:text-white/70 hover:border-white/[0.15]'
            }`}
            onClick={() => setFilterType(filter.key)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            {filter.label} <span className="ml-1 opacity-60">({filter.count})</span>
          </motion.button>
        ))}
      </div>

      <motion.div
        className="space-y-3"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        <AnimatePresence>
          {filteredReports.map((report) => {
            const isLab = report.reportType === 'LAB_DIAGNOSTIC';
            const isClinic = report.reportType === 'CLINIC_VISIT';
            const isChat = report.reportType === 'CLINICAL_CHAT';
            const topDiag = report.diagnosticData?.currentDiagnoses?.[0];
            const clinicSummary = report.clinicData?.clinicalAssessment?.summary;
            const etiology = report.clinicData?.clinicalAssessment?.suspectedPrimaryEtiology;
            const chatPreview = report.chatData?.lastMessagePreview;
            const chatMessageCount = report.chatData?.messageCount;

            return (
              <motion.div
                key={report.reportId}
                layout
                layoutId={`report-row-${report.reportId}`}
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                className="group relative rounded-xl border border-white/[0.06] bg-white/[0.03] p-5 backdrop-blur-sm cursor-pointer transition-all duration-300 hover:border-white/[0.15] hover:bg-white/[0.05] hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)]"
                onClick={() => setSelectedHistoricalReport(report)}
                whileHover={reportRowHover}
                whileTap={{ scale: 0.995 }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-3 mb-2">
                      <ReportTypeIcon reportType={report.reportType} />
                      <p className="text-sm font-semibold text-white/90 truncate flex items-center gap-2">
                        {getReportLabel(report.reportType)}
                        <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded-full border border-white/5">
                          #{report.reportId?.slice(0, 6)}
                        </span>
                      </p>
                      <span className="text-[10px] text-white/30 ml-auto shrink-0">
                        {formatDate(report.timestamp as { seconds: number; nanoseconds: number })}
                      </span>
                    </div>

                    <AnimatePresence mode="wait">
                      {isLab && topDiag ? (
                        <motion.div 
                          key="lab"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-2 mt-2"
                        >
                          <span className="text-xs text-white/40">Top finding:</span>
                          <span className="text-sm text-white/70 font-medium truncate">{topDiag.condition}</span>
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${getProbabilityColor(topDiag.probability)}`}>
                             {toPercent(topDiag.probability)}%
                          </span>
                        </motion.div>
                      ) : isClinic && etiology ? (
                        <motion.div 
                          key="clinic"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-white/40">Etiology:</span>
                            <span className="text-sm text-white/70 font-medium truncate">{etiology}</span>
                          </div>
                          {clinicSummary && (
                            <p className="text-xs text-white/50 mt-1 truncate max-w-[80%]">
                              {clinicSummary}
                            </p>
                          )}
                        </motion.div>
                      ) : isChat ? (
                        <motion.div
                          key="chat"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-white/40">Messages:</span>
                            <span className="text-sm text-white/70 font-medium">{chatMessageCount || 0}</span>
                            {report.chatData?.isPermanent && (
                              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded-full font-bold">
                                Saved
                              </span>
                            )}
                            {report.chatData?.soapNote && (
                              <span className="text-[10px] bg-violet-500/10 text-violet-400 border border-violet-500/20 px-1.5 py-0.5 rounded-full font-bold">
                                SOAP
                              </span>
                            )}
                          </div>
                          {chatPreview && (
                            <p className="text-xs text-white/50 mt-1 truncate max-w-[80%]">
                              {chatPreview}
                            </p>
                          )}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>

                  <motion.div
                    className="flex items-center text-white/20 group-hover:text-cyan-400 transition-colors h-full my-auto"
                    initial={{ x: 0, opacity: 0.5 }}
                    whileHover={{ x: 3 }}
                  >
                    <span className="text-xs mr-1 opacity-0 group-hover:opacity-100 transition-opacity">View</span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </motion.div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
