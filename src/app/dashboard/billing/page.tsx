'use client';

import { Suspense, lazy, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { tabContentVariants, springTransition } from '@/lib/animations';
import { TopUpHub } from '@/components/billing/topup-hub';
import { TeamCreditPool } from '@/components/billing/team-credit-pool';

const CreditHistory = lazy(() => import('@/components/billing/credit-history').then(m => ({ default: m.CreditHistory })));
const SubscriptionPlans = lazy(() => import('@/components/billing/subscription-plans').then(m => ({ default: m.SubscriptionPlans })));
const ReferralSystem = lazy(() => import('@/components/billing/referral-system').then(m => ({ default: m.ReferralSystem })));
const SachetPricing = lazy(() => import('@/components/billing/SachetPricing').then(m => ({ default: m.SachetPricing })));
const StreakRewardTracker = lazy(() => import('@/components/billing/streak-reward-tracker').then(m => ({ default: m.StreakRewardTracker })));
const ReferralDashboard = lazy(() => import('@/components/billing/referral-dashboard').then(m => ({ default: m.ReferralDashboard })));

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

export default function BillingPage() {
  const [billingSubTab, setBillingSubTab] = useState<'topup' | 'plans' | 'streaks' | 'referral' | 'history'>('topup');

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
          {(['topup', 'plans', 'streaks', 'referral', 'history'] as const).map((subTab) => (
            <button
              key={subTab}
              onClick={() => setBillingSubTab(subTab)}
              className={`whitespace-nowrap border-b-2 pb-2 text-sm font-medium capitalize transition-colors ${billingSubTab === subTab
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-white/40 hover:text-white/70'
                }`}
            >
              {subTab === 'topup' ? 'Top-Up Credits' : subTab === 'plans' ? 'Plans & Sachets' : subTab === 'streaks' ? 'Daily Streaks' : subTab === 'referral' ? 'Refer & Earn' : 'History'}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          {billingSubTab === 'topup' ? (
            <motion.div key="topup" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <div className="space-y-6">
                <TopUpHub />
                <TeamCreditPool />
              </div>
            </motion.div>
          ) : billingSubTab === 'plans' ? (
            <motion.div key="plans" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <div className="space-y-6">
                <SubscriptionPlans />
                <SachetPricing />
              </div>
            </motion.div>
          ) : billingSubTab === 'streaks' ? (
            <motion.div key="streaks" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <StreakRewardTracker />
            </motion.div>
          ) : billingSubTab === 'referral' ? (
            <motion.div key="referral" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <div className="space-y-6">
                <ReferralDashboard />
                <ReferralSystem />
              </div>
            </motion.div>
          ) : (
            <motion.div key="history" variants={tabContentVariants} initial="initial" animate="animate" exit="exit" transition={springTransition}>
              <CreditHistory />
            </motion.div>
          )}
        </AnimatePresence>
      </Suspense>
    </motion.div>
  );
}
