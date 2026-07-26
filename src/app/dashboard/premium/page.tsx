'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import type { PremiumFeature } from '@/types';
import { canAccessFeature, featureAccessMode, getFeatureCreditCost } from '@/lib/subscription';

const HealthScoreDashboard = dynamic(() => import('@/components/premium/health-score-dashboard'), { ssr: false });
const DrugInteractionChecker = dynamic(() => import('@/components/premium/drug-interaction-checker'), { ssr: false });
const RiskStratificationCard = dynamic(() => import('@/components/premium/risk-stratification-card'), { ssr: false });
const HealthTrendsPanel = dynamic(() => import('@/components/premium/health-trends-panel'), { ssr: false });
const TemplateLibrary = dynamic(() => import('@/components/premium/template-library'), { ssr: false });
const AppointmentScheduler = dynamic(() => import('@/components/premium/appointment-scheduler'), { ssr: false });
const AuditTrailPanel = dynamic(() => import('@/components/premium/audit-trail-panel'), { ssr: false });
const BatchAnalysisPanel = dynamic(() => import('@/components/premium/batch-analysis-panel'), { ssr: false });
const ClinicBrandingEditor = dynamic(() => import('@/components/premium/clinic-branding-editor'), { ssr: false });

interface FeatureTab {
  id: PremiumFeature;
  label: string;
  icon: string;
  creditCost: number;
  description: string;
}

const FEATURE_TABS: FeatureTab[] = [
  { id: 'health-score', label: 'Health Score', icon: '🎯', creditCost: 0, description: 'AI-powered overall health assessment' },
  { id: 'drug-checker', label: 'Drug Checker', icon: '💊', creditCost: 2, description: 'Check drug interactions & contraindications' },
  { id: 'health-trends', label: 'Health Trends', icon: '📈', creditCost: 0, description: 'Vital trends & 90-day predictions' },
  { id: 'risk-assessment', label: 'Risk Assessment', icon: '⚠️', creditCost: 0, description: 'Patient risk stratification' },
  { id: 'templates', label: 'Templates', icon: '📋', creditCost: 0, description: 'Clinical workflow templates' },
  { id: 'scheduling', label: 'Scheduling', icon: '📅', creditCost: 0, description: 'Smart follow-up suggestions' },
  { id: 'batch-analysis', label: 'Batch Analysis', icon: '👥', creditCost: 3, description: 'Multi-patient batch AI analysis' },
  { id: 'audit-trail', label: 'Audit Trail', icon: '🔍', creditCost: 0, description: 'AI decision explainability' },
  { id: 'branding', label: 'Branding', icon: '🎨', creditCost: 0, description: 'Customize clinic reports' },
];

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
    </div>
  );
}

function PremiumGate({ feature, children }: { feature: PremiumFeature; children: React.ReactNode }) {
  const { subscriptionTier } = useAuthStore();
  const { credits } = useCreditStore();

  const access = featureAccessMode(subscriptionTier, feature);
  const creditCost = getFeatureCreditCost(feature);

  if (access === false) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-8 backdrop-blur-sm text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
          <span className="text-2xl">🔒</span>
        </div>
        <h4 className="text-lg font-semibold text-white mb-2">Pro Feature</h4>
        <p className="text-sm text-white/50 mb-4">
          Upgrade to Pro or Enterprise to access this feature.
        </p>
        <a
          href="/dashboard/billing"
          className="inline-block px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium text-sm hover:opacity-90 transition-opacity"
        >
          View Plans
        </a>
      </div>
    );
  }

  if (access === 'credits' && creditCost > 0 && credits < creditCost) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-8 backdrop-blur-sm text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
          <span className="text-2xl">💳</span>
        </div>
        <h4 className="text-lg font-semibold text-white mb-2">Insufficient Credits</h4>
        <p className="text-sm text-white/50 mb-4">
          This feature requires {creditCost} credit{creditCost !== 1 ? 's' : ''} per use. Top up to continue.
        </p>
        <a
          href="/dashboard/billing"
          className="inline-block px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium text-sm hover:opacity-90 transition-opacity"
        >
          Top Up Credits
        </a>
      </div>
    );
  }

  return <>{children}</>;
}

function FeatureContent({ feature }: { feature: PremiumFeature }) {
  switch (feature) {
    case 'health-score':
      return <HealthScoreDashboard />;
    case 'drug-checker':
      return <DrugInteractionChecker />;
    case 'health-trends':
      return <HealthTrendsPanel />;
    case 'risk-assessment':
      return (
        <div className="space-y-6">
          <RiskStratificationCard />
          <AuditTrailPanel />
        </div>
      );
    case 'templates':
      return <TemplateLibrary />;
    case 'scheduling':
      return <AppointmentScheduler />;
    case 'batch-analysis':
      return <BatchAnalysisPanel />;
    case 'audit-trail':
      return <AuditTrailPanel />;
    case 'branding':
      return <ClinicBrandingEditor />;
    default:
      return <HealthScoreDashboard />;
  }
}

function PremiumPageContent() {
  const searchParams = useSearchParams();
  const featureParam = searchParams.get('feature') as PremiumFeature | null;
  const [activeTab, setActiveTab] = useState<PremiumFeature>(
    featureParam && FEATURE_TABS.some(t => t.id === featureParam) ? featureParam : 'health-score'
  );
  const { subscriptionTier } = useAuthStore();

  useEffect(() => {
    if (featureParam && FEATURE_TABS.some(t => t.id === featureParam)) {
      setActiveTab(featureParam);
    }
  }, [featureParam]);

  const activeFeature = FEATURE_TABS.find(t => t.id === activeTab)!;
  const isPro = subscriptionTier === 'pro' || subscriptionTier === 'enterprise';

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
            AI Suite
          </h2>
          {isPro && (
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-cyan-300 font-medium border border-cyan-500/20">
              PRO
            </span>
          )}
        </div>
        <p className="text-sm text-white/40">
          Premium clinical intelligence tools powered by AI
        </p>
      </div>

      {/* Sub-tab Navigation */}
      <div className="mb-6 overflow-x-auto pb-2">
        <div className="flex gap-2">
          {FEATURE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const hasAccess = canAccessFeature(subscriptionTier, tab.id);
            const mode = featureAccessMode(subscriptionTier, tab.id);

            return (
              <motion.button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'text-white bg-white/[0.08] border border-cyan-500/30'
                    : hasAccess
                      ? 'text-white/50 hover:text-white/70 bg-white/[0.02] border border-transparent hover:bg-white/[0.04]'
                      : 'text-white/30 bg-white/[0.01] border border-transparent opacity-60'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {mode === 'credits' && tab.creditCost > 0 && !isPro && (
                  <span className="ml-1 px-1.5 py-0.5 rounded text-[9px] bg-amber-500/20 text-amber-300 font-medium">
                    {tab.creditCost}cr
                  </span>
                )}
                {!hasAccess && (
                  <span className="ml-1 text-[9px] text-white/30">🔒</span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Feature Description */}
      <div className="mb-6 flex items-center gap-3">
        <span className="text-2xl">{activeFeature.icon}</span>
        <div>
          <h3 className="text-lg font-semibold text-white">{activeFeature.label}</h3>
          <p className="text-xs text-white/40">{activeFeature.description}</p>
        </div>
      </div>

      {/* Feature Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          <PremiumGate feature={activeTab}>
            <Suspense fallback={<LoadingSpinner />}>
              <FeatureContent feature={activeTab} />
            </Suspense>
          </PremiumGate>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export default function PremiumPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <PremiumPageContent />
    </Suspense>
  );
}
