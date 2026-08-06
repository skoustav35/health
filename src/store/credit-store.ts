'use client';

import { create } from 'zustand';
import { ref, onValue } from 'firebase/database';
import { rtdb, auth } from '@/lib/firebase';

interface CreditState {
  credits: number;
  loading: boolean;
  isProcessing: boolean;
  previousCredits: number;
  animating: boolean;
  _sourceIsRtdb: boolean;
  subscribe: (uid: string) => () => void;
  setCredits: (credits: number) => void;
  refresh: (uid: string) => Promise<void>;
  setAnimating: (animating: boolean) => void;
  withCreditLock: <T>(operation: () => Promise<T>) => Promise<T>;
}

declare global {
  interface Window {
    __creditSubscriptions?: Set<string>;
  }
}

/**
 * Fetch credits from the authenticated API route.
 * Retries token acquisition for up to 3 seconds to handle race conditions where
 * subscribe() is called before Firebase Auth has fully populated currentUser.
 */
async function fetchCreditsFromApi(uid: string): Promise<{ success: boolean; credits: number } | null> {
  // Wait for auth.currentUser to become available (race condition with onAuthStateChanged)
  let user = auth.currentUser;
  if (!user) {
    // Poll briefly — auth state may still be propagating
    for (let i = 0; i < 6; i++) {
      await new Promise(r => setTimeout(r, 500));
      user = auth.currentUser;
      if (user) break;
    }
  }
  if (!user) return null;

  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`/api/billing/credits?uid=${uid}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export const useCreditStore = create<CreditState>((set, get) => ({
  credits: 0,
  loading: true,
  isProcessing: false,
  previousCredits: 0,
  animating: false,
  _sourceIsRtdb: false,
  setCredits: (credits: number) => set({ credits, loading: false }),
  refresh: async (uid: string) => {
    const data = await fetchCreditsFromApi(uid);
    if (data?.success && typeof data.credits === 'number') {
      set({ credits: data.credits, loading: false });
    }
  },
  setAnimating: (animating) => set({ animating }),
  withCreditLock: async <T>(operation: () => Promise<T>): Promise<T> => {
    if (get().isProcessing) {
      throw new Error('A credit operation is already in progress');
    }
    set({ isProcessing: true });
    try {
      return await operation();
    } finally {
      set({ isProcessing: false });
    }
  },
  subscribe: (uid: string) => {
    // Prevent duplicate subscriptions for the same uid
    if (window.__creditSubscriptions?.has(uid)) {
      return () => {};
    }
    window.__creditSubscriptions = new Set([...(window.__creditSubscriptions ?? []), uid]);

    const creditsRef = ref(rtdb, `billing/${uid}/credits`);

    let animationTimer: ReturnType<typeof setTimeout> | null = null;
    let loadingTimeout: ReturnType<typeof setTimeout> | null = null;
    let settled = false;

    const markSettled = () => {
      if (settled) return;
      settled = true;
      if (get().loading) {
        set({ loading: false });
      }
    };

    const triggerAnimation = (oldCredits: number, newCredits: number) => {
      if (animationTimer !== null) {
        clearTimeout(animationTimer);
        animationTimer = null;
      }
      if (oldCredits !== newCredits) {
        set({ animating: true });
        animationTimer = setTimeout(() => {
          animationTimer = null;
          set({ animating: false });
        }, 1500);
      }
    };

    // ---- Eager API fetch: runs immediately in parallel with the RTDB listener
    // so credits appear quickly even if the Realtime Database connection is slow
    // to establish or silently fails (e.g. WebSocket-only transport blocked).
    fetchCreditsFromApi(uid).then(data => {
      if (data?.success && typeof data.credits === 'number') {
        const current = get().credits;
        // Only adopt API credits when RTDB hasn't already delivered real data
        if (!get()._sourceIsRtdb) {
          triggerAnimation(current, data.credits);
          set({
            previousCredits: current,
            credits: data.credits,
          });
        }
      }
      markSettled();
    }).catch(() => {
      markSettled();
    });

    // ---- Safety net: if neither source resolves within 5 seconds, force
    // loading off. The eager API fetch should normally settle within 1-3 s;
    // this timer only fires when the network is completely unresponsive.
    loadingTimeout = setTimeout(() => {
      if (get().loading) {
        console.warn('[CreditStore] Loading timeout — forcing loading: false');
        markSettled();
      }
    }, 5000);

    // ---- Real-time Database listener: updates credits instantly when another
    // tab / server process changes the balance. Takes precedence over the API
    // snapshot once it arrives.
    const valueCallback = (snapshot: { val: () => unknown }) => {
      const newCredits = snapshot.val() as number | null;

      if (newCredits !== null && typeof newCredits === 'number') {
        const current = get().credits;
        triggerAnimation(current, newCredits);
        set({
          previousCredits: current,
          credits: newCredits,
          _sourceIsRtdb: true,
        });
      }
      markSettled();
    };

    const errorCallback = (error: { message: string }) => {
      console.debug('Credit RTDB listener error, API fetch already in progress:', error.message);
      markSettled();
    };

    // Subscribe to RTDB — onValue returns an unsubscribe function
    const unsubscribe = onValue(creditsRef, valueCallback, errorCallback);

    return () => {
      if (animationTimer !== null) {
        clearTimeout(animationTimer);
        animationTimer = null;
      }
      if (loadingTimeout !== null) {
        clearTimeout(loadingTimeout);
        loadingTimeout = null;
      }
      unsubscribe();
      window.__creditSubscriptions?.delete(uid);
    };
  },
}));
