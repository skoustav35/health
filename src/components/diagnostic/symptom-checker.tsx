'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReportStore } from '@/store/report-store';

const SYMPTOM_CATEGORIES = [
  {
    id: 'head',
    name: 'Head & Neck',
    symptoms: ['Headache', 'Dizziness', 'Fever', 'Sore Throat', 'Vision Changes', 'Earache']
  },
  {
    id: 'chest',
    name: 'Chest & Resp',
    symptoms: ['Cough', 'Shortness of Breath', 'Chest Pain', 'Palpitations', 'Wheezing']
  },
  {
    id: 'abdomen',
    name: 'Abdomen & GI',
    symptoms: ['Nausea', 'Vomiting', 'Stomach Pain', 'Diarrhea', 'Constipation', 'Heartburn']
  },
  {
    id: 'limbs',
    name: 'Limbs & MSK',
    symptoms: ['Joint Pain', 'Muscle Aches', 'Weakness', 'Swelling', 'Numbness']
  },
  {
    id: 'general',
    name: 'General',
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

const SEVERITY_POINTS: Record<SelectedSymptom['severity'], number> = {
  Mild: 1,
  Moderate: 2,
  Severe: 4,
};

const DURATION_POINTS: Record<string, number> = {
  Today: 1,
  'Few Days': 2,
  'A Week': 3,
  'Over a Month': 2,
};

const RED_FLAG_SYMPTOMS = new Set([
  'Chest Pain',
  'Shortness of Breath',
  'Vision Changes',
  'Weakness',
  'Palpitations',
]);

function buildTriageAssessment(symptoms: SelectedSymptom[]): TriageAssessment | null {
  if (symptoms.length === 0) {
    return null;
  }

  const names = symptoms.map((symptom) => symptom.name);
  const has = (name: string) => names.includes(name);

  const score = symptoms.reduce((total, symptom) => {
    const redFlagBonus = RED_FLAG_SYMPTOMS.has(symptom.name) && symptom.severity === 'Severe' ? 3 : 0;
    return total + SEVERITY_POINTS[symptom.severity] + (DURATION_POINTS[symptom.duration] ?? 1) + redFlagBonus;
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

  const urgency: TriageAssessment['urgency'] = score >= 14
    ? 'High'
    : score >= 8
      ? 'Moderate'
      : 'Low';

  return { urgency, summary, nextSteps, focus };
}

export const SymptomChecker = () => {
  const { setDiagnosticSubTab } = useReportStore();
  const [activeCategory, setActiveCategory] = useState(SYMPTOM_CATEGORIES[0].id);
  const [selectedSymptoms, setSelectedSymptoms] = useState<SelectedSymptom[]>([]);
  const [activeConfigSymptom, setActiveConfigSymptom] = useState<string | null>(null);
  const triageAssessment = useMemo(() => buildTriageAssessment(selectedSymptoms), [selectedSymptoms]);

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
    setSelectedSymptoms(
      selectedSymptoms.map((s) => (s.name === name ? { ...s, [field]: value } : s))
    );
  };

  const completeness = Math.min((selectedSymptoms.length / 3) * 100, 100);

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Interactive Symptom Checker</h2>
          <p className="text-cyan-400/80 text-sm mt-1">Select your symptoms for a preliminary assessment</p>
        </div>
      </div>

      <div className="glass-strong rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
          <motion.div
            className="h-full bg-gradient-to-r from-cyan-500 to-violet-500"
            initial={{ width: 0 }}
            animate={{ width: `${completeness}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {SYMPTOM_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    activeCategory === cat.id
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                      : 'bg-white/5 text-white/60 border border-white/10 hover:bg-white/10'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeCategory}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-wrap gap-3"
              >
                {SYMPTOM_CATEGORIES.find((c) => c.id === activeCategory)?.symptoms.map((symptom) => {
                  const isSelected = selectedSymptoms.some((s) => s.name === symptom);
                  return (
                    <button
                      key={symptom}
                      onClick={() => handleToggleSymptom(symptom)}
                      className={`px-4 py-2 rounded-xl text-sm transition-all flex items-center gap-2 ${
                        isSelected
                          ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-cyan-500/40 text-white shadow-[0_0_15px_rgba(34,211,238,0.15)]'
                          : 'bg-white/5 border border-white/10 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {isSelected && (
                        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                      )}
                      {symptom}
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>

            {activeConfigSymptom && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-4"
              >
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-violet-400" />
                    Configure: {activeConfigSymptom}
                  </h4>
                  <button onClick={() => setActiveConfigSymptom(null)} className="text-white/40 hover:text-white/80 text-sm">Close</button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-white/50 uppercase tracking-wider">Severity</label>
                    <div className="flex gap-2">
                      {['Mild', 'Moderate', 'Severe'].map((sev) => {
                        const current = selectedSymptoms.find((s) => s.name === activeConfigSymptom)?.severity;
                        let colorClass = 'border-white/10 text-white/60';
                        if (current === sev) {
                          if (sev === 'Mild') colorClass = 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400';
                          if (sev === 'Moderate') colorClass = 'border-amber-500/50 bg-amber-500/20 text-amber-400';
                          if (sev === 'Severe') colorClass = 'border-red-500/50 bg-red-500/20 text-red-400';
                        }
                        return (
                          <button
                            key={sev}
                            onClick={() => updateSymptom(activeConfigSymptom, 'severity', sev)}
                            className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-all ${colorClass} ${current !== sev && 'hover:bg-white/5'}`}
                          >
                            {sev}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-white/50 uppercase tracking-wider">Duration</label>
                    <div className="relative">
                      <select 
                        className="appearance-none w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white/80 focus:outline-none focus:border-cyan-500/50 pr-8"
                        value={selectedSymptoms.find((s) => s.name === activeConfigSymptom)?.duration || 'Few Days'}
                        onChange={(e) => updateSymptom(activeConfigSymptom, 'duration', e.target.value)}
                      >
                        <option value="Today">Today</option>
                        <option value="Few Days">Few Days</option>
                        <option value="A Week">A Week</option>
                        <option value="Over a Month">Over a Month</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-white/50">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          <div className="lg:border-l border-white/10 lg:pl-8 space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Assessment Summary</h3>
              {selectedSymptoms.length === 0 ? (
                <div className="text-center py-8 text-white/40 text-sm bg-white/5 rounded-xl border border-white/5 border-dashed">
                  Select symptoms to see preliminary assessment
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedSymptoms.map((s) => (
                    <div key={s.name} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5">
                      <div>
                        <div className="text-sm text-white">{s.name}</div>
                        <div className="text-xs text-white/50">{s.duration}</div>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        s.severity === 'Mild' ? 'bg-emerald-500/20 text-emerald-400' :
                        s.severity === 'Moderate' ? 'bg-amber-500/20 text-amber-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {s.severity}
                      </span>
                    </div>
                  ))}

                  {triageAssessment && (
                    <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.07] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs uppercase tracking-[0.22em] text-cyan-300/70">Quick Triage Snapshot</div>
                          <p className="mt-2 text-sm leading-6 text-white/75">{triageAssessment.summary}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] ${
                          triageAssessment.urgency === 'High'
                            ? 'bg-red-500/20 text-red-300'
                            : triageAssessment.urgency === 'Moderate'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                        }`}>
                          {triageAssessment.urgency} Priority
                        </span>
                      </div>

                      <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-white/60">
                        Primary focus: <span className="font-semibold text-white/80">{triageAssessment.focus}</span>
                      </div>

                      <div className="mt-4 space-y-2">
                        {triageAssessment.nextSteps.map((step) => (
                          <div key={step} className="flex items-start gap-2 text-xs leading-5 text-white/60">
                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-300" />
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                   
                  <div className="pt-4 mt-2 border-t border-white/10">
                    <button 
                      onClick={() => setDiagnosticSubTab('entry')}
                      className="w-full py-3 px-4 bg-gradient-to-r from-cyan-500 to-violet-500 hover:from-cyan-400 hover:to-violet-400 text-white rounded-xl font-medium shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-all transform hover:-translate-y-0.5"
                    >
                      Continue to Full AI Diagnostic
                    </button>
                    <p className="text-[10px] text-center mt-3 text-white/40 uppercase tracking-widest">Quick triage is free. Full diagnostic requires 1 credit.</p>
                    <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-500/70 text-xs text-center">
                      Disclaimer: This tool provides preliminary information only and is not a substitute for professional medical advice, diagnosis, or treatment.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
