'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Patient {
  id: string;
  name: string;
  mrn: string;
  age: number;
  lastVisit: string;
}

const mockPatients: Patient[] = [
  { id: '1', name: 'John Doe', mrn: 'MRN-2023-001', age: 45, lastVisit: '2023-10-15' },
  { id: '2', name: 'Jane Smith', mrn: 'MRN-2023-002', age: 32, lastVisit: '2023-11-02' },
];

export default function PatientsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const filtered = mockPatients.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.mrn.toLowerCase().includes(search.toLowerCase())
  );

  const selectedPatient = mockPatients.find(p => p.id === selectedId);

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-[600px] h-[calc(100vh-140px)] gap-6">
      {/* Patient List (Left) */}
      <div className="w-full md:w-1/3 md:max-w-sm flex flex-col rounded-3xl border border-white/10 bg-[#13192b] overflow-hidden shadow-xl shrink-0">
        <div className="p-4 border-b border-white/10">
          <h2 className="text-xl font-bold text-white mb-4">Patients</h2>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input 
              type="text" 
              placeholder="Search by name or MRN..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-4 py-2 text-sm text-white placeholder-white/40 focus:border-cyan-500/50 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-sm text-white/50">No patients found.</div>
          ) : (
            filtered.map(p => (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`w-full flex items-center justify-between rounded-xl p-3 text-left transition-colors ${
                  selectedId === p.id ? 'bg-cyan-500/20 border border-cyan-500/30' : 'hover:bg-white/5 border border-transparent'
                }`}
              >
                <div>
                  <div className="font-semibold text-white">{p.name}</div>
                  <div className="text-xs text-white/50">{p.mrn} • {p.age} yrs</div>
                </div>
                <div className="text-xs text-white/40">Last: {p.lastVisit}</div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Patient Chart (Right) */}
      <div className="flex-1 rounded-3xl border border-white/10 bg-[#13192b] shadow-xl overflow-hidden relative">
        <AnimatePresence mode="wait">
          {selectedPatient ? (
            <motion.div 
              key={selectedPatient.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="h-full flex flex-col p-6 overflow-y-auto"
            >
              <div className="flex items-start justify-between border-b border-white/10 pb-6 mb-6">
                <div>
                  <h1 className="text-3xl font-bold text-white">{selectedPatient.name}</h1>
                  <p className="text-white/60 mt-1">{selectedPatient.mrn} • {selectedPatient.age} years old</p>
                </div>
                <div className="flex gap-2">
                  <button className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20 transition-colors">
                    New Visit
                  </button>
                  <button className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-400 transition-colors">
                    Open Chat
                  </button>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
                  <h3 className="text-sm font-bold text-white/80 uppercase tracking-widest mb-3">Demographics & Allergies</h3>
                  <div className="text-sm text-white/60 space-y-2">
                    <p><strong>Allergies:</strong> Penicillin</p>
                    <p><strong>Conditions:</strong> Type 2 Diabetes, Hypertension</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
                  <h3 className="text-sm font-bold text-white/80 uppercase tracking-widest mb-3">Active Meds</h3>
                  <div className="text-sm text-white/60 space-y-2">
                    <p>• Metformin 500mg BID</p>
                    <p>• Lisinopril 10mg QD</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex-1 rounded-2xl border border-white/5 bg-white/5 p-4">
                <h3 className="text-sm font-bold text-white/80 uppercase tracking-widest mb-3">Visit Timeline</h3>
                <div className="text-sm text-white/50 text-center py-8">
                  No comprehensive history available.
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center text-white/40"
            >
              <div className="text-center">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mx-auto mb-4 opacity-50">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <p>Select a patient to view their chart.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
