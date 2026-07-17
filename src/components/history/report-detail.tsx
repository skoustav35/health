'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useReportStore } from '@/store/report-store';
import { PatientEducation3D } from '@/components/diagnostic/PatientEducation3D';
import { MarkdownRenderer } from '@/components/chat/markdown-renderer';
import {
  NumericVitals,
  UnifiedReportDocument,
  ChatMessage,
  FlashcardData,
} from '@/types';
import {
  urgencyPulseVariants,
  fadeRiseVariant,
  clinicStaggerContainer,
} from '@/lib/animations';
import { useAuthStore } from '@/store/auth-store';
import { PDFDownloadTrigger } from '@/components/pdf/PDFDownloadTrigger';
import { ShareReport } from '@/components/pdf/share-report';
import { toPercent } from '@/lib/normalize-report';

// ============================================
// DISCLAIMER BANNER
// ============================================
function LegalBanner() {
  return (
    <div className="legal-banner mt-5">
      <p>
        ⚠️ AI Clinical Platform Architecture: For analytical decision support and advisory operations only.
        All generated clinical suggestions, medication routines, and diagnostic tests must be formally approved
        by a licensed human physician before patient implementation.
      </p>
    </div>
  );
}

// ============================================
// VITAL LABELS
// ============================================
const vitalLabels: Record<string, string> = {
  age: 'Age', fastingBloodSugar: 'FBS', systolicBP: 'Sys BP', diastolicBP: 'Dia BP',
  heartRate: 'HR', hba1c: 'HbA1c', bodyTemperature: 'Temp', respiratoryRate: 'RR',
  spo2: 'SpO₂', weightKg: 'Weight',
};

