'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { doc, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const HEALTH_TIPS = [
  "Stay hydrated: Drink at least 8 glasses of water today.",
  "Quick stretch: Take 5 minutes to stretch your back and neck.",
  "Eye rest: Follow the 20-20-20 rule to reduce digital eye strain.",
  "Mindful breathing: Try 3 deep breaths before your next patient.",
  "Posture check: Ensure your screen is at eye level.",
  "Walk it out: Take a brisk 10-minute walk during your break.",
  "Healthy snack: Grab some almonds or a piece of fruit."
];

export function DailyStreakTracker() {
  const { dbUser, user, setDbUser } = useAuthStore();
  const [justLeveledUp, setJustLeveledUp] = useState(false);
  const levelUpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tipOfTheDay = useSyncExternalStore(
    () => () => {},
    () => HEALTH_TIPS[new Date().getDay()],
    () => HEALTH_TIPS[0],
  );

  useEffect(() => {
    return () => {
      if (levelUpTimerRef.current) {
        clearTimeout(levelUpTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!user || !dbUser) return;
    
    const today = new Date();
    // Use local timezone date string (YYYY-MM-DD)
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    // Guard: skip if already updated today or if a transaction is in-flight
    if (dbUser.lastActiveDate === todayStr) return;
    
    // Mark as in-flight to prevent double-fire in React Strict Mode
    const inFlightKey = `streak_updating_${user.uid}`;
    if ((globalThis as unknown as Record<string, boolean>)[inFlightKey]) return;
    (globalThis as unknown as Record<string, boolean>)[inFlightKey] = true;
    
    let isMounted = true;

    const userRef = doc(db, 'users', user.uid);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    runTransaction(db, async (t) => {
      const docSnap = await t.get(userRef);
      if (!docSnap.exists()) return null;
      
      const data = docSnap.data();
      if (data.lastActiveDate === todayStr) {
        return null; // Already updated by another client
      }

      const currentStreak = data.dailyStreak || 0;
      let nextStreak = 1;
      if (data.lastActiveDate === yesterdayStr) {
        nextStreak = currentStreak + 1;
      }

      t.update(userRef, {
        lastActiveDate: todayStr,
        dailyStreak: nextStreak
      });

      return nextStreak;
    }).then(finalStreak => {
      if (!isMounted || finalStreak === null) return;
      
      // Read fresh dbUser from store to avoid stale closure
      const currentDbUser = useAuthStore.getState().dbUser;
      if (currentDbUser) {
        setDbUser({ ...currentDbUser, lastActiveDate: todayStr, dailyStreak: finalStreak });

        // Trigger animation if streak increased
        if (finalStreak > (currentDbUser.dailyStreak || 0) && finalStreak > 1) {
          setJustLeveledUp(true);
          if (levelUpTimerRef.current) {
            clearTimeout(levelUpTimerRef.current);
          }
          levelUpTimerRef.current = setTimeout(() => {
            if (isMounted) {
              setJustLeveledUp(false);
            }
          }, 4000);
        }
      }

      // BUG FIX: Removed auto-claim at milestones. The StreakRewardTracker component
      // handles manual claiming with proper transaction safety. Auto-claiming here
      // caused confusing UX where users saw both an alert and a claimable button.
    }).then(() => {
      delete (globalThis as unknown as Record<string, boolean>)[inFlightKey];
    }).catch(err => {
      console.error("Failed to update streak:", err);
      delete (globalThis as unknown as Record<string, boolean>)[inFlightKey];
    });
    return () => {
      isMounted = false;
      delete (globalThis as unknown as Record<string, boolean>)[inFlightKey];
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, dbUser?.lastActiveDate, setDbUser]);

  if (!dbUser) return null;

  const streak = dbUser.dailyStreak || 0;
  const nextMilestone = streak < 5 ? 5 : streak < 15 ? 15 : streak < 30 ? 30 : null;
  
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-2xl border border-white/5 bg-gradient-to-br from-[#0a0e1a]/80 to-[#12182b]/80 p-5 backdrop-blur-md shadow-lg relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl" />
      <div className="flex items-center gap-4 relative z-10">
        <div className="relative">
          <motion.div 
            animate={justLeveledUp ? { 
              scale: [1, 1.3, 1],
              rotate: [0, 15, -15, 0]
            } : {}}
            transition={{ duration: 0.5 }}
            className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl shadow-inner ${streak > 0 ? 'bg-gradient-to-br from-orange-400 to-red-500' : 'bg-white/5'}`}
          >
            🔥
          </motion.div>
          
          <AnimatePresence>
            {justLeveledUp && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0 }}
                animate={{ opacity: 1, y: -20, scale: 1 }}
                exit={{ opacity: 0, scale: 0 }}
                className="absolute -top-6 -right-4 bg-yellow-400 text-black text-[10px] font-bold px-2 py-1 rounded-full shadow-lg"
              >
                +1 Day!
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        <div className="flex-1">
          <h4 className="text-sm font-bold text-white">Daily Diagnostic Streak</h4>
          <div className="mt-1 flex items-center gap-2">
            <span className={`text-xl font-black ${streak > 0 ? 'text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500' : 'text-white/40'}`}>
              {streak} {streak === 1 ? 'Day' : 'Days'}
            </span>
            <span className="text-xs text-white/50">
              {nextMilestone ? `Reach ${nextMilestone} days to earn free AI credits.` : 'You are a streak master!'}
            </span>
          </div>
          
          {/* Progress bar to next milestone */}
          {nextMilestone && (
            <div className="mt-3 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-gradient-to-r from-orange-400 to-red-500"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((streak / nextMilestone) * 100, 100)}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
          )}
        </div>
      </div>

      {/* 7-Day Heatmap & Tip */}
      <div className="mt-5 border-t border-white/10 pt-4 flex flex-col md:flex-row gap-4 justify-between items-center relative z-10">
        <div className="flex gap-1.5">
          {Array.from({ length: 7 }).map((_, i) => {
            const daysAgo = 6 - i;
            const isActive = streak > daysAgo;
            const d = new Date();
            d.setDate(d.getDate() - daysAgo);
            const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
            return (
              <div key={i} className="flex flex-col items-center gap-1">
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all ${
                  isActive ? 'bg-gradient-to-br from-orange-400 to-red-500 text-white shadow-lg' : 'bg-white/5 text-white/30'
                }`}>
                  {isActive ? '✓' : ''}
                </div>
                <span className="text-[9px] text-white/40 uppercase tracking-wider">{dayName}</span>
              </div>
            );
          })}
        </div>
        <div className="text-xs text-white/60 bg-white/5 px-3 py-2 rounded-lg italic flex-1 w-full text-center md:text-right">
          💡 {tipOfTheDay}
        </div>
      </div>
    </motion.div>
  );
}
