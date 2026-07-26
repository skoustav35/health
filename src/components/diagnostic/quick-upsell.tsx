'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { loadRazorpayScript } from '@/lib/load-razorpay-script';
import { formatPrice } from '@/lib/currency';

interface QuickUpsellProps {
  reportId: string;
  analysisAge?: number;
}

const SUMMARY_PRODUCT = {
  id: 'chat_summary_printout' as const,
  name: 'AI-Generated Health Summary',
  description:
    'Printable PDF with key findings, risk factors, and next steps',
  priceInInr: 19,
};

const BUNDLE_PRODUCT = {
  id: 'upsell_schedule_30' as const,
  name: '30-Day Schedule + Printable Summary',
  description:
    'Complete day-by-day plan bundled with a printable PDF summary',
  priceInInr: 149,
  individualTotal: 199,
  savings: 50,
};

const TRIGGER_DELAY_MS = 10_000;

function ConfettiParticle({ index, seed }: { index: number; seed: number }) {
  const colors = ['#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];
  const color = colors[index % colors.length];
  // Use seeded pseudo-random for deterministic render
  const r = (n: number) => ((seed * 9301 + n * 49297) % 233280) / 233280;
  const left = `${10 + r(1) * 80}%`;
  const delay = r(2) * 0.6;
  const size = 4 + r(3) * 6;
  const drift = -40 + r(4) * 80;

  return (
    <motion.div
      initial={{ opacity: 1, y: 0, x: 0, rotate: 0, scale: 1 }}
      animate={{
        opacity: [1, 1, 0],
        y: [0, -60 - r(5) * 40, 30],
        x: [0, drift],
        rotate: [0, 180 + r(6) * 360],
        scale: [1, 1.2, 0.5],
      }}
      transition={{
        duration: 1.2 + r(7) * 0.4,
        delay,
        ease: 'easeOut',
      }}
      className="absolute pointer-events-none"
      style={{
        left,
        top: '50%',
        width: size,
        height: size,
        borderRadius: index % 3 === 0 ? '50%' : index % 3 === 1 ? '2px' : '0',
        backgroundColor: color,
      }}
    />
  );
}

function SuccessState({ product }: { product: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', damping: 20, stiffness: 260 }}
      className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 backdrop-blur-xl"
    >
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 16 }).map((_, i) => (
          <ConfettiParticle key={i} index={i} seed={i * 7 + 42} />
        ))}
      </div>

      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 12, stiffness: 300, delay: 0.15 }}
          className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20"
        >
          <svg
            className="h-7 w-7 text-emerald-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </motion.div>
        <h3 className="text-lg font-bold text-white">{product} Unlocked!</h3>
        <p className="mt-1 text-sm text-white/55">
          Your content is now available in the report above.
        </p>
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5">
          <svg
            className="h-4 w-4 text-emerald-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
          <span className="text-xs font-medium text-white/70">
            Preview available in your report
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export function QuickUpsell({ reportId, analysisAge = 0 }: QuickUpsellProps) {
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [unlockedProduct, setUnlockedProduct] = useState<string | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const bannerVisible = !bannerDismissed && analysisAge >= TRIGGER_DELAY_MS / 1000;

  useEffect(() => {
    loadRazorpayScript().catch((err) =>
      console.error('Failed to preload Razorpay script:', err)
    );
  }, []);

  const handlePurchase = useCallback(
    async (productId: string, productName: string) => {
      setIsProcessing(productId);
      try {
        const { getAuth } = await import('firebase/auth');
        const auth = getAuth();
        const token = await auth.currentUser?.getIdToken();

        const res = await fetch('/api/billing/razorpay/upsell', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ reportId, productId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Checkout failed');
        if (!window.Razorpay)
          throw new Error('Razorpay checkout is not available right now.');

        const options = {
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          name: 'MediScan AI',
          description: data.product?.name || productName,
          order_id: data.orderId,
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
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
                setUnlockedProduct(productId);
                setBannerDismissed(true);
              } else {
                throw new Error(verifyData.error || 'Verification failed');
              }
            } catch (e) {
              console.error('Verify error:', e);
              setPaymentError('Payment received but verification failed. Please contact support.');
            }
          },
          theme: { color: '#06b6d4' },
        };

        const win = window as unknown as Window & {
          Razorpay: new (opts: unknown) => { open: () => void };
        };
        const rzp = new win.Razorpay(options);
        rzp.open();
      } catch (err) {
        console.error('Upsell purchase failed:', err);
      } finally {
        setIsProcessing(null);
      }
    },
    [reportId]
  );

  if (unlockedProduct === SUMMARY_PRODUCT.id) {
    return <SuccessState product="AI-Generated Health Summary" />;
  }

  if (unlockedProduct === BUNDLE_PRODUCT.id) {
    return <SuccessState product="30-Day Schedule + Summary Bundle" />;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] p-5 backdrop-blur-xl transition-all hover:border-cyan-500/30"
        >
          <div className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-cyan-500/10 blur-[60px] transition-opacity group-hover:bg-cyan-500/20" />

          <div className="relative z-10">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15">
                <svg
                  className="h-4 w-4 text-cyan-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
              </div>
              <h3 className="text-sm font-bold text-white">
                {SUMMARY_PRODUCT.name}
              </h3>
            </div>

            <p className="mb-4 text-xs leading-relaxed text-white/50">
              {SUMMARY_PRODUCT.description}
            </p>

            <ul className="mb-5 space-y-1.5">
              {[
                'Key findings & diagnosis highlights',
                'Risk factor breakdown',
                'Recommended next steps',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-xs text-white/45"
                >
                  <span className="h-1 w-1 shrink-0 rounded-full bg-cyan-400/60" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between">
              <div className="relative">
                <span className="text-xl font-extrabold text-white">
                  {formatPrice(SUMMARY_PRODUCT.priceInInr)}
                </span>
                <motion.span
                  animate={{ opacity: [1, 0.4, 1] }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-cyan-400"
                />
              </div>

              <button
                onClick={() =>
                  handlePurchase(
                    SUMMARY_PRODUCT.id,
                    SUMMARY_PRODUCT.name
                  )
                }
                disabled={isProcessing !== null}
                className="relative flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 transition-all hover:scale-105 hover:shadow-cyan-500/40 disabled:scale-100 disabled:opacity-60"
              >
                {isProcessing === SUMMARY_PRODUCT.id ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  <>
                    Get Summary
                    <svg
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>
            </div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
              className="mt-3 flex items-center gap-1.5 text-[10px] text-white/30"
            >
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Trusted by clinicians across India
            </motion.p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="group relative overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/8 to-orange-600/8 p-5 backdrop-blur-xl transition-all hover:border-amber-500/40"
        >
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber-500/10 blur-[60px] transition-opacity group-hover:bg-amber-500/20" />
          <div className="absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-orange-500/10 blur-[60px]" />

          <div className="absolute right-3 top-3">
            <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-orange-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-lg">
              Most Popular
            </span>
          </div>

          <div className="relative z-10">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15">
                <svg
                  className="h-4 w-4 text-amber-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
              <h3 className="text-sm font-bold text-white">
                {BUNDLE_PRODUCT.name}
              </h3>
            </div>

            <p className="mb-4 text-xs leading-relaxed text-white/50">
              {BUNDLE_PRODUCT.description}
            </p>

            <ul className="mb-5 space-y-1.5">
              {[
                'Everything in Health Summary',
                '30-day personalized schedule',
                'Exclusive bundle discount',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-xs text-white/45"
                >
                  <span className="h-1 w-1 shrink-0 rounded-full bg-amber-400/60" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-extrabold text-white">
                    {formatPrice(BUNDLE_PRODUCT.priceInInr)}
                  </span>
                  <span className="text-xs font-medium text-white/30 line-through">
                    {formatPrice(BUNDLE_PRODUCT.individualTotal)}
                  </span>
                </div>
                <span className="mt-0.5 inline-block rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                  Save {formatPrice(BUNDLE_PRODUCT.savings)}
                </span>
              </div>

              <button
                onClick={() =>
                  handlePurchase(
                    BUNDLE_PRODUCT.id,
                    BUNDLE_PRODUCT.name
                  )
                }
                disabled={isProcessing !== null}
                className="relative flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-amber-500/20 transition-all hover:scale-105 hover:shadow-amber-500/40 disabled:scale-100 disabled:opacity-60"
              >
                {isProcessing === BUNDLE_PRODUCT.id ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  <>
                    Get Bundle
                    <svg
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {paymentError && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {paymentError}
        </div>
      )}

      <AnimatePresence>
        {bannerVisible && !bannerDismissed && !unlockedProduct && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40, transition: { duration: 0.3 } }}
            transition={{ type: 'spring', damping: 24, stiffness: 260 }}
            className="fixed bottom-6 left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2"
          >
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-black/80 px-5 py-3.5 shadow-2xl backdrop-blur-2xl">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15">
                  <svg
                    className="h-4 w-4 text-cyan-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    Want a printable summary?
                  </p>
                  <p className="text-[10px] text-white/40">
                    One-click purchase &middot; {formatPrice(SUMMARY_PRODUCT.priceInInr)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    handlePurchase(
                      SUMMARY_PRODUCT.id,
                      SUMMARY_PRODUCT.name
                    )
                  }
                  disabled={isProcessing !== null}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-2 text-[11px] font-bold text-white shadow-lg transition-all hover:scale-105 disabled:opacity-60"
                >
                  {isProcessing === SUMMARY_PRODUCT.id ? (
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    'Get Now'
                  )}
                </button>
                <button
                  onClick={() => setBannerDismissed(true)}
                  className="shrink-0 rounded-lg p-2 text-white/30 transition-colors hover:text-white/70"
                  aria-label="Dismiss"
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
