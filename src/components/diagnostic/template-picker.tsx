'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '@/components/ui/use-toast';

interface Template {
  id: string;
  name: string;
  icon: string;
  vitals: Record<string, number>;
  symptoms: string;
}

const templates: Template[] = [
  { id: 'fever', name: 'Fever Workup', icon: '🌡️', vitals: { bodyTemperature: 101.5, heartRate: 95 }, symptoms: 'Patient presents with high grade fever for 3 days, accompanied by chills and myalgia.' },
  { id: 'dm', name: 'DM Follow-up', icon: '🩸', vitals: { fastingBloodSugar: 140, hba1c: 7.5, systolicBP: 130, diastolicBP: 85 }, symptoms: 'Routine diabetes review. Denies neuropathy or vision changes.' },
  { id: 'htn', name: 'HTN Follow-up', icon: '🫀', vitals: { systolicBP: 150, diastolicBP: 95, heartRate: 72 }, symptoms: 'Patient here for blood pressure check. Compliant with medications.' },
  { id: 'antenatal', name: 'Antenatal', icon: '🤰', vitals: { weightKg: 65, systolicBP: 110, diastolicBP: 70 }, symptoms: '24 weeks gestation. Normal fetal movements felt. No bleeding or leaking.' },
];

interface TemplatePickerProps {
  onSelect: (template: Template) => void;
}

export function TemplatePicker({ onSelect }: TemplatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (t: Template) => {
    onSelect(t);
    setIsOpen(false);
    toast.success('Template Applied', `${t.name} template loaded successfully.`);
  };

  return (
    <div className="relative z-10">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-400 hover:bg-cyan-500/20 transition-colors"
        type="button"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <line x1="10" y1="9" x2="8" y2="9" />
        </svg>
        Load Template
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-white/10 bg-[#0f1423] p-2 shadow-2xl z-50"
            >
              <div className="px-3 py-2 text-xs font-bold text-white/50 uppercase tracking-widest border-b border-white/5 mb-2">
                Quick Start Templates
              </div>
              <div className="space-y-1">
                {templates.map(t => (
                  <button
                    key={t.id}
                    onClick={() => handleSelect(t)}
                    type="button"
                    className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <span className="text-xl">{t.icon}</span>
                    <div>
                      <div className="font-semibold">{t.name}</div>
                      <div className="text-[10px] text-white/40 truncate">{t.symptoms}</div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="mt-2 pt-2 border-t border-white/5 px-2">
                <button
                  type="button"
                  className="w-full text-center text-xs font-semibold text-cyan-400 py-1 hover:text-cyan-300"
                  onClick={() => toast.info('Coming Soon', 'Save your own custom templates in the next update.')}
                >
                  + Save current as template
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
