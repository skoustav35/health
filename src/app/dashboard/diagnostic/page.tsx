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

const DifferentialWorkspace = lazy(() => import('@/components/diagnostic/differential-workspace').then(m => ({ default: m.DifferentialWorkspace })));

const tabs = [
  {
    id: 'entry' as const,
    label: 'New Scan',
    gradient: 'from-cyan-500 to-blue-500',
    glow: 'rgba(34,211,238,0.15)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
      </svg>
    ),
  },
  {
    id: 'results' as const,
    label: 'Results',
    gradient: 'from-violet-500 to-fuchsia-500',
    glow: 'rgba(139,92,246,0.15)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <path d="m9 14 2 2 4-4" />
      </svg>
    ),
  },
  {
    id: 'differential' as const,
    label: 'Differential',
    gradient: 'from-indigo-500 to-purple-500',
    glow: 'rgba(99,102,241,0.15)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 7h-9" />
        <path d="M14 17H5" />
        <circle cx="17" cy="17" r="3" />
        <circle cx="7" cy="7" r="3" />
      </svg>
    ),
  },
  {
    id: 'symptoms' as const,
    label: 'Symptoms',
    gradient: 'from-amber-500 to-orange-500',
    glow: 'rgba(245,158,11,0.15)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 12c-3-2.67-5-5-5-8a5 5 0 0 1 10 0c0 3-2 5.33-5 8z" />
        <path d="M12 21a8 8 0 0 0 8-8c0-3.37-2-6.37-5-8.67" />
        <path d="M12 21a8 8 0 0 1-8-8c0-3.37 2-6.37 5-8.67" />
      </svg>
    ),
  },
  {
    id: 'trends' as const,
    label: 'Trends',
    gradient: 'from-emerald-500 to-teal-500',
    glow: 'rgba(16,185,129,0.15)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
      </svg>
    ),
  },
  {
    id: 'progress' as const,
    label: 'Progress',
    gradient: 'from-rose-500 to-pink-500',
    glow: 'rgba(244,63,94,0.15)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v4" /><path d="m16.2 7.8 2.9-2.9" /><path d="M18 12h4" /><path d="m16.2 16.2 2.9 2.9" /><path d="M12 18v4" /><path d="m4.9 19.1 2.9-2.9" /><path d="M2 12h4" /><path d="m4.9 4.9 2.9 2.9" />
      </svg>
    ),
  },
];

export default function DiagnosticPage() {
  const { diagnosticSubTab, setDiagnosticSubTab } = useReportStore();
  const [progressTab, setProgressTab] = useState(false);
  const activeTab = progressTab ? 'progress' : diagnosticSubTab;

  const handleTabChange = (tab: string) => {
    if (tab === 'progress') {
      setProgressTab(true);
    } else {
      setProgressTab(false);
      setDiagnosticSubTab(tab as 'entry' | 'results' | 'symptoms' | 'trends' | 'differential');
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

        {/* ── Tab Bar ── */}
        <div className="mb-8 flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`group relative flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
                  isActive
                    ? `bg-gradient-to-r ${tab.gradient} text-white shadow-lg`
                    : 'text-white/35 hover:text-white/60 hover:bg-white/[0.03]'
                }`}
                style={isActive ? { boxShadow: `0 0 24px ${tab.glow}` } : undefined}
              >
                {/* Hover glow */}
                {!isActive && (
                  <div
                    className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background: tab.glow }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  {tab.icon}
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── Tab Content ── */}
        <AnimatePresence mode="wait">
          {activeTab === 'entry' ? (
            <motion.div key="entry" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ClinicalEntry />
            </motion.div>
          ) : activeTab === 'results' ? (
            <motion.div key="results" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ResultsFlashcards />
            </motion.div>
          ) : activeTab === 'differential' ? (
            <motion.div key="differential" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <DifferentialWorkspace />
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
