'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { auth } from '@/lib/firebase';
import { loadRazorpayScript } from '@/lib/load-razorpay-script';
import { trackConversion } from '@/components/layout/analytics';
import { formatPrice } from '@/lib/currency';

const SACHET_PLANS = [
  {
    id: 'sachet_smog_detox',
    name: 'Delhi Smog Detox',
    description: '3-Day AI Diet & Workout Plan',
    price: 49,
    priceInSubunits: 4900,
    theme: 'from-orange-500/20 to-red-600/20',
    icon: '🌪️',
  },
  {
    id: 'sachet_monsoon_indoor',
    name: 'Monsoon Indoor',
    description: '1-Week Indoor Calorie Burn',
    price: 99,
    priceInSubunits: 9900,
    theme: 'from-cyan-500/20 to-blue-600/20',
    icon: '🌧️',
  }
];

export function SachetPricing() {
  const { user } = useAuthStore();
  const refreshCredits = useCreditStore((s) => s.refresh);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadRazorpayScript().catch(() => {
      // Script load failure is non-critical; Razorpay checkout will fail gracefully
    });
  }, []);

  const handlePurchase = async (plan: typeof SACHET_PLANS[0]) => {
    if (!user || loadingId) return;
    setLoadingId(plan.id);
    setStatusMessage(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packId: plan.id, gateway: 'razorpay' }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Checkout failed');
      }

      if (!window.Razorpay) throw new Error('Razorpay checkout is not available right now.');

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'MediScan AI',
        description: plan.name,
        order_id: data.orderId,
        handler: async function (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) {
          try {
            // Verify payment on backend
            const verifyRes = await fetch('/api/billing/razorpay/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              throw new Error(verifyData.error || 'Payment verification failed');
            }

            // Refresh credit balance from API so the UI reflects the new balance immediately
            await refreshCredits(user.uid);

            setStatusMessage({
              type: 'success',
              text: `Successfully unlocked ${plan.name}!`,
            });
            trackConversion('sachet_purchase_completed', { plan_id: plan.id, price: plan.price });
          } catch (err) {
            setStatusMessage({
              type: 'error',
              text: err instanceof Error ? err.message : 'Payment verification failed',
            });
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

      trackConversion('sachet_checkout_started', { plan_id: plan.id });
      const win = window as unknown as Window & { Razorpay: new (options: unknown) => { open: () => void } };
      const rzp = new win.Razorpay(options);
      rzp.open();

    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'An error occurred',
      });
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="mt-8 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl">
      <h3 className="text-xl font-bold text-white mb-2">Micro-Plans (Sachet Pricing)</h3>
      <p className="text-sm text-white/50 mb-6">Bite-sized health plans for immediate needs. No subscription required.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SACHET_PLANS.map((plan) => (
          <motion.div
            key={plan.id}
            className={`relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${plan.theme} p-5 backdrop-blur-md`}
            whileHover={{ y: -4, scale: 1.02 }}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-2xl mb-2 block">{plan.icon}</span>
                <h4 className="font-bold text-white text-lg">{plan.name}</h4>
                <p className="text-xs text-white/60 mt-1">{plan.description}</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-white">{formatPrice(plan.price)}</span>
              </div>
            </div>

            <button
              onClick={() => handlePurchase(plan)}
              disabled={loadingId !== null}
              className="mt-6 w-full rounded-xl bg-white/10 hover:bg-white/20 transition-colors py-3 text-sm font-bold text-white backdrop-blur-sm disabled:opacity-50"
            >
              {loadingId === plan.id ? 'Processing...' : `Unlock for ${formatPrice(plan.price)}`}
            </button>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {statusMessage && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mt-4 p-4 rounded-xl text-sm font-medium ${statusMessage.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}
          >
            {statusMessage.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
