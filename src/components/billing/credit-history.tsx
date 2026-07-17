'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { auth } from '@/lib/firebase';
import { TransactionItem } from '@/types';

export const CreditHistory = () => {
  const { user } = useAuthStore();
  const [filter, setFilter] = useState('all');
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchTransactions = async () => {
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) return;
        const res = await fetch('/api/billing/transactions', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.success) {
          setTransactions(data.transactions);
        }
      } catch {
        // silently fail
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchTransactions();
    return () => { cancelled = true; };
  }, [user]);

  const filteredHistory = transactions.filter(
    h => filter === 'all' || h.type === filter
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today, ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday, ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Transaction History</h2>
          <p className="text-white/60 text-sm mt-1">View your credit usage and purchases</p>
        </div>
        
        <div className="flex bg-white/5 p-1 rounded-lg border border-white/10 overflow-x-auto scrollbar-hide">
          {['all', 'usage', 'purchase', 'bonus'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap transition-all ${
                filter === f ? 'bg-cyan-500/20 text-cyan-400 shadow-sm' : 'text-white/60 hover:text-white/90'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-strong rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-white/40">
            <div className="inline-block w-6 h-6 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
            <p className="mt-2">Loading transactions...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-8 text-center text-white/40">No transactions found for this filter.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {filteredHistory.map((item, i) => (
              <motion.div 
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="p-4 sm:p-5 flex items-center justify-between hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    item.type === 'usage' ? 'bg-red-500/10 text-red-400' :
                    item.type === 'purchase' ? 'bg-cyan-500/10 text-cyan-400' :
                    'bg-emerald-500/10 text-emerald-400'
                  }`}>
                    {item.type === 'usage' ? '📊' : item.type === 'purchase' ? '💳' : '🎁'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{item.desc}</p>
                    <p className="text-xs text-white/40 mt-0.5">{formatDate(item.date)}</p>
                  </div>
                </div>
                
                <div className={`text-lg font-bold tabular-nums ${
                  item.amount > 0 ? 'text-emerald-400' : 'text-white'
                }`}>
                  {item.amount > 0 ? '+' : ''}{item.amount}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
