'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { auth } from '@/lib/firebase';
import { CREDIT_PACKS as PACKS } from '@/lib/billing';
import { loadRazorpayScript } from '@/lib/load-razorpay-script';
import { trackConversion } from '@/components/layout/analytics';
import { formatPrice } from '@/lib/currency';
import { safeRedirect } from '@/lib/url-validation';
import { SachetPricing } from './SachetPricing';
import { staggerContainer, staggerItem } from '@/lib/animations';

type StatusMessage = { type: 'success' | 'cancelled'; text: string };

function getInitialCheckoutStatus(): StatusMessage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('status') === 'success') {
    return { type: 'success', text: 'Payment completed. Credits will appear as soon as the Stripe webhook finishes processing.' };
  }
  if (params.get('status') === 'cancelled') {
    return { type: 'cancelled', text: 'Payment was cancelled. No charges were made.' };
  }
  return null;
}



export function TopUpHub() {
  const { user } = useAuthStore();
  const { credits } = useCreditStore();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [initialCheckoutStatus] = useState<StatusMessage | null>(() => getInitialCheckoutStatus());
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(initialCheckoutStatus);
  const [monthlyCases, setMonthlyCases] = useState(40);

  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [gatewayModalOpen, setGatewayModalOpen] = useState(false);

  useEffect(() => {
    loadRazorpayScript().catch(() => {
      // Script load failure is non-critical; Razorpay checkout will fail gracefully
    });
  }, []);

  useEffect(() => {
    if (!initialCheckoutStatus) {
      return;
    }

    if (window.location.search.includes('status=success') || window.location.search.includes('status=cancelled')) {
      window.history.replaceState({}, '', '/dashboard?tab=billing');
    }
  }, [initialCheckoutStatus]);

  const recommendation = useMemo(() => {
    const recommendedPack = PACKS.find((pack) => pack.credits >= monthlyCases) ?? PACKS[PACKS.length - 1];
    const costPerCase = recommendedPack.priceInInr / recommendedPack.credits;
    const monthlyValue = Math.ceil(costPerCase * monthlyCases);

    return {
      pack: recommendedPack,
      costPerCase,
      monthlyValue,
      buffer: recommendedPack.credits - monthlyCases,
    };
  }, [monthlyCases]);

  const handlePurchase = async (packId: string) => {
    if (!user || loadingId) {
      return;
    }

    setLoadingId(packId);
    setStatusMessage(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Not authenticated');
      }
      trackConversion('checkout_started', { gateway: 'stripe', pack_id: packId });

      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packId }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (data.fallbackTo === 'razorpay') {
          setStatusMessage({
            type: 'cancelled',
            text: 'Stripe is not available. Please use Razorpay (UPI) to complete your purchase.',
          });
          return;
        }
        throw new Error(data.error || 'Checkout failed');
      }

      if (data.url) {
        safeRedirect(data.url);
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (err) {
      setStatusMessage({
        type: 'cancelled',
        text: err instanceof Error ? err.message : 'An error occurred',
      });
    } finally {
      setLoadingId(null);
    }
  };

  const handlePurchaseInit = (packId: string) => {
    setSelectedPackId(packId);
    setGatewayModalOpen(true);
  };

  const handleStripePurchase = async (packId: string) => {
    setGatewayModalOpen(false);
    await handlePurchase(packId);
  };

  const handleRazorpayPurchase = async (packId: string) => {
    setGatewayModalOpen(false);
    if (!user || loadingId) return;

    setLoadingId(packId);
    setStatusMessage(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await fetch('/api/billing/razorpay/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packId }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Razorpay order creation failed');
      }

      const pack = PACKS.find((p) => p.id === packId);
      if (!pack) throw new Error('Invalid pack');
      if (!window.Razorpay) throw new Error('Razorpay checkout is not available right now.');

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
        amount: data.amount,
        currency: data.currency,
        name: 'MediScan AI',
        description: `${pack.credits} AI diagnostic analysis credits`,
        order_id: data.id,
        handler: async function (verifyResponseData: RazorpayCheckoutResponse) {
          setLoadingId(packId);
          try {
            const verifyResponse = await fetch('/api/billing/razorpay/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                razorpay_order_id: verifyResponseData.razorpay_order_id,
                razorpay_payment_id: verifyResponseData.razorpay_payment_id,
                razorpay_signature: verifyResponseData.razorpay_signature,
              }),
            });

            const verifyData = await verifyResponse.json();
            if (!verifyResponse.ok) {
              throw new Error(verifyData.error || 'Payment verification failed');
            }

            setStatusMessage({
              type: 'success',
              text: `Payment completed! ${pack.credits} credits have been added to your account.`,
            });
            trackConversion('purchase_completed', { gateway: 'razorpay', pack_id: packId, credits: pack.credits });
          } catch (verifyErr) {
            setStatusMessage({
              type: 'cancelled',
              text: verifyErr instanceof Error ? verifyErr.message : 'Verification failed',
            });
          } finally {
            setLoadingId(null);
          }
        },
        prefill: {
          email: user.email || '',
        },
        theme: {
          color: '#06b6d4',
        },
        modal: {
          ondismiss: function () {
            setLoadingId(null);
          },
        },
      };

      trackConversion('checkout_started', { gateway: 'razorpay', pack_id: packId });
      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (err) {
      setStatusMessage({
        type: 'cancelled',
        text: err instanceof Error ? err.message : 'An error occurred during Razorpay checkout',
      });
      setLoadingId(null);
    }
  };

  return (
    <div className="relative space-y-10 pb-20">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[300px] w-[800px] -translate-x-1/2 rounded-full bg-violet-600/10 blur-[120px]" />

      <div className="relative z-10 flex flex-col gap-6 text-center md:flex-row md:items-end md:justify-between md:text-left">
        <div>
          <h2 className="bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-3xl font-extrabold text-transparent md:text-4xl">
            Credits & Billing
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-white/50 md:text-base">
            India-ready pricing for diagnostic runs, clinic consults, and SOAP workflows. Choose the pack that matches your monthly case volume.
          </p>
        </div>

        <motion.div
          className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 backdrop-blur-xl md:min-w-[280px]"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full bg-cyan-500/10 blur-2xl" />
          <div className="flex items-center justify-between">
            <div>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/40">Available Credits</h3>
              <div className="flex items-baseline gap-2">
                <span className="bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-3xl font-extrabold text-transparent" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {credits}
                </span>
                <span className="text-xs font-medium text-white/40">credits</span>
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10 text-xs font-black tracking-[0.2em] text-cyan-300">
              PAY
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        className="grid gap-6 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl lg:grid-cols-[1.1fr_0.9fr]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300/80">Practice Planner</p>
          <h3 className="mt-2 text-2xl font-bold text-white">Monthly Usage Recommendation</h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/50">
            Estimate how many cases you expect to run each month. We map that to the most economical pack and show your approximate cost per case.
          </p>

          <div className="mt-6 rounded-2xl border border-white/[0.08] bg-black/20 p-5">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="monthlyCases" className="text-sm font-medium text-white/70">
                Expected cases per month
              </label>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm font-bold text-white">
                {monthlyCases}
              </span>
            </div>
            <input
              id="monthlyCases"
              type="range"
              min={5}
              max={500}
              step={5}
              value={monthlyCases}
              onChange={(event) => setMonthlyCases(Number(event.target.value))}
              className="mt-5 w-full accent-cyan-400"
            />
            <div className="mt-3 flex justify-between text-[11px] uppercase tracking-wide text-white/30">
              <span>Low volume</span>
              <span>High volume</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-cyan-500/15 bg-cyan-500/[0.06] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300/80">Recommended Pack</p>
          <h3 className="mt-2 text-2xl font-black text-white">{recommendation.pack.name}</h3>
          <p className="mt-2 text-sm text-white/60">{recommendation.pack.idealFor}</p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[11px] uppercase tracking-wide text-white/35">Estimated spend</p>
              <p className="mt-1 text-xl font-bold text-white">{formatPrice(recommendation.pack.priceInInr)}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[11px] uppercase tracking-wide text-white/35">Cost per credit</p>
              <p className="mt-1 text-xl font-bold text-white">{formatPrice(recommendation.costPerCase)}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[11px] uppercase tracking-wide text-white/35">Coverage</p>
              <p className="mt-1 text-xl font-bold text-white">{recommendation.pack.credits} credits</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[11px] uppercase tracking-wide text-white/35">Buffer</p>
              <p className="mt-1 text-xl font-bold text-white">{recommendation.buffer} credits</p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-white/50">
            Approximate monthly case cost at this volume: {formatPrice(recommendation.monthlyValue)}. Exporting SOAP notes and extra chat attachments can increase total credit usage slightly.
          </p>
        </div>
      </motion.div>

      <AnimatePresence>
        {statusMessage && (
          <motion.div
            className={`relative z-20 rounded-2xl border px-6 py-4 text-sm font-medium shadow-2xl backdrop-blur-xl ${
              statusMessage.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
            initial={{ opacity: 0, y: -15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.98 }}
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">{statusMessage.type === 'success' ? 'OK' : 'WARN'}</span>
              <span>{statusMessage.text}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <h3 className="text-sm font-bold uppercase tracking-widest text-white/40">Select a Package</h3>
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>

        <motion.div className="flex flex-wrap justify-center gap-6" variants={staggerContainer} initial="initial" animate="animate">
          {PACKS.map((pack) => {
            const isLoading = loadingId === pack.id;
            const isAnyLoading = loadingId !== null;
            const isEnterprise = pack.id === 'enterprise';
            const perCredit = pack.priceInInr / pack.credits;

            return (
              <motion.div
                key={pack.id}
                variants={staggerItem}
                className={`relative group flex flex-col ${
                  isEnterprise ? 'w-full max-w-5xl' : 'w-full min-w-[260px] max-w-[340px] sm:w-[calc(50%-12px)] xl:w-[calc(25%-18px)]'
                }`}
              >
                <div className="absolute inset-0 -z-10 rounded-3xl bg-gradient-to-br from-white/10 to-white/0 opacity-0 blur-sm transition-opacity duration-500 group-hover:opacity-100" />

                <motion.div
                  className={`relative flex flex-1 ${isEnterprise ? 'flex-col md:flex-row' : 'flex-col'} overflow-hidden rounded-3xl border bg-gradient-to-br ${pack.theme} ${pack.border} p-7 backdrop-blur-xl shadow-lg transition-colors duration-300 ${pack.isFeatured ? 'ring-1 ring-violet-500/20 shadow-[0_0_40px_rgba(139,92,246,0.15)]' : ''}`}
                  whileHover={!isAnyLoading ? { y: -8, scale: 1.01 } : {}}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <motion.div
                    className={`pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full ${pack.glow} blur-[50px] transition-opacity duration-500`}
                    initial={{ opacity: 0.3 }}
                    animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.1, 1] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  />

                  {pack.badge ? (
                    <div className="absolute -right-2 -top-2 z-20 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold text-white shadow-xl backdrop-blur-md">
                      {pack.badge}
                    </div>
                  ) : null}

                  <div className={`relative z-10 flex flex-col ${isEnterprise ? 'md:w-1/3 md:border-r md:border-white/10 md:pr-8' : 'flex-1'}`}>
                    <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[10px] font-black tracking-[0.2em] shadow-inner">
                      {pack.icon}
                    </div>

                    <h3 className="mb-2 flex items-center gap-2 text-xl font-black tracking-tight text-white">
                      {pack.credits} <span className="text-lg font-semibold text-white/40">Credits</span>
                    </h3>

                    <div className="mb-2 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold tracking-tighter text-white">{formatPrice(pack.priceInInr)}</span>
                    </div>

                    <p className={`text-sm font-medium text-white/50 ${isEnterprise ? 'mb-4' : 'mb-8 border-b border-white/10 pb-6'}`}>
                      {pack.name}
                    </p>

                    <div className={`rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white/65 ${isEnterprise ? 'mb-4' : 'mb-6'}`}>
                      <p className="text-[11px] uppercase tracking-wide text-white/35">Ideal for</p>
                      <p className="mt-1 leading-relaxed">{pack.idealFor}</p>
                    </div>

                    {isEnterprise && (
                      <motion.button
                        onClick={() => handlePurchaseInit(pack.id)}
                        disabled={isAnyLoading}
                        className={`group/btn relative mt-auto hidden w-full overflow-hidden rounded-2xl bg-gradient-to-r ${pack.button} py-4 text-sm font-bold text-white shadow-xl transition-all disabled:cursor-not-allowed disabled:opacity-50 md:block`}
                        whileHover={!isAnyLoading ? { scale: 1.03 } : {}}
                        whileTap={!isAnyLoading ? { scale: 0.97 } : {}}
                      >
                        <div className="absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover/btn:animate-[shimmer_1.5s_infinite]" />
                        {isLoading ? (
                          <span className="relative z-10 flex items-center justify-center gap-2">
                            <motion.div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
                            Processing checkout...
                          </span>
                        ) : (
                          <span className="relative z-10">Buy {pack.name}</span>
                        )}
                      </motion.button>
                    )}
                  </div>

                  <div className={`relative z-10 flex flex-col ${isEnterprise ? 'mt-6 md:mt-0 md:w-2/3 md:pl-8' : 'flex-1'}`}>
                    <div className="mb-5 rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                      <p className="text-[11px] uppercase tracking-wide text-white/35">Effective cost per credit</p>
                      <p className="mt-1 text-lg font-bold text-white">{formatPrice(perCredit)}</p>
                    </div>

                    <ul className={`flex-1 ${isEnterprise ? 'grid grid-cols-1 gap-x-6 gap-y-4 space-y-0 sm:grid-cols-2' : 'mb-8 space-y-4'}`}>
                      {pack.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-3 text-sm text-white/70">
                          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[10px] text-white/50">
                            OK
                          </div>
                          <span className="leading-snug">{feature}</span>
                        </li>
                      ))}
                    </ul>

                    {!isEnterprise && (
                      <motion.button
                        onClick={() => handlePurchaseInit(pack.id)}
                        disabled={isAnyLoading}
                        className={`group/btn relative mt-auto w-full overflow-hidden rounded-2xl bg-gradient-to-r ${pack.button} py-4 text-sm font-bold text-white shadow-xl transition-all disabled:cursor-not-allowed disabled:opacity-50`}
                        whileHover={!isAnyLoading ? { scale: 1.03 } : {}}
                        whileTap={!isAnyLoading ? { scale: 0.97 } : {}}
                      >
                        <div className="absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover/btn:animate-[shimmer_1.5s_infinite]" />
                        {isLoading ? (
                          <span className="relative z-10 flex items-center justify-center gap-2">
                            <motion.div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
                            Processing checkout...
                          </span>
                        ) : (
                          <span className="relative z-10">Buy {pack.name}</span>
                        )}
                      </motion.button>
                    )}

                    {isEnterprise && (
                      <motion.button
                        onClick={() => handlePurchaseInit(pack.id)}
                        disabled={isAnyLoading}
                        className={`group/btn relative mt-8 w-full overflow-hidden rounded-2xl bg-gradient-to-r ${pack.button} py-4 text-sm font-bold text-white shadow-xl transition-all disabled:cursor-not-allowed disabled:opacity-50 md:hidden`}
                        whileHover={!isAnyLoading ? { scale: 1.03 } : {}}
                        whileTap={!isAnyLoading ? { scale: 0.97 } : {}}
                      >
                        <div className="absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover/btn:animate-[shimmer_1.5s_infinite]" />
                        {isLoading ? (
                          <span className="relative z-10 flex items-center justify-center gap-2">
                            <motion.div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
                            Processing checkout...
                          </span>
                        ) : (
                          <span className="relative z-10">Buy {pack.name}</span>
                        )}
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      <SachetPricing />

      {/* Gateway Selector Modal */}
      <AnimatePresence>
        {gatewayModalOpen && selectedPackId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setGatewayModalOpen(false)}
            />

            {/* Modal Content */}
            <motion.div
              className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0c1224] p-6 shadow-2xl"
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-violet-600/10 blur-3xl" />
              <div className="pointer-events-none absolute -left-20 -bottom-20 h-40 w-40 rounded-full bg-cyan-500/10 blur-3xl" />

              <h3 className="text-xl font-bold text-white mb-2">Select Payment Method</h3>
              <p className="text-sm text-white/50 mb-6">
                Choose a payment gateway to purchase the{' '}
                <span className="font-semibold text-cyan-400">
                  {PACKS.find((p) => p.id === selectedPackId)?.name}
                </span>.
              </p>

              <div className="space-y-4">
                {/* Razorpay Option */}
                <motion.button
                  onClick={() => handleRazorpayPurchase(selectedPackId)}
                  className="flex w-full items-center justify-between rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 hover:border-cyan-400/40 hover:bg-cyan-500/10 transition-all text-left"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div>
                    <h4 className="font-bold text-white">Razorpay (UPI / Netbanking)</h4>
                    <p className="text-xs text-white/50">Ideal for instant payments via UPI in India</p>
                  </div>
                  <span className="text-xs font-black tracking-widest text-cyan-400">UPI</span>
                </motion.button>

                {/* Stripe Option */}
                <motion.button
                  onClick={() => handleStripePurchase(selectedPackId)}
                  className="flex w-full items-center justify-between rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4 hover:border-violet-400/40 hover:bg-violet-500/10 transition-all text-left"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div>
                    <h4 className="font-bold text-white">Stripe (Cards / Global)</h4>
                    <p className="text-xs text-white/50">Pay securely with credit or debit cards</p>
                  </div>
                  <span className="text-xs font-black tracking-widest text-violet-400">CARD</span>
                </motion.button>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setGatewayModalOpen(false)}
                  className="text-xs font-semibold uppercase tracking-wider text-white/40 hover:text-white/60"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
