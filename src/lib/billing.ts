export type CreditPackId = 'mini' | 'starter' | 'professional' | 'corporate' | 'enterprise';

export interface CreditPack {
  id: CreditPackId;
  name: string;
  credits: number;
  priceInInr: number;
  priceInUsd: number;
  priceInSubunits: number;
  description: string;
  idealFor: string;
  features: string[];
  theme: string;
  border: string;
  glow: string;
  button: string;
  badge: string | null;
  icon: string;
  isFeatured?: boolean;
}

export interface BillingPrice {
  id: string;
  unit_amount: number | null;
  currency: string;
  type: 'one_time' | 'recurring';
  recurring: {
    interval: string;
    interval_count: number;
  } | null;
  metadata: Record<string, string>;
}

export interface BillingProduct {
  id: string;
  name: string;
  description: string | null;
  metadata: Record<string, string>;
  prices: BillingPrice[];
}

export type UpsellProductId = 'upsell_schedule_30' | 'chat_summary_printout' | 'deep_health_report';

export interface UpsellProduct {
  id: UpsellProductId;
  name: string;
  description: string;
  priceInInr: number;
  priceInUsd: number;
  priceInSubunits: number;
  bonusCredits: number;
  entitlementKey: 'schedule30' | 'chatSummary' | 'deepReport';
}

export const UPSELL_PRODUCTS: Record<UpsellProductId, UpsellProduct> = {
  upsell_schedule_30: {
    id: 'upsell_schedule_30',
    name: '30-Day Personalized Schedule',
    description: 'Day-by-day localized diet, lifestyle, and follow-up plan',
    priceInInr: 99,
    priceInUsd: 1,
    priceInSubunits: 9_900,
    bonusCredits: 5,
    entitlementKey: 'schedule30',
  },
  chat_summary_printout: {
    id: 'chat_summary_printout',
    name: 'Printable Prescription Summary',
    description: 'PDF-ready summary for the active clinical chat',
    priceInInr: 49,
    priceInUsd: 1,
    priceInSubunits: 4_900,
    bonusCredits: 0,
    entitlementKey: 'chatSummary',
  },
  deep_health_report: {
    id: 'deep_health_report',
    name: 'Deep Health Report',
    description: '30-Day Schedule + Lab Interpretation + Drug Interaction Report',
    priceInInr: 149,
    priceInUsd: 2,
    priceInSubunits: 14_900,
    bonusCredits: 10,
    entitlementKey: 'deepReport',
  },
};

export function getUpsellProduct(productId: string | null | undefined): UpsellProduct | null {
  if (!productId) {
    return null;
  }

  return UPSELL_PRODUCTS[productId as UpsellProductId] ?? null;
}

export type SachetProductId = 'sachet_smog_detox' | 'sachet_monsoon_indoor';

export interface SachetProduct {
  id: SachetProductId;
  name: string;
  description: string;
  priceInInr: number;
  priceInSubunits: number;
  entitlementKey: 'smogDetox' | 'monsoonIndoor';
}

export const SACHET_PRODUCTS: Record<SachetProductId, SachetProduct> = {
  sachet_smog_detox: {
    id: 'sachet_smog_detox',
    name: 'Delhi Smog Detox',
    description: '3-day localized diet and breathing-support plan',
    priceInInr: 49,
    priceInSubunits: 4_900,
    entitlementKey: 'smogDetox',
  },
  sachet_monsoon_indoor: {
    id: 'sachet_monsoon_indoor',
    name: 'Monsoon Indoor',
    description: '1-week indoor calorie-burn and respiratory care plan',
    priceInInr: 99,
    priceInSubunits: 9_900,
    entitlementKey: 'monsoonIndoor',
  },
};

