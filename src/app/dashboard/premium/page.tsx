'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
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

type CategoryId = 'diagnostic' | 'workflow' | 'governance';
type FilterType = 'all' | 'free' | 'credits' | 'pro';

interface FeatureConfig {
  id: PremiumFeature;
  label: string;
  icon: string;
  creditCost: number;
  description: string;
  category: CategoryId;
  categoryLabel: string;
  colorTheme: {
    badgeBg: string;
    badgeText: string;
    borderHover: string;
    glowShadow: string;
    gradientText: string;
    bgAccent: string;
  };
  tags: string[];
  workflowSteps: { step: number; title: string; desc: string }[];
}

const CATEGORIES: { id: CategoryId; label: string; icon: string; description: string }[] = [
  {
    id: 'diagnostic',
    label: 'Diagnostic Intelligence',
    icon: '🎯',
    description: 'AI health assessment & predictive patient analytics',
  },
  {
    id: 'workflow',
    label: 'Clinical Workflows & Safety',
    icon: '💊',
    description: 'Pharmacology checks, batch screening & scheduling',
  },
  {
    id: 'governance',
    label: 'Governance & Customisation',
    icon: '🛡️',
    description: 'Clinical templates, audit explainability & white-label branding',
  },
];

const FEATURE_CONFIGS: FeatureConfig[] = [
  {
    id: 'health-score',
    label: 'Health Score',
    icon: '🎯',
    creditCost: 0,
    description: 'AI-powered overall biometric health evaluation & risk factors',
    category: 'diagnostic',
    categoryLabel: 'Diagnostic Intelligence',
    colorTheme: {
      badgeBg: 'bg-emerald-500/15 border-emerald-500/30',
      badgeText: 'text-emerald-300',
      borderHover: 'hover:border-emerald-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(16,185,129,0.2)]',
      gradientText: 'from-emerald-400 to-cyan-400',
      bgAccent: 'bg-emerald-500/10',
    },
    tags: ['Biometric Score', 'Risk Factors', 'Real-time Vit. Track'],
    workflowSteps: [
      { step: 1, title: 'Connect Vitals or Scan Report', desc: 'Input patient vitals or select a recent diagnostic lab report from case history.' },
      { step: 2, title: 'AI Neural Scoring', desc: 'Our clinical AI evaluates 9 core biometric markers against clinical standard thresholds.' },
      { step: 3, title: 'Review & SOAP Export', desc: 'Inspect recommendations and export findings directly into consultation notes.' },
    ],
  },
  {
    id: 'risk-assessment',
    label: 'Risk Assessment',
    icon: '⚠️',
    creditCost: 0,
    description: '30/90-day patient risk stratification & urgency triage',
    category: 'diagnostic',
    categoryLabel: 'Diagnostic Intelligence',
    colorTheme: {
      badgeBg: 'bg-rose-500/15 border-rose-500/30',
      badgeText: 'text-rose-300',
      borderHover: 'hover:border-rose-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(244,63,94,0.2)]',
      gradientText: 'from-rose-400 to-amber-400',
      bgAccent: 'bg-rose-500/10',
    },
    tags: ['Risk Stratification', 'Urgency Triage', 'Clinical Alert'],
    workflowSteps: [
      { step: 1, title: 'Select Patient Case', desc: 'Choose a patient case or upload recent blood & biomarker panels.' },
      { step: 2, title: 'Deterioration Modeling', desc: 'Neural engine calculates 30-day and 90-day deterioration probability scores.' },
      { step: 3, title: 'Automate Recall Alerts', desc: 'Schedule automated review intervals and alert flags for high-risk patients.' },
    ],
  },
  {
    id: 'health-trends',
    label: 'Health Trends',
    icon: '📈',
    creditCost: 0,
    description: 'Longitudinal vital trends & 90-day trajectory predictions',
    category: 'diagnostic',
    categoryLabel: 'Diagnostic Intelligence',
    colorTheme: {
      badgeBg: 'bg-cyan-500/15 border-cyan-500/30',
      badgeText: 'text-cyan-300',
      borderHover: 'hover:border-cyan-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(6,182,212,0.2)]',
      gradientText: 'from-cyan-400 to-blue-400',
      bgAccent: 'bg-cyan-500/10',
    },
    tags: ['Longitudinal Track', 'Spline Predictions', 'Vital Trajectory'],
    workflowSteps: [
      { step: 1, title: 'Multi-Report Correlation', desc: 'Connect multiple historical diagnostic scans for a single patient.' },
      { step: 2, title: 'Predictive Spline Analysis', desc: 'AI spline models project longitudinal vital trajectories over the next quarter.' },
      { step: 3, title: 'Detect Subtle Shifts', desc: 'Identify early chronic shifts before clinical symptom presentation.' },
    ],
  },
  {
    id: 'drug-checker',
    label: 'Drug Checker',
    icon: '💊',
    creditCost: 2,
    description: 'Verify multi-drug interactions, contraindications & dosing',
    category: 'workflow',
    categoryLabel: 'Clinical Workflows & Safety',
    colorTheme: {
      badgeBg: 'bg-amber-500/15 border-amber-500/30',
      badgeText: 'text-amber-300',
      borderHover: 'hover:border-amber-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(245,158,11,0.2)]',
      gradientText: 'from-amber-400 to-orange-400',
      bgAccent: 'bg-amber-500/10',
    },
    tags: ['FDA / EMEA Index', 'Pharmacology AI', 'Dosage Guard'],
    workflowSteps: [
      { step: 1, title: 'Enter Medications', desc: 'Input existing patient prescriptions and any proposed new drug treatments.' },
      { step: 2, title: 'Cross-Reference Index', desc: 'AI cross-references pharmacological databases for metabolic contraindications.' },
      { step: 3, title: 'Severity-Graded Action', desc: 'Receive severity-graded safety alerts with alternative dosage recommendations.' },
    ],
  },
  {
    id: 'batch-analysis',
    label: 'Batch Analysis',
    icon: '👥',
    creditCost: 3,
    description: 'High-throughput multi-patient AI diagnostic screening',
    category: 'workflow',
    categoryLabel: 'Clinical Workflows & Safety',
    colorTheme: {
      badgeBg: 'bg-violet-500/15 border-violet-500/30',
      badgeText: 'text-violet-300',
      borderHover: 'hover:border-violet-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(139,92,246,0.2)]',
      gradientText: 'from-violet-400 to-purple-400',
      bgAccent: 'bg-violet-500/10',
    },
    tags: ['Parallel Processing', 'Population Health', 'Triage Export'],
    workflowSteps: [
      { step: 1, title: 'Bulk File Upload', desc: 'Upload up to 50 patient diagnostic or lab reports simultaneously.' },
      { step: 2, title: 'Parallel AI Worker Pipeline', desc: 'Parallel worker pipeline analyzes all files and flags priority abnormalities.' },
      { step: 3, title: 'Download Triage Report', desc: 'Export triaged cohort summary to CSV or clinical management systems.' },
    ],
  },
  {
    id: 'scheduling',
    label: 'Smart Scheduling',
    icon: '📅',
    creditCost: 0,
    description: 'AI-driven follow-up suggestions & recall optimization',
    category: 'workflow',
    categoryLabel: 'Clinical Workflows & Safety',
    colorTheme: {
      badgeBg: 'bg-teal-500/15 border-teal-500/30',
      badgeText: 'text-teal-300',
      borderHover: 'hover:border-teal-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(20,184,166,0.2)]',
      gradientText: 'from-teal-400 to-emerald-400',
      bgAccent: 'bg-teal-500/10',
    },
    tags: ['Recall Engine', 'Follow-up Cadence', 'No-show Guard'],
    workflowSteps: [
      { step: 1, title: 'Scan Clinical Finding', desc: 'Review AI-recommended follow-up intervals based on severity scores.' },
      { step: 2, title: 'Generate Calendar Sync', desc: 'Automatically generate patient recall reminders and calendar invitations.' },
      { step: 3, title: 'Optimize Throughput', desc: 'Prevent missed critical re-checks while optimizing daily clinic capacity.' },
    ],
  },
  {
    id: 'templates',
    label: 'Templates',
    icon: '📋',
    creditCost: 0,
    description: 'Structured clinical workflow templates & specialty macros',
    category: 'governance',
    categoryLabel: 'Governance & Customisation',
    colorTheme: {
      badgeBg: 'bg-indigo-500/15 border-indigo-500/30',
      badgeText: 'text-indigo-300',
      borderHover: 'hover:border-indigo-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(99,102,241,0.2)]',
      gradientText: 'from-indigo-400 to-violet-400',
      bgAccent: 'bg-indigo-500/10',
    },
    tags: ['Specialty SOAP', 'Macro Automation', 'EHR Standard'],
    workflowSteps: [
      { step: 1, title: 'Select Specialty Template', desc: 'Choose from cardiology, general practice, neurology, or radiology templates.' },
      { step: 2, title: 'Customise Placeholders', desc: 'Define your clinic-specific shorthand macros and formatting rules.' },
      { step: 3, title: 'Apply to Consultations', desc: 'All AI Clinical Chat notes automatically format to your structured standard.' },
    ],
  },
  {
    id: 'audit-trail',
    label: 'Audit Trail',
    icon: '🔍',
    creditCost: 0,
    description: 'Full AI decision explainability, citations & compliance logs',
    category: 'governance',
    categoryLabel: 'Governance & Customisation',
    colorTheme: {
      badgeBg: 'bg-blue-500/15 border-blue-500/30',
      badgeText: 'text-blue-300',
      borderHover: 'hover:border-blue-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(59,130,246,0.2)]',
      gradientText: 'from-blue-400 to-cyan-400',
      bgAccent: 'bg-blue-500/10',
    },
    tags: ['Explainable AI', 'Source Citation', 'HIPAA / GDPR Ready'],
    workflowSteps: [
      { step: 1, title: 'Select AI Recommendation', desc: 'Click any AI diagnostic conclusion or risk stratification output.' },
      { step: 2, title: 'Inspect Literature Evidence', desc: 'View underlying medical literature citations and reasoning confidence.' },
      { step: 3, title: 'Export Audit Verification', desc: 'Download cryptographically signed verification logs for medical compliance.' },
    ],
  },
  {
    id: 'branding',
    label: 'Branding',
    icon: '🎨',
    creditCost: 0,
    description: 'White-label clinic logo, colors & physician report headers',
    category: 'governance',
    categoryLabel: 'Governance & Customisation',
    colorTheme: {
      badgeBg: 'bg-pink-500/15 border-pink-500/30',
      badgeText: 'text-pink-300',
      borderHover: 'hover:border-pink-500/40',
      glowShadow: 'shadow-[0_0_20px_rgba(236,72,153,0.2)]',
      gradientText: 'from-pink-400 to-rose-400',
      bgAccent: 'bg-pink-500/10',
    },
    tags: ['White-Label PDF', 'Logo Injection', 'Custom Theme'],
    workflowSteps: [
      { step: 1, title: 'Upload Practice Logo', desc: 'Upload your high-resolution hospital or private clinic insignia.' },
      { step: 2, title: 'Configure Palette & Header', desc: 'Customize primary theme colors and official physician signature blocks.' },
      { step: 3, title: 'Instant PDF Integration', desc: 'All generated diagnostic and patient PDF reports reflect your custom brand.' },
    ],
  },
];

