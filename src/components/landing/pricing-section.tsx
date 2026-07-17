'use client';

import { useEffect, useMemo, useSyncExternalStore, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { auth } from '@/lib/firebase';
import { BillingProduct, CREDIT_PACKS } from '@/lib/billing';
import { trackConversion } from '@/components/layout/analytics';
import { isMockBillingPriceId } from '@/lib/growth-utils';
import { formatPriceRaw, formatPricePerCredit as formatPricePerCreditBase, getCurrency, type Currency } from '@/lib/currency';
import { safeRedirect } from '@/lib/url-validation';

const noopSubscribe = () => () => {};
const getServerCurrency = () => 'INR' as Currency;

type DisplayPack = {
  name: string;
  priceLabel: string;
  priceValue: number;
  credits: number;
  features: string[];
  idealFor: string;
  gradient: string;
  border: string;
  glow: string;
  icon: string;
  featured: boolean;
  badge?: string | null;
  priceId?: string;
  packId?: string;
  checkoutMode: 'payment' | 'subscription';
  isPilotOffer?: boolean;
};

export function PricingSection() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [products, setProducts] = useState<BillingProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [billingMode, setBillingMode] = useState<'payment' | 'subscription'>('payment');

  const mountedCurrency = useSyncExternalStore(
    noopSubscribe,
    () => getCurrency(),
    getServerCurrency,
  );

  const fmtPerCredit = (priceInInr: number, credits: number) => formatPricePerCreditBase(priceInInr, credits, mountedCurrency);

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

  const dynamicPacks = useMemo<DisplayPack[]>(() => {
    return products.flatMap((product) => {
      const price = product.prices.find((entry) =>
        (billingMode === 'subscription' ? entry.type === 'recurring' : entry.type === 'one_time') &&
        !isMockBillingPriceId(entry.id),
      );

      if (!price?.unit_amount) {
        return [];
      }

      const featureList = product.description
        ? product.description.split(',').map((feature) => feature.trim()).filter(Boolean)
        : ['Standard features'];

      return [{
        name: product.name,
        priceLabel: formatPriceRaw(price.unit_amount / 100, mountedCurrency),
        priceValue: price.unit_amount / 100,
        credits: product.metadata.credits ? Number.parseInt(product.metadata.credits, 10) : 0,
        features: featureList,
        idealFor: product.metadata.idealFor || 'Suitable for standard use',
        gradient: product.metadata.gradient || 'from-blue-500 to-cyan-600',
        border: product.metadata.border || 'border-cyan-500/20',
        glow: product.metadata.glow || 'bg-cyan-500/10',
        icon: product.metadata.icon || 'PACK',
        featured: product.metadata.featured === 'true',
        badge: product.metadata.badge,
        priceId: price.id,
        checkoutMode: billingMode,
      }];
    });
  }, [billingMode, mountedCurrency, products]);

  const fallbackPacks = useMemo<DisplayPack[]>(() => {
    if (billingMode === 'subscription') {
      return [
        {
          name: 'Clinic Subscription',
          priceLabel: `From ${formatPriceRaw(2999, mountedCurrency)}`,
          priceValue: 2999,
          credits: 0,
          features: ['Predictable monthly billing', 'Team-friendly clinic workflows', 'Priority setup support'],
          idealFor: 'Clinics standardizing AI-assisted intake and review',
          gradient: 'from-emerald-500 to-teal-600',
          border: 'border-emerald-500/20',
          glow: 'bg-emerald-500/10',
          icon: 'CLINIC',
          featured: true,
          badge: 'Best for teams',
          checkoutMode: 'subscription',
          isPilotOffer: true,
        },
      ];
    }

    return CREDIT_PACKS.map((pack) => ({
      name: pack.name,
      priceLabel: formatPriceRaw(pack.priceInInr, mountedCurrency),
      priceValue: pack.priceInInr,
      credits: pack.credits,
      features: pack.features,
      idealFor: pack.idealFor,
      gradient: pack.button,
      border: pack.border,
      glow: pack.glow,
      icon: pack.icon,
      featured: Boolean(pack.isFeatured),
      badge: pack.badge,
      packId: pack.id,
      checkoutMode: 'payment',
    }));
  }, [billingMode, mountedCurrency]);

  const displayPacks = dynamicPacks.length > 0 ? dynamicPacks : fallbackPacks;
  const showingPilotOffer = displayPacks.some((pack) => pack.isPilotOffer);

  const handleCheckout = async (pack: DisplayPack) => {
    setCheckoutError(null);

    if (pack.isPilotOffer) {
      trackConversion('pricing_pilot_requested', {
        mode: pack.checkoutMode,
        pack_name: pack.name,
        authenticated: Boolean(user),
      });
      router.push('/contact');
      return;
    }

    if (!user) {
      trackConversion('pricing_cta_clicked', { mode: pack.checkoutMode, pack_name: pack.name, authenticated: false });
      router.push('/dashboard?tab=billing');
      return;
    }

    setCheckoutLoading(pack.priceId || pack.packId || pack.name);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Not authenticated');
      }

      trackConversion('pricing_cta_clicked', { mode: pack.checkoutMode, pack_name: pack.name, authenticated: true });
      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          pack.priceId
            ? { priceId: pack.priceId, mode: pack.checkoutMode }
            : { packId: pack.packId },
        ),
      });

      const data = await response.json();
      if (!response.ok || !data.url) {
        throw new Error(data.error || 'Checkout failed');
      }

      safeRedirect(data.url);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Checkout failed');
    } finally {
      setCheckoutLoading(null);
    }
  };

  return (
    <div id="pricing" className="relative z-10 mx-auto max-w-7xl px-4 py-32 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="mb-12 text-center"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-400 text-xs font-semibold uppercase tracking-widest mb-6">
          Pricing
        </div>
        <h2 className="mb-6 text-3xl font-bold md:text-5xl">
          Simple,{' '}
          <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
            Transparent Pricing
          </span>
        </h2>
        <p className="mx-auto mb-4 max-w-3xl text-lg text-white/45">
          India-first pricing for solo doctors, growing clinics, and multi-site teams.
        </p>
        <p className="mx-auto max-w-3xl text-sm text-cyan-300/50">
          New accounts start with 5 free credits. Create a clinic once, then run diagnostic, clinic, and chat workflows from one dashboard.
        </p>

        <div className="mt-8 inline-flex items-center rounded-2xl border border-white/[0.06] bg-white/[0.03] p-1.5 backdrop-blur-xl">
          <button
            onClick={() => setBillingMode('payment')}
            className={`rounded-xl px-6 py-2.5 text-sm font-bold transition-all duration-300 ${billingMode === 'payment' ? 'bg-gradient-to-r from-cyan-500 to-cyan-600 text-white shadow-lg shadow-cyan-500/20' : 'text-white/40 hover:text-white/70 hover:bg-white/[0.04]'}`}
          >
            Credit Packs
          </button>
          <button
            onClick={() => setBillingMode('subscription')}
            className={`rounded-xl px-6 py-2.5 text-sm font-bold transition-all duration-300 ${billingMode === 'subscription' ? 'bg-gradient-to-r from-violet-500 to-violet-600 text-white shadow-lg shadow-violet-500/20' : 'text-white/40 hover:text-white/70 hover:bg-white/[0.04]'}`}
          >
            Clinic Subscription
          </button>
        </div>
      </motion.div>

      {checkoutError ? (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto mb-8 max-w-2xl rounded-2xl border border-red-500/20 bg-red-500/[0.08] backdrop-blur-xl px-5 py-4 text-sm text-red-300"
        >
          {checkoutError}
        </motion.div>
      ) : null}

      {showingPilotOffer ? (
        <div className="mx-auto mb-8 max-w-3xl rounded-2xl border border-amber-500/15 bg-amber-500/[0.06] backdrop-blur-xl px-5 py-4 text-sm text-amber-200/80">
          Monthly subscriptions are currently onboarded as assisted clinic pilots. Credit packs remain available for immediate checkout.
        </div>
      ) : null}

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 rounded-full border-2 border-cyan-500/30 border-t-cyan-400 animate-spin" />
        </div>
      ) : (
        <div className={`grid gap-6 ${displayPacks.length === 1 ? 'mx-auto max-w-md' : 'md:grid-cols-2 xl:grid-cols-4'}`}>
          {displayPacks.map((pack, index) => {
            const checkoutKey = pack.priceId || pack.packId || pack.name;
            const isCheckingOut = checkoutLoading === checkoutKey;

            return (
              <motion.div
                key={checkoutKey}
                initial={{ opacity: 0, y: 50, filter: 'blur(8px)' }}
                whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ type: 'spring', stiffness: 260, damping: 24, delay: index * 0.08 }}
                whileHover={{ y: -8, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
                className={`group relative z-20 flex flex-col rounded-[1.75rem] border bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent p-8 shadow-xl backdrop-blur-2xl transition-all duration-500 ${pack.border} ${pack.featured ? 'border-violet-500/25 shadow-[0_0_50px_rgba(139,92,246,0.12)]' : 'hover:border-white/[0.12]'}`}
              >
                {pack.featured ? (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full border border-violet-400/30 bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-lg">
                    {pack.badge || 'Recommended'}
                  </div>
                ) : null}

                <div className={`pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-full ${pack.glow} blur-[40px] opacity-30 group-hover:opacity-50 transition-opacity duration-500`} />

                {/* Top edge highlight */}
                <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-white/[0.1] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${pack.gradient} text-xs font-black tracking-[0.15em] text-white shadow-lg transition-transform duration-500 group-hover:scale-110`}>
                  {pack.icon}
                </div>

                <h3 className="mb-1 text-xl font-bold text-white">{pack.name}</h3>
                <div className="mb-1 flex items-baseline gap-1">
                  <span className="text-3xl font-black text-white tabular-nums">{pack.priceLabel}</span>
                </div>
                <p className="mb-1 text-xs text-white/30">
                  {pack.credits > 0 ? `${pack.credits} credits \u2022 ${fmtPerCredit(pack.priceValue, pack.credits)}/credit` : 'Monthly clinic billing'}
                </p>
                <p className="mb-6 text-xs text-white/35">{pack.idealFor}</p>

                <ul className="mb-8 flex-1 space-y-3">
                  {pack.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-white/50">
                      <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-400/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                      {feature}
                    </li>
                  ))}
                </ul>

                <motion.button
                  onClick={() => handleCheckout(pack)}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  disabled={Boolean(checkoutLoading)}
                  className={`w-full rounded-2xl py-3 text-sm font-bold text-white shadow-lg transition-all disabled:cursor-not-allowed disabled:opacity-50 ${pack.featured ? 'bg-gradient-to-r from-violet-500 to-fuchsia-600 shadow-violet-500/20 hover:shadow-violet-500/40' : 'border border-white/[0.1] bg-white/[0.06] hover:bg-white/[0.1]'}`}
                >
                  {isCheckingOut
                    ? 'Preparing checkout...'
                    : pack.isPilotOffer
                      ? 'Request Pilot Setup'
                    : user
                      ? billingMode === 'subscription'
                        ? 'Start Subscription'
                        : 'Buy Credits'
                      : 'Sign In To Continue'}
                </motion.button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