export function getSachetProduct(productId: string | null | undefined): SachetProduct | null {
  if (!productId) {
    return null;
  }

  return SACHET_PRODUCTS[productId as SachetProductId] ?? null;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: 'mini',
    name: 'Mini Pack',
    credits: 2,
    priceInInr: 99,
    priceInUsd: 1,
    priceInSubunits: 9_900,
    description: '2 AI analyses or consultations',
    idealFor: 'Trial usage or one urgent case review',
    features: ['2 AI analyses or consultations', 'Case history access', 'Standard processing'],
    theme: 'from-slate-800/40 to-slate-900/40',
    border: 'border-slate-500/20 hover:border-slate-400/40',
    glow: 'bg-slate-500/10',
    button: 'from-slate-600 to-slate-700',
    badge: null,
    icon: 'TRY',
  },
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 10,
    priceInInr: 699,
    priceInUsd: 9,
    priceInSubunits: 69_900,
    description: '10 AI analyses or consultations',
    idealFor: 'Solo doctors validating fit during the first month',
    features: ['10 AI analyses or consultations', 'Image-backed diagnostic runs', 'SOAP export support'],
    theme: 'from-blue-900/30 to-cyan-900/10',
    border: 'border-cyan-500/20 hover:border-cyan-400/40',
    glow: 'bg-cyan-500/10',
    button: 'from-blue-500 to-cyan-600',
    badge: null,
    icon: 'START',
  },
  {
    id: 'professional',
    name: 'Professional Pack',
    credits: 50,
    priceInInr: 2_999,
    priceInUsd: 37,
    priceInSubunits: 299_900,
    description: '50 AI analyses or consultations',
    idealFor: 'Active single-clinic workflows',
    features: ['50 AI analyses or consultations', 'Permanent chat saves', 'Structured clinic intake support', 'Best effective cost per case for solo practice'],
    theme: 'from-violet-900/40 to-fuchsia-900/20',
    border: 'border-violet-500/40 hover:border-violet-400/60',
    glow: 'bg-violet-500/20',
    button: 'from-violet-500 via-purple-500 to-fuchsia-600',
    badge: 'Most Popular',
    icon: 'PRO',
    isFeatured: true,
  },
  {
    id: 'corporate',
    name: 'Corporate Pack',
    credits: 250,
    priceInInr: 11_999,
    priceInUsd: 145,
    priceInSubunits: 1_199_900,
    description: '250 AI analyses or consultations',
    idealFor: 'Growing clinics in a single city',
    features: ['250 AI analyses or consultations', 'Team-ready clinic usage', 'Archive-first workflows', 'Lower per-case cost for multi-doctor teams'],
    theme: 'from-amber-900/30 to-orange-900/10',
    border: 'border-amber-500/20 hover:border-amber-400/40',
    glow: 'bg-amber-500/10',
    button: 'from-amber-500 to-orange-600',
    badge: 'Team Tier',
    icon: 'TEAM',
  },
  {
    id: 'enterprise',
    name: 'Enterprise Pack',
    credits: 1_000,
    priceInInr: 39_999,
    priceInUsd: 482,
    priceInSubunits: 3_999_900,
    description: '1000 AI analyses or consultations',
    idealFor: 'Large clinic groups and network pilots',
    features: ['1000 AI analyses or consultations', 'Best bulk economics', 'Designed for multi-location usage planning', 'Highest monthly throughput capacity'],
    theme: 'from-emerald-900/30 to-teal-900/10',
    border: 'border-emerald-500/20 hover:border-emerald-400/50',
    glow: 'bg-emerald-500/10',
    button: 'from-emerald-500 to-teal-600',
    badge: 'Bulk Value',
    icon: 'MAX',
  },
];

export const CREDIT_PACKS_BY_ID: Record<CreditPackId, CreditPack> = CREDIT_PACKS.reduce(
  (acc, pack) => {
    acc[pack.id] = pack;
    return acc;
  },
  {} as Record<CreditPackId, CreditPack>,
);

export function getCreditPack(packId: string | null | undefined): CreditPack | null {
  if (!packId) {
    return null;
  }

  return CREDIT_PACKS_BY_ID[packId as CreditPackId] ?? null;
}
