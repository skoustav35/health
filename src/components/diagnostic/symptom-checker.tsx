'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReportStore } from '@/store/report-store';

const SYMPTOM_CATEGORIES = [
  {
    id: 'head',
    name: 'Head & Neck',
    gradient: 'from-rose-500 to-pink-500',
    glow: 'rgba(244,63,94,0.12)',
    accent: 'rose',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="5" /><path d="M7 21v-2a5 5 0 0 1 5-5h0a5 5 0 0 1 5 5v2" />
      </svg>
    ),
    symptoms: ['Headache', 'Dizziness', 'Fever', 'Sore Throat', 'Vision Changes', 'Earache']
  },
  {
    id: 'chest',
    name: 'Chest & Resp',
    gradient: 'from-red-500 to-orange-500',
    glow: 'rgba(239,68,68,0.12)',
    accent: 'red',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    ),
    symptoms: ['Cough', 'Shortness of Breath', 'Chest Pain', 'Palpitations', 'Wheezing']
  },
  {
    id: 'abdomen',
    name: 'Abdomen & GI',
    gradient: 'from-amber-500 to-orange-500',
    glow: 'rgba(245,158,11,0.12)',
    accent: 'amber',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      </svg>
    ),
    symptoms: ['Nausea', 'Vomiting', 'Stomach Pain', 'Diarrhea', 'Constipation', 'Heartburn']
  },
  {
    id: 'limbs',
    name: 'Limbs & MSK',
    gradient: 'from-violet-500 to-purple-500',
    glow: 'rgba(139,92,246,0.12)',
    accent: 'violet',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="7.5" cy="15.5" r="5.5" /><path d="m21 2-9.6 9.6" /><circle cx="11" cy="11" r="1" />
      </svg>
    ),
    symptoms: ['Joint Pain', 'Muscle Aches', 'Weakness', 'Swelling', 'Numbness']
  },
  {
    id: 'general',
    name: 'General',
    gradient: 'from-emerald-500 to-teal-500',
    glow: 'rgba(16,185,129,0.12)',
    accent: 'emerald',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 12c-3-2.67-5-5-5-8a5 5 0 0 1 10 0c0 3-2 5.33-5 8z" />
        <path d="M12 21a8 8 0 0 0 8-8c0-3.37-2-6.37-5-8.67" />
      </svg>
    ),
    symptoms: ['Fatigue', 'Chills', 'Sweating', 'Weight Loss', 'Loss of Appetite', 'Rash']
  }
];

interface SelectedSymptom {
  name: string;
  severity: 'Mild' | 'Moderate' | 'Severe';
  duration: string;
}

type TriageAssessment = {
  urgency: 'Low' | 'Moderate' | 'High';
  summary: string;
  nextSteps: string[];
  focus: string;
};

const SEVERITY_POINTS: Record<SelectedSymptom['severity'], number> = { Mild: 1, Moderate: 2, Severe: 4 };
const DURATION_POINTS: Record<string, number> = { Today: 1, 'Few Days': 2, 'A Week': 3, 'Over a Month': 2 };

const RED_FLAG_SYMPTOMS = new Set(['Chest Pain', 'Shortness of Breath', 'Vision Changes', 'Weakness', 'Palpitations']);