// ============================================
// LAB DIAGNOSTIC FLASHCARD (3D Flip)
// ============================================
function LabDiagnosticCard({ data, index }: { data: FlashcardData; index: number }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const getProbabilityColor = (p: number) => {
    if (p > 70) return { bar: 'from-red-500 to-rose-500', text: 'text-red-400' };
    if (p > 40) return { bar: 'from-amber-500 to-yellow-500', text: 'text-amber-400' };
    return { bar: 'from-emerald-500 to-teal-500', text: 'text-emerald-400' };
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="min-h-[440px]"
      style={{ perspective: '1500px' }}
    >
      <div className="flex justify-end mb-2">
        <motion.button
          className="text-xs text-violet-400 border border-violet-400/30 rounded-full px-3 py-1 hover:bg-violet-500/10 transition-colors"
          onClick={() => setIsFlipped(!isFlipped)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {isFlipped ? '← Diagnoses' : 'Prognosis & Scans →'}
        </motion.button>
      </div>

      <motion.div
        className="relative w-full min-h-[400px]"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      >
        {/* FRONT: Current Diagnoses + Medications */}
        <div
          className="absolute inset-0 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-5 backdrop-blur-md overflow-auto"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <h4 className="text-sm font-bold text-white/80 mb-4 flex items-center gap-2">
            <span>🧬</span> Current Diagnoses
          </h4>
          <div className="space-y-3">
            {data.diagnoses.map((d, i) => {
              const probPct = toPercent(d.probability);
              const confPct = toPercent(d.confidenceScore);
              const c = getProbabilityColor(probPct);
              const isHighConf = confPct > 85;
              return (
                <motion.div
                  key={i}
                  className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-3"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                >
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="text-sm text-white/80 font-medium flex-1 min-w-0">{d.condition}</span>
                    <span
                      className={`confidence-pill ${
                        isHighConf
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {confPct}% Conf
                    </span>
                  </div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[10px] text-white/35">Probability</span>
                    <span className={`text-xs font-bold ${c.text} tabular-nums`}>{probPct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.05] overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full bg-gradient-to-r ${c.bar}`}
                      initial={{ width: '0%' }}
                      animate={{ width: `${probPct}%` }}
                      transition={{ type: 'spring', stiffness: 80, damping: 15, delay: 0.2 + i * 0.1 }}
                    />
                  </div>
                  {/* Expandable Medications */}
                  {d.saferMedicationSuggestions && d.saferMedicationSuggestions.length > 0 && (
                    <ExpandableMedications medications={d.saferMedicationSuggestions} />
                  )}
                </motion.div>
              );
            })}
          </div>
          <LegalBanner />
        </div>

        {/* BACK: 5-Year Complications + Essential Scans */}
        <div
          className="absolute inset-0 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-violet-900/20 to-white/[0.02] p-5 backdrop-blur-md overflow-auto"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <h4 className="text-sm font-bold text-white/80 mb-4 flex items-center gap-2">
            <span>📊</span> 5-Year Prognosis
          </h4>
          <div className="space-y-2.5 mb-5">
            {data.complications.map((comp, i) => {
              const confPct = toPercent(comp.prognosticConfidence);
              const probPct = toPercent(comp.prognosticProbability);
              return (
              <div key={i} className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-2.5">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-white/75 font-medium">{comp.complication}</p>
                    <p className="text-[10px] text-white/30">{comp.timeframe}</p>
                  </div>
                  <span
                    className={`prognostic-ring shrink-0 ${
                      confPct > 75
                        ? 'bg-violet-500/10 text-violet-400 border-violet-500/30'
                        : 'bg-white/5 text-white/50 border-white/15'
                    }`}
                  >
                    🎯 {confPct}%
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="flex-1 h-1 rounded-full bg-white/[0.05] overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                      initial={{ width: '0%' }}
                      animate={{ width: `${probPct}%` }}
                      transition={{ type: 'spring', stiffness: 80, damping: 15, delay: 0.2 + i * 0.1 }}
                    />
                  </div>
                  <span className="text-[10px] text-white/35 tabular-nums w-7 text-right">{probPct}%</span>
                </div>
                <p className="text-[9px] text-white/25 leading-relaxed">
                  <span className="text-emerald-400/50 font-semibold">Rx:</span> {comp.preventativeMeasures}
                </p>
              </div>
            );
            })}
          </div>

          {/* Essential Scans with Amber Pulse */}
          {data.scans.length > 0 && (
            <>
              <h4 className="text-xs font-semibold text-amber-300 mb-2 flex items-center gap-1.5">
                <span>🔬</span> Essential Scans
              </h4>
              <div className="space-y-1.5">
                {data.scans.map((scan, i) => {
                  const isHighUrgency = scan.urgency === 'High';
                  const urgencyConfig = {
                    High: { className: 'border-amber-500/25 bg-amber-500/[0.04]', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
                    Medium: { className: 'border-yellow-500/15 bg-yellow-500/[0.02]', badge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25' },
                    Low: { className: 'border-white/[0.06] bg-white/[0.02]', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' },
                  }[scan.urgency] || { className: 'border-white/[0.06] bg-white/[0.02]', badge: 'bg-white/5 text-white/50 border-white/10' };

                  return (
                    <motion.div
                      key={i}
                      className={`rounded-lg border p-2.5 ${urgencyConfig.className}`}
                      variants={isHighUrgency ? urgencyPulseVariants : undefined}
                      animate={isHighUrgency ? 'pulse' : undefined}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-semibold text-white/80">{scan.testName}</p>
                          <p className="text-[9px] text-white/30 mt-0.5 leading-relaxed">{scan.rationale}</p>
                        </div>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold ${urgencyConfig.badge}`}>
                          {scan.urgency}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </>
          )}
          <LegalBanner />
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================
// EXPANDABLE MEDICATIONS
// ============================================
function ExpandableMedications({ medications }: { medications: Array<{ name: string; reason: string }> }) {
  const [isExpanded, setIsExpanded] = useState(false);
  return (
    <div className="mt-2">
      <motion.button
        className="flex items-center gap-1.5 text-[10px] font-medium text-violet-400/80 hover:text-violet-300 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
        whileHover={{ x: 2 }}
      >
        <motion.svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          animate={{ rotate: isExpanded ? 90 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        >
          <polyline points="9 18 15 12 9 6" />
        </motion.svg>
        {isExpanded ? 'Hide' : 'View'} Alternatives ({medications.length})
      </motion.button>
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: { type: 'spring', stiffness: 250, damping: 28, opacity: { duration: 0.25, delay: 0.05 } } }}
            exit={{ height: 0, opacity: 0, transition: { type: 'spring', stiffness: 300, damping: 30, opacity: { duration: 0.15 } } }}
          >
            <div className="medication-glass p-2.5 mt-2 space-y-1.5">
              {medications.map((med, mi) => (
                <div key={mi} className="group relative">
                  <div className="flex items-center gap-1.5 text-[10px] text-white/50">
                    <span className="text-[8px]">💊</span>
                    <span className="font-medium text-white/65">{med.name}</span>
                  </div>
                  <div className="medication-tooltip absolute bottom-full left-0 mb-1.5 w-52 p-2.5 text-[9px] text-white/55 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    <p className="text-cyan-400 font-semibold mb-0.5">Rationale</p>
                    <p className="leading-relaxed">{med.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================
// CLINIC VISIT DETAIL VIEW (3D Flip Cards)
// ============================================
function ClinicVisitCard({ clinicData, index }: { clinicData: NonNullable<UnifiedReportDocument['clinicData']>; index: number }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const { clinicalAssessment, therapeuticInterventions, diagnosticRequirements, specialistReferrals } = clinicData;

  const scans = (diagnosticRequirements ?? []).filter(r => r.type === 'Scan');
  const tests = (diagnosticRequirements ?? []).filter(r => r.type === 'Test');

  const globalConfPct = toPercent(clinicalAssessment?.globalConfidenceScore);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="min-h-[480px]"
      style={{ perspective: '1500px' }}
    >
      <div className="flex justify-end mb-2">
        <motion.button
          className="text-xs text-violet-400 border border-violet-400/30 rounded-full px-3 py-1 hover:bg-violet-500/10 transition-colors"
          onClick={() => setIsFlipped(!isFlipped)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {isFlipped ? '← Assessment & Prescriptions' : 'Diagnostics & Referrals →'}
        </motion.button>
      </div>

      <motion.div
        className="relative w-full min-h-[440px]"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      >
        {/* FRONT: Clinical Assessment + Therapeutic Drug Prescriptions */}
        <div
          className="absolute inset-0 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-5 backdrop-blur-md overflow-auto"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <div className="flex items-start gap-4 mb-5">
            <div className="flex-1">
              <h4 className="text-sm font-bold text-white/80 mb-2 flex items-center gap-2">
                <span>👨‍⚕️</span> Clinical Assessment
              </h4>
              <p className="text-sm text-cyan-400 font-semibold mb-1">{clinicalAssessment?.suspectedPrimaryEtiology ?? 'N/A'}</p>
              <p className="text-xs text-white/60 leading-relaxed">{clinicalAssessment?.summary ?? ''}</p>
            </div>
            <motion.div
              className="confidence-ring-glow shrink-0"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22, delay: 0.3 }}
            >
              {globalConfPct}%
            </motion.div>
          </div>

          <h5 className="text-xs font-semibold text-violet-400 mb-3 uppercase tracking-wider">Therapeutic Prescriptions</h5>
          <div className="space-y-3">
            {therapeuticInterventions.map((intervention, i) => {
              const intConfPct = toPercent(intervention.confidenceScore);
              return (
              <motion.div
                key={i}
                className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-3"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.08 }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm text-white/85 font-medium">{intervention.medicationName}</span>
                  <span className={`confidence-pill ${
                    intConfPct > 85
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  }`}>
                    {intConfPct}%
                  </span>
                </div>
                <p className="text-xs text-violet-400/80 mb-1">{intervention.regimen}</p>
                <p className="text-[10px] text-white/40 leading-relaxed">{intervention.clinicalRationale}</p>
                {/* Confidence progress bar */}
                <div className="mt-2 h-1.5 rounded-full bg-white/[0.05] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500"
                    initial={{ width: '0%' }}
                    animate={{ width: `${intConfPct}%` }}
                    transition={{ type: 'spring', stiffness: 80, damping: 15, delay: 0.4 + i * 0.1 }}
                  />
                </div>
              </motion.div>
            );
            })}
          </div>
          <LegalBanner />
        </div>

        {/* BACK: Diagnostic Matrix + Specialist Referrals */}
        <div
          className="absolute inset-0 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-violet-900/20 to-white/[0.02] p-5 backdrop-blur-md overflow-auto"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <h4 className="text-sm font-bold text-white/80 mb-4 flex items-center gap-2">
            <span>🔬</span> Diagnostic Matrix
          </h4>

          <div className="grid grid-cols-2 gap-3 mb-5">
            {/* Scans Column */}
            <div>
              <h5 className="text-[10px] font-semibold text-cyan-400 uppercase tracking-wider mb-2">Ordered Scans</h5>
              <div className="space-y-1.5">
                {scans.length > 0 ? scans.map((scan, i) => {
                  const isImmediate = scan.urgency === 'Immediate';
                  return (
                    <motion.div
                      key={i}
                      className={`rounded-lg border p-2 ${
                        isImmediate
                          ? 'border-amber-500/30 bg-amber-500/[0.05]'
                          : scan.urgency === 'High'
                            ? 'border-yellow-500/20 bg-yellow-500/[0.03]'
                            : 'border-white/[0.06] bg-white/[0.02]'
                      }`}
                      variants={isImmediate ? urgencyPulseVariants : undefined}
                      animate={isImmediate ? 'pulse' : undefined}
                    >
                      <p className="text-[11px] font-semibold text-white/80">{scan.name}</p>
                      <span className={`inline-block mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${
                        isImmediate
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : scan.urgency === 'High'
                            ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                      }`}>{scan.urgency}</span>
                      <p className="text-[9px] text-white/30 mt-1 leading-relaxed">{scan.rationale}</p>
                    </motion.div>
                  );
                }) : (
                  <p className="text-[10px] text-white/30">No scans ordered</p>
                )}
              </div>
            </div>

            {/* Tests Column */}
            <div>
              <h5 className="text-[10px] font-semibold text-violet-400 uppercase tracking-wider mb-2">Ordered Labs</h5>
              <div className="space-y-1.5">
                {tests.length > 0 ? tests.map((test, i) => {
                  const isImmediate = test.urgency === 'Immediate';
                  return (
                    <motion.div
                      key={i}
                      className={`rounded-lg border p-2 ${
                        isImmediate
                          ? 'border-amber-500/30 bg-amber-500/[0.05]'
                          : test.urgency === 'High'
                            ? 'border-yellow-500/20 bg-yellow-500/[0.03]'
                            : 'border-white/[0.06] bg-white/[0.02]'
                      }`}
                      variants={isImmediate ? urgencyPulseVariants : undefined}
                      animate={isImmediate ? 'pulse' : undefined}
                    >
                      <p className="text-[11px] font-semibold text-white/80">{test.name}</p>
                      <span className={`inline-block mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${
                        isImmediate
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : test.urgency === 'High'
                            ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                      }`}>{test.urgency}</span>
                      <p className="text-[9px] text-white/30 mt-1 leading-relaxed">{test.rationale}</p>
                    </motion.div>
                  );
                }) : (
                  <p className="text-[10px] text-white/30">No labs ordered</p>
                )}
              </div>
            </div>
          </div>

          {/* Specialist Referral Directory */}
          {specialistReferrals && specialistReferrals.length > 0 && (
            <>
              <h4 className="text-xs font-semibold text-amber-300 mb-2 flex items-center gap-1.5">
                <span>🏥</span> Specialist Referral Directory
              </h4>
              <div className="space-y-2">
                {specialistReferrals.map((ref, i) => (
                  <div key={i} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-white/80 font-semibold">{ref.specialty}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${
                        ref.urgency === 'Immediate'
                          ? 'bg-red-500/15 text-red-400 border-red-500/30'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                      }`}>{ref.urgency}</span>
                    </div>
                    <p className="text-[10px] text-white/40 leading-relaxed">
                      <span className="text-amber-400/70 font-semibold">Trigger: </span>{ref.triggerCondition}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
          <LegalBanner />
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================
// CHAT SESSION DETAIL VIEW
// ============================================
function ChatSessionDetail({ chatData }: { chatData: NonNullable<UnifiedReportDocument['chatData']> }) {
  const [messages, setMessages] = useState<ChatMessage[]>(chatData.messages || []);
  const [loading, setLoading] = useState(!chatData.messages || chatData.messages.length === 0);

  useEffect(() => {
    if (chatData.messages && chatData.messages.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMessages(chatData.messages);
      setLoading(false);
      return;
    }

    let active = true;
    const fetchMessages = async () => {
      try {
        const q = query(
          collection(db, 'reports', chatData.sessionId, 'messages'),
          orderBy('timestamp', 'asc')
        );
        const snapshot = await getDocs(q);
        if (active) {
          const msgs = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as ChatMessage[];
          setMessages(msgs);
        }
      } catch (err) {
        console.error('Error fetching chat messages:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchMessages();
    return () => {
      active = false;
    };
  }, [chatData.sessionId, chatData.messages]);

  return (
    <motion.div
      variants={clinicStaggerContainer}
      initial="initial"
      animate="animate"
      className="space-y-4"
    >
      {/* Session Info */}
      <motion.div variants={fadeRiseVariant} className="treatment-card p-5">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-bold text-white/80 flex items-center gap-2">
            <span>💬</span> Chat Session Summary
          </h4>
          <div className="flex items-center gap-2">
            {chatData.isPermanent && (
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                Permanently Saved
              </span>
            )}
            <span className="text-[10px] text-white/40 tabular-nums">
              {chatData.messageCount} messages
            </span>
          </div>
        </div>

        {/* Messages preview (read-only) */}
        <div className="max-h-[400px] overflow-y-auto space-y-3 pr-2">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-500/30 border-t-cyan-400" />
              <p className="mt-2 text-xs text-white/40">Loading messages...</p>
            </div>
          ) : messages.length === 0 ? (
            <p className="text-xs text-white/40 text-center py-6">No messages found in this session.</p>
          ) : (
            messages.map((msg, i) => (
              <motion.div
                key={msg.id || i}
                className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <p className="text-[10px] font-semibold text-white/40 mb-1 uppercase tracking-wider">
                  {msg.role === 'user' ? 'Patient' : 'MediScan AI'}
                </p>
                {msg.role === 'assistant' ? (
                  <MarkdownRenderer content={msg.content} className="[&_.markdown-body]:text-xs" />
                ) : (
                  <p className="text-xs text-white/70 leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                )}
                {msg.evidenceChecklist && msg.evidenceChecklist.length > 0 && (
                  <div className="evidence-drawer mt-2">
                    <p className="text-[10px] font-semibold text-cyan-400/80 px-3 py-1.5">Evidence Checklist</p>
                    {msg.evidenceChecklist.map((item, ei) => (
                      <div key={ei} className="evidence-drawer-item">
                        <span className="text-[10px] text-amber-400/70 font-semibold shrink-0">⚡ {item.marker}</span>
                        <span className="text-[10px] text-white/50">{item.anomaly}</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ))
          )}
        </div>
      </motion.div>

      {/* SOAP Note (if exported) */}
      {chatData.soapNote && (
        <motion.div variants={fadeRiseVariant} className="treatment-card p-5">
          <h4 className="text-sm font-bold text-white/80 mb-4 flex items-center gap-2">
            <span>📄</span> Exported SOAP Note
          </h4>
          <div className="space-y-3">
            {[
              { label: 'Subjective', content: chatData.soapNote.subjective, color: 'text-cyan-400' },
              { label: 'Objective', content: chatData.soapNote.objective, color: 'text-violet-400' },
              { label: 'Assessment', content: chatData.soapNote.assessment, color: 'text-amber-400' },
              { label: 'Plan', content: chatData.soapNote.plan, color: 'text-emerald-400' },
            ].map((section, i) => (
              <div key={i} className="soap-section">
                <p className={`soap-section-label ${section.color}`}>{section.label}</p>
                <p className="text-xs text-white/60 leading-relaxed whitespace-pre-wrap">{section.content}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <LegalBanner />
    </motion.div>
  );
}

// ============================================
// REPORT DETAIL — Main Export
// ============================================
export function ReportDetail() {
  const { selectedHistoricalReport, setSelectedHistoricalReport } = useReportStore();
  const { dbUser } = useAuthStore();

  const report = selectedHistoricalReport;
  const diagnosticData = report?.diagnosticData;
  const clinicData = report?.clinicData;
  const chatData = report?.chatData;
  const inputParameters = report?.inputParameters;
  const reportType = report?.reportType;
  const vitals = inputParameters?.numericVitals as NumericVitals | undefined;

  const diagnosisCategory = useMemo(() => {
    if (!report) return 'general';
    let text = '';
    if (reportType === 'LAB_DIAGNOSTIC' && diagnosticData?.currentDiagnoses) {
      text = diagnosticData.currentDiagnoses.map(d => d.condition.toLowerCase()).join(' ');
    } else if (reportType === 'CLINIC_VISIT' && clinicData?.clinicalAssessment) {
      text = `${clinicData.clinicalAssessment?.suspectedPrimaryEtiology ?? ''} ${clinicData.clinicalAssessment?.summary ?? ''}`.toLowerCase();
    } else if (reportType === 'CLINICAL_CHAT' && chatData?.soapNote) {
      const soap = chatData.soapNote;
      text = `${soap.subjective} ${soap.objective} ${soap.assessment} ${soap.plan}`.toLowerCase();
    }
    
    if (text.includes('heart') || text.includes('cardio') || text.includes('angina') || text.includes('coronary') || text.includes('infarct') || text.includes('hypertension') || text.includes('artery') || text.includes('blood pressure')) {
      return 'cardiology';
    }
    if (text.includes('lung') || text.includes('pulmon') || text.includes('asthma') || text.includes('copd') || text.includes('pneumonia') || text.includes('bronch') || text.includes('breath') || text.includes('respirat')) {
      return 'pulmonology';
    }
    if (text.includes('brain') || text.includes('neuro') || text.includes('headache') || text.includes('stroke') || text.includes('migraine') || text.includes('nerve')) {
      return 'neurology';
    }
    return 'general';
  }, [report, reportType, diagnosticData, clinicData, chatData]);

  // Split diagnoses into cards (2 per card) for LAB_DIAGNOSTIC
  const labCards: FlashcardData[] = [];
  if (diagnosticData) {
    const currentDiagnoses = diagnosticData.currentDiagnoses || [];
    const futureComplications = diagnosticData.futureComplications || [];
    const essentialNeededScans = diagnosticData.essentialNeededScans || [];
    const cardCount = Math.ceil(currentDiagnoses.length / 2) || 1;
    for (let i = 0; i < cardCount; i++) {
      const startIdx = i * 2;
      const compStart = Math.floor((i * futureComplications.length) / cardCount);
      const compEnd = Math.floor(((i + 1) * futureComplications.length) / cardCount);
      const scanStart = Math.floor((i * essentialNeededScans.length) / cardCount);
      const scanEnd = Math.floor(((i + 1) * essentialNeededScans.length) / cardCount);

      labCards.push({
        diagnoses: currentDiagnoses.slice(startIdx, startIdx + 2),
        complications: futureComplications.slice(compStart, compEnd),
        scans: essentialNeededScans.slice(scanStart, scanEnd),
      });
    }
  }

  const reportLabel =
    reportType === 'LAB_DIAGNOSTIC' ? '🧬 Lab Diagnostic'
    : reportType === 'CLINIC_VISIT' ? '👨‍⚕️ Clinic Visit'
    : '💬 Clinical Chat';

  if (!report) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key="report-detail"
        layoutId={`report-row-${report.reportId}`}
        initial={{ opacity: 0, x: 30, filter: 'blur(8px)' }}
        animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, x: -30, filter: 'blur(8px)' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <motion.button
              className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm text-white/60 hover:text-white transition-colors"
              onClick={() => setSelectedHistoricalReport(null)}
              whileHover={{ x: -3 }}
              whileTap={{ scale: 0.95 }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back
            </motion.button>
            <div>
              <h2 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent flex items-center gap-2">
                {reportLabel}
                <span className="text-sm font-normal text-white/40">#{report.reportId?.slice(0, 8)}</span>
              </h2>
              <p className="text-xs text-white/35">Detailed diagnostic view</p>
            </div>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <ShareReport report={report} />
            <PDFDownloadTrigger 
              report={report} 
              clinicName={`Enterprise Clinic`} 
              doctorName={dbUser?.displayName || dbUser?.email || 'Attending Physician'} 
            />
          </div>
        </div>

        {/* Input Summary */}
        {vitals && (
          <motion.div
            className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-5 backdrop-blur-sm"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <h3 className="text-sm font-semibold text-white/60 mb-3">Input Vitals</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(vitals).map(([key, value]) =>
                value !== null ? (
                  <span key={key} className="rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-xs text-white/70">
                    <span className="text-white/40">{vitalLabels[key] || key}: </span>
                    <span className="font-medium tabular-nums">{value as number}</span>
                  </span>
                ) : null
              )}
            </div>
          </motion.div>
        )}

        {/* Symptoms Text (for clinic + chat) */}
        {inputParameters?.rawSymptomsText && (
          <motion.div
            className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-5 backdrop-blur-sm"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <h3 className="text-sm font-semibold text-white/60 mb-2">Patient Symptoms</h3>
            <p className="text-xs text-white/70 leading-relaxed">{inputParameters.rawSymptomsText}</p>
          </motion.div>
        )}

        {/* Dynamic Topology View based on reportType */}
        {reportType === 'LAB_DIAGNOSTIC' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {labCards.map((card, index) => (
              <LabDiagnosticCard key={index} data={card} index={index} />
            ))}
          </div>
        )}

        {reportType === 'CLINIC_VISIT' && clinicData && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ClinicVisitCard clinicData={clinicData} index={0} />
          </div>
        )}

        {reportType === 'CLINICAL_CHAT' && chatData && (
          <ChatSessionDetail chatData={chatData} />
        )}

        {/* Interactive 3D Patient Anatomy */}
        {(reportType === 'LAB_DIAGNOSTIC' || reportType === 'CLINIC_VISIT' || (reportType === 'CLINICAL_CHAT' && chatData?.soapNote)) && (
          <div className="space-y-3 mt-6">
            <h3 className="text-sm font-semibold text-white/60 flex items-center gap-2">
              <span>🖥️</span> Interactive 3D Patient Anatomy
            </h3>
            <PatientEducation3D diagnosisCategory={diagnosisCategory} />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
