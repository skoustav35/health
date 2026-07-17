'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore } from '@/store/chat-store';
import { useAuthStore } from '@/store/auth-store';
import { trackConversion } from '@/components/layout/analytics';
import { loadRazorpayScript } from '@/lib/load-razorpay-script';
import { formatPrice } from '@/lib/currency';

/**
 * ChatMicroUpsell — Post-chat micro-transaction hook.
 *
 * After a chat session has at least 4 messages (indicating substantive consultation),
 * this component slides in offering a ₹49 "Printable Prescription Summary" — a
 * formatted PDF-ready summary of the entire chat consultation.
 *
 * Revenue model: High conversion (₹49 is impulse-buy territory in India),
 * zero marginal cost (the chat content already exists), and creates a habit
 * of paying for tangible outputs from AI consultations.
 */

export function ChatMicroUpsell() {
  const { messages, activeSessionId } = useChatStore();
  const { user } = useAuthStore();
  const [isVisible, setIsVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Show the upsell after 4+ messages in an active session
  useEffect(() => {
    if (
      activeSessionId &&
      messages.length >= 4 &&
      !isDismissed &&
      !isProcessing &&
      !status
    ) {
      // Delay by 2 seconds after the 4th message appears
      const timer = setTimeout(() => setIsVisible(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [activeSessionId, messages.length, isDismissed, isProcessing, status]);

  // BUG FIX: Use shared singleton loader to prevent race conditions
  useEffect(() => {
    loadRazorpayScript().catch(err =>
      console.error('Failed to preload Razorpay script:', err)
    );
  }, []);

  const handlePurchase = async () => {
    if (!user || !activeSessionId) return;
    setIsProcessing(true);
    setStatus(null);

    try {
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();

      // Create a ₹49 Razorpay order for the prescription summary
      const response = await fetch('/api/billing/razorpay/upsell', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          reportId: activeSessionId,
          productId: 'chat_summary_printout',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Checkout failed');
      }

      if (!window.Razorpay) throw new Error('Razorpay checkout is not available.');

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'MediScan AI',
        description: data.product?.name || 'Printable Prescription Summary',
        order_id: data.orderId,
        handler: async function (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) {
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
              setStatus({ type: 'success', text: 'Payment successful. Your printable prescription summary is unlocked for this chat.' });
              trackConversion('chat_micro_upsell_completed', { session_id: activeSessionId });
            } else {
              throw new Error(verifyData.error || 'Verification failed');
            }
          } catch {
            setStatus({ type: 'error', text: 'Payment received but verification is processing. Credits will appear shortly.' });
          }
        },
        theme: { color: '#8B5CF6' },
      };

      const win = window as unknown as Window & { Razorpay: new (opts: unknown) => { open: () => void } };
      const rzp = new win.Razorpay(options);
      rzp.open();
      trackConversion('chat_micro_upsell_started', { session_id: activeSessionId });
    } catch {
      setStatus({ type: 'error', text: 'Could not start checkout. Please try again.' });
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isVisible || isDismissed) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="relative mt-4 overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/10 to-indigo-500/10 p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(139,92,246,0.12)]"
        >
          <button
            onClick={() => setIsDismissed(true)}
            className="absolute right-3 top-3 text-white/30 hover:text-white/60 transition-colors text-xs"
          >
            ✕
          </button>

          <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet-500/15 blur-[50px]" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-xl shadow-inner">
                📋
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Get a Printable Prescription Summary</h4>
                <p className="text-xs text-white/50 mt-0.5">
                  PDF-ready formatted summary of this entire consultation. Share with your patient instantly.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-white">{formatPrice(49)}</span>
                <span className="text-xs text-white/30 line-through">{formatPrice(199)}</span>
              </div>
              <button
                onClick={handlePurchase}
                disabled={isProcessing}
                className="flex-1 sm:flex-none rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:shadow-violet-500/30 hover:scale-[1.03] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white mx-auto" />
                ) : (
                  'Get Summary'
                )}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {status && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
                  status.type === 'success'
                    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                    : 'border-amber-500/20 bg-amber-500/10 text-amber-400'
                }`}
              >
                {status.text}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
