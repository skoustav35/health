'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from '@/components/ui/use-toast';

type FollowUpStatus = 'due' | 'overdue' | 'done' | 'no-show';

interface FollowUp {
  id: string;
  patientName: string;
  patientPhone: string;
  reason: string;
  dueDate: string;
  status: FollowUpStatus;
  urgency: 'high' | 'medium' | 'low';
}

const mockFollowUps: FollowUp[] = [
  { id: '1', patientName: 'John Doe', patientPhone: '+1 555-0101', reason: 'Post-op review', dueDate: '2023-11-20', status: 'overdue', urgency: 'high' },
  { id: '2', patientName: 'Jane Smith', patientPhone: '+1 555-0102', reason: 'BP check', dueDate: '2023-11-25', status: 'due', urgency: 'medium' },
  { id: '3', patientName: 'Alice Johnson', patientPhone: '+1 555-0103', reason: 'Lab results review', dueDate: '2023-11-26', status: 'due', urgency: 'low' },
];

export default function FollowUpsPage() {
  const [filter, setFilter] = useState<'all' | FollowUpStatus>('all');
  
  const filtered = filter === 'all' ? mockFollowUps : mockFollowUps.filter(f => f.status === filter);

  const handleSendReminder = (f: FollowUp) => {
    toast.success('Reminder Sent', `SMS sent to ${f.patientName} at ${f.patientPhone}.`);
  };

  const handleMarkDone = (f: FollowUp) => {
    toast.success('Marked Complete', `${f.patientName}'s follow-up marked as done.`);
  };

  return (
    <div className="flex flex-col flex-1 min-h-[600px]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Recall Board</h1>
          <p className="text-sm text-white/60 mt-1">Manage patient follow-ups and drive revenue retention.</p>
        </div>
        <div className="flex flex-wrap gap-1 bg-[#13192b] p-1 rounded-xl border border-white/10">
          {(['all', 'due', 'overdue', 'done', 'no-show'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                filter === f ? 'bg-cyan-500/20 text-cyan-300' : 'text-white/50 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 space-y-4 scrollbar-thin">
        {filtered.length === 0 ? (
          <div className="h-full flex items-center justify-center text-white/40 border border-white/5 rounded-3xl bg-[#13192b]/50">
            No follow-ups found for this view.
          </div>
        ) : (
          filtered.map((f, i) => (
            <motion.div
              key={f.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-white/10 bg-[#13192b] shadow-lg"
            >
              <div className="flex items-center gap-6">
                <div className={`w-2 h-12 rounded-full ${
                  f.urgency === 'high' ? 'bg-red-500' : f.urgency === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                }`} />
                <div>
                  <h3 className="text-lg font-bold text-white">{f.patientName}</h3>
                  <div className="flex items-center gap-3 text-xs text-white/60 mt-1">
                    <span>{f.reason}</span>
                    <span className="w-1 h-1 rounded-full bg-white/20" />
                    <span>Due: {f.dueDate}</span>
                    <span className="w-1 h-1 rounded-full bg-white/20" />
                    <span className={`px-2 py-0.5 rounded-md font-bold uppercase ${
                      f.status === 'overdue' ? 'bg-red-500/20 text-red-300' : 
                      f.status === 'due' ? 'bg-amber-500/20 text-amber-300' : 
                      f.status === 'done' ? 'bg-emerald-500/20 text-emerald-300' : 
                      'bg-white/10 text-white/50'
                    }`}>
                      {f.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                <button
                  onClick={() => handleSendReminder(f)}
                  className="px-4 py-2 rounded-xl bg-violet-500/20 text-violet-300 text-xs font-bold hover:bg-violet-500/30 transition-colors flex items-center gap-2"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                  SMS Recall
                </button>
                <button
                  onClick={() => handleMarkDone(f)}
                  className="px-4 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 text-xs font-bold hover:bg-cyan-500/30 transition-colors flex items-center gap-2"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 6L9 17l-5-5"/>
                  </svg>
                  Mark Done
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