function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 border-2 border-cyan-500/20 rounded-full" />
        <div className="absolute inset-0 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
      </div>
      <p className="text-xs uppercase tracking-widest text-white/50 font-semibold">
        Loading AI Suite Module...
      </p>
    </div>
  );
}

function PremiumGate({ feature, children }: { feature: PremiumFeature; children: React.ReactNode }) {
  const { subscriptionTier } = useAuthStore();
  const { credits } = useCreditStore();

  const access = featureAccessMode(subscriptionTier, feature);
  const creditCost = getFeatureCreditCost(feature);
  const config = FEATURE_CONFIGS.find((c) => c.id === feature)!;

  if (access === false) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative overflow-hidden rounded-3xl border border-white/[0.12] bg-gradient-to-b from-white/[0.06] via-white/[0.03] to-white/[0.01] p-10 text-center backdrop-blur-3xl shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
      >
        <div className="absolute -top-32 -right-32 w-64 h-64 rounded-full bg-violet-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-64 h-64 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-md mx-auto">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-cyan-500/20 via-violet-500/20 to-pink-500/20 border border-white/20 flex items-center justify-center shadow-lg">
            <span className="text-4xl">🔒</span>
          </div>
          <span className="inline-block px-3 py-1 mb-3 rounded-full text-[10px] font-bold uppercase tracking-widest bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-cyan-400/30 text-cyan-300">
            PRO SUBSCRIPTION REQUIRED
          </span>
          <h4 className="text-2xl font-black text-white tracking-tight mb-2">
            Unlock {config.label}
          </h4>
          <p className="text-sm text-white/60 mb-8 leading-relaxed">
            {config.description}. Upgrade your practice to Pro or Enterprise to access full white-label branding, automated workflows, and unlimited clinical intelligence.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="/dashboard/billing"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-violet-600 to-indigo-600 text-white font-extrabold text-sm shadow-[0_0_24px_rgba(34,211,238,0.35)] hover:shadow-[0_0_36px_rgba(34,211,238,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              Upgrade to PRO
            </a>
            <a
              href="/pricing"
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl border border-white/10 bg-white/5 text-white/80 font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              Compare Plans
            </a>
          </div>
        </div>
      </motion.div>
    );
  }

  if (access === 'credits' && creditCost > 0 && credits < creditCost) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 via-amber-500/5 to-transparent p-10 text-center backdrop-blur-3xl shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
      >
        <div className="absolute -top-32 -right-32 w-64 h-64 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-md mx-auto">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shadow-lg">
            <span className="text-4xl">💳</span>
          </div>
          <span className="inline-block px-3 py-1 mb-3 rounded-full text-[10px] font-bold uppercase tracking-widest bg-amber-500/20 border border-amber-400/30 text-amber-300">
            INSUFFICIENT CREDITS
          </span>
          <h4 className="text-2xl font-black text-white tracking-tight mb-2">
            Requires {creditCost} Credit{creditCost !== 1 ? 's' : ''} per Run
          </h4>
          <p className="text-sm text-white/60 mb-4 leading-relaxed">
            You currently have <strong className="text-white font-bold">{credits} credit{credits !== 1 ? 's' : ''}</strong> available. Top up your balance to run high-throughput scans with {config.label}.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
            <a
              href="/dashboard/billing"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-extrabold text-sm shadow-[0_0_24px_rgba(245,158,11,0.35)] hover:shadow-[0_0_36px_rgba(245,158,11,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              Top Up Credits
            </a>
            <a
              href="/dashboard/billing"
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl border border-white/10 bg-white/5 text-white/80 font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              View Credit Packages
            </a>
          </div>
        </div>
      </motion.div>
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
  const router = useRouter();
  const featureParam = searchParams.get('feature') as PremiumFeature | null;
  const [activeTab, setActiveTab] = useState<PremiumFeature>(
    featureParam && FEATURE_CONFIGS.some(t => t.id === featureParam) ? featureParam : 'health-score'
  );
  const { subscriptionTier } = useAuthStore();
  const { credits } = useCreditStore();

  // Search and Filter State in Sidepane
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [isSidepaneCollapsed, setIsSidepaneCollapsed] = useState(false);
  const [showWorkflowGuide, setShowWorkflowGuide] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    if (featureParam && FEATURE_CONFIGS.some(t => t.id === featureParam) && featureParam !== activeTab) {
      const timer = setTimeout(() => {
        setActiveTab(featureParam);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [featureParam, activeTab]);

  const activeConfig = useMemo(
    () => FEATURE_CONFIGS.find((c) => c.id === activeTab) || FEATURE_CONFIGS[0],
    [activeTab]
  );
  const isPro = subscriptionTier === 'pro' || subscriptionTier === 'enterprise';

  // Filtered configs for search and filter chips
  const filteredConfigs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return FEATURE_CONFIGS.filter((cfg) => {
      // Apply search filter
      const matchesSearch =
        !query ||
        cfg.label.toLowerCase().includes(query) ||
        cfg.description.toLowerCase().includes(query) ||
        cfg.tags.some((tag) => tag.toLowerCase().includes(query));

      if (!matchesSearch) return false;

      // Apply filter chip
      const mode = featureAccessMode(subscriptionTier, cfg.id);
      if (filterType === 'free') {
        return cfg.creditCost === 0 && mode !== false;
      }
      if (filterType === 'credits') {
        return cfg.creditCost > 0;
      }
      if (filterType === 'pro') {
        return mode === false;
      }
      return true;
    });
  }, [searchQuery, filterType, subscriptionTier]);

  const handleSelectFeature = (featureId: PremiumFeature) => {
    setActiveTab(featureId);
    setShowWorkflowGuide(false);
    setMobileDrawerOpen(false);
    router.replace(`/dashboard/premium?feature=${featureId}`, { scroll: false });
  };

  const handleShareTool = () => {
    const url = `${window.location.origin}/dashboard/premium?feature=${activeTab}`;
    navigator.clipboard.writeText(url);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2400);
  };

  return (
    <div className="relative w-full">
      {/* ============================================
          TOP AI SUITE HERO HEADER
          ============================================ */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between rounded-3xl border border-white/[0.09] bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-slate-950/90 p-5 sm:p-6 backdrop-blur-3xl shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/25 via-violet-500/25 to-pink-500/25 border border-white/15 shadow-[0_0_28px_rgba(34,211,238,0.2)]">
            <span className="text-2xl sm:text-3xl">✦</span>
            <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-4 ring-slate-950 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                AI Suite <span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">PRO</span>
              </h1>
              <span className="prismatic-badge inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-cyan-200">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                Glasswing v2.4 Active
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                isPro
                  ? 'bg-gradient-to-r from-cyan-500/30 to-violet-500/30 border border-cyan-400/30 text-cyan-300'
                  : 'bg-white/10 border border-white/15 text-white/70'
              }`}>
                {subscriptionTier.toUpperCase()} TIER
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-white/60">
              Select an AI intelligence module from the sidepane to run predictive analytics & clinical triage.
            </p>
          </div>
        </div>

        {/* Right Status Capsule & Mobile Drawer Button */}
        <div className="flex items-center gap-3">
          {/* Credit balance card */}
          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 backdrop-blur-xl">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/40 font-bold">Balance</p>
              <p className="text-xs sm:text-sm font-black text-white">
                {credits} <span className="text-cyan-400 font-bold">Credits</span>
              </p>
            </div>
            <a
              href="/dashboard/billing"
              className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 px-3 py-1.5 text-xs font-bold text-white transition-colors"
            >
              + Top Up
            </a>
          </div>

          {/* Toggle Sidepane Drawer Button on Mobile / Tablet */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="lg:hidden flex items-center gap-2 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs font-bold text-cyan-300 shadow-sm transition-all hover:bg-cyan-500/20"
          >
            <span>🗂️</span>
            <span>Tools ({FEATURE_CONFIGS.length})</span>
          </button>
        </div>
      </div>

      {/* ============================================
          MAIN 2-COLUMN SIDEPANE ARCHITECTURE
          ============================================ */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* ============================================
            LEFT COLUMN: THE AI SUITE SIDEPANE (DESKTOP)
            ============================================ */}
        <aside
          aria-label="AI Suite Tools Navigation"
          className={`hidden lg:flex flex-col shrink-0 transition-all duration-300 ${
            isSidepaneCollapsed ? 'w-20' : 'w-80 xl:w-88'
          }`}
        >
          <div className="sidepane-glass-dock relative rounded-3xl p-4 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto scrollbar-thin">
            {/* Top Sidepane Search & Expand/Collapse Bar */}
            <div className="flex items-center justify-between gap-2 mb-4">
              {!isSidepaneCollapsed && (
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 9 AI tools..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 pl-9 text-xs font-medium text-white placeholder-white/40 outline-none focus:border-cyan-400 focus:bg-white/[0.07] transition-all"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 text-xs pointer-events-none">
                    🔍
                  </span>
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-xs"
                    >
                      ×
                    </button>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => setIsSidepaneCollapsed(!isSidepaneCollapsed)}
                title={isSidepaneCollapsed ? 'Expand Sidepane' : 'Collapse Sidepane'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/60 hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <span className="text-sm">{isSidepaneCollapsed ? '❯' : '❮'}</span>
              </button>
            </div>

            {/* Filter Chips in Sidepane (only when expanded) */}
            {!isSidepaneCollapsed && (
              <div className="flex items-center gap-1.5 mb-5 overflow-x-auto pb-1 scrollbar-none">
                {(['all', 'free', 'credits', 'pro'] as FilterType[]).map((ft) => (
                  <button
                    key={ft}
                    onClick={() => setFilterType(ft)}
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                      filterType === ft
                        ? 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-200'
                        : 'bg-white/[0.03] border border-white/5 text-white/50 hover:text-white/80'
                    }`}
                  >
                    {ft === 'all' && 'All (9)'}
                    {ft === 'free' && 'Free • 0cr'}
                    {ft === 'credits' && 'Credit Usage'}
                    {ft === 'pro' && 'Pro Tier'}
                  </button>
                ))}
              </div>
            )}

            {/* Sidepane Categorized Tool List */}
            <div className="space-y-6">
              {CATEGORIES.map((cat) => {
                const toolsInCat = filteredConfigs.filter((cfg) => cfg.category === cat.id);
                if (toolsInCat.length === 0) return null;

                return (
                  <div key={cat.id} className="space-y-2">
                    {!isSidepaneCollapsed && (
                      <div className="flex items-center gap-2 px-2 pb-1 border-b border-white/[0.06]">
                        <span className="text-xs">{cat.icon}</span>
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-white/50">
                          {cat.label}
                        </h3>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {toolsInCat.map((tool) => {
                        const isSelected = activeTab === tool.id;
                        const hasAccess = canAccessFeature(subscriptionTier, tool.id);
                        const mode = featureAccessMode(subscriptionTier, tool.id);

                        return (
                          <motion.button
                            key={tool.id}
                            type="button"
                            onClick={() => handleSelectFeature(tool.id)}
                            aria-selected={isSelected}
                            title={isSidepaneCollapsed ? `${tool.label} (${tool.creditCost}cr)` : undefined}
                            className={`sidepane-item-glass relative w-full ${
                              isSelected
                                ? 'sidepane-item-active text-white'
                                : 'text-white/70 hover:text-white'
                            } ${!hasAccess ? 'opacity-60' : ''}`}
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            {/* Left active border indicator */}
                            {isSelected && (
                              <motion.div
                                layoutId="sideTabActiveBar"
                                className="absolute left-0 top-2 bottom-2 w-1.5 rounded-r-full bg-gradient-to-b from-cyan-400 to-violet-500 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
                                transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                              />
                            )}

                            {/* Icon badge */}
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all ${
                                isSelected ? tool.colorTheme.badgeBg : 'border-white/10 bg-white/5'
                              }`}
                            >
                              <span className="text-lg">{tool.icon}</span>
                            </div>

                            {/* Text label & description (only if expanded) */}
                            {!isSidepaneCollapsed && (
                              <div className="flex-1 min-w-0 text-left">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-bold truncate tracking-tight">
                                    {tool.label}
                                  </span>
                                  {/* Cost or PRO badge */}
                                  {!hasAccess ? (
                                    <span className="shrink-0 rounded bg-amber-500/20 border border-amber-400/30 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                      🔒 PRO
                                    </span>
                                  ) : mode === 'credits' && tool.creditCost > 0 && !isPro ? (
                                    <span className="shrink-0 rounded bg-cyan-500/20 border border-cyan-400/30 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200">
                                      {tool.creditCost}cr
                                    </span>
                                  ) : (
                                    <span className="shrink-0 rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                      FREE
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-white/50 truncate mt-0.5">
                                  {tool.description}
                                </p>
                              </div>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Empty filter message */}
            {filteredConfigs.length === 0 && (
              <div className="py-10 text-center">
                <p className="text-xs text-white/40">No tools match your search</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setFilterType('all');
                  }}
                  className="mt-2 text-xs font-semibold text-cyan-400 hover:underline"
                >
                  Clear filter
                </button>
              </div>
            )}

            {/* Bottom Tip Card in Sidepane (only if expanded) */}
            {!isSidepaneCollapsed && (
              <div className="mt-8 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 backdrop-blur-md">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-cyan-400 text-xs font-bold uppercase tracking-wider">
                    ✦ PRO CLINICAL TIP
                  </span>
                </div>
                <p className="text-xs text-white/60 leading-relaxed">
                  Run <strong>Drug Checker</strong> before generating prescriptions to catch adverse metabolic contraindications early.
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* ============================================
            MOBILE / TABLET SIDEPANE DRAWER
            ============================================ */}
        <AnimatePresence>
          {mobileDrawerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex bg-black/80 backdrop-blur-md lg:hidden"
            >
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="sidepane-glass-dock w-80 max-w-[85vw] h-full overflow-y-auto p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">✦</span>
                      <h2 className="text-lg font-black text-white">AI Suite Tools</h2>
                    </div>
                    <button
                      onClick={() => setMobileDrawerOpen(false)}
                      className="h-8 w-8 rounded-xl bg-white/10 flex items-center justify-center text-white"
                    >
                      ×
                    </button>
                  </div>

                  <div className="mb-4">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search AI tools..."
                      className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-white placeholder-white/40 outline-none"
                    />
                  </div>

                  <div className="space-y-6">
                    {CATEGORIES.map((cat) => {
                      const toolsInCat = filteredConfigs.filter((cfg) => cfg.category === cat.id);
                      if (toolsInCat.length === 0) return null;

                      return (
                        <div key={cat.id} className="space-y-2">
                          <h3 className="text-[10px] font-black uppercase tracking-widest text-white/50 px-2">
                            {cat.label}
                          </h3>
                          <div className="space-y-1.5">
                            {toolsInCat.map((tool) => {
                              const isSelected = activeTab === tool.id;
                              return (
                                <button
                                  key={tool.id}
                                  onClick={() => handleSelectFeature(tool.id)}
                                  className={`sidepane-item-glass w-full ${
                                    isSelected ? 'sidepane-item-active text-white' : 'text-white/70'
                                  }`}
                                >
                                  <span className="text-xl">{tool.icon}</span>
                                  <div className="flex-1 text-left min-w-0">
                                    <p className="text-sm font-bold truncate">{tool.label}</p>
                                    <p className="text-[11px] text-white/50 truncate">{tool.description}</p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-white/10">
                  <button
                    onClick={() => setMobileDrawerOpen(false)}
                    className="w-full rounded-2xl bg-white/10 py-3 text-xs font-bold text-white hover:bg-white/20"
                  >
                    Close Drawer
                  </button>
                </div>
              </motion.div>
              <div className="flex-1" onClick={() => setMobileDrawerOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ============================================
            RIGHT COLUMN: ACTIVE TOOL WORKSPACE PANE
            ============================================ */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Active Tool Feature Hero Header */}
          <motion.div
            key={activeConfig.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-white/[0.09] bg-gradient-to-br from-white/[0.04] via-white/[0.02] to-transparent p-5 sm:p-6 backdrop-blur-2xl shadow-[0_16px_48px_rgba(0,0,0,0.35)]"
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-start gap-4">
                <motion.div
                  className={`flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl border bg-white/[0.05] shadow-lg ${activeConfig.colorTheme.badgeBg} ${activeConfig.colorTheme.glowShadow}`}
                  whileHover={{ scale: 1.05, rotate: 4 }}
                >
                  <span className="text-2xl sm:text-3xl">{activeConfig.icon}</span>
                </motion.div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/40">
                      {activeConfig.categoryLabel}
                    </span>
                    <span className="h-1 w-1 rounded-full bg-white/30" />
                    <span className="rounded bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80">
                      {activeConfig.creditCost === 0 ? 'Free Tool' : `${activeConfig.creditCost} Credits / Run`}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    {activeConfig.label}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/60 max-w-2xl">
                    {activeConfig.description}
                  </p>
                </div>
              </div>

              {/* Action Toolbar on Active Tool */}
              <div className="flex items-center gap-2 self-start md:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => setShowWorkflowGuide(!showWorkflowGuide)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                    showWorkflowGuide
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200 shadow-[0_0_15px_rgba(34,211,238,0.2)]'
                      : 'border-white/10 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span>📖</span>
                  <span>How to Use</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareTool}
                  title="Copy direct link to this tool"
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-bold text-white/80 transition-all hover:bg-white/10 hover:text-white"
                >
                  <span>{copyFeedback ? '✓' : '🔗'}</span>
                  <span>{copyFeedback ? 'Copied' : 'Share'}</span>
                </button>
              </div>
            </div>

            {/* Tag Badges */}
            <div className="mt-4 pt-4 border-t border-white/[0.07] flex items-center gap-2 flex-wrap">
              {activeConfig.tags.map((tag, i) => (
                <span
                  key={i}
                  className="rounded-lg bg-white/[0.03] border border-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/70"
                >
                  #{tag}
                </span>
              ))}
            </div>

            {/* Expandable "How to Use" Clinical Workflow Guide */}
            <AnimatePresence>
              {showWorkflowGuide && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-cyan-500/10 via-violet-500/10 to-indigo-500/10 p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold uppercase tracking-widest text-cyan-300">
                        📖 Clinical Workflow Guide • {activeConfig.label}
                      </h4>
                      <button
                        onClick={() => setShowWorkflowGuide(false)}
                        className="text-white/40 hover:text-white text-xs"
                      >
                        × Close
                      </button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {activeConfig.workflowSteps.map((step) => (
                        <div
                          key={step.step}
                          className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-md"
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-400/20 text-cyan-300 text-[10px] font-bold">
                              {step.step}
                            </span>
                            <h5 className="text-xs font-bold text-white">{step.title}</h5>
                          </div>
                          <p className="text-[11px] text-white/70 leading-relaxed">
                            {step.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Active Tool Content with Premium Gate */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <PremiumGate feature={activeTab}>
                <Suspense fallback={<LoadingSpinner />}>
                  <FeatureContent feature={activeTab} />
                </Suspense>
              </PremiumGate>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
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
