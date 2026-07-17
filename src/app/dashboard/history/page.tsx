'use client';

import { Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReportStore } from '@/store/report-store';
import { tabContentVariants, springTransition } from '@/lib/animations';
import { ReportList } from '@/components/history/report-list';
import { ReportDetail } from '@/components/history/report-detail';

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

export default function HistoryPage() {
  const { selectedHistoricalReport } = useReportStore();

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
        <AnimatePresence mode="wait">
          {selectedHistoricalReport ? (
            <motion.div
              key="detail"
              variants={tabContentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={springTransition}
            >
              <ReportDetail />
            </motion.div>
          ) : (
            <motion.div
              key="list"
              variants={tabContentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={springTransition}
            >
              <ReportList />
            </motion.div>
          )}
        </AnimatePresence>
      </Suspense>
    </motion.div>
  );
}
