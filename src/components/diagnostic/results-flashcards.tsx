'use client';

import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useReportStore } from '@/store/report-store';
import { useChatStore } from '@/store/chat-store';
import {
  DiagnosisEntry,
  EssentialScanEntry,
  FlashcardData,
} from '@/types';
import {
  medicationExpandVariants,
  urgencyPulseVariants,
  tooltipVariants,
} from '@/lib/animations';
import { toPercent } from '@/lib/normalize-report';
import { buildLabPartnerBrief, buildMedicationPartnerBrief } from '@/lib/growth-utils';
import { PrescriptionDownloadButton } from './prescription-generator';
import { MultilingualSummary } from './multilingual-summary';
import { PatientEducation3D } from './PatientEducation3D';
import { UpsellBanner } from './upsell-banner';
import { UpsellModal } from './upsell-modal';
import { QuickUpsell } from './quick-upsell';
import { PatientShareCard } from './patient-share-card';
import { WhatsAppViralLoop } from './whatsapp-viral-loop';
import { GlowCard, ScoreRing, ShimmerText, FloatingOrb } from '@/components/ui/visual-enhancements';
import { ConfidenceSafetyIntercept } from './confidence-safety-intercept';

// ============================================
// DISCLAIMER BANNER (shared between faces)
// ============================================
function DisclaimerBanner() {
  return (
    <div className="mt-5 rounded-lg bg-amber-500/5 border border-amber-500/15 px-4 py-2.5">
      <p className="text-[10px] text-amber-400/70 leading-relaxed">
        ⚠️ AI-Generated Simulation: For clinical decision support only. All diagnostics and medication
        selections must be verified by a licensed medical practitioner.
      </p>
    </div>
  );
}

// ============================================
// CONFIDENCE BADGE PILL
// ============================================
function ConfidenceBadge({ score, delay }: { score: number; delay: number }) {
  const pct = toPercent(score);
  const isHigh = pct > 85;
  return (
    <motion.div
      className="flex items-center gap-1.5"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: 'spring', stiffness: 200, damping: 15 }}
    >
      <ScoreRing
        score={pct}
        size={28}
        strokeWidth={3}
        color={isHigh ? '#10b981' : '#f59e0b'}
      />
      <span className={`text-[10px] font-bold ${isHigh ? 'text-emerald-400' : 'text-amber-400'}`}>
        {pct}%
      </span>
    </motion.div>
  );
}

