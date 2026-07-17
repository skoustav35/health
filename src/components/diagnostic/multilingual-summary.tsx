'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UnifiedReportDocument } from '@/types';

const TRANSLATIONS: Record<string, Record<string, string>> = {
  'Hindi': {
    title: 'रोगी सारांश (Patient Summary)',
    diagnosis: 'निदान:',
    medications: 'सुझाई गई दवाएं:',
    scans: 'आवश्यक जांच:',
    disclaimer: 'यह एक एआई जनित सारांश है। कृपया डॉक्टर से सलाह लें।'
  },
  'Marathi': {
    title: 'रुग्ण सारांश (Patient Summary)',
    diagnosis: 'निदान:',
    medications: 'सुचविलेली औषधे:',
    scans: 'आवश्यक तपासण्या:',
    disclaimer: 'हा एआय व्युत्पन्न सारांश आहे. कृपया डॉक्टरांचा सल्ला घ्या.'
  },
  'Telugu': {
    title: 'రోగి సారాంశం (Patient Summary)',
    diagnosis: 'రోగ నిర్ధారణ:',
    medications: 'సూచించిన మందులు:',
    scans: 'అవసరమైన పరీక్షలు:',
    disclaimer: 'ఇది AI ద్వారా రూపొందించబడిన సారాంశం. దయచేసి వైద్యుడిని సంప్రదించండి.'
  }
};

export function MultilingualSummary({ report }: { report: UnifiedReportDocument }) {
  const [language, setLanguage] = useState<string>('Hindi');
  const [isOpen, setIsOpen] = useState(false);

  if (!report.diagnosticData) return null;
  
  const data = report.diagnosticData;
  const t = TRANSLATIONS[language];

  return (
    <div className="relative mt-4">
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-5 py-2.5 text-sm font-medium text-violet-400 hover:bg-violet-500/20 transition-all"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <line x1="2" y1="12" x2="22" y2="12"/>
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
        </svg>
        {isOpen ? 'Close Multilingual Summary' : 'Multilingual Patient Handout'}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-md p-6 shadow-xl"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white">{t.title}</h3>
              <div className="flex gap-2">
                {Object.keys(TRANSLATIONS).map(lang => (
                  <button
                    key={lang}
                    onClick={() => setLanguage(lang)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      language === lang 
                        ? 'bg-violet-500 text-white' 
                        : 'bg-white/5 text-white/50 hover:bg-white/10'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-violet-300 mb-2">{t.diagnosis}</h4>
                <ul className="list-disc list-inside text-sm text-white/80 space-y-1">
                  {data.currentDiagnoses.map((diag, i) => (
                    <li key={i}>{diag.condition}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-cyan-300 mb-2">{t.medications}</h4>
                <ul className="list-disc list-inside text-sm text-white/80 space-y-1">
                  {(data.currentDiagnoses || []).flatMap(d => d.saferMedicationSuggestions || []).map((med, i) => (
                    <li key={i}>{med.name}</li>
                  ))}
                </ul>
              </div>

              {data.essentialNeededScans && data.essentialNeededScans.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-amber-300 mb-2">{t.scans}</h4>
                  <ul className="list-disc list-inside text-sm text-white/80 space-y-1">
                    {data.essentialNeededScans.map((scan, i) => (
                      <li key={i}>{scan.testName}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10">
              <p className="text-xs text-amber-400/80">{t.disclaimer}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
