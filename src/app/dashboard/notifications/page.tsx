'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'success' | 'info' | 'warning' | 'referral';
  read: boolean;
}

const initialNotifications: Notification[] = [
  {
    id: '1',
    title: 'Referral Reward Earned',
    message: 'Dr. Priya Sharma signed up using your link. +5 credits added.',
    time: '2m ago',
    type: 'referral',
    read: false,
  },
  {
    id: '2',
    title: 'Credits Added',
    message: 'Your Top-Up of 100 credits has been successfully processed.',
    time: '1h ago',
    type: 'success',
    read: false,
  },
  {
    id: '3',
    title: 'New Case Analyzed',
    message: 'AI Diagnostic report for Patient #4821 is ready for review.',
    time: 'Yesterday',
    type: 'info',
    read: true,
  },
  {
    id: '4',
    title: 'Streak Milestone',
    message: 'You’ve maintained a 7-day streak! Bonus credits awarded.',
    time: '2 days ago',
    type: 'success',
    read: true,
  },
];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const unreadCount = notifications.filter(n => !n.read).length;

  const filteredNotifications = filter === 'unread'
    ? notifications.filter(n => !n.read)
    : notifications;

  const markAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'referral': return '🎁';
      case 'success': return '✅';
      case 'warning': return '⚠️';
      default: return '📬';
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Notifications</h1>
          <p className="mt-1 text-sm text-white/60">
            {unreadCount} unread • Stay updated with your activity
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 hover:bg-white/10 disabled:opacity-40"
          >
            Mark all read
          </button>
          <button
            onClick={clearAll}
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/20"
          >
            Clear all
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex gap-2 border-b border-white/10 pb-2">
        {(['all', 'unread'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
              filter === f
                ? 'bg-white/10 text-white'
                : 'text-white/50 hover:text-white/80'
            }`}
          >
            {f === 'all' ? 'All' : 'Unread'}
            {f === 'unread' && unreadCount > 0 && (
              <span className="ml-1.5 rounded-full bg-cyan-500 px-1.5 py-px text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        <AnimatePresence>
          {filteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-white/[0.02] py-20 text-center">
              <div className="text-6xl opacity-40">🔔</div>
              <p className="mt-4 text-lg font-medium text-white/60">All caught up!</p>
              <p className="text-sm text-white/40">No new notifications right now.</p>
            </div>
          ) : (
            filteredNotifications.map((notif, index) => (
              <motion.div
                key={notif.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => markAsRead(notif.id)}
                className={`group flex cursor-pointer items-start gap-4 rounded-2xl border p-5 transition-all hover:border-white/20 ${
                  notif.read
                    ? 'border-white/5 bg-white/[0.015]'
                    : 'border-cyan-500/20 bg-cyan-500/[0.04]'
                }`}
              >
                <div className="mt-1 text-2xl">{getIcon(notif.type)}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-white">{notif.title}</h3>
                    <span className="text-xs text-white/40">{notif.time}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-white/70">{notif.message}</p>
                  {!notif.read && (
                    <div className="mt-2 inline-block rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-400">
                      NEW
                    </div>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
