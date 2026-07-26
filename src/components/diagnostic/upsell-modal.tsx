'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { loadRazorpayScript } from '@/lib/load-razorpay-script';
import UpsellCountdownTimer from './upsell-countdown-timer';
import { formatPrice } from '@/lib/currency';
import type { UpsellProduct } from '@/lib/billing';

interface Props {
  reportId: string;
  show: boolean;
  onClose: () => void;
}

interface ModalUpsellProduct extends Omit<UpsellProduct, 'priceInUsd' | 'priceInSubunits' | 'entitlementKey'> {
  icon: string;
  accent: string;
}

const UPSELL_PRODUCTS: ModalUpsellProduct[] = [
  {
    id: 'upsell_schedule_30',
    name: '30-Day Personalized Schedule',
    description: 'Day-by-day localized diet, lifestyle, and follow-up plan tailored to these findings',
    priceInInr: 99,
    bonusCredits: 5,
    icon: '📅',
    accent: 'from-amber-500 to-orange-600',
  },
  {
    id: 'chat_summary_printout',
    name: 'Printable Prescription Summary',
    description: 'PDF-ready clinical summary and prescription for your patient records',
    priceInInr: 49,
    bonusCredits: 0,
    icon: '🖨️',
    accent: 'from-cyan-500 to-blue-600',
  },
  {
    id: 'deep_health_report',
    name: 'Deep Health Report',
    description: 'Comprehensive 90-day health trajectory with risk scoring',
    priceInInr: 149,
    bonusCredits: 8,
    icon: '📊',
    accent: 'from-violet-500 to-purple-600',
  },
];

export function UpsellModal({ reportId, show, onClose }: Props) {
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [unlockedId, setUnlockedId] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    if (show) {
      loadRazorpayScript().catch(() => {});
    }
  }, [show]);

  const handlePurchase = async (product: ModalUpsellProduct) => {
    setProcessingId(product.id);
    try {
      const { auth } = await import('@/lib/firebase');
      const token = await auth.currentUser?.getIdToken();

      const res = await fetch('/api/billing/razorpay/upsell', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ reportId, productId: product.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed');

      if (!window.Razorpay) throw new Error('Razorpay not available');

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'MediScan AI',
        description: product.name,
        order_id: data.orderId,
        handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          try {
            const verifyRes = await fetch('/api/billing/razorpay/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              setUnlockedId(product.id);
            } else {
              throw new Error(verifyData.error || 'Verification failed');
            }
          } catch {
            setVerifyError('Payment received but verification failed. Your payment is safe — please contact support.');
          }
        },
        theme: { color: '#06b6d4' },
      };

      const win = window as unknown as Window & { Razorpay: new (opts: unknown) => { open: () => void } };
      const rzp = new win.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Upsell purchase failed:', err);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => { if (!processingId) onClose(); }}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-lg rounded-3xl border border-white/[0.08] bg-black/80 p-6 shadow-2xl backdrop-blur-2xl"
          >
            {/* Close */}
            {!processingId && (
              <button
                onClick={onClose}
                className="absolute right-4 top-4 text-white/30 hover:text-white/70 transition-colors"
              >
                ✕
              </button>
            )}

            {/* Header */}
            <div className="text-center mb-4">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-2xl">
                <svg className="h-7 w-7 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white">Unlock Premium Features</h2>
              <p className="mt-1 text-sm text-white/50">
                Your free analysis is ready. Upgrade to get more from this report.
              </p>
            </div>

            {/* Urgency Timer with Limited Time Flash */}
            {!unlockedId && (
              <div className="mb-5">
                <div className="flex justify-center">
                  <div className="relative">
                    <motion.div
                      className="absolute -inset-1 rounded-xl bg-gradient-to-r from-amber-500/20 via-orange-500/30 to-amber-500/20 blur-sm"
                      animate={{
                        opacity: [0.4, 0.8, 0.4],
                        scale: [1, 1.02, 1],
                      }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <div className="relative">
                      <UpsellCountdownTimer durationSeconds={300} />
                    </div>
                  </div>
                </div>
                <motion.div
                  className="mt-2 flex items-center justify-center gap-1.5"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <motion.span
                    className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400"
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400/70">
                    Limited Time Offer
                  </span>
                </motion.div>
              </div>
            )}

            {/* Social proof */}
            {!unlockedId && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mb-4 text-center text-[11px] text-white/30"
              >
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse" />
                Trusted by clinicians across 12+ cities in India
              </motion.p>
            )}

            {/* Products */}
            <div className="space-y-3">
              {UPSELL_PRODUCTS.map((product) => {
                const isUnlocked = unlockedId === product.id;
                const isLoading = processingId === product.id;

                return (
                  <motion.div
                    key={product.id}
                    className={`relative rounded-2xl border p-4 transition-all ${
                      isUnlocked
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : 'border-white/[0.06] bg-white/[0.03] hover:border-white/20'
                    }`}
                  >
                    {product.id === 'upsell_schedule_30' && !isUnlocked && (
                      <div className="absolute -top-2.5 right-4">
                        <motion.div
                          className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-0.5 shadow-lg shadow-amber-500/30"
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.2 }}
                        >
                          <span className="text-[9px] font-black uppercase tracking-wider text-white">Most Popular</span>
                        </motion.div>
                      </div>
                    )}
                    {product.id === 'deep_health_report' && !isUnlocked && (
                      <div className="absolute -top-2.5 right-4">
                        <motion.div
                          className="rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-3 py-0.5 shadow-lg shadow-violet-500/30"
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.3 }}
                        >
                          <span className="text-[9px] font-black uppercase tracking-wider text-white">Best Value</span>
                        </motion.div>
                      </div>
                    )}
                    {isUnlocked ? (
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-2xl">
                          ✅
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-white">{product.name}</p>
                          <p className="text-sm text-emerald-400">Unlocked successfully!</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.06] text-2xl">
                          {product.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-white text-sm">{product.name}</p>
                          <p className="text-xs text-white/50 mt-0.5">{product.description}</p>
                          {product.bonusCredits > 0 && (
                            <p className="text-[10px] text-cyan-400/70 mt-0.5">
                              +{product.bonusCredits} bonus credits
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => handlePurchase(product)}
                          disabled={isLoading}
                          className={`shrink-0 rounded-xl bg-gradient-to-r ${product.accent} px-4 py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:scale-105 disabled:opacity-60`}
                        >
                          {isLoading ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          ) : (
                            <>{formatPrice(product.priceInInr)}</>
                          )}
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {verifyError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300"
              >
                {verifyError}
                <button onClick={() => setVerifyError(null)} className="ml-2 font-bold text-amber-200 hover:text-white">Dismiss</button>
              </motion.div>
            )}

            {/* Close button at bottom */}
            {!processingId && (
              <button
                onClick={onClose}
                className="mt-4 w-full rounded-xl border border-white/[0.06] py-2.5 text-xs text-white/40 hover:text-white/70 transition-colors"
              >
                Maybe later
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
