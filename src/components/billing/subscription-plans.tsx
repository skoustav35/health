'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { auth } from '@/lib/firebase';
import { BillingProduct } from '@/lib/billing';
import { trackConversion } from '@/components/layout/analytics';
import { buildPilotRequestMailto, isMockBillingPriceId } from '@/lib/growth-utils';
import { formatPrice } from '@/lib/currency';
import { safeRedirect } from '@/lib/url-validation';

type RecurringPlan = {
  id: string;
  name: string;
  description: string;
  priceId: string;
  monthlyPrice: number;
  features: string[];
  featured: boolean;
  badge?: string;
  isMock?: boolean;
};

export const SubscriptionPlans = () => {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<BillingProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/billing/products')
      .then((res) => res.json())
      .then((data: { products?: BillingProduct[] }) => {
        if (!cancelled && data.products) {
          setProducts(data.products);
        }
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) {
          setError('Unable to load subscription plans right now.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const recurringPlans = useMemo<RecurringPlan[]>(() => {
    const apiPlans = products.flatMap((product) => {
      const recurringPrice = product.prices.find((price) =>
        price.type === 'recurring' &&
        price.unit_amount &&
        !isMockBillingPriceId(price.id)
      );
      if (!recurringPrice?.unit_amount) {
        return [];
      }

      return [{
        id: product.id,
        name: product.name,
        description: product.metadata.idealFor || product.description || 'Built for clinics using AI workflows repeatedly each month.',
        priceId: recurringPrice.id,
        monthlyPrice: recurringPrice.unit_amount / 100,
        features: product.description
          ? product.description.split(',').map((item) => item.trim()).filter(Boolean)
          : ['Team access', 'Predictable monthly billing', 'Priority support'],
        featured: product.metadata.featured === 'true',
        badge: product.metadata.badge,
        isMock: false,
      }];
    });

    if (apiPlans.length > 0) return apiPlans;

    // Fallback Mock Plans to activate UI
    return [
      {
        id: 'mock_basic',
        name: 'Basic Clinic',
        description: 'For small practices starting with AI assistance.',
        priceId: 'price_mock_basic',
        monthlyPrice: 2999,
        features: ['100 AI Diagnostics/mo', 'Basic SOAP generation', 'Email support'],
        featured: false,
        isMock: true,
      },
      {
        id: 'mock_pro',
        name: 'Pro Clinic',
        description: 'For busy clinics needing high volume and priority features.',
        priceId: 'price_mock_pro',
        monthlyPrice: 7999,
        features: ['Unlimited AI Diagnostics', 'Advanced Ambient Scribe', 'Priority 24/7 support', 'Custom branding'],
        featured: true,
        badge: 'Most Popular',
        isMock: true,
      },
      {
        id: 'mock_enterprise',
        name: 'Hospital Network',
        description: 'Full custom deployment for hospital networks.',
        priceId: 'price_mock_ent',
        monthlyPrice: 19999,
        features: ['Unlimited everything', 'EHR Integration', 'Dedicated Account Manager'],
        featured: false,
        isMock: true,
      }
    ];
  }, [products]);

  const usingPilotOffers = recurringPlans.length > 0 && recurringPlans.every((plan) => plan.isMock);

  const handleSubscribe = async (plan: RecurringPlan) => {
    setError(null);

    if (plan.isMock) {
      trackConversion('subscription_pilot_requested', { plan_name: plan.name, authenticated: Boolean(user) });
      window.open(buildPilotRequestMailto({ planName: plan.name, source: 'dashboard_billing' }), '_self');
      return;
    }

    if (!user) {
      setError('Sign in first to start a subscription.');
      return;
    }

    setCheckoutId(plan.id);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Not authenticated');
      }

      trackConversion('subscription_cta_clicked', { plan_name: plan.name });
      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ priceId: plan.priceId, mode: 'subscription' }),
      });

      const data = await response.json();
      if (!response.ok || !data.url) {
        throw new Error(data.error || 'Failed to create subscription checkout');
      }

      safeRedirect(data.url);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : 'Subscription checkout failed.');
    } finally {
      setCheckoutId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-6">
      <div className="mb-12 text-center">
        <h2 className="mb-4 text-3xl font-bold tracking-tight text-white md:text-4xl">Clinic Subscriptions</h2>
        <p className="mx-auto max-w-2xl text-white/60">
          Move from ad hoc credits to predictable monthly billing when your clinic is running repeat diagnostic, intake, and SOAP workflows.
        </p>
      </div>

      {usingPilotOffers ? (
        <div className="mx-auto mb-8 max-w-4xl rounded-2xl border border-amber-500/20 bg-amber-500/10 px-5 py-4 text-sm text-amber-200">
          Recurring checkout catalog is not live yet. These cards are pilot offers, so the CTA now routes to a real rollout request instead of a broken mock checkout.
        </div>
      ) : null}

      {error ? (
        <div className="mx-auto mb-8 max-w-3xl rounded-2xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-300">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex h-56 items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-cyan-500" />
        </div>
      ) : recurringPlans.length > 0 ? (
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
          {recurringPlans.map((plan, index) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className={`relative rounded-3xl p-8 ${plan.featured ? 'border-2 border-violet-500/50 bg-[#111827] shadow-[0_0_40px_rgba(139,92,246,0.15)]' : 'border border-white/10 bg-white/[0.03]'}`}
            >
              {plan.featured ? (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white shadow-lg">
                  {plan.badge || 'Popular'}
                </div>
              ) : null}

              <div className="mb-6">
                <h3 className="mb-2 text-xl font-semibold text-white">{plan.name}</h3>
                <p className="min-h-[48px] text-sm text-white/50">{plan.description}</p>
              </div>

              <div className="mb-6 flex items-baseline">
                <span className="text-4xl font-bold text-white">{formatPrice(plan.monthlyPrice)}</span>
                <span className="ml-1 text-white/50">/month</span>
              </div>

              <button
                onClick={() => handleSubscribe(plan)}
                disabled={checkoutId !== null}
                className={`mb-8 w-full rounded-xl border py-3 font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60 ${plan.featured ? 'border-transparent bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white hover:opacity-90' : 'border-white/10 bg-white/10 text-white hover:bg-white/20'}`}
              >
                {plan.isMock
                  ? 'Request Pilot Setup'
                  : checkoutId === plan.id
                    ? 'Preparing checkout...'
                    : 'Start Subscription'}
              </button>

              {plan.isMock ? (
                <p className="mb-6 text-xs leading-relaxed text-white/45">
                  Use credit packs today, or request a pilot rollout for this monthly plan and the team can finish onboarding manually.
                </p>
              ) : null}

              <div className="space-y-4">
                {plan.features.map((feature) => (
                  <div key={feature} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] text-emerald-400">
                      +
                    </div>
                    <span className="text-sm text-white/80">{feature}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
          <h3 className="text-2xl font-bold text-white">Subscription catalog coming next</h3>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/55">
            Your billing stack already supports subscriptions, but no recurring Stripe products are active yet. Until then, use credit packs or contact
            {' '}<a className="text-cyan-300 hover:text-cyan-200" href="mailto:skoustav35@gmail.com">skoustav35@gmail.com</a>{' '}
            for clinic pilots and custom pricing.
          </p>
        </div>
      )}
    </div>
  );
};