function buildTriageAssessment(symptoms: SelectedSymptom[]): TriageAssessment | null {
  if (symptoms.length === 0) return null;

  const names = symptoms.map((s) => s.name);
  const has = (name: string) => names.includes(name);

  const score = symptoms.reduce((total, s) => {
    const redFlagBonus = RED_FLAG_SYMPTOMS.has(s.name) && s.severity === 'Severe' ? 3 : 0;
    return total + SEVERITY_POINTS[s.severity] + (DURATION_POINTS[s.duration] ?? 1) + redFlagBonus;
  }, 0);

  let focus = 'general physician follow-up';
  let summary = 'Symptoms suggest a routine clinical review with structured vitals and symptom timeline.';
  let nextSteps = [
    'Document vitals and any trigger events before the full diagnostic run.',
    'Check hydration, temperature, and medication history during intake.',
  ];

  if (has('Chest Pain') || has('Shortness of Breath') || has('Palpitations')) {
    focus = 'cardiorespiratory review';
    summary = 'Cardiorespiratory symptoms are present and should be prioritized for faster evaluation.';
    nextSteps = [
      'Capture SpO2, pulse, blood pressure, and symptom onset time immediately.',
      'Escalate same-day review if symptoms are worsening, exertional, or paired with dizziness.',
    ];
  } else if ((has('Fever') && has('Cough')) || (has('Fever') && has('Sore Throat'))) {
    focus = 'infectious or inflammatory review';
    summary = 'This pattern is compatible with an acute infectious or inflammatory process.';
    nextSteps = [
      'Record temperature trend and respiratory symptoms before the diagnostic run.',
      'Consider CBC or targeted infectious workup if fever is persistent or severe.',
    ];
  } else if (has('Stomach Pain') || has('Vomiting') || has('Diarrhea')) {
    focus = 'gastrointestinal review';
    summary = 'GI symptoms suggest dehydration risk and benefit from a medication and food history.';
    nextSteps = [
      'Capture hydration status, temperature, and stool/vomiting frequency.',
      'Escalate if severe pain, blood loss, or prolonged symptoms are reported.',
    ];
  } else if (has('Headache') || has('Dizziness') || has('Vision Changes')) {
    focus = 'neurological or ENT review';
    summary = 'Head or sensory symptoms warrant a focused neuro-ENT review and blood pressure check.';
    nextSteps = [
      'Record blood pressure, symptom duration, and any focal deficits.',
      'Prioritize urgent review if severe headache is sudden or paired with weakness or vision loss.',
    ];
  }

  const urgency: TriageAssessment['urgency'] = score >= 14 ? 'High' : score >= 8 ? 'Moderate' : 'Low';
  return { urgency, summary, nextSteps, focus };
}

const urgencyConfig = {
  High: { gradient: 'from-red-500 to-rose-500', glow: 'rgba(239,68,68,0.15)', border: 'border-red-500/30', bg: 'bg-red-500/[0.08]' },
  Moderate: { gradient: 'from-amber-500 to-orange-500', glow: 'rgba(245,158,11,0.15)', border: 'border-amber-500/30', bg: 'bg-amber-500/[0.08]' },
  Low: { gradient: 'from-emerald-500 to-teal-500', glow: 'rgba(16,185,129,0.15)', border: 'border-emerald-500/30', bg: 'bg-emerald-500/[0.08]' },
};

