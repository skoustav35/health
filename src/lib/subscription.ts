import type { SubscriptionTier, PremiumFeature } from '@/types';

/**
 * Feature access matrix by subscription tier.
 * 'unlimited' = no credit charge, 'credits' = pay per use, false = locked.
 */
const FEATURE_ACCESS: Record<PremiumFeature, Record<SubscriptionTier, 'unlimited' | 'credits' | false>> = {
  'health-score':     { free: 'credits',   pro: 'unlimited', enterprise: 'unlimited' },
  'drug-checker':     { free: 'credits',   pro: 'unlimited', enterprise: 'unlimited' },
  'risk-assessment':  { free: 'credits',   pro: 'unlimited', enterprise: 'unlimited' },
  'health-trends':    { free: 'unlimited', pro: 'unlimited', enterprise: 'unlimited' },
  'templates':        { free: 'unlimited', pro: 'unlimited', enterprise: 'unlimited' },
  'scheduling':       { free: 'unlimited', pro: 'unlimited', enterprise: 'unlimited' },
  'batch-analysis':   { free: 'credits',   pro: 'unlimited', enterprise: 'unlimited' },
  'audit-trail':      { free: 'unlimited', pro: 'unlimited', enterprise: 'unlimited' },
  'branding':         { free: false,        pro: 'unlimited', enterprise: 'unlimited' },
};

/** Credit cost per feature use for free-tier users */
const FEATURE_CREDIT_COST: Partial<Record<PremiumFeature, number>> = {
  'health-score': 1,
  'drug-checker': 2,
  'risk-assessment': 1,
  'batch-analysis': 3,
};

export function isPremiumTier(tier: SubscriptionTier): boolean {
  return tier === 'pro' || tier === 'enterprise';
}

export function canAccessFeature(tier: SubscriptionTier, feature: PremiumFeature): boolean {
  return FEATURE_ACCESS[feature]?.[tier] !== false;
}

export function featureAccessMode(tier: SubscriptionTier, feature: PremiumFeature): 'unlimited' | 'credits' | false {
  return FEATURE_ACCESS[feature]?.[tier] ?? false;
}

export function getFeatureCreditCost(feature: PremiumFeature): number {
  return FEATURE_CREDIT_COST[feature] ?? 0;
}

export function isSubscriptionActive(expiresAt?: string): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt) > new Date();
}

export function getEffectiveTier(storedTier?: SubscriptionTier, expiresAt?: string): SubscriptionTier {
  if (!storedTier || storedTier === 'free') return 'free';
  if (!isSubscriptionActive(expiresAt)) return 'free';
  return storedTier;
}

export { FEATURE_ACCESS, FEATURE_CREDIT_COST };
