'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  type: 'credit' | 'system' | 'clinic' | 'followup';
  link?: string;
  time: string;
}

const mockNotifications: Notification[] = [
  { id: '1', title: 'Low Credits', message: 'You have only 5 credits left. Top up soon to avoid interruption.', isRead: false, type: 'credit', link: '/dashboard/billing', time: '10m ago' },
  { id: '2', title: 'Follow-up Due', message: 'John Doe is due for a post-op review today.', isRead: false, type: 'followup', link: '/dashboard/follow-ups', time: '1h ago' },
  { id: '3', title: 'Clinic Invite Accepted', message: 'Dr. Smith has joined your virtual clinic.', isRead: true, type: 'clinic', link: '/dashboard/clinic', time: '2d ago' },
];

export function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const handleNotificationClick = (n: Notification) => {
    setNotifications(prev => prev.map(notif => notif.id === n.id ? { ...notif, isRead: true } : notif));
    setIsOpen(false);
    if (n.link) {
      router.push(n.link);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 transition-colors"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-lg ring-2 ring-[#0a0e1a]">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
            className="absolute right-0 mt-3 w-72 sm:w-80 rounded-2xl border border-white/10 bg-gradient-to-b from-[#13192b] to-[#0a0e1a] p-1 shadow-[0_10px_40px_rgba(0,0,0,0.5)] z-50 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
              <h3 className="font-bold text-white">Notifications</h3>
              {unreadCount > 0 && (
                <button onClick={markAllRead} className="text-xs font-semibold text-cyan-400 hover:text-cyan-300">
                  Mark all read
                </button>
              )}
            </div>
            
            <div className="max-h-80 overflow-y-auto scrollbar-thin p-2 space-y-1">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-white/40">No new notifications.</div>
              ) : (
                notifications.map(n => (
                  <button
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-left flex gap-3 p-3 rounded-xl transition-colors ${
                      n.isRead ? 'hover:bg-white/5 opacity-70' : 'bg-cyan-500/5 hover:bg-cyan-500/10 border border-cyan-500/10'
                    }`}
                  >
                    <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${n.isRead ? 'bg-transparent' : 'bg-cyan-400'}`} />
                    <div>
                      <div className="text-sm font-semibold text-white">{n.title}</div>
                      <div className="text-xs text-white/60 mt-0.5 line-clamp-2">{n.message}</div>
                      <div className="text-[10px] text-white/40 mt-1">{n.time}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