export const SymptomChecker = () => {
  const { setDiagnosticSubTab } = useReportStore();
  const [activeCategory, setActiveCategory] = useState(SYMPTOM_CATEGORIES[0].id);
  const [selectedSymptoms, setSelectedSymptoms] = useState<SelectedSymptom[]>([]);
  const [activeConfigSymptom, setActiveConfigSymptom] = useState<string | null>(null);
  const triageAssessment = useMemo(() => buildTriageAssessment(selectedSymptoms), [selectedSymptoms]);

  const activeCat = SYMPTOM_CATEGORIES.find((c) => c.id === activeCategory)!;

  const handleToggleSymptom = (symptomName: string) => {
    if (selectedSymptoms.some((s) => s.name === symptomName)) {
      setSelectedSymptoms(selectedSymptoms.filter((s) => s.name !== symptomName));
      if (activeConfigSymptom === symptomName) setActiveConfigSymptom(null);
    } else {
      setSelectedSymptoms([...selectedSymptoms, { name: symptomName, severity: 'Moderate', duration: 'Few Days' }]);
      setActiveConfigSymptom(symptomName);
    }
  };

  const updateSymptom = (name: string, field: keyof SelectedSymptom, value: string) => {
    setSelectedSymptoms(selectedSymptoms.map((s) => (s.name === name ? { ...s, [field]: value } : s)));
  };

  const getSymptomCategory = (symptomName: string) => {
    return SYMPTOM_CATEGORIES.find((c) => c.symptoms.includes(symptomName)) || activeCat;
  };

  const completeness = Math.min((selectedSymptoms.length / 3) * 100, 100);

  return (
    <div className="w-full max-w-7xl mx-auto p-5 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-4">
            <h2 className="text-3xl font-bold text-white tracking-tight">Symptom Checker</h2>
            {selectedSymptoms.length > 0 && (
              <motion.span
                className="px-3 py-1 rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] text-xs font-bold text-cyan-400 tracking-wider"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
              >
                {selectedSymptoms.length} SELECTED
              </motion.span>
            )}
          </div>
          <p className="text-base text-white/35 mt-1.5">Select your symptoms for a preliminary AI triage assessment</p>
        </div>
      </div>

      {/* Main Card */}
      <div className="relative rounded-3xl p-[2px] overflow-hidden">
        {/* Animated rotating gradient border — full perimeter */}
        <motion.div
          className="absolute -inset-[50%] z-0"
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          style={{
            background: 'conic-gradient(from 0deg, rgba(34,211,238,0.5), rgba(139,92,246,0.5), rgba(244,63,94,0.5), rgba(245,158,11,0.5), rgba(34,211,238,0.5))',
          }}
        />

        {/* Inner card — covers the centre, leaving the 2px animated border visible */}
        <div className="relative z-10 rounded-[22px] bg-gradient-to-br from-[#0c1120] to-[#0a0e1a] backdrop-blur-2xl overflow-hidden">
          {/* Top progress bar */}
          <div className="h-1 w-full bg-white/[0.03]">
            <motion.div
              className="h-full bg-gradient-to-r from-cyan-500 via-violet-500 to-rose-500"
              initial={{ width: 0 }}
              animate={{ width: `${completeness}%` }}
              transition={{ type: 'spring', stiffness: 100, damping: 20 }}
              style={{ boxShadow: '0 0 15px rgba(34,211,238,0.3)' }}
            />
          </div>

          <div className="p-4 sm:p-6 lg:p-8">
            <div className="grid grid-cols-1 xl:grid-cols-[280px_minmax(0,1fr)_340px] gap-6 lg:gap-8">
              {/* Dedicated category sidepane */}
              <aside className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 shadow-2xl shadow-black/20">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.14),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(139,92,246,0.12),transparent_38%)]" />
                <div className="relative z-10 mb-5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300/60">Symptom regions</p>
                  <h3 className="mt-2 text-lg font-bold text-white">Choose a body system</h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/35">Organized side tabs keep the checker clean while preserving fast triage entry.</p>
                </div>
                <div className="relative z-10 space-y-2">
                  {SYMPTOM_CATEGORIES.map((cat) => {
                    const isActive = activeCategory === cat.id;
                    const selectedInCat = selectedSymptoms.filter((s) =>
                      cat.symptoms.includes(s.name)
                    ).length;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`group relative flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition-all duration-300 ${
                          isActive
                            ? `border-white/20 bg-gradient-to-r ${cat.gradient} text-white shadow-lg`
                            : 'border-white/[0.06] bg-white/[0.025] text-white/45 hover:border-white/[0.12] hover:bg-white/[0.06] hover:text-white/75'
                        }`}
                        style={isActive ? { boxShadow: `0 0 24px ${cat.glow}` } : undefined}
                      >
                        {!isActive && (
                          <div
                            className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                            style={{ background: cat.glow }}
                          />
                        )}
                        <span className="relative z-10 flex w-full items-center gap-3">
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isActive ? 'bg-white/20' : 'bg-white/[0.05] text-white/45 group-hover:text-white/75'}`}>{cat.icon}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{cat.name}</span>
                            <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] opacity-55">{cat.symptoms.length} prompts</span>
                          </span>
                          {selectedInCat > 0 && (
                            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white/20 px-2 text-[10px] font-bold">
                              {selectedInCat}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="relative z-10 mt-5 rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.04] p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200/50">
                    <span>Completion</span>
                    <span>{Math.round(completeness)}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500" animate={{ width: `${completeness}%` }} />
                  </div>
                </div>
              </aside>

              {/* Center: Symptoms and configuration */}
              <div className="space-y-7">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 sm:p-6">
                  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/35">Active group</p>
                      <h3 className="mt-1 flex items-center gap-2 text-2xl font-bold text-white"><span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${activeCat.gradient}`}>{activeCat.icon}</span>{activeCat.name}</h3>
                    </div>
                    <p className="max-w-sm text-xs leading-relaxed text-white/35">Tap symptoms to add them, then tune severity and duration in the clinical detail panel.</p>
                  </div>

                {/* Symptom Chips */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCategory}
                    initial={{ opacity: 0, x: 20, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, x: -20, filter: 'blur(4px)' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    className="flex flex-wrap gap-3.5"
                  >
                    {activeCat.symptoms.map((symptom, i) => {
                      const isSelected = selectedSymptoms.some((s) => s.name === symptom);
                      const sev = selectedSymptoms.find((s) => s.name === symptom)?.severity;
                      return (
                        <motion.button
                          key={symptom}
                          onClick={() => handleToggleSymptom(symptom)}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.04, type: 'spring', stiffness: 400, damping: 25 }}
                          whileHover={{ scale: 1.04, y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          className={`group/chip relative flex items-center gap-2.5 whitespace-nowrap rounded-xl px-5 py-3 text-base font-semibold transition-all duration-300 ${
                            isSelected
                              ? 'text-white'
                              : 'bg-white/[0.04] border border-white/[0.06] text-white/50 hover:bg-white/[0.08] hover:text-white/70 hover:border-white/[0.12]'
                          }`}
                        >
                          {isSelected && (
                            <>
                              <motion.div
                                layoutId={`symptomBg-${symptom}`}
                                className={`absolute inset-0 rounded-xl bg-gradient-to-r ${activeCat.gradient}`}
                                style={{ boxShadow: `0 0 15px ${activeCat.glow}` }}
                                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                              />
                              {/* Severity indicator dot */}
                              <motion.div
                                className={`absolute -top-1.5 -right-1.5 h-3 w-3 rounded-full border-[2.5px] border-[#0c1120] ${
                                  sev === 'Severe' ? 'bg-red-400' : sev === 'Moderate' ? 'bg-amber-400' : 'bg-emerald-400'
                                }`}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                              />
                            </>
                          )}
                          <span className="relative z-10 flex items-center gap-2">
                            {isSelected && (
                              <motion.svg
                                className="w-4 h-4"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2.5}
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                              >
                                <motion.path
                                  d="M5 13l4 4L19 7"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.3, delay: 0.1 }}
                                />
                              </motion.svg>
                            )}
                            {symptom}
                          </span>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
                </div>

                {/* Config Panel */}
                <AnimatePresence>
                  {activeConfigSymptom && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, height: 'auto', filter: 'blur(0px)' }}
                      exit={{ opacity: 0, height: 0, filter: 'blur(4px)' }}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      className="overflow-hidden"
                    >
                      {(() => {
                        const configCat = getSymptomCategory(activeConfigSymptom);
                        return (
                          <div className="relative rounded-xl p-[1px]">
                            <div className={`absolute inset-0 rounded-xl bg-gradient-to-r ${configCat.gradient} opacity-15`} />
                            <div className="relative rounded-xl bg-[#0c1120] p-6 space-y-5">
                              {/* Config header */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${configCat.gradient} text-white/90 shadow-lg`}>
                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                                      <circle cx="12" cy="12" r="3" />
                                    </svg>
                                  </div>
                                   <h4 className="font-bold text-white text-base">{activeConfigSymptom}</h4>
                                </div>
                                <button
                                  onClick={() => setActiveConfigSymptom(null)}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-white/30 hover:text-white/70 hover:bg-white/[0.1] transition-all"
                                >
                                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
                                    <path d="M18 6 6 18M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>

                              {/* Severity + Duration */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Severity */}
                                <div className="space-y-3">
                                  <label className="text-xs text-white/40 uppercase tracking-[0.2em] font-bold">Severity</label>
                                  <div className="flex gap-3">
                                    {(['Mild', 'Moderate', 'Severe'] as const).map((sev) => {
                                      const current = selectedSymptoms.find((s) => s.name === activeConfigSymptom)?.severity;
                                      const isActive = current === sev;
                                      const configs = {
                                        Mild: { gradient: 'from-emerald-500 to-teal-500', glow: 'rgba(16,185,129,0.2)' },
                                        Moderate: { gradient: 'from-amber-500 to-orange-500', glow: 'rgba(245,158,11,0.2)' },
                                        Severe: { gradient: 'from-red-500 to-rose-500', glow: 'rgba(239,68,68,0.2)' },
                                      };
                                      return (
                                        <motion.button
                                          key={sev}
                                          onClick={() => updateSymptom(activeConfigSymptom, 'severity', sev)}
                                          className={`relative flex-1 py-2.5 text-sm font-bold rounded-xl border transition-all ${
                                            isActive ? 'text-white border-white/20' : 'border-white/[0.06] text-white/30 hover:text-white/50 hover:border-white/[0.12]'
                                          }`}
                                          whileHover={{ scale: 1.03 }}
                                          whileTap={{ scale: 0.97 }}
                                        >
                                          {isActive && (
                                            <motion.div
                                              layoutId="severityPill"
                                              className={`absolute inset-0 rounded-lg bg-gradient-to-r ${configs[sev].gradient} opacity-90`}
                                              style={{ boxShadow: `0 0 12px ${configs[sev].glow}` }}
                                              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                                            />
                                          )}
                                          <span className="relative z-10">{sev}</span>
                                        </motion.button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Duration */}
                                <div className="space-y-3">
                                  <label className="text-xs text-white/40 uppercase tracking-[0.2em] font-bold">Duration</label>
                                  <div className="relative">
                                    <select
                                      className="appearance-none w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-2.5 text-base text-white/70 focus:outline-none focus:border-cyan-500/40 pr-9 transition-all duration-300"
                                      value={selectedSymptoms.find((s) => s.name === activeConfigSymptom)?.duration || 'Few Days'}
                                      onChange={(e) => updateSymptom(activeConfigSymptom, 'duration', e.target.value)}
                                    >
                                      <option value="Today">Today</option>
                                      <option value="Few Days">Few Days</option>
                                      <option value="A Week">A Week</option>
                                      <option value="Over a Month">Over a Month</option>
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-white/30">
                                      <svg className="fill-current h-4 w-4" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Right: Assessment Sidebar */}
              <aside className="space-y-6 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 shadow-2xl shadow-black/20">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-[2.5px] rounded-full bg-gradient-to-b from-cyan-500 to-violet-500" />
                  <h3 className="text-base font-bold text-white/70 uppercase tracking-wider">Assessment</h3>
                </div>

                {selectedSymptoms.length === 0 ? (
                  <motion.div
                    className="relative rounded-xl p-[1px]"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/[0.04] to-transparent" />
                    <div className="relative rounded-xl bg-[#0c1120] p-8 text-center">
                      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.06] mb-4">
                        <svg className="w-6 h-6 text-white/15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                        </svg>
                      </div>
                      <p className="text-xs text-white/25 leading-relaxed">
                        Select symptoms from the categories to see a preliminary triage assessment
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <div className="space-y-3">
                    {/* Selected symptoms list */}
                    <AnimatePresence>
                      {selectedSymptoms.map((s) => {
                        const sCat = getSymptomCategory(s.name);
                        return (
                          <motion.div
                            key={s.name}
                            layout
                            initial={{ opacity: 0, x: 20, filter: 'blur(4px)' }}
                            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, x: -20, filter: 'blur(4px)' }}
                            className="relative rounded-xl p-[1px]"
                          >
                            <div className={`absolute inset-0 rounded-xl bg-gradient-to-r ${sCat.gradient} opacity-[0.08]`} />
                            <div className="relative rounded-xl bg-[#0c1120] p-3 flex items-center justify-between">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className={`h-1.5 w-1.5 rounded-full shrink-0 bg-gradient-to-r ${sCat.gradient}`} />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-white/80 truncate">{s.name}</div>
                                  <div className="text-[10px] text-white/30">{s.duration}</div>
                                </div>
                              </div>
                              <span className={`shrink-0 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                s.severity === 'Mild' ? 'bg-emerald-500/15 text-emerald-400' :
                                s.severity === 'Moderate' ? 'bg-amber-500/15 text-amber-400' :
                                'bg-red-500/15 text-red-400'
                              }`}>
                                {s.severity === 'Mild' ? 'M' : s.severity === 'Moderate' ? 'Mod' : 'Sev'}
                              </span>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>

                    {/* Triage Assessment */}
                    {triageAssessment && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="relative rounded-xl p-[1px]"
                      >
                        <div className={`absolute inset-0 rounded-xl bg-gradient-to-r ${urgencyConfig[triageAssessment.urgency].gradient} opacity-[0.12]`} />
                        <div className="relative rounded-xl bg-[#0c1120] p-4 space-y-3">
                          {/* Urgency badge */}
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold">Triage</span>
                            <motion.span
                              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white ${urgencyConfig[triageAssessment.urgency].bg} border ${urgencyConfig[triageAssessment.urgency].border}`}
                              animate={{ boxShadow: [`0 0 0px ${urgencyConfig[triageAssessment.urgency].glow}`, `0 0 12px ${urgencyConfig[triageAssessment.urgency].glow}`, `0 0 0px ${urgencyConfig[triageAssessment.urgency].glow}`] }}
                              transition={{ duration: 2, repeat: Infinity }}
                            >
                              <div className={`h-1.5 w-1.5 rounded-full bg-gradient-to-r ${urgencyConfig[triageAssessment.urgency].gradient}`} />
                              {triageAssessment.urgency}
                            </motion.span>
                          </div>

                          <p className="text-xs leading-relaxed text-white/50">{triageAssessment.summary}</p>

                          {/* Focus area */}
                          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                            <svg className="w-3 h-3 text-cyan-400/60 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
                            </svg>
                            <span className="text-[10px] text-white/40">
                              Focus: <span className="font-bold text-white/60">{triageAssessment.focus}</span>
                            </span>
                          </div>

                          {/* Next steps */}
                          <div className="space-y-2">
                            {triageAssessment.nextSteps.map((step, i) => (
                              <motion.div
                                key={step}
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.1 + i * 0.1 }}
                                className="flex items-start gap-2"
                              >
                                <span className="mt-1 h-1 w-1 rounded-full bg-cyan-400/50 shrink-0" />
                                <span className="text-[10px] leading-relaxed text-white/40">{step}</span>
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* CTA Button */}
                    <div className="pt-3 border-t border-white/[0.06] space-y-3">
                      <motion.button
                        onClick={() => setDiagnosticSubTab('entry')}
                        className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl hover:shadow-violet-500/20"
                        whileHover={{ scale: 1.01, y: -1 }}
                        whileTap={{ scale: 0.99 }}
                      >
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent"
                          animate={{ x: ['-200%', '200%'] }}
                          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                        />
                        <span className="relative z-10 flex items-center justify-center gap-2">
                          Continue to Full AI Diagnostic
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12h14M12 5l7 7-7 7" />
                          </svg>
                        </span>
                      </motion.button>
                      <p className="text-[9px] text-center text-white/20 uppercase tracking-[0.15em]">Quick triage is free. Full diagnostic requires 1 credit.</p>
                    </div>
                  </div>
                )}

                {/* Disclaimer */}
                <div className="p-3 rounded-lg bg-amber-500/[0.04] border border-amber-500/[0.08]">
                  <div className="flex items-start gap-2">
                    <svg className="w-3 h-3 text-amber-400/50 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <p className="text-[10px] leading-relaxed text-amber-400/40">
                      This tool provides preliminary information only and is not a substitute for professional medical advice, diagnosis, or treatment.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
