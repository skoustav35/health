'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface AppointmentSuggestion {
  patientName: string;
  patientId: string;
  suggestedDate: string;
  reason: string;
  urgency: 'immediate' | 'soon' | 'routine';
  reportId: string;
  daysOverdue: number;
}

interface UpcomingAppointment {
  date: string;
  patientName: string;
  reason: string;
}

const URGENCY_CONFIG = {
  immediate: { color: 'bg-red-500/20 border-red-500/30 text-red-300', label: 'Overdue' },
  soon: { color: 'bg-amber-500/20 border-amber-500/30 text-amber-300', label: 'Due Soon' },
  routine: { color: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300', label: 'Routine' },
};

export default function AppointmentScheduler() {
  const [suggestions, setSuggestions] = useState<AppointmentSuggestion[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingAppointment[]>([]);
  const [overdueCount, setOverdueCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'suggestions' | 'upcoming'>('suggestions');

  useEffect(() => {
    async function fetchAppointments() {
      try {
        const auth = getAuth();
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const res = await fetch('/api/appointments', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.suggestions || []);
          setUpcoming(data.upcoming || []);
          setOverdueCount(data.overdueCount || 0);
        }
      } catch { /* silent */ }
      setLoading(false);
    }
    fetchAppointments();
  }, []);

  if (loading) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm animate-pulse">
        <div className="space-y-3">
          <div className="h-5 w-48 bg-white/5 rounded" />
          {[1, 2, 3].map(i => <div key={i} className="h-20 bg-white/5 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Smart Scheduling</h3>
        {overdueCount > 0 && (
          <span className="px-2 py-1 rounded-full text-xs bg-red-500/20 text-red-300 font-medium">
            {overdueCount} overdue
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 p-1 bg-white/[0.03] rounded-lg">
        {(['suggestions', 'upcoming'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${
              tab === t ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'
            }`}
          >
            {t === 'suggestions' ? `Suggestions (${suggestions.length})` : `Upcoming (${upcoming.length})`}
          </button>
        ))}
      </div>

      {/* Suggestions Tab */}
      <AnimatePresence mode="wait">
        {tab === 'suggestions' && (
          <motion.div
            key="suggestions"
            className="space-y-2"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
          >
            {suggestions.length === 0 ? (
              <p className="text-sm text-white/40 text-center py-4">No follow-up suggestions</p>
            ) : (
              suggestions.map((s, i) => {
                const config = URGENCY_CONFIG[s.urgency];
                return (
                  <motion.div
                    key={`${s.patientId}-${i}`}
                    className={`p-3 rounded-xl border ${config.color} flex items-center gap-3`}
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-sm font-bold text-white/70">
                      {s.patientName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white truncate">{s.patientName}</p>
                      <p className="text-[10px] text-white/50">{s.reason}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] text-white/40">{s.suggestedDate}</p>
                      {s.daysOverdue > 0 && (
                        <p className="text-[10px] text-red-400">{s.daysOverdue}d overdue</p>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        )}

        {tab === 'upcoming' && (
          <motion.div
            key="upcoming"
            className="space-y-2"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
          >
            {upcoming.length === 0 ? (
              <p className="text-sm text-white/40 text-center py-4">No upcoming appointments</p>
            ) : (
              upcoming.map((a, i) => (
                <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                    <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-white">{a.patientName}</p>
                    <p className="text-[10px] text-white/50">{a.reason}</p>
                  </div>
                  <span className="text-xs text-cyan-400">{a.date}</span>
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
