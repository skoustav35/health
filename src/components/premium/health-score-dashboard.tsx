'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface VitalScore {
  [key: string]: number;
}

interface HealthScoreData {
  score: number | null;
  label: string;
  color: string;
  message?: string;
  vitalScores: VitalScore;
  riskFactors: string[];
  trend: { timestamp: string | Date; overallScore: number }[];
  recommendations: string[];
  scoreDelta?: number;
  reportCount?: number;
  lastUpdated?: string | Date;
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
  weightKg: 'Weight',
};

const VITAL_UNITS: Record<string, string> = {
  systolicBP: 'mmHg',
  diastolicBP: 'mmHg',
  fastingBloodSugar: 'mg/dL',
  heartRate: 'bpm',
  hba1c: '%',
  spo2: '%',
  bodyTemperature: '°C',
  respiratoryRate: '/min',
  weightKg: 'kg',
};

function getScoreRingColor(score: number): string {
  if (score >= 90) return 'stroke-emerald-400';
  if (score >= 75) return 'stroke-cyan-400';
  if (score >= 60) return 'stroke-amber-400';
  if (score >= 40) return 'stroke-orange-400';
  return 'stroke-red-400';
}

function getVitalBarColor(score: number): string {
  if (score >= 90) return 'bg-emerald-500';
  if (score >= 75) return 'bg-cyan-500';
  if (score >= 60) return 'bg-amber-500';
  if (score >= 40) return 'bg-orange-500';
  return 'bg-red-500';
}

function ScoreRing({ score, size = 200 }: { score: number; size?: number }) {
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={12}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className={getScoreRingColor(score)}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-5xl font-bold text-white"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          {score}
        </motion.span>
        <span className="text-sm text-white/50 mt-1">/ 100</span>
      </div>
    </div>
  );
}

function VitalBar({ name, score }: { name: string; score: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-white/60 w-24 shrink-0">{VITAL_LABELS[name] || name}</span>
      <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${getVitalBarColor(score)}`}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <span className="text-xs text-white/40 w-8 text-right">{score}</span>
    </div>
  );
}

function MiniTrendChart({ trend }: { trend: { overallScore: number }[] }) {
  if (trend.length < 2) return null;

  const maxScore = Math.max(...trend.map(t => t.overallScore));
  const minScore = Math.min(...trend.map(t => t.overallScore));
  const range = maxScore - minScore || 1;

  const points = trend.map((t, i) => ({
    x: (i / (trend.length - 1)) * 100,
    y: 100 - ((t.overallScore - minScore) / range) * 80 - 10,
  }));

  const pathD = points.reduce((d, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const cp1x = prev.x + (p.x - prev.x) / 3;
    const cp2x = prev.x + (2 * (p.x - prev.x)) / 3;
    return `${d} C ${cp1x} ${prev.y} ${cp2x} ${p.y} ${p.x} ${p.y}`;
  }, '');

  return (
    <div className="h-24 w-full">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
        <defs>
          <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(34,211,238,0.3)" />
            <stop offset="100%" stopColor="rgba(34,211,238,0)" />
          </linearGradient>
        </defs>
        <path d={`${pathD} L 100 100 L 0 100 Z`} fill="url(#trendGradient)" />
        <motion.path
          d={pathD}
          fill="none"
          stroke="rgba(34,211,238,0.8)"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5 }}
        />
      </svg>
    </div>
  );
}

export default function HealthScoreDashboard() {
  const [data, setData] = useState<HealthScoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchScore() {
      try {
        const auth = getAuth();
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const res = await fetch('/api/health-score', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to load health score');
        setData(await res.json());
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        setLoading(false);
      }
    }
    fetchScore();
  }, []);

  if (loading) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-48 h-48 rounded-full bg-white/5" />
          <div className="h-4 w-32 bg-white/5 rounded" />
          <div className="h-3 w-48 bg-white/5 rounded" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
        <p className="text-red-400 text-sm text-center">{error}</p>
      </div>
    );
  }

  if (!data || data.score === null) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-white/60 text-sm">{data?.message || 'No health data available yet.'}</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-white">Health Score</h3>
          <p className="text-xs text-white/40">
            Based on {data.reportCount} report{data.reportCount !== 1 ? 's' : ''}
          </p>
        </div>
        {data.scoreDelta !== undefined && data.scoreDelta !== 0 && (
          <div className={`flex items-center gap-1 text-sm font-medium ${data.scoreDelta > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            <svg className={`w-4 h-4 ${data.scoreDelta > 0 ? '' : 'rotate-180'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
            {data.scoreDelta > 0 ? '+' : ''}{data.scoreDelta}
          </div>
        )}
      </div>

      {/* Score Ring */}
      <div className="flex justify-center mb-6">
        <div className="relative">
          <ScoreRing score={data.score} />
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white/80">
              {data.label}
            </span>
          </div>
        </div>
      </div>

      {/* Risk Factors */}
      <AnimatePresence>
        {data.riskFactors.length > 0 && (
          <motion.div
            className="mb-6 p-3 rounded-xl bg-red-500/10 border border-red-500/20"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <p className="text-xs font-medium text-red-400 mb-2">Risk Factors Detected</p>
            <div className="flex flex-wrap gap-2">
              {data.riskFactors.map((risk, i) => (
                <span key={i} className="px-2 py-1 rounded-lg text-[10px] bg-red-500/20 text-red-300">
                  {risk}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Vital Breakdown */}
      <div className="space-y-2 mb-6">
        <p className="text-xs font-medium text-white/50 uppercase tracking-wider">Vital Breakdown</p>
        {Object.entries(data.vitalScores).map(([key, score]) => (
          <VitalBar key={key} name={key} score={score} />
        ))}
      </div>

      {/* Trend Chart */}
      {data.trend.length >= 2 && (
        <div className="mb-6">
          <p className="text-xs font-medium text-white/50 uppercase tracking-wider mb-2">Score Trend</p>
          <MiniTrendChart trend={data.trend} />
        </div>
      )}

      {/* Recommendations */}
      {data.recommendations.length > 0 && (
        <div>
          <p className="text-xs font-medium text-white/50 uppercase tracking-wider mb-2">Recommendations</p>
          <div className="space-y-2">
            {data.recommendations.map((rec, i) => (
              <motion.div
                key={i}
                className="flex items-start gap-2 p-2 rounded-lg bg-white/[0.02]"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                <p className="text-xs text-white/60">{rec}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
