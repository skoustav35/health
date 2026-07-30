'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(false);
  const [pendingSync, setPendingSync] = useState(0);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      // Simulate sync
      if (pendingSync > 0) {
        setTimeout(() => setPendingSync(0), 2000);
      }
    };
    const handleOffline = () => {
      setIsOffline(true);
      // Mock some pending items
      setPendingSync(Math.floor(Math.random() * 3) + 1);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    if (!navigator.onLine) {
      handleOffline();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [pendingSync]);

  return (
    <AnimatePresence>
      {(isOffline || pendingSync > 0) && (
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
          className="fixed top-0 inset-x-0 z-[120] flex justify-center pointer-events-none"
        >
          <div className={`mt-2 px-4 py-2 rounded-full border shadow-lg backdrop-blur-md flex items-center gap-3 text-xs font-bold pointer-events-auto ${
            isOffline ? 'bg-amber-500/90 border-amber-400/50 text-amber-950' : 'bg-emerald-500/90 border-emerald-400/50 text-emerald-950'
          }`}>
            {isOffline ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m2 2 20 20"/><path d="M8.53 8.53A9 9 0 0 1 12 8c4.97 0 9 4.03 9 9 0 1.15-.22 2.25-.62 3.26"/><path d="M2.21 15.34C3.15 11.23 6.94 8.08 11.5 8c1.39-.02 2.72.23 3.94.69"/><path d="M5.41 5.41C7.26 3.86 9.53 3 12 3c4.97 0 9 4.03 9 9 0 1.09-.2 2.14-.56 3.12"/><path d="M12 20h.01"/>
                </svg>
                Offline • {pendingSync} visit{pendingSync > 1 ? 's' : ''} saved locally
              </>
            ) : (
              <>
                <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                </svg>
                Syncing {pendingSync} pending item{pendingSync > 1 ? 's' : ''}...
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
