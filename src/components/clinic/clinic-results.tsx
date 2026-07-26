'use client';

import { motion } from 'framer-motion';
import { useReportStore } from '@/store/report-store';
import {
  clinicStaggerContainer,
  fadeRiseVariant,
  urgencyPulseVariants,
  confidenceRingGlow,
  progressBarVariants,
} from '@/lib/animations';
import { toPercent } from '@/lib/normalize-report';

// ============================================
// URGENCY BADGE
// ============================================
function UrgencyBadge({ urgency }: { urgency: string }) {
  const config: Record<string, { className: string; icon: string }> = {
    Immediate: {
      className: 'bg-red-500/15 text-red-400 border-red-500/30',
      icon: '🔴',
    },
    High: {
      className: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      icon: '🟠',
    },
    Routine: {
      className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
      icon: '🟢',
    },
  };

  const entry = config[urgency] || {
    className: 'bg-white/5 text-white/50 border-white/10',
    icon: '⚪',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${entry.className}`}
    >
      <span className="text-[8px]">{entry.icon}</span>
      {urgency}
    </span>
  );
}

// ============================================
// DISCLAIMER BANNER
// ============================================
function DisclaimerBanner() {
  return (
    <div className="mt-5 rounded-lg bg-amber-500/5 border border-amber-500/15 px-4 py-2.5">
      <p className="text-[10px] text-amber-400/70 leading-relaxed">
        ⚠️ AI Clinical Advisor Strategy: For advisory and decision support only. All medication
        modifications, laboratory orders, and diagnostics must be reviewed and officially signed off
        by a licensed primary care physician before execution.
      </p>
    </div>
  );
}

// ============================================
// CONFIDENCE SCORE RING
// ============================================
function ConfidenceRing({ score }: { score: number }) {
  const pct = toPercent(score);
  const getColor = (s: number) => {
    if (s >= 80) return { ring: 'border-emerald-400', text: 'text-emerald-400', glow: 'shadow-emerald-400/30' };
    if (s >= 60) return { ring: 'border-amber-400', text: 'text-amber-400', glow: 'shadow-amber-400/30' };
    return { ring: 'border-red-400', text: 'text-red-400', glow: 'shadow-red-400/30' };
  };

  const colors = getColor(pct);

  return (
    <motion.div
      className={`confidence-ring-glow flex h-20 w-20 items-center justify-center rounded-full border-[3px] ${colors.ring} bg-white/[0.03] backdrop-blur-sm`}
      variants={confidenceRingGlow}
      initial="initial"
      animate="animate"
    >
      <div className="text-center">
        <span className={`text-xl font-black tabular-nums ${colors.text}`}>
          {pct}%
        </span>
        <p className="text-[8px] text-white/40 font-medium mt-0.5">Confidence</p>
      </div>
    </motion.div>
  );
}

// ============================================
// MEDICATION CONFIDENCE BAR
// ============================================
function MedicationConfidenceBar({
  score,
}: {
  score: number;
}) {
  const pct = toPercent(score);
  const getBarColor = (s: number) => {
    if (s >= 80) return 'from-emerald-500 to-teal-500';
    if (s >= 60) return 'from-amber-500 to-yellow-500';
    return 'from-red-500 to-rose-500';
  };

  return (
    <div className="flex items-center gap-2 mt-2">
      <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${getBarColor(pct)}`}
          variants={progressBarVariants}
          initial="initial"
          animate="animate"
          custom={pct}
          style={{ willChange: 'width' }}
        />
      </div>
      <span className="text-[10px] text-white/40 tabular-nums font-medium w-8 text-right">
        {pct}%
      </span>
    </div>
  );
}

