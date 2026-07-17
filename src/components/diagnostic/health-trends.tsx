'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

const MOCK_TRENDS = [
  { id: 'bp', name: 'Blood Pressure', value: '120/80', unit: 'mmHg', status: 'normal', icon: '❤️', trend: 'stable' },
  { id: 'bg', name: 'Blood Sugar (Fasting)', value: '95', unit: 'mg/dL', status: 'normal', icon: '🩸', trend: 'down' },
  { id: 'hr', name: 'Heart Rate', value: '72', unit: 'bpm', status: 'normal', icon: '💓', trend: 'stable' },
  { id: 'spo2', name: 'SpO2', value: '98', unit: '%', status: 'normal', icon: '🫁', trend: 'up' },
  { id: 'weight', name: 'Weight', value: '75.2', unit: 'kg', status: 'warning', icon: '⚖️', trend: 'up' },
  { id: 'temp', name: 'Temperature', value: '98.6', unit: '°F', status: 'normal', icon: '🌡️', trend: 'stable' },
];

export const HealthTrends = () => {
  const [period, setPeriod] = useState('30D');

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Health Trends</h2>
          <p className="text-cyan-400/80 text-sm mt-1">Track your vital signs over time</p>
        </div>
        
        <div className="flex bg-white/5 p-1 rounded-lg border border-white/10">
          {['7D', '30D', '90D', 'ALL'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-all ${
                period === p ? 'bg-cyan-500/20 text-cyan-400 shadow-sm' : 'text-white/60 hover:text-white/90'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {MOCK_TRENDS.map((trend, i) => {
          const isWarning = trend.status === 'warning';
          return (
            <motion.div
              key={trend.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-strong rounded-2xl p-5 relative overflow-hidden group hover:border-cyan-500/30 transition-colors"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10 text-4xl">{trend.icon}</div>
              
              <div className="flex justify-between items-start mb-4">
                <div className="text-sm font-medium text-white/60">{trend.name}</div>
                <div className={`p-1.5 rounded-md ${
                  isWarning ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                  {trend.trend === 'up' ? '↑' : trend.trend === 'down' ? '↓' : '→'}
                </div>
              </div>

              <div className="flex items-baseline gap-2 mb-6">
                <span className={`text-4xl font-bold tracking-tight ${isWarning ? 'text-amber-400' : 'text-white'}`}>
                  {trend.value}
                </span>
                <span className="text-white/40 text-sm">{trend.unit}</span>
              </div>

              {/* Sparkline Mock */}
              <div className="h-8 flex items-end gap-1 opacity-60">
                {[40, 65, 55, 80, 70, 90, 85].map((h, idx) => (
                  <div 
                    key={idx} 
                    className={`flex-1 rounded-t-sm ${isWarning ? 'bg-amber-500' : 'bg-cyan-500'}`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
      
      <div className="mt-8 glass rounded-xl p-6 text-center border-dashed border-white/20">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-cyan-500/10 text-cyan-400 mb-3">
          ⌚
        </div>
        <h3 className="text-white font-medium mb-1">Connect Wearables</h3>
        <p className="text-sm text-white/50 mb-4 max-w-md mx-auto">Sync data automatically from Apple Health, Google Fit, and supported smartwatches.</p>
        <button className="px-5 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-white text-sm rounded-lg transition-all">
          Coming Soon
        </button>
      </div>
    </div>
  );
};
