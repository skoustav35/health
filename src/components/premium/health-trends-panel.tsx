'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface TrendPoint {
  date: string;
  value: number;
}

interface VitalTrend {
  vital: string;
  label: string;
  unit: string;
  history: TrendPoint[];
  forecast: TrendPoint[];
  direction: 'improving' | 'stable' | 'declining';
  slope: number;
  forecastConfidence: number;
}

const DIRECTION_CONFIG = {
  improving: { icon: '↑', color: 'text-emerald-400', label: 'Improving' },
  stable: { icon: '→', color: 'text-cyan-400', label: 'Stable' },
  declining: { icon: '↓', color: 'text-red-400', label: 'Declining' },
};

function SparkLine({ points, forecast, color }: { points: TrendPoint[]; forecast: TrendPoint[]; color: string }) {
  if (points.length < 2) return <div className="h-12 w-full bg-white/5 rounded" />;

  const allPoints = [...points, ...forecast];
  const values = allPoints.map(p => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const historyPath = points.map((p, i) => {
    const x = (i / (allPoints.length - 1)) * 100;
    const y = 100 - ((p.value - min) / range) * 80 - 10;
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  const forecastPath = allPoints.length > points.length
    ? [points[points.length - 1], ...forecast].map((p, i) => {
        const idx = points.length - 1 + i;
        const x = (idx / (allPoints.length - 1)) * 100;
        const y = 100 - ((p.value - min) / range) * 80 - 10;
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
      }).join(' ')
    : '';

  return (
    <div className="h-12 w-full">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
        <path d={historyPath} fill="none" stroke={color} strokeWidth="1.5" />
        {forecastPath && (
          <path d={forecastPath} fill="none" stroke={color} strokeWidth="1" strokeDasharray="3,3" opacity={0.5} />
        )}
      </svg>
    </div>
  );
}

export default function HealthTrendsPanel() {
  const [trends, setTrends] = useState<VitalTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTrends() {
      try {
        const auth = getAuth();
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const res = await fetch('/api/health-trends?forecastDays=90', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setTrends(data.trends || []);
        }
      } catch { /* silent */ }
      setLoading(false);
    }
    fetchTrends();
  }, []);

  if (loading) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
        <div className="animate-pulse space-y-3">
          <div className="h-5 w-32 bg-white/5 rounded" />
          {[1, 2, 3].map(i => (
            <div key={i} className="h-16 bg-white/5 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (trends.length === 0) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm text-center">
        <p className="text-sm text-white/40">Run multiple diagnostics to see health trends and predictions.</p>
      </div>
    );
  }

  const selectedTrend = trends.find(t => t.vital === selected);

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Health Trends</h3>
        <span className="text-[10px] text-white/30">90-day forecast</span>
      </div>

      {/* Trend List */}
      <div className="space-y-2 mb-4">
        {trends.map((trend) => {
          const dirConfig = DIRECTION_CONFIG[trend.direction];
          return (
            <motion.button
              key={trend.vital}
              className={`w-full p-3 rounded-xl transition-all text-left ${
                selected === trend.vital
                  ? 'bg-white/[0.08] border border-cyan-500/30'
                  : 'bg-white/[0.02] border border-transparent hover:bg-white/[0.04]'
              }`}
              onClick={() => setSelected(selected === trend.vital ? null : trend.vital)}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-white">{trend.label}</span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs ${dirConfig.color}`}>
                    {dirConfig.icon} {dirConfig.label}
                  </span>
                  <span className="text-[10px] text-white/30">{trend.forecastConfidence}% conf.</span>
                </div>
              </div>
              <SparkLine
                points={trend.history}
                forecast={trend.forecast}
                color={trend.direction === 'improving' ? '#10b981' : trend.direction === 'declining' ? '#ef4444' : '#22d3ee'}
              />
            </motion.button>
          );
        })}
      </div>

      {/* Detail View */}
      {selectedTrend && (
        <motion.div
          className="p-4 rounded-xl bg-white/[0.03] border border-white/5"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
        >
          <h4 className="text-xs font-medium text-white mb-3">{selectedTrend.label} Detail</h4>

          <div className="grid grid-cols-3 gap-3 mb-3">
            <div>
              <p className="text-[10px] text-white/40">Current</p>
              <p className="text-sm text-white font-medium">
                {selectedTrend.history[selectedTrend.history.length - 1]?.value}
                <span className="text-[10px] text-white/40 ml-1">{selectedTrend.unit}</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] text-white/40">30-Day Forecast</p>
              <p className="text-sm text-cyan-400 font-medium">
                {selectedTrend.forecast[3]?.value || selectedTrend.forecast[0]?.value}
                <span className="text-[10px] text-white/40 ml-1">{selectedTrend.unit}</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] text-white/40">90-Day Forecast</p>
              <p className="text-sm text-cyan-400 font-medium">
                {selectedTrend.forecast[selectedTrend.forecast.length - 1]?.value}
                <span className="text-[10px] text-white/40 ml-1">{selectedTrend.unit}</span>
              </p>
            </div>
          </div>

          {/* Forecast Values */}
          {selectedTrend.forecast.length > 0 && (
            <div>
              <p className="text-[10px] text-white/40 mb-2">Projected Values (dashed = forecast)</p>
              <div className="space-y-1">
                {selectedTrend.forecast.map((f, i) => (
                  <div key={i} className="flex items-center justify-between text-[11px]">
                    <span className="text-white/40">{f.date}</span>
                    <span className="text-cyan-400/70">{f.value} {selectedTrend.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
