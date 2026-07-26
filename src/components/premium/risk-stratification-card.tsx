'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface RiskFactor {
  name: string;
  impact: number;
  description: string;
}

interface RiskData {
  tier: 'critical' | 'high' | 'medium' | 'low';
  score: number;
  factors: RiskFactor[];
  urgencyMessage: string;
  recommendedActions: string[];
  nextReviewDays: number;
}

const TIER_CONFIG = {
  critical: {
    gradient: 'from-red-500/30 to-red-600/10',
    border: 'border-red-500/30',
    text: 'text-red-400',
    bg: 'bg-red-500/10',
    pulse: 'animate-pulse',
  },
  high: {
    gradient: 'from-orange-500/30 to-orange-600/10',
    border: 'border-orange-500/30',
    text: 'text-orange-400',
    bg: 'bg-orange-500/10',
    pulse: '',
  },
  medium: {
    gradient: 'from-amber-500/30 to-amber-600/10',
    border: 'border-amber-500/30',
    text: 'text-amber-400',
    bg: 'bg-amber-500/10',
    pulse: '',
  },
  low: {
    gradient: 'from-emerald-500/30 to-emerald-600/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    pulse: '',
  },
};

export default function RiskStratificationCard({ reportId }: { reportId?: string }) {
  const [data, setData] = useState<RiskData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRisk() {
      try {
        const auth = getAuth();
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const res = await fetch('/api/risk-stratification', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reportId }),
        });
        if (res.ok) setData(await res.json());
      } catch { /* silent */ }
      setLoading(false);
    }
    fetchRisk();
  }, [reportId]);

  if (loading) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm animate-pulse">
        <div className="h-6 w-32 bg-white/5 rounded mb-4" />
        <div className="h-4 w-48 bg-white/5 rounded" />
      </div>
    );
  }

  if (!data) return null;

  const config = TIER_CONFIG[data.tier];

  return (
    <motion.div
      className={`bg-gradient-to-br ${config.gradient} border ${config.border} rounded-2xl p-6 backdrop-blur-sm`}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center ${config.pulse}`}>
            <span className={`text-xl font-bold ${config.text}`}>{data.score}</span>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">Patient Risk</h4>
            <p className={`text-xs font-medium ${config.text} uppercase`}>{data.tier} Risk</p>
          </div>
        </div>
        {data.nextReviewDays > 0 && (
          <div className="text-right">
            <p className="text-[10px] text-white/40">Next Review</p>
            <p className="text-sm text-white/70 font-medium">
              {data.nextReviewDays === 1 ? 'Tomorrow' : `In ${data.nextReviewDays} days`}
            </p>
          </div>
        )}
      </div>

      <p className={`text-xs ${config.text} mb-4 font-medium`}>{data.urgencyMessage}</p>

      {/* Risk Factors */}
      {data.factors.length > 0 && (
        <div className="space-y-2 mb-4">
          <p className="text-[10px] text-white/40 uppercase tracking-wider">Contributing Factors</p>
          {data.factors.map((f, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${config.text.replace('text-', 'bg-')}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(f.impact * 2.5, 100)}%` }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                />
              </div>
              <span className="text-[11px] text-white/60 flex-1">{f.name}</span>
              <span className="text-[10px] text-white/30">+{f.impact}</span>
            </div>
          ))}
        </div>
      )}

      {/* Recommended Actions */}
      {data.recommendedActions.length > 0 && (
        <div>
          <p className="text-[10px] text-white/40 uppercase tracking-wider mb-2">Actions</p>
          <div className="space-y-1.5">
            {data.recommendedActions.map((action, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px] text-white/50">
                <div className="w-1 h-1 rounded-full bg-cyan-400" />
                {action}
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
