'use client';

import { Suspense, lazy, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReportStore } from '@/store/report-store';
import { tabContentVariants, springTransition } from '@/lib/animations';

const ClinicalEntry = lazy(() => import('@/components/diagnostic/clinical-entry').then(m => ({ default: m.ClinicalEntry })));
const ResultsFlashcards = lazy(() => import('@/components/diagnostic/results-flashcards').then(m => ({ default: m.ResultsFlashcards })));
const SymptomChecker = lazy(() => import('@/components/diagnostic/symptom-checker').then(m => ({ default: m.SymptomChecker })));
const HealthTrends = lazy(() => import('@/components/diagnostic/health-trends').then(m => ({ default: m.HealthTrends })));
const ProgressTracker = lazy(() => import('@/components/diagnostic/progress-tracker').then(m => ({ default: m.ProgressTracker })));
const WeeklyProgressCard = lazy(() => import('@/components/dashboard/weekly-progress-card'));

function TabLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <motion.div
        className="h-10 w-10 rounded-full border-2 border-cyan-500/30 border-t-cyan-400"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />
      <p className="mt-4 text-sm text-white/40">Loading module...</p>
    </div>
  );
}

export default function DiagnosticPage() {
  const { diagnosticSubTab, setDiagnosticSubTab } = useReportStore();
  const [progressTab, setProgressTab] = useState(false);
  const activeTab = progressTab ? 'progress' : diagnosticSubTab;

  const handleTabChange = (tab: string) => {
    if (tab === 'progress') {
      setProgressTab(true);
    } else {
      setProgressTab(false);
      setDiagnosticSubTab(tab as 'entry' | 'results' | 'symptoms' | 'trends');
    }
  };

  return (
    <motion.div
      variants={tabContentVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={springTransition}
      style={{ willChange: 'transform, opacity' }}
    >
      <Suspense fallback={<TabLoadingFallback />}>
        <div className="mb-6">
          <WeeklyProgressCard />
        </div>
        <div className="mb-6 flex gap-4 overflow-x-auto border-b border-white/[0.05] pb-2">
          {(['entry', 'results', 'symptoms', 'trends', 'progress'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => handleTabChange(tab)}
              className={`whitespace-nowrap border-b-2 pb-2 text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-white/40 hover:text-white/70'
              }`}
            >
              {tab === 'entry' ? 'New Scan' : tab === 'results' ? 'Results' : tab === 'symptoms' ? 'Symptom Checker' : tab === 'trends' ? 'Health Trends' : 'My Progress'}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          {activeTab === 'entry' ? (
            <motion.div key="entry" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ClinicalEntry />
            </motion.div>
          ) : activeTab === 'results' ? (
            <motion.div key="results" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ResultsFlashcards />
            </motion.div>
          ) : activeTab === 'symptoms' ? (
            <motion.div key="symptoms" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <SymptomChecker />
            </motion.div>
          ) : activeTab === 'progress' ? (
            <motion.div key="progress" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ProgressTracker />
            </motion.div>
          ) : (
            <motion.div key="trends" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <HealthTrends />
            </motion.div>
          )}
        </AnimatePresence>
      </Suspense>
    </motion.div>
  );
}