// ============================================
// MEDICATION EXPANDER SECTION
// ============================================
function MedicationExpander({ medications, diagnosisIndex }: {
  medications: DiagnosisEntry['saferMedicationSuggestions'];
  diagnosisIndex: number;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoveredMedIdx, setHoveredMedIdx] = useState<number | null>(null);

  if (!medications || medications.length === 0) return null;

  return (
    <div className="mt-2">
      <motion.button
        className="flex items-center gap-1.5 text-[10px] font-medium text-violet-400/80 hover:text-violet-300 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
        whileHover={{ x: 2 }}
      >
        <motion.svg
          xmlns="http://www.w3.org/2000/svg"
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          animate={{ rotate: isExpanded ? 90 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        >
          <polyline points="9 18 15 12 9 6" />
        </motion.svg>
        {isExpanded ? 'Hide' : 'View'} Safer Medication Alternatives ({medications.length})
      </motion.button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            className="overflow-hidden"
            variants={medicationExpandVariants}
            initial="collapsed"
            animate="expanded"
            exit="collapsed"
          >
            <div className="medication-glass p-3 space-y-2">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-xs">💊</span>
                <span className="text-[10px] font-semibold text-cyan-400/80 tracking-wide uppercase">
                  Safer Alternatives
                </span>
              </div>
              {medications.map((med, medIdx) => (
                <div
                  key={`${diagnosisIndex}-med-${medIdx}`}
                  className="relative"
                  onMouseEnter={() => setHoveredMedIdx(medIdx)}
                  onMouseLeave={() => setHoveredMedIdx(null)}
                >
                  <motion.div
                    className="flex items-center gap-2 rounded-lg px-3 py-2 cursor-help transition-all duration-200 hover:bg-white/[0.04]"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: medIdx * 0.08 }}
                  >
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-[8px]">
                      💊
                    </div>
                    <span className="text-xs font-medium text-white/80">{med.name}</span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="text-white/20 ml-auto shrink-0"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                  </motion.div>

                  {/* Tooltip with rationale */}
                  <AnimatePresence>
                    {hoveredMedIdx === medIdx && (
                      <motion.div
                        className="medication-tooltip absolute left-0 right-0 bottom-full mb-2 p-3 z-20"
                        variants={tooltipVariants}
                        initial="hidden"
                        animate="visible"
                        exit="hidden"
                      >
                        <p className="text-[10px] font-semibold text-cyan-400 mb-1">Clinical Rationale</p>
                        <p className="text-[10px] text-white/60 leading-relaxed">{med.reason}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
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
// URGENCY INDICATOR
// ============================================
function UrgencyBadge({ urgency }: { urgency: string }) {
  const config = {
    High: {
      className: 'bg-amber-500/15 text-amber-400 border-amber-500/30 urgency-high-pulse',
      icon: '🔴',
    },
    Medium: {
      className: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25',
      icon: '🟡',
    },
    Low: {
      className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
      icon: '🟢',
    },
  }[urgency] || {
    className: 'bg-white/5 text-white/50 border-white/10',
    icon: '⚪',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${config.className}`}
    >
      <span className="text-[8px]">{config.icon}</span>
      {urgency}
    </span>
  );
}

// ============================================
// SINGLE DIAGNOSTIC FLASHCARD (3D Flip)
// ============================================
function DiagnosticCard({ data, index }: { data: FlashcardData; index: number }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const getProbabilityColor = (probability: number) => {
    const p = toPercent(probability);
    if (p > 70) return { bar: 'from-red-500 to-rose-500', text: 'text-red-400', bg: 'bg-red-500/20' };
    if (p > 40) return { bar: 'from-amber-500 to-yellow-500', text: 'text-amber-400', bg: 'bg-amber-500/20' };
    return { bar: 'from-emerald-500 to-teal-500', text: 'text-emerald-400', bg: 'bg-emerald-500/20' };
  };

  return (
    <motion.div
      className="min-h-[520px]"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.15, type: 'spring', stiffness: 200, damping: 25 }}
      style={{ perspective: '1500px' }}
    >
      {/* Flip Toggle */}
      <div className="flex justify-end mb-2">
        <motion.button
          className="text-xs text-violet-400 border border-violet-400/30 rounded-full px-3 py-1.5 hover:bg-violet-500/10 transition-colors"
          onClick={() => setIsFlipped(!isFlipped)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {isFlipped ? '← Back to Diagnoses' : 'View Prognosis & Scans →'}
        </motion.button>
      </div>

      {/* 3D Card Container */}
      <motion.div
        className="relative w-full min-h-[480px]"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      >
        {/* ====== FRONT FACE: Current Diagnoses & Medication Alternatives ====== */}
        <div
          className="absolute inset-0 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-6 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-auto"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <div className="flex items-center gap-2.5 mb-6">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-base shadow-md">
              🧬
            </div>
            <h3 className="text-lg font-bold text-white">Current Diagnoses</h3>
          </div>

          <div className="space-y-4">
            {data.diagnoses.map((diagnosis, i) => {
              const probPct = toPercent(diagnosis.probability);
              const colors = getProbabilityColor(probPct);
              return (
                <motion.div
                  key={i}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                >
                  {/* Diagnosis Header: Name + Confidence Badge */}
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <p className="text-sm font-semibold text-white/90 flex-1 pr-2 min-w-0">
                      {diagnosis.condition}
                    </p>
                    <ConfidenceBadge score={diagnosis.confidenceScore} delay={0.3 + i * 0.12} />
                  </div>

                  {/* Probability value */}
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] text-white/40 font-medium">Probability</span>
                    <span className={`text-xs font-bold ${colors.text} tabular-nums`}>
                      {probPct}%
                    </span>
                  </div>

                  {/* Animated Probability Bar */}
                  <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full bg-gradient-to-r ${colors.bar}`}
                      initial={{ width: '0%' }}
                      animate={{ width: `${probPct}%` }}
                      transition={{ type: 'spring', stiffness: 80, damping: 15, delay: 0.3 + i * 0.12 }}
                    />
                  </div>

                  {/* Medication Expander */}
                  <MedicationExpander
                    medications={diagnosis.saferMedicationSuggestions}
                    diagnosisIndex={i}
                  />
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* ====== BACK FACE: Future Prognosis & Essential Scans ====== */}
        <div
          className="absolute inset-0 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-violet-900/20 to-white/[0.02] p-6 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-auto"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          {/* ---- Longitudinal Complications Grid ---- */}
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-base shadow-md">
              📊
            </div>
            <h3 className="text-lg font-bold text-white">5-Year Prognosis</h3>
          </div>

          <div className="space-y-3 mb-6">
            {data.complications.map((comp, i) => {
              const confPct = toPercent(comp.prognosticConfidence);
              const probPct = toPercent(comp.prognosticProbability);
              return (
              <motion.div
                key={i}
                className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white/85 font-semibold">{comp.complication}</p>
                    <p className="text-[10px] text-white/35 mt-0.5 flex items-center gap-1.5">
                      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                      {comp.timeframe} projection
                    </p>
                  </div>
                  {/* Prognostic Confidence Ring */}
                  <span
                    className={`prognostic-ring shrink-0 ${confPct > 75
                        ? 'bg-violet-500/10 text-violet-400 border-violet-500/30'
                        : 'bg-white/5 text-white/50 border-white/15'
                      }`}
                  >
                    🎯 {confPct}%
                  </span>
                </div>

                {/* Prognostic Probability Bar */}
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                      initial={{ width: '0%' }}
                      animate={{ width: `${probPct}%` }}
                      transition={{ type: 'spring', stiffness: 80, damping: 15, delay: 0.2 + i * 0.1 }}
                    />
                  </div>
                  <span className="text-[10px] text-white/40 tabular-nums font-medium w-8 text-right">
                    {probPct}%
                  </span>
                </div>

                {/* Preventative Measures */}
                <p className="text-[10px] text-white/30 leading-relaxed pl-0.5">
                  <span className="text-emerald-400/60 font-semibold">Rx:</span> {comp.preventativeMeasures}
                </p>
              </motion.div>
            );
            })}
          </div>

          {/* ---- Essential Needed Scans Dashboard Panel ---- */}
          {data.scans.length > 0 && (
            <>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-amber-500/20 to-orange-500/20">
                  <span className="text-xs">🔬</span>
                </div>
                <h4 className="text-sm font-semibold text-amber-300">Essential Needed Scans</h4>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {data.scans.map((scan, i) => {
                  const isHighUrgency = scan.urgency === 'High';
                  return (
                    <motion.div
                      key={i}
                      className={`group relative rounded-xl border p-3 transition-all ${isHighUrgency
                          ? 'border-amber-500/25 bg-amber-500/[0.04]'
                          : scan.urgency === 'Medium'
                            ? 'border-yellow-500/15 bg-yellow-500/[0.02]'
                            : 'border-white/[0.06] bg-white/[0.02]'
                        }`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1 + i * 0.06 }}
                      variants={isHighUrgency ? urgencyPulseVariants : undefined}
                      whileInView={isHighUrgency ? 'pulse' : undefined}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-white/85">{scan.testName}</p>
                          <p className="text-[10px] text-white/35 mt-1 leading-relaxed">{scan.rationale}</p>
                        </div>
                        <UrgencyBadge urgency={scan.urgency} />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================
// AFFILIATE PARTNERS (E-Pharmacy & Labs)
// ============================================
function AffiliatePartners({ scans, medications }: { scans: EssentialScanEntry[], medications: string[] }) {
  const [copiedBrief, setCopiedBrief] = useState<'lab' | 'medications' | null>(null);

  if (scans.length === 0 && medications.length === 0) return null;

  const copyBrief = async (kind: 'lab' | 'medications', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBrief(kind);
      window.setTimeout(() => {
        setCopiedBrief((current) => (current === kind ? null : current));
      }, 1800);
    } catch (error) {
      console.error('Failed to copy partner brief:', error);
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm mt-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xl">🤝</span>
        <h3 className="text-lg font-medium text-white/90">Recommended Partners (Affiliate Network)</h3>
      </div>
      <p className="text-sm text-white/50 mb-5 max-w-2xl">
        Open a trusted partner and copy a ready-made clinical brief instead of hitting a mock alert. This makes the panel usable today and keeps it compatible with future affiliate tracking.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {scans.length > 0 && (
          <GlowCard glowColor="#22d3ee" className="p-4 bg-white/5 rounded-lg border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">🔬</span>
                <span className="text-sm font-bold text-white/80">Apollo Diagnostics</span>
              </div>
              <p className="text-xs text-white/50 mb-3">Book {scans.length} recommended scan(s) with home sample collection.</p>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => window.open('https://www.apollodiagnostics.in/', '_blank', 'noopener,noreferrer')}
                className="w-full px-4 py-2 text-xs font-bold text-cyan-400 bg-cyan-500/10 rounded-lg border border-cyan-500/30 hover:bg-cyan-500/20 transition-all hover:shadow-[0_0_15px_rgba(34,211,238,0.2)]"
              >
                Open Apollo Diagnostics
              </button>
              <button
                onClick={() => copyBrief('lab', buildLabPartnerBrief(scans))}
                className="w-full px-4 py-2 text-xs font-medium text-white/75 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-all"
              >
                {copiedBrief === 'lab' ? 'Lab brief copied' : 'Copy test checklist'}
              </button>
            </div>
          </GlowCard>
        )}

        {medications.length > 0 && (
          <GlowCard glowColor="#a855f7" className="p-4 bg-white/5 rounded-lg border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">💊</span>
                <span className="text-sm font-bold text-white/80">Tata 1mg / Pharmeasy</span>
              </div>
              <p className="text-xs text-white/50 mb-3">Order your prescribed medications online for doorstep delivery.</p>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => window.open('https://www.1mg.com/', '_blank', 'noopener,noreferrer')}
                className="w-full px-4 py-2 text-xs font-bold text-violet-400 bg-violet-500/10 rounded-lg border border-violet-500/30 hover:bg-violet-500/20 transition-all hover:shadow-[0_0_15px_rgba(139,92,246,0.2)]"
              >
                Open E-Pharmacy
              </button>
              <button
                onClick={() => copyBrief('medications', buildMedicationPartnerBrief(medications))}
                className="w-full px-4 py-2 text-xs font-medium text-white/75 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-all"
              >
                {copiedBrief === 'medications' ? 'Medication list copied' : 'Copy medication list'}
              </button>
            </div>
          </GlowCard>
        )}
      </div>
    </div>
  );
}

// ============================================
// RESULTS FLASHCARDS — Main Export
// ============================================
export function ResultsFlashcards() {
  const router = useRouter();
  const { activeReport, setActiveReport, setDiagnosticSubTab } = useReportStore();
  const setActiveSessionId = useChatStore((state) => state.setActiveSessionId);

  const [showViralLoop, setShowViralLoop] = useState(false);
  const [pdfUnlocked, setPdfUnlocked] = useState(false);
  const [showUpsellModal, setShowUpsellModal] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [analysisAge, setAnalysisAge] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setShowUpsellModal(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setAnalysisAge(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const cards = useMemo(() => {
    if (!activeReport?.diagnosticData) return [];

    const currentDiagnoses = activeReport.diagnosticData.currentDiagnoses || [];
    const futureComplications = activeReport.diagnosticData.futureComplications || [];
    const essentialNeededScans = activeReport.diagnosticData.essentialNeededScans || [];
    const cardCount = Math.ceil(currentDiagnoses.length / 2) || 1;
    const cardsData: FlashcardData[] = [];

    for (let i = 0; i < cardCount; i++) {
      const startIdx = i * 2;
      const diagSlice = currentDiagnoses.slice(startIdx, startIdx + 2);
      const compStart = Math.floor((i * futureComplications.length) / cardCount);
      const compEnd = Math.floor(((i + 1) * futureComplications.length) / cardCount);
      const compSlice = futureComplications.slice(compStart, compEnd);
      const scanStart = Math.floor((i * essentialNeededScans.length) / cardCount);
      const scanEnd = Math.floor(((i + 1) * essentialNeededScans.length) / cardCount);
      const scanSlice = essentialNeededScans.slice(scanStart, scanEnd);

      cardsData.push({ diagnoses: diagSlice, complications: compSlice, scans: scanSlice });
    }

    return cardsData;
  }, [activeReport]);

  const diagnosisCategory = useMemo(() => {
    if (!activeReport?.diagnosticData?.currentDiagnoses) return 'general';
    const text = activeReport.diagnosticData.currentDiagnoses
      .map(d => d.condition.toLowerCase())
      .join(' ');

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
  }, [activeReport]);

  const affiliateData = useMemo(() => {
    if (!activeReport?.diagnosticData) return { scans: [], medications: [] };
    const scans = activeReport.diagnosticData.essentialNeededScans || [];
    const medications = (activeReport.diagnosticData.currentDiagnoses || []).flatMap(d => d.saferMedicationSuggestions?.map(m => m.name) || []);
    return { scans, medications };
  }, [activeReport]);

  if (!activeReport?.diagnosticData) return null;

  const handleNewAnalysis = () => {
    setActiveReport(null);
    setDiagnosticSubTab('entry');
    setShowViralLoop(false);
    setPdfUnlocked(false);
  };

  const handleUnlockPdf = () => {
    setPdfUnlocked(true);
    // Here you would typically set a flag in the report store or local storage
    // to remember that PDF is unlocked for this report
  };

  const handleSecondOpinion = () => {
    setActiveSessionId(activeReport?.reportId ?? null);
    router.push('/dashboard/chat');
  };

  return (
    <div className="relative space-y-6">
      <ConfidenceSafetyIntercept />
      
      {/* Decorative floating orbs */}
      <FloatingOrb color="#06b6d4" size={200} className="absolute -top-20 -right-20 opacity-20" />
      <FloatingOrb color="#8b5cf6" size={150} className="absolute top-1/3 -left-16 opacity-15" />
      <FloatingOrb color="#10b981" size={120} className="absolute bottom-20 right-10 opacity-10" />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
            <ShimmerText shimmerColor="rgba(34,211,238,0.4)">Diagnostic Results</ShimmerText>
          </h2>
          <p className="text-sm text-white/40 mt-1">
            Report #{activeReport.reportId?.slice(0, 8)} • Click cards to view structural review
          </p>
        </div>
        <div className="flex items-center gap-3">
          <motion.button
            className="flex items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/[0.1] px-4 py-2.5 text-sm font-bold text-violet-400 hover:text-white hover:bg-violet-500/[0.2] transition-all shadow-[0_0_15px_rgba(139,92,246,0.15)]"
            onClick={handleSecondOpinion}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <span>🤖</span> Second Opinion
          </motion.button>
          <PrescriptionDownloadButton report={activeReport} />
          <motion.button
            className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-white/70 hover:text-white hover:bg-white/[0.08] transition-all"
            onClick={handleNewAnalysis}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Analysis
          </motion.button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {cards.map((card, index) => (
          <DiagnosticCard key={index} data={card} index={index} />
        ))}
      </div>

      {/* Interactive 3D Anatomical Patient Education */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <span>🖥️</span> Interactive 3D Anatomical Patient Education
        </h3>
        <PatientEducation3D diagnosisCategory={diagnosisCategory} />
      </div>

      {/* Affiliate Partners */}
      <AffiliatePartners scans={affiliateData.scans} medications={affiliateData.medications} />

      {/* 30-Day Schedule Upsell Banner */}
      <UpsellBanner reportId={activeReport.reportId} />

      {/* Quick Upsell - Inline Micro-Transactions */}
      <QuickUpsell reportId={activeReport.reportId} analysisAge={analysisAge} />

      {/* Share Card - Earn Credits */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          onClick={() => setShowShareCard(true)}
          className="rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-violet-500/10 p-4 text-center transition-all hover:scale-[1.01] hover:shadow-[0_0_30px_rgba(6,182,212,0.15)]"
        >
          <span className="text-2xl mb-2 block">🏆</span>
          <h3 className="text-lg font-bold text-white mb-1">Share & Earn Credits</h3>
          <p className="text-xs text-cyan-200/70">
            Share with colleagues and earn free AI credits
          </p>
        </button>

        {!pdfUnlocked && (
          <button
            onClick={() => setShowViralLoop(true)}
            className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 p-4 text-center transition-all hover:scale-[1.01] hover:shadow-[0_0_30px_rgba(16,185,129,0.15)]"
          >
            <span className="text-2xl mb-2 block">📄</span>
            <h3 className="text-lg font-bold text-white mb-1">Unlock Free PDF Export</h3>
            <p className="text-xs text-emerald-200/70">
              Share on WhatsApp to unlock premium PDF download
            </p>
          </button>
        )}
      </div>

      {pdfUnlocked && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center"
        >
          <span className="text-2xl mb-2 block">✅</span>
          <p className="text-sm font-medium text-emerald-400">PDF Export Unlocked</p>
        </motion.div>
      )}

      {/* Share & Earn Credits Modal */}
      <PatientShareCard
        report={activeReport}
        isOpen={showShareCard}
        onClose={() => setShowShareCard(false)}
      />

      {/* Viral Loop Modal */}
      <WhatsAppViralLoop
        report={activeReport}
        isOpen={showViralLoop}
        onClose={() => setShowViralLoop(false)}
        onUnlock={handleUnlockPdf}
      />

      {/* Post-Generation Upsell Modal */}
      <UpsellModal
        reportId={activeReport.reportId}
        show={showUpsellModal}
        onClose={() => setShowUpsellModal(false)}
      />

      {/* Multilingual Patient Handout */}
      <MultilingualSummary report={activeReport} />
    </div>
  );
}
