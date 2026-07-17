'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { user, loading, initialize } = useAuthStore();

  useEffect(() => {
    const unsubscribe = initialize();
    return () => unsubscribe();
  }, [initialize]);

  // We need to use useEffect here, otherwise we get "Cannot update a component (`Router`) while rendering a different component"
  // This MUST be placed before the `if (loading)` early return to satisfy the Rules of Hooks.
  useEffect(() => {
    if (!loading && !user) {
      window.location.href = '/login';
    }
  }, [user, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center bg-mesh">
        <motion.div
          className="flex flex-col items-center gap-6"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="relative">
            <motion.div
              className="absolute inset-0 bg-cyan-500/40 blur-[30px] rounded-full"
              animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-600 flex items-center justify-center shadow-[0_0_40px_rgba(34,211,238,0.3)] border border-white/20"
              animate={{ rotate: [0, 90, 180, 270, 360], borderRadius: ["16px", "32px", "16px"] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            >
              <motion.span 
                className="text-3xl font-extrabold text-white drop-shadow-lg"
                animate={{ rotate: [0, -90, -180, -270, -360] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                M
              </motion.span>
            </motion.div>
          </div>
          <motion.div
            className="flex flex-col items-center gap-2"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            <p className="text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-400 tracking-widest uppercase">
              Initializing MediScan AI
            </p>
            <div className="flex gap-1">
              <motion.div className="w-1.5 h-1.5 rounded-full bg-cyan-400" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0 }} />
              <motion.div className="w-1.5 h-1.5 rounded-full bg-violet-400" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }} />
              <motion.div className="w-1.5 h-1.5 rounded-full bg-fuchsia-400" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }} />
            </div>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return null; // Return null while the effect triggers the redirect
  }

  return <>{children}</>;
}
