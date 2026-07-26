'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface PatientRow {
  patientId: string;
  name: string;
  age: string;
  gender: string;
  systolicBP: string;
  diastolicBP: string;
  fastingBloodSugar: string;
  heartRate: string;
  spo2: string;
  symptoms: string;
}

interface PatientAnalysis {
  patientId: string;
  riskTier: 'critical' | 'high' | 'medium' | 'low';
  riskScore: number;
  flagSummary: string;
  priorityActions: string[];
  referralsNeeded: string[];
}

interface BatchResult {
  patients: PatientAnalysis[];
  summary: {
    totalPatients: number;
    criticalCount: number;
    highRiskCount: number;
    mediumRiskCount: number;
    lowRiskCount: number;
    topFindings: string[];
  };
}

const TIER_COLORS = {
  critical: 'bg-red-500/20 border-red-500/30 text-red-300',
  high: 'bg-orange-500/20 border-orange-500/30 text-orange-300',
  medium: 'bg-amber-500/20 border-amber-500/30 text-amber-300',
  low: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300',
};

function EmptyRow(): PatientRow {
  return { patientId: '', name: '', age: '', gender: '', systolicBP: '', diastolicBP: '', fastingBloodSugar: '', heartRate: '', spo2: '', symptoms: '' };
}

export default function BatchAnalysisPanel() {
  const [patients, setPatients] = useState<PatientRow[]>([EmptyRow(), EmptyRow()]);
  const [result, setResult] = useState<BatchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addRow = () => {
    if (patients.length < 50) setPatients([...patients, EmptyRow()]);
  };

  const removeRow = (i: number) => {
    if (patients.length > 2) setPatients(patients.filter((_, idx) => idx !== i));
  };

  const updateRow = (i: number, field: keyof PatientRow, value: string) => {
    const updated = [...patients];
    updated[i] = { ...updated[i], [field]: value };
    setPatients(updated);
  };

  const analyze = async () => {
    const validPatients = patients.filter(p => p.patientId.trim() || p.name.trim());
    if (validPatients.length < 1) {
      setError('Enter at least 1 patient');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const auth = getAuth();
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';

      const payload = validPatients.map((p, i) => ({
        patientId: p.patientId || `P${i + 1}`,
        name: p.name,
        age: p.age ? Number(p.age) : undefined,
        gender: p.gender || undefined,
        vitals: {
          systolicBP: p.systolicBP ? Number(p.systolicBP) : null,
          diastolicBP: p.diastolicBP ? Number(p.diastolicBP) : null,
          fastingBloodSugar: p.fastingBloodSugar ? Number(p.fastingBloodSugar) : null,
          heartRate: p.heartRate ? Number(p.heartRate) : null,
          spo2: p.spo2 ? Number(p.spo2) : null,
        },
        symptoms: p.symptoms || undefined,
      }));

      const res = await fetch('/api/batch-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ patients: payload }),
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
    <div className="space-y-4">
      {/* Input */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Batch Patient Analysis</h3>
          <span className="text-xs px-2 py-1 rounded-full bg-cyan-500/20 text-cyan-300">
            {Math.max(3, patients.filter(p => p.patientId.trim() || p.name.trim()).length)} credits
          </span>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {patients.map((patient, i) => (
            <div key={i} className="grid grid-cols-6 gap-1.5 items-center">
              <input
                placeholder="ID"
                value={patient.patientId}
                onChange={(e) => updateRow(i, 'patientId', e.target.value)}
                className="px-2 py-1.5 bg-white/5 border border-white/10 rounded text-[11px] text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
              />
              <input
                placeholder="Name"
                value={patient.name}
                onChange={(e) => updateRow(i, 'name', e.target.value)}
                className="px-2 py-1.5 bg-white/5 border border-white/10 rounded text-[11px] text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
              />
              <input
                placeholder="Age"
                value={patient.age}
                onChange={(e) => updateRow(i, 'age', e.target.value)}
                className="px-2 py-1.5 bg-white/5 border border-white/10 rounded text-[11px] text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
              />
              <input
                placeholder="SBP"
                value={patient.systolicBP}
                onChange={(e) => updateRow(i, 'systolicBP', e.target.value)}
                className="px-2 py-1.5 bg-white/5 border border-white/10 rounded text-[11px] text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
              />
              <input
                placeholder="Sugar"
                value={patient.fastingBloodSugar}
                onChange={(e) => updateRow(i, 'fastingBloodSugar', e.target.value)}
                className="px-2 py-1.5 bg-white/5 border border-white/10 rounded text-[11px] text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
              />
              <div className="flex items-center">
                <input
                  placeholder="SpO2"
                  value={patient.spo2}
                  onChange={(e) => updateRow(i, 'spo2', e.target.value)}
                  className="flex-1 px-2 py-1.5 bg-white/5 border border-white/10 rounded text-[11px] text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
                />
                {patients.length > 2 && (
                  <button onClick={() => removeRow(i)} className="ml-1 text-white/20 hover:text-red-400 text-xs">x</button>
                )}
              </div>
            </div>
          ))}
        </div>

        <button onClick={addRow} className="mt-3 text-xs text-cyan-400 hover:text-cyan-300">+ Add patient</button>

        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

        <button
          onClick={analyze}
          disabled={loading}
          className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {loading ? 'Analyzing batch...' : 'Analyze Patients'}
        </button>
      </div>

      {/* Results */}
      <AnimatePresence>
        {result && (
          <motion.div
            className="space-y-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* Summary */}
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
              <h4 className="text-sm font-medium text-white mb-3">Batch Summary</h4>
              <div className="grid grid-cols-4 gap-3 mb-3">
                {[
                  { label: 'Critical', count: result.summary.criticalCount, color: 'text-red-400' },
                  { label: 'High', count: result.summary.highRiskCount, color: 'text-orange-400' },
                  { label: 'Medium', count: result.summary.mediumRiskCount, color: 'text-amber-400' },
                  { label: 'Low', count: result.summary.lowRiskCount, color: 'text-emerald-400' },
                ].map(item => (
                  <div key={item.label} className="text-center">
                    <p className={`text-2xl font-bold ${item.color}`}>{item.count}</p>
                    <p className="text-[10px] text-white/40">{item.label}</p>
                  </div>
                ))}
              </div>
              {result.summary.topFindings.length > 0 && (
                <div>
                  <p className="text-[10px] text-white/40 mb-1">Top Findings</p>
                  <div className="flex flex-wrap gap-1">
                    {result.summary.topFindings.map((f, i) => (
                      <span key={i} className="px-2 py-0.5 rounded text-[10px] bg-white/5 text-white/50">{f}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Patient Results */}
            <div className="space-y-2">
              {result.patients.map((p, i) => (
                <motion.div
                  key={p.patientId}
                  className={`p-3 rounded-xl border ${TIER_COLORS[p.riskTier]} flex items-start gap-3`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center text-sm font-bold shrink-0">
                    {p.riskScore}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium">{p.patientId}</span>
                      <span className="text-[10px] uppercase font-medium">{p.riskTier}</span>
                    </div>
                    <p className="text-[11px] text-white/50">{p.flagSummary}</p>
                    {p.priorityActions.length > 0 && (
                      <p className="text-[10px] text-white/40 mt-1">Actions: {p.priorityActions.join(', ')}</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
