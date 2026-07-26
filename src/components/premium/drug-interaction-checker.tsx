'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface DrugEntry {
  name: string;
  dosage: string;
  frequency: string;
}

interface InteractionResult {
  severity: 'critical' | 'major' | 'moderate' | 'minor';
  drugs: string[];
  description: string;
  clinicalEffect: string;
  recommendation: string;
  evidenceLevel: string;
}

interface ContraindicationResult {
  drug: string;
  condition: string;
  risk: string;
  recommendation: string;
}

interface DrugAnalysis {
  interactions: InteractionResult[];
  contraindications: ContraindicationResult[];
  summary: string;
  overallRiskLevel: 'high' | 'moderate' | 'low';
  monitoringRecommendations: string[];
  saferAlternatives: { drug: string; reason: string }[];
}

const SEVERITY_CONFIG = {
  critical: { color: 'bg-red-500/20 border-red-500/30 text-red-300', icon: '!', label: 'Critical' },
  major: { color: 'bg-orange-500/20 border-orange-500/30 text-orange-300', icon: '!', label: 'Major' },
  moderate: { color: 'bg-amber-500/20 border-amber-500/30 text-amber-300', icon: '~', label: 'Moderate' },
  minor: { color: 'bg-blue-500/20 border-blue-500/30 text-blue-300', icon: 'i', label: 'Minor' },
};

const RISK_COLORS = {
  high: 'text-red-400',
  moderate: 'text-amber-400',
  low: 'text-emerald-400',
};

export default function DrugInteractionChecker() {
  const [drugs, setDrugs] = useState<DrugEntry[]>([
    { name: '', dosage: '', frequency: '' },
    { name: '', dosage: '', frequency: '' },
  ]);
  const [conditions, setConditions] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientWeight, setPatientWeight] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DrugAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addDrug = () => {
    if (drugs.length < 15) {
      setDrugs([...drugs, { name: '', dosage: '', frequency: '' }]);
    }
  };

  const removeDrug = (index: number) => {
    if (drugs.length > 2) {
      setDrugs(drugs.filter((_, i) => i !== index));
    }
  };

  const updateDrug = (index: number, field: keyof DrugEntry, value: string) => {
    const updated = [...drugs];
    updated[index] = { ...updated[index], [field]: value };
    setDrugs(updated);
  };

  const analyzeInteractions = async () => {
    const validDrugs = drugs.filter(d => d.name.trim());
    if (validDrugs.length < 2) {
      setError('Enter at least 2 drugs to check interactions');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const auth = getAuth();
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';

      const res = await fetch('/api/drug-interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          drugs: validDrugs,
          patientConditions: conditions ? conditions.split(',').map(c => ({ name: c.trim() })) : [],
          patientAge: patientAge ? Number(patientAge) : undefined,
          patientWeight: patientWeight ? Number(patientWeight) : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      setResult(data.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Drug Input */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Drug Interaction Checker</h3>
          <span className="text-xs px-2 py-1 rounded-full bg-cyan-500/20 text-cyan-300">2 credits</span>
        </div>

        <div className="space-y-3">
          <AnimatePresence>
            {drugs.map((drug, i) => (
              <motion.div
                key={i}
                className="flex gap-2 items-start"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <div className="flex-1 grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Drug name *"
                    value={drug.name}
                    onChange={(e) => updateDrug(i, 'name', e.target.value)}
                    className="col-span-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
                  />
                  <input
                    type="text"
                    placeholder="Dosage"
                    value={drug.dosage}
                    onChange={(e) => updateDrug(i, 'dosage', e.target.value)}
                    className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
                  />
                  <input
                    type="text"
                    placeholder="Frequency"
                    value={drug.frequency}
                    onChange={(e) => updateDrug(i, 'frequency', e.target.value)}
                    className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
                {drugs.length > 2 && (
                  <button
                    onClick={() => removeDrug(i)}
                    className="mt-1 p-1.5 text-white/30 hover:text-red-400 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <button
          onClick={addDrug}
          className="mt-3 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
        >
          + Add another drug
        </button>

        {/* Patient Context */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Patient conditions (comma-separated)"
            value={conditions}
            onChange={(e) => setConditions(e.target.value)}
            className="col-span-2 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
          />
          <input
            type="number"
            placeholder="Age (years)"
            value={patientAge}
            onChange={(e) => setPatientAge(e.target.value)}
            className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
          />
          <input
            type="number"
            placeholder="Weight (kg)"
            value={patientWeight}
            onChange={(e) => setPatientWeight(e.target.value)}
            className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
          />
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-400">{error}</p>
        )}

        <button
          onClick={analyzeInteractions}
          disabled={loading}
          className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {loading ? 'Analyzing interactions...' : 'Check Interactions'}
        </button>
      </div>

      {/* Results */}
      <AnimatePresence>
        {result && (
          <motion.div
            className="space-y-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {/* Risk Summary */}
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-white">Risk Assessment</h4>
                <span className={`text-sm font-bold ${RISK_COLORS[result.overallRiskLevel]}`}>
                  {result.overallRiskLevel.toUpperCase()} RISK
                </span>
              </div>
              <p className="text-sm text-white/60 leading-relaxed">{result.summary}</p>
            </div>

            {/* Interactions */}
            {result.interactions.length > 0 && (
              <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                <h4 className="text-sm font-medium text-white mb-4">
                  Interactions Found ({result.interactions.length})
                </h4>
                <div className="space-y-3">
                  {result.interactions.map((interaction, i) => {
                    const config = SEVERITY_CONFIG[interaction.severity];
                    return (
                      <motion.div
                        key={i}
                        className={`p-4 rounded-xl border ${config.color}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
                            {config.icon}
                          </span>
                          <span className="text-xs font-medium uppercase">{config.label}</span>
                          <span className="text-xs text-white/40">
                            {interaction.drugs.join(' + ')}
                          </span>
                          <span className="ml-auto text-[10px] text-white/30">{interaction.evidenceLevel}</span>
                        </div>
                        <p className="text-xs text-white/70 mb-1">{interaction.description}</p>
                        <p className="text-xs text-white/50 mb-1">
                          <span className="text-white/40">Clinical Effect:</span> {interaction.clinicalEffect}
                        </p>
                        <p className="text-xs text-cyan-300/80">
                          <span className="text-cyan-300/50">Recommendation:</span> {interaction.recommendation}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Contraindications */}
            {result.contraindications.length > 0 && (
              <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                <h4 className="text-sm font-medium text-white mb-4">Contraindications</h4>
                <div className="space-y-3">
                  {result.contraindications.map((cond, i) => (
                    <div key={i} className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                      <p className="text-xs text-red-300 font-medium">
                        {cond.drug} — {cond.condition}
                      </p>
                      <p className="text-xs text-white/50 mt-1">{cond.risk}</p>
                      <p className="text-xs text-cyan-300/80 mt-1">{cond.recommendation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Safer Alternatives */}
            {result.saferAlternatives.length > 0 && (
              <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                <h4 className="text-sm font-medium text-white mb-3">Safer Alternatives</h4>
                <div className="space-y-2">
                  {result.saferAlternatives.map((alt, i) => (
                    <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-emerald-500/10">
                      <span className="text-xs text-emerald-300 font-medium">{alt.drug}</span>
                      <span className="text-xs text-white/50">{alt.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Monitoring */}
            {result.monitoringRecommendations.length > 0 && (
              <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                <h4 className="text-sm font-medium text-white mb-3">Monitoring Recommendations</h4>
                <ul className="space-y-2">
                  {result.monitoringRecommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-white/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