// ============================================
// CLINIC RESULTS — Main Export
// ============================================
export function ClinicResults() {
  const { activeReport, selectedHistoricalReport, setActiveReport, setSelectedHistoricalReport, setClinicSubTab } = useReportStore();

  // Results may come from a fresh consultation (activeReport) or from the
  // archive (selectedHistoricalReport). Prefer the active report when present.
  const report = activeReport ?? selectedHistoricalReport;
  const clinicData = report?.clinicData;

  const handleBackToIntake = () => {
    // Clear whichever report source is active so we don't show stale data.
    setActiveReport(null);
    setSelectedHistoricalReport(null);
    setClinicSubTab('intake');
  };

  if (!clinicData || !report) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="text-5xl mb-4">📭</div>
        <h3 className="text-xl font-bold text-white/80 mb-2">No Consultation Selected</h3>
        <p className="text-sm text-white/40 max-w-sm">
          Start a new clinical consultation or open one from the archive to view results here.
        </p>
        <motion.button
          className="mt-6 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-6 py-2.5 text-sm font-medium text-cyan-400 hover:bg-cyan-500/20 transition-all"
          onClick={() => setClinicSubTab('intake')}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          Start New Consultation →
        </motion.button>
      </div>
    );
  }

  const {
    clinicalAssessment,
    therapeuticInterventions: rawTherapeuticInterventions,
    diagnosticRequirements: rawDiagnosticRequirements,
    specialistReferrals: rawSpecialistReferrals,
    icd10Codes: rawIcd10Codes,
    followUpPlan,
  } = clinicData;

  const therapeuticInterventions = rawTherapeuticInterventions || [];
  const diagnosticRequirements = rawDiagnosticRequirements || [];
  const specialistReferrals = rawSpecialistReferrals || [];
  const icd10Codes = rawIcd10Codes || [];

  const scansNeeded = diagnosticRequirements.filter((d) => d.type === 'Scan');
  const testsNeeded = diagnosticRequirements.filter((d) => d.type === 'Test');

  return (
    <div className="space-y-6">
      {/* ====== Header & Back Button ====== */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
            Treatment Arena
          </h2>
          <p className="text-sm text-white/40 mt-1">
            Report #{report.reportId?.slice(0, 8)} • AI Clinical Consultation
          </p>
        </div>
        <motion.button
          className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-white/70 hover:text-white hover:bg-white/[0.08] transition-all"
          onClick={handleBackToIntake}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          New Consultation
        </motion.button>
      </div>

      {/* ====== Staggered Treatment Cards ====== */}
      <motion.div
        className="space-y-6"
        variants={clinicStaggerContainer}
        initial="initial"
        animate="animate"
      >
        {/* ================================================================
            CARD 1: Clinical Assessment & Medication Regimen
        ================================================================ */}
        <motion.div
          className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-6 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
          variants={fadeRiseVariant}
        >
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-base shadow-md">
              🩺
            </div>
            <h3 className="text-lg font-bold text-white">
              Clinical Assessment & Medication Regimen
            </h3>
          </div>

          {/* Assessment Header with Confidence Ring */}
          <div className="flex items-start gap-5 mb-6">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-semibold text-cyan-400/80 tracking-wide uppercase">
                  Suspected Primary Etiology
                </span>
              </div>
              <p className="text-base font-bold text-white/90 mb-2">
                {clinicalAssessment?.suspectedPrimaryEtiology ?? 'N/A'}
              </p>
              
              {icd10Codes && icd10Codes.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {icd10Codes.map((code, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 rounded bg-cyan-500/10 border border-cyan-500/20 px-2 py-1 text-[10px] text-cyan-400">
                      <span className="font-mono font-bold">{code.code}</span>
                      <span className="opacity-70">{code.description}</span>
                    </span>
                  ))}
                </div>
              )}

              <p className="text-sm text-white/50 leading-relaxed">
                {clinicalAssessment?.summary ?? ''}
              </p>
            </div>
            <ConfidenceRing score={clinicalAssessment?.globalConfidenceScore ?? 0} />
          </div>

          {/* Medication Rows */}
          {therapeuticInterventions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-xs">💊</span>
                <span className="text-[10px] font-semibold text-violet-400/80 tracking-wide uppercase">
                  Therapeutic Interventions
                </span>
              </div>

              {therapeuticInterventions.map((med, i) => (
                <motion.div
                  key={i}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                >
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-[8px]">
                      💊
                    </div>
                    <p className="text-sm font-semibold text-white/90 flex-1 min-w-0">
                      {med.medicationName}
                    </p>
                  </div>

                  <p className="text-xs text-white/50 mt-1.5 leading-relaxed">
                    <span className="text-cyan-400/60 font-semibold">Regimen: </span>
                    {med.regimen}
                  </p>

                  <p className="text-[10px] text-white/35 mt-1 leading-relaxed">
                    <span className="text-violet-400/60 font-semibold">Rationale: </span>
                    {med.clinicalRationale}
                  </p>

                  {med.drugInteractions && med.drugInteractions.length > 0 && (
                    <div className="mt-2 rounded bg-rose-500/10 p-2 border border-rose-500/20">
                      <p className="text-[10px] font-semibold text-rose-400 mb-1 flex items-center gap-1">
                        ⚠️ <span>Contraindication Warnings</span>
                      </p>
                      <ul className="list-disc pl-4 text-[10px] text-rose-200/70">
                        {med.drugInteractions.map((interaction, idx) => (
                          <li key={idx} className="mb-0.5 leading-relaxed">{interaction}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <MedicationConfidenceBar score={med.confidenceScore} />
                </motion.div>
              ))}

              {/* Premium: Drug Interaction Checker */}
              <a
                href="/dashboard/premium?feature=drug-checker"
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-cyan-500/20 bg-gradient-to-r from-cyan-500/5 to-violet-500/5 text-xs text-cyan-400 hover:text-cyan-300 hover:border-cyan-500/40 transition-all mt-2"
              >
                <span>💊</span>
                <span>Check All Drug Interactions</span>
                <span className="text-[10px] text-white/30">2 credits →</span>
              </a>
            </div>
          )}

          {followUpPlan && (
            <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-emerald-400 text-sm">📅</span>
                <h4 className="text-xs font-bold text-emerald-400">Recommended Follow-up</h4>
              </div>
              <p className="text-sm text-white/80 font-medium mb-1">
                Within {followUpPlan.timelineDays} days
              </p>
              <p className="text-xs text-white/50 leading-relaxed">
                {followUpPlan.instructions}
              </p>
            </div>
          )}

          <DisclaimerBanner />
        </motion.div>

        {/* ================================================================
            CARD 2: Diagnostic Matrix
        ================================================================ */}
        <motion.div
          className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-violet-900/20 to-white/[0.02] p-6 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
          variants={fadeRiseVariant}
        >
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-base shadow-md">
              🔬
            </div>
            <h3 className="text-lg font-bold text-white">Diagnostic Matrix</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Scans Needed Column */}
            <div>
              <div className="flex items-center gap-1.5 mb-3">
                <span className="text-xs">🏥</span>
                <span className="text-[10px] font-semibold text-amber-400/80 tracking-wide uppercase">
                  Scans Needed
                </span>
                <span className="ml-auto text-[10px] text-white/25 tabular-nums">
                  {scansNeeded.length}
                </span>
              </div>

              <div className="space-y-2">
                {scansNeeded.length === 0 ? (
                  <p className="text-xs text-white/30 italic py-4 text-center">
                    No scans required at this time
                  </p>
                ) : (
                  scansNeeded.map((scan, i) => {
                    const isImmediate = scan.urgency === 'Immediate';
                    return (
                      <motion.div
                        key={i}
                        className={`rounded-xl border p-3 transition-all ${
                          isImmediate
                            ? 'border-amber-500/25 bg-amber-500/[0.04]'
                            : scan.urgency === 'High'
                              ? 'border-orange-500/15 bg-orange-500/[0.02]'
                              : 'border-white/[0.06] bg-white/[0.02]'
                        }`}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1 + i * 0.06 }}
                        variants={isImmediate ? urgencyPulseVariants : undefined}
                        whileInView={isImmediate ? 'pulse' : undefined}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-white/85">
                              {scan.name}
                            </p>
                            <p className="text-[10px] text-white/35 mt-1 leading-relaxed">
                              {scan.rationale}
                            </p>
                          </div>
                          <UrgencyBadge urgency={scan.urgency} />
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Tests Needed Column */}
            <div>
              <div className="flex items-center gap-1.5 mb-3">
                <span className="text-xs">🧪</span>
                <span className="text-[10px] font-semibold text-cyan-400/80 tracking-wide uppercase">
                  Tests Needed
                </span>
                <span className="ml-auto text-[10px] text-white/25 tabular-nums">
                  {testsNeeded.length}
                </span>
              </div>

              <div className="space-y-2">
                {testsNeeded.length === 0 ? (
                  <p className="text-xs text-white/30 italic py-4 text-center">
                    No tests required at this time
                  </p>
                ) : (
                  testsNeeded.map((test, i) => {
                    const isImmediate = test.urgency === 'Immediate';
                    return (
                      <motion.div
                        key={i}
                        className={`rounded-xl border p-3 transition-all ${
                          isImmediate
                            ? 'border-amber-500/25 bg-amber-500/[0.04]'
                            : test.urgency === 'High'
                              ? 'border-orange-500/15 bg-orange-500/[0.02]'
                              : 'border-white/[0.06] bg-white/[0.02]'
                        }`}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1 + i * 0.06 }}
                        variants={isImmediate ? urgencyPulseVariants : undefined}
                        whileInView={isImmediate ? 'pulse' : undefined}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-white/85">
                              {test.name}
                            </p>
                            <p className="text-[10px] text-white/35 mt-1 leading-relaxed">
                              {test.rationale}
                            </p>
                          </div>
                          <UrgencyBadge urgency={test.urgency} />
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <DisclaimerBanner />
        </motion.div>

        {/* ================================================================
            CARD 3: Specialist Referral Blueprint
        ================================================================ */}
        <motion.div
          className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-6 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
          variants={fadeRiseVariant}
        >
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-base shadow-md">
              👨‍⚕️
            </div>
            <h3 className="text-lg font-bold text-white">
              Specialist Referral Blueprint
            </h3>
          </div>

          {specialistReferrals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <motion.div
                className="text-4xl mb-3"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                ✅
              </motion.div>
              <p className="text-sm text-white/50">
                No specialist referrals required at this time
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {specialistReferrals.map((referral, i) => (
                <motion.div
                  key={i}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.08 }}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20">
                        <span className="text-[10px]">🏥</span>
                      </div>
                      <p className="text-sm font-semibold text-white/90">
                        {referral.specialty}
                      </p>
                    </div>
                    <UrgencyBadge urgency={referral.urgency} />
                  </div>

                  <div className="ml-8">
                    <div className="flex items-start gap-1.5 mt-1.5">
                      <span className="text-[10px] text-violet-400/60 font-semibold shrink-0 mt-px">
                        WHY:
                      </span>
                      <p className="text-[10px] text-white/50 leading-relaxed">
                        {referral.triggerCondition}
                      </p>
                    </div>
                    <div className="flex items-start gap-1.5 mt-1">
                      <span className="text-[10px] text-cyan-400/60 font-semibold shrink-0 mt-px">
                        WHEN:
                      </span>
                      <p className="text-[10px] text-white/50 leading-relaxed">
                        {referral.urgency === 'Immediate'
                          ? 'Physician intervention is required immediately — do not delay referral.'
                          : 'Schedule within standard clinical workflow; non-urgent but recommended.'}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          <DisclaimerBanner />
        </motion.div>
      </motion.div>

      {/* ====== Global Legal Banner ====== */}
      <motion.div
        className="rounded-xl bg-gradient-to-r from-amber-500/[0.04] to-red-500/[0.04] border border-amber-500/15 px-5 py-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <div className="flex items-start gap-3">
          <span className="text-lg shrink-0 mt-0.5">⚖️</span>
          <p className="text-[11px] text-amber-400/80 leading-relaxed font-medium">
            AI Clinical Advisor Strategy: For advisory and decision support only. All medication
            modifications, laboratory orders, and diagnostics must be reviewed and officially signed
            off by a licensed primary care physician before execution.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
