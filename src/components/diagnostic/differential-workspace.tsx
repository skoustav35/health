'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReportStore } from '@/store/report-store';
import { toast } from '@/components/ui/use-toast';

interface DiagnosisItem {
  id: string;
  condition: string;
  confidence: number;
  urgency: string;
  source: 'ai' | 'doctor';
}

export function DifferentialWorkspace() {
  const { activeReport } = useReportStore();
  
  // Initialize AI list from report
  const initialAiList: DiagnosisItem[] = activeReport?.diagnosticData?.currentDiagnoses?.map((d, i) => ({
    id: `ai-${i}`,
    condition: d.condition,
    confidence: d.probability,
    urgency: d.urgency || 'Medium',
    source: 'ai'
  })) || [];

  const [aiList, setAiList] = useState<DiagnosisItem[]>(initialAiList);
  const [finalList, setFinalList] = useState<DiagnosisItem[]>([]);
  const [impression, setImpression] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [newDx, setNewDx] = useState('');

  const moveToFinal = (item: DiagnosisItem) => {
    if (isLocked) return;
    setAiList(prev => prev.filter(i => i.id !== item.id));
    setFinalList(prev => [...prev, item]);
  };

  const moveToAi = (item: DiagnosisItem) => {
    if (isLocked) return;
    if (item.source === 'doctor') {
      setFinalList(prev => prev.filter(i => i.id !== item.id));
      return; // don't move back to AI if it was manually added by doctor
    }
    setFinalList(prev => prev.filter(i => i.id !== item.id));
    setAiList(prev => [...prev, item]);
  };

  const addManualDiagnosis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDx.trim() || isLocked) return;
    const newItem: DiagnosisItem = {
      id: `doc-${Date.now()}`,
      condition: newDx.trim(),
      confidence: 1, // 100% since doctor added it
      urgency: 'Medium',
      source: 'doctor'
    };
    setFinalList(prev => [...prev, newItem]);
    setNewDx('');
  };

  const lockDiagnosis = () => {
    if (finalList.length === 0) {
      toast.error('No Diagnoses Selected', 'Please add at least one diagnosis to the final list.');
      return;
    }
    setIsLocked(true);
    toast.success('Diagnosis Locked', 'Final diagnosis has been locked for this case.');
  };

  const unlockDiagnosis = () => {
    setIsLocked(false);
  };

  if (!activeReport) {
    return <div className="text-center p-10 text-white/50">Run a scan first to use the differential workspace.</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Differential Workspace</h2>
          <p className="text-sm text-white/60 mt-1">Review AI suggestions and formulate final clinical impression.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-white/40 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
            AI Top-1 matched you in 85% of cases this month.
          </div>
          {isLocked ? (
            <button onClick={unlockDiagnosis} className="px-4 py-2 bg-white/10 text-white rounded-xl text-sm font-semibold hover:bg-white/20 transition-colors">
              Unlock
            </button>
          ) : (
            <button onClick={lockDiagnosis} className="px-4 py-2 bg-emerald-500 text-emerald-100 rounded-xl text-sm font-bold shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:bg-emerald-400 transition-colors flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Lock Final Diagnosis
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-h-[400px] md:h-[500px]">
        {/* Left Panel: AI Suggestions */}
        <div className={`flex flex-col min-h-[300px] rounded-3xl border border-white/10 bg-[#13192b] overflow-hidden ${isLocked ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="p-4 border-b border-white/10 bg-cyan-500/5">
            <h3 className="font-bold text-cyan-400 flex items-center gap-2">
              <span>🤖</span> AI Differentials
            </h3>
          </div>
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            <AnimatePresence>
              {aiList.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex items-center justify-between p-3 rounded-xl border border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10 transition-colors group"
                >
                  <div>
                    <div className="font-semibold text-white text-sm">{item.condition}</div>
                    <div className="text-xs text-white/50 mt-1 flex gap-2">
                      <span>Conf: {Math.round(item.confidence * 100)}%</span>
                      <span>•</span>
                      <span>Urg: {item.urgency}</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => moveToFinal(item)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-cyan-500/40"
                  >
                    →
                  </button>
                </motion.div>
              ))}
              {aiList.length === 0 && (
                <div className="text-center text-sm text-white/30 py-8">All AI suggestions reviewed.</div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Panel: Final List */}
        <div className="flex flex-col min-h-[300px] rounded-3xl border border-white/10 bg-[#13192b] overflow-hidden">
          <div className="p-4 border-b border-white/10 bg-emerald-500/5">
            <h3 className="font-bold text-emerald-400 flex items-center gap-2">
              <span>🩺</span> Doctor&apos;s Final List
            </h3>
          </div>
          <div className="flex-1 p-4 overflow-y-auto space-y-3 relative">
            <AnimatePresence>
              {finalList.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`flex items-center justify-between p-3 rounded-xl border ${item.source === 'doctor' ? 'border-violet-500/30 bg-violet-500/10' : 'border-emerald-500/20 bg-emerald-500/5'} group`}
                >
                  <div className="flex items-center gap-3">
                    {!isLocked && (
                      <button 
                        onClick={() => moveToAi(item)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/20 text-red-300 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/40 shrink-0"
                      >
                        ×
                      </button>
                    )}
                    <div>
                      <div className="font-semibold text-white text-sm flex items-center gap-2">
                        {item.condition}
                        {item.source === 'doctor' && <span className="text-[9px] uppercase tracking-wider bg-violet-500/20 text-violet-300 px-1.5 py-0.5 rounded">Manual</span>}
                      </div>
                      <div className="text-xs text-white/50 mt-1 flex gap-2">
                        {item.source === 'ai' && <span>Conf: {Math.round(item.confidence * 100)}%</span>}
                        {item.source === 'ai' && <span>•</span>}
                        <span>Urg: {item.urgency}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
              {finalList.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-white/30 text-center px-6">
                  Select diagnoses from the AI list or add your own.
                </div>
              )}
            </AnimatePresence>
          </div>
          {!isLocked && (
            <div className="p-3 border-t border-white/10 bg-white/5">
              <form onSubmit={addManualDiagnosis} className="flex gap-2">
                <input
                  type="text"
                  value={newDx}
                  onChange={(e) => setNewDx(e.target.value)}
                  placeholder="Add manual diagnosis..."
                  className="flex-1 bg-transparent border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/50"
                />
                <button type="submit" className="px-4 py-2 bg-white/10 text-white rounded-xl text-sm font-semibold hover:bg-white/20 transition-colors">
                  Add
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-[#13192b] p-6">
        <h3 className="text-sm font-bold text-white/80 uppercase tracking-widest mb-3">Clinician Impression & Plan</h3>
        <textarea
          value={impression}
          onChange={(e) => setImpression(e.target.value)}
          disabled={isLocked}
          placeholder="Enter your final clinical notes, reasoning, and next steps..."
          className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-cyan-500/50 resize-none disabled:opacity-50"
        />
      </div>
    </div>
  );
}
