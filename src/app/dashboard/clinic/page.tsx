'use client';

import { Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReportStore } from '@/store/report-store';
import { tabContentVariants, springTransition } from '@/lib/animations';
import { ClinicSubTab } from '@/types';

const ClinicDashboard = lazy(() => import('@/components/clinic/clinic-dashboard').then(m => ({ default: m.ClinicDashboard })));
const ClinicIntake = lazy(() => import('@/components/clinic/clinic-intake').then(m => ({ default: m.ClinicIntake })));
const ClinicResults = lazy(() => import('@/components/clinic/clinic-results').then(m => ({ default: m.ClinicResults })));
const ClinicArchive = lazy(() => import('@/components/clinic/clinic-archive').then(m => ({ default: m.ClinicArchive })));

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

export default function ClinicPage() {
  const { clinicSubTab, setClinicSubTab } = useReportStore();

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
        <div className="mb-6 flex gap-4 overflow-x-auto border-b border-white/[0.05] pb-2">
          {(['dashboard', 'intake', 'results', 'archive'] as ClinicSubTab[]).map((subTab) => (
            <button
              key={subTab}
              onClick={() => setClinicSubTab(subTab)}
              className={`whitespace-nowrap border-b-2 pb-2 text-sm font-medium capitalize transition-colors ${
                clinicSubTab === subTab
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-white/40 hover:text-white/70'
              }`}
            >
              {subTab}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          {clinicSubTab === 'dashboard' ? (
            <motion.div key="dashboard" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ClinicDashboard />
            </motion.div>
          ) : clinicSubTab === 'intake' ? (
            <motion.div key="intake" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ClinicIntake />
            </motion.div>
          ) : clinicSubTab === 'results' ? (
            <motion.div key="results" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ClinicResults />
            </motion.div>
          ) : (
            <motion.div key="archive" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <ClinicArchive />
            </motion.div>
          )}
        </AnimatePresence>
      </Suspense>
    </motion.div>
  );
}
