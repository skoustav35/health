'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { loadRazorpayScript } from '@/lib/load-razorpay-script';
import { formatPrice } from '@/lib/currency';

interface Props {
  reportId: string;
}

interface ScheduleEntitlement {
  schedule?: Array<{
    day: number;
    focus: string;
    actions: string[];
  }>;
}

export function UpsellBanner({ reportId }: Props) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [unlockedSchedule, setUnlockedSchedule] = useState<ScheduleEntitlement['schedule'] | null>(null);

  useEffect(() => {
    // BUG FIX: Use shared singleton loader to prevent race conditions
    loadRazorpayScript().catch(err =>
      console.error('Failed to preload Razorpay script:', err)
    );
  }, []);

  const handleUpsell = async () => {
    setIsProcessing(true);
    try {
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();

      const res = await fetch('/api/billing/razorpay/upsell', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reportId, productId: 'upsell_schedule_30' }),
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Checkout failed');
      }

      if (!window.Razorpay) throw new Error('Razorpay checkout is not available right now.');

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'MediScan AI',
        description: data.product?.name || 'Deep-Dive 30-Day Personalized Schedule',
        order_id: data.orderId,
        handler: async function (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) {
          try {
            const verifyRes = await fetch('/api/billing/razorpay/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature
              })
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              setUnlockedSchedule((verifyData.entitlement as ScheduleEntitlement | null)?.schedule ?? null);
            } else {
              throw new Error(verifyData.error || 'Verification failed');
            }
          } catch (e) {
            console.error('Verify error:', e);
            alert('Payment received but verification failed. Please contact support.');
          }
        },
        theme: {
          color: '#F5A623',
        },
      };

      const win = window as unknown as Window & { Razorpay: new (options: unknown) => { open: () => void } };
      const rzp = new win.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Upsell failed:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (isDismissed) return null;

  if (unlockedSchedule) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-8 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5 backdrop-blur-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">Unlocked</div>
            <h3 className="mt-1 text-lg font-bold text-white">30-Day Personalized Schedule</h3>
            <p className="mt-1 text-sm text-white/55">Your paid plan is saved to this report. First 3 days preview:</p>
          </div>
          <button onClick={() => setIsDismissed(true)} className="text-white/40 hover:text-white" title="Dismiss">
            Close
          </button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {unlockedSchedule.slice(0, 3).map((item) => (
            <div key={item.day} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <div className="text-xs font-bold text-emerald-300">Day {item.day}</div>
              <div className="mt-1 text-sm font-semibold text-white">{item.focus}</div>
              <p className="mt-2 text-xs leading-5 text-white/55">{item.actions[0]}</p>
            </div>
          ))}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 2, duration: 0.8 }}
      className="relative mt-8 overflow-hidden rounded-2xl border border-[#F5A623]/30 bg-gradient-to-br from-[#F5A623]/10 to-[#D0021B]/10 p-6 shadow-[0_8px_32px_rgba(245,166,35,0.15)] backdrop-blur-xl"
    >
      <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[#F5A623]/20 blur-[80px]" />
      <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-[#D0021B]/20 blur-[80px]" />
      
      <button 
        onClick={() => setIsDismissed(true)} 
        className="absolute right-3 top-3 text-white/40 hover:text-white"
        title="Dismiss"
      >
        ✕
      </button>

      <div className="relative z-10 flex flex-col items-center justify-between gap-6 md:flex-row">
        <div className="flex-1">
          <div className="mb-2 inline-block rounded-md bg-gradient-to-r from-[#F5A623] to-[#D0021B] px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-white shadow-lg">
            Limited Time Offer
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Deep-Dive 30-Day Personalized Schedule</h3>
          <p className="text-sm text-white/70">
            You just received a free instant AI diagnosis. Unlock a comprehensive day-by-day lifestyle, diet, and medication schedule tailored exactly to these findings.
          </p>
        </div>
        
        <div className="flex w-full flex-col items-center gap-3 md:w-auto">
          <div className="flex items-center gap-3">
            <span className="text-3xl font-extrabold text-white">{formatPrice(99)}</span>
            <span className="text-sm font-bold text-white/40 line-through">{formatPrice(499)}</span>
          </div>
          
          <button
            onClick={handleUpsell}
            disabled={isProcessing}
            className="group relative flex w-full min-w-[200px] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-[#F5A623] to-[#D0021B] px-6 py-3 font-bold text-white shadow-lg transition-all hover:scale-105 hover:shadow-[#F5A623]/50 disabled:scale-100 disabled:opacity-70"
          >
            {isProcessing ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <span className="relative z-10 flex items-center gap-2">
                Unlock Schedule Now
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 transition-transform group-hover:translate-x-1">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </span>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
