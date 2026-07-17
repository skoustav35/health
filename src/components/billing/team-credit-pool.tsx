'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { auth } from '@/lib/firebase';

export function TeamCreditPool() {
  const { user } = useAuthStore();
  const refreshCredits = useCreditStore((s) => s.refresh);
  const [poolBalance, setPoolBalance] = useState<number | null>(null);
  const [members, setMembers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [depositAmount, setDepositAmount] = useState(0);
  const [isDepositing, setIsDepositing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) return;
        const res = await fetch('/api/billing/team-pool', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelled && res.ok) {
          const data = await res.json();
          if (data.success) {
            setPoolBalance(data.balance);
            setMembers(data.members || []);
          }
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [user?.uid]);

  const handleDeposit = async () => {
    if (depositAmount <= 0 || isDepositing) return;
    setIsDepositing(true);
    setMessage(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/billing/team-pool', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'deposit', amount: depositAmount }),
      });
      const data = await res.json();
      if (data.success) {
        setPoolBalance(data.balance);
        setMessage({ type: 'success', text: `Deposited ${depositAmount} credits to pool!` });
        setDepositAmount(0);
        await refreshCredits(user?.uid ?? '');
      } else {
        setMessage({ type: 'error', text: 'Deposit failed' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Deposit failed' });
    } finally {
      setIsDepositing(false);
    }
  };

  const handleWithdraw = async (amount: number) => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/billing/team-pool', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'withdraw', amount, targetUid: user?.uid }),
      });
      const data = await res.json();
      if (data.success) {
        setPoolBalance(data.balance);
        setMessage({ type: 'success', text: `Withdrew ${amount} credits from pool!` });
        await refreshCredits(user?.uid ?? '');
      } else {
        setMessage({ type: 'error', text: 'Insufficient pool balance' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Withdraw failed' });
    }
  };

  if (loading) {
    return (
      <div className="mt-8 rounded-3xl border border-white/[0.06] bg-white/[0.03] p-6 backdrop-blur-xl">
        <div className="flex items-center justify-center py-8">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400" />
        </div>
      </div>
    );
  }

  if (poolBalance === null) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-8 rounded-3xl border border-white/[0.06] bg-gradient-to-br from-violet-500/5 to-cyan-500/5 p-6 backdrop-blur-xl"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-lg">
          👥
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">Team Credit Pool</h3>
          <p className="text-xs text-white/50">Share credits with your clinic team</p>
        </div>
      </div>

      {/* Pool Balance */}
      <div className="mb-6 rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4 text-center">
        <p className="text-[10px] uppercase tracking-widest text-violet-300/70">Pool Balance</p>
        <p className="text-3xl font-black text-white mt-1">{poolBalance}</p>
        <p className="text-xs text-white/40 mt-0.5">credits shared across {members.length || 1} team member{(members.length || 1) > 1 ? 's' : ''}</p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Deposit */}
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
          <p className="text-xs font-bold text-white mb-3">Deposit to Pool</p>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={depositAmount || ''}
              onChange={(e) => setDepositAmount(Math.max(0, parseInt(e.target.value) || 0))}
              placeholder="Amount"
              className="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-white/30 outline-none focus:border-violet-400/50"
            />
            <button
              onClick={handleDeposit}
              disabled={isDepositing || depositAmount <= 0}
              className="rounded-lg bg-gradient-to-r from-violet-500 to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-lg transition-all hover:scale-105 disabled:opacity-50"
            >
              {isDepositing ? '...' : 'Deposit'}
            </button>
          </div>
        </div>

        {/* Quick Withdraw */}
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
          <p className="text-xs font-bold text-white mb-3">Quick Withdraw</p>
          <div className="flex gap-2">
            {[10, 25, 50].map((amt) => (
              <button
                key={amt}
                onClick={() => handleWithdraw(amt)}
                disabled={poolBalance < amt}
                className="flex-1 rounded-lg bg-white/5 border border-white/10 py-2 text-xs font-bold text-white transition-all hover:bg-white/10 hover:border-cyan-400/30 disabled:opacity-30"
              >
                {amt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Message */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className={`mt-4 rounded-xl px-4 py-2 text-xs font-medium ${
              message.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
