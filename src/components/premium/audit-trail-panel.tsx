'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface VitalContribution {
  value: number;
  impact: number;
}

interface AuditEntry {
  id: string;
  timestamp: string | Date;
  reportId: string;
  reportType: string;
  aiConfidence: number;
  aiTokens: number;
  creditCost: number;
  decisionFactors?: {
    vitalContributions: Record<string, VitalContribution>;
    symptomWeight: number;
    imageAnalysis: boolean;
    confidenceBreakdown: {
      tokenConfidence: number;
      structuralConfidence: number;
      overallConfidence: number;
    };
  };
  diagnoses?: { name: string; probability: number; confidence: number }[];
  clinicalRationale?: string;
  safetyInterceptTriggered?: boolean;
}

const VITAL_LABELS: Record<string, string> = {
  systolicBP: 'Systolic BP',
  diastolicBP: 'Diastolic BP',
  fastingBloodSugar: 'Fasting Sugar',
  heartRate: 'Heart Rate',
  hba1c: 'HbA1c',
  spo2: 'SpO2',
  bodyTemperature: 'Temperature',
  respiratoryRate: 'Resp. Rate',
};

function ConfidenceBar({ value, label }: { value: number; label: string }) {
  const color = value >= 85 ? 'bg-emerald-500' : value >= 70 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-white/40 w-20">{label}</span>
      <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6 }}
        />
      </div>
      <span className="text-[10px] text-white/50 w-8 text-right">{value}%</span>
    </div>
  );
}

export default function AuditTrailPanel() {
  const [audits, setAudits] = useState<AuditEntry[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedAudit, setSelectedAudit] = useState<AuditEntry | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAudits() {
      try {
        const auth = getAuth();
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const res = await fetch('/api/audit-trail', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setAudits(data.audits || []);
        }
      } catch { /* silent */ }
      setLoading(false);
    }
    fetchAudits();
  }, []);

  useEffect(() => {
    if (!selected) {
      const timer = setTimeout(() => setSelectedAudit(null), 0);
      return () => clearTimeout(timer);
    }
    async function fetchDetail() {
      try {
        const auth = getAuth();
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const res = await fetch(`/api/audit-trail?reportId=${selected}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setSelectedAudit(data.audit);
        }
      } catch { /* silent */ }
    }
    fetchDetail();
  }, [selected]);

  if (loading) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm animate-pulse">
        <div className="space-y-3">
          <div className="h-5 w-48 bg-white/5 rounded" />
          {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white/5 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Decision Audit Trail</h3>
        <span className="text-[10px] text-white/30">{audits.length} records</span>
      </div>

      {audits.length === 0 ? (
        <p className="text-sm text-white/40 text-center py-6">No audit records yet. Run a diagnostic to start tracking.</p>
      ) : (
        <div className="space-y-2">
          {audits.map((audit) => (
            <motion.button
              key={audit.id}
              className={`w-full p-3 rounded-xl text-left transition-all ${
                selected === audit.id
                  ? 'bg-white/[0.08] border border-cyan-500/30'
                  : 'bg-white/[0.02] border border-transparent hover:bg-white/[0.04]'
              }`}
              onClick={() => setSelected(selected === audit.id ? null : audit.id)}
              whileTap={{ scale: 0.99 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    audit.aiConfidence >= 85 ? 'bg-emerald-400' : audit.aiConfidence >= 70 ? 'bg-amber-400' : 'bg-red-400'
                  }`} />
                  <div>
                    <p className="text-xs font-medium text-white">
                      {audit.reportType === 'LAB_DIAGNOSTIC' ? 'Lab Diagnostic' : 'Clinic Visit'}
                    </p>
                    <p className="text-[10px] text-white/40">
                      {new Date(audit.timestamp).toLocaleDateString()} {new Date(audit.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${
                    audit.aiConfidence >= 85 ? 'text-emerald-400' : audit.aiConfidence >= 70 ? 'text-amber-400' : 'text-red-400'
                  }`}>
                    {audit.aiConfidence}%
                  </p>
                  <p className="text-[10px] text-white/30">{audit.creditCost} credit{audit.creditCost !== 1 ? 's' : ''}</p>
                </div>
              </div>

              <AnimatePresence>
                {selected === audit.id && selectedAudit && (
                  <motion.div
                    className="mt-3 pt-3 border-t border-white/5 space-y-3"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    {/* Confidence Breakdown */}
                    {selectedAudit.decisionFactors?.confidenceBreakdown && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] text-white/40 uppercase tracking-wider">Confidence Breakdown</p>
                        <ConfidenceBar
                          value={selectedAudit.decisionFactors.confidenceBreakdown.tokenConfidence}
                          label="Token Conf."
                        />
                        <ConfidenceBar
                          value={selectedAudit.decisionFactors.confidenceBreakdown.structuralConfidence}
                          label="Structural"
                        />
                        <ConfidenceBar
                          value={selectedAudit.decisionFactors.confidenceBreakdown.overallConfidence}
                          label="Overall"
                        />
                      </div>
                    )}

                    {/* Vital Contributions */}
                    {selectedAudit.decisionFactors?.vitalContributions && Object.keys(selectedAudit.decisionFactors.vitalContributions).length > 0 && (
                      <div>
                        <p className="text-[10px] text-white/40 uppercase tracking-wider mb-2">Vital Impact Factors</p>
                        <div className="space-y-1">
                          {Object.entries(selectedAudit.decisionFactors.vitalContributions).map(([key, data]) => (
                            <div key={key} className="flex items-center justify-between text-[11px]">
                              <span className="text-white/50">{VITAL_LABELS[key] || key}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-white/40">{data.value}</span>
                                <span className={`font-medium ${data.impact > 20 ? 'text-red-400' : data.impact > 10 ? 'text-amber-400' : 'text-white/30'}`}>
                                  {data.impact > 0 ? `+${data.impact}% impact` : 'Normal'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Diagnoses */}
                    {selectedAudit.diagnoses && selectedAudit.diagnoses.length > 0 && (
                      <div>
                        <p className="text-[10px] text-white/40 uppercase tracking-wider mb-2">AI Diagnoses</p>
                        <div className="space-y-1">
                          {selectedAudit.diagnoses.map((d, i) => (
                            <div key={i} className="flex items-center justify-between text-[11px]">
                              <span className="text-white/60">{d.name}</span>
                              <span className="text-cyan-400">{Math.round(d.probability)}% (conf: {Math.round(d.confidence)}%)</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Clinical Rationale */}
                    {selectedAudit.clinicalRationale && (
                      <div>
                        <p className="text-[10px] text-white/40 uppercase tracking-wider mb-1">Clinical Rationale</p>
                        <p className="text-[11px] text-white/50 leading-relaxed">{selectedAudit.clinicalRationale}</p>
                      </div>
                    )}

                    {/* Metadata */}
                    <div className="flex items-center gap-4 text-[10px] text-white/30">
                      <span>Tokens: {selectedAudit.aiTokens.toLocaleString()}</span>
                      <span>Report: {selectedAudit.reportId.slice(0, 8)}...</span>
                      {selectedAudit.decisionFactors?.imageAnalysis && <span>Image Analysis: Yes</span>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
