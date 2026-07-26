'use client';

import { create } from 'zustand';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { ensureUserInitialized } from '@/lib/auth';
import { doc, getDoc } from 'firebase/firestore';
import { UserDocument, SubscriptionTier } from '@/types';
import { getEffectiveTier } from '@/lib/subscription';

interface AuthState {
  user: User | null;
  dbUser: UserDocument | null;
  loading: boolean;
  subscriptionTier: SubscriptionTier;
  setUser: (user: User | null) => void;
  setDbUser: (dbUser: UserDocument | null) => void;
  setLoading: (loading: boolean) => void;
  initialize: () => () => void;
  refreshDbUser: () => Promise<void>;
}

// Track which UIDs have already been initialized to avoid redundant calls
const _initializedUids = new Set<string>();

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  dbUser: null,
  loading: true,
  subscriptionTier: 'free' as SubscriptionTier,
  setUser: (user) => set({ user, loading: false }),
  setDbUser: (dbUser) => set({
    dbUser,
    subscriptionTier: dbUser
      ? getEffectiveTier(dbUser.subscriptionTier, dbUser.subscriptionExpiresAt)
      : 'free',
  }),
  setLoading: (loading) => set({ loading }),
  refreshDbUser: async () => {
    const { user } = useAuthStore.getState();
    if (user) {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const dbUser = userDoc.data() as UserDocument;
          set({
            dbUser,
            subscriptionTier: getEffectiveTier(dbUser.subscriptionTier, dbUser.subscriptionExpiresAt),
          });
        }
      } catch (e) {
        console.error("Failed to refresh dbUser:", e);
      }
    }
  },
  initialize: () => {
    const unsubscribe = onAuthStateChanged(
      auth, 
      async (user) => {
        if (user) {
          // Set user state immediately so AuthGuard renders children
          let dbUser: UserDocument | null = null;
          try {
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
              dbUser = userDoc.data() as UserDocument;
            }
          } catch (e) {
            console.warn("Firestore user doc fetch failed (non-blocking):", e);
          }
          set({
            user,
            dbUser,
            subscriptionTier: dbUser
              ? getEffectiveTier(dbUser.subscriptionTier, dbUser.subscriptionExpiresAt)
              : 'free',
            loading: false,
          });

          // Fire-and-forget: ensure doc + credits exist (already done on login, this is just a safety net)
          if (!_initializedUids.has(user.uid)) {
            _initializedUids.add(user.uid);
            ensureUserInitialized(user).catch((e) =>
              console.warn("Background ensureUserInitialized failed:", e)
            );
          }
        } else {
          _initializedUids.clear();
          set({ user: null, dbUser: null, loading: false });
        }
      },
      (error) => {
        console.error('Firebase Auth Error:', error);
        set({ loading: false });
      }
    );
    return unsubscribe;
  },
}));
