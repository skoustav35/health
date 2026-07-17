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
 * Fetch credits from the API route as a fallback when RTDB has no data or errors.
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
    const creditsRef = ref(rtdb, `billing/${uid}/credits`);

    let animationTimer: ReturnType<typeof setTimeout> | null = null;
    let apiFallbackDone = false;
    let loadingTimeout: ReturnType<typeof setTimeout> | null = null;

    // Prevent duplicate subscriptions for the same uid
    if (window.__creditSubscriptions?.has(uid)) {
      console.warn(`[CreditStore] Duplicate subscription detected for uid: ${uid}`);
    }
    window.__creditSubscriptions = new Set([...(window.__creditSubscriptions ?? []), uid]);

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

    /**
     * Fallback: fetch credits via authenticated API route.
     * Called when RTDB returns null or when the RTDB listener errors out.
     */
    const doApiFallback = () => {
      if (apiFallbackDone) return;
      apiFallbackDone = true;

      fetchCreditsFromApi(uid).then(data => {
        if (data?.success && typeof data.credits === 'number') {
          const current = get().credits;
          // Only update if RTDB hasn't already given us real credits
          if (!get()._sourceIsRtdb) {
            triggerAnimation(current, data.credits);
            set({
              previousCredits: current,
              credits: data.credits,
              loading: false,
            });
          }
        } else {
          // Even if the API fails, stop the loading spinner
          set({ loading: false });
        }
      }).catch(() => {
        set({ loading: false });
      });
    };

    // Safety net: if neither RTDB nor API resolves within 8s, stop loading
    loadingTimeout = setTimeout(() => {
      if (get().loading) {
        console.warn('[CreditStore] Loading timeout — forcing loading: false');
        doApiFallback();
      }
    }, 8000);

    // Store the original callbacks so we can cleanly unsubscribe
    const valueCallback = (snapshot: ReturnType<typeof import('firebase/database').ref> extends never ? never : Awaited<ReturnType<typeof import('firebase/database').ref>> extends never ? never : { val: () => unknown }) => {
      const newCredits = (snapshot as { val: () => number | null }).val() as number | null;

      if (newCredits !== null && typeof newCredits === 'number') {
        // RTDB has real data — use it as the source of truth
        const current = get().credits;
        triggerAnimation(current, newCredits);
        set({
          previousCredits: current,
          credits: newCredits,
          loading: false,
          _sourceIsRtdb: true,
        });
      } else {
        // RTDB node is null/empty — credits haven't been initialized yet,
        // or RTDB returned an empty snapshot. Fall back to the API.
        doApiFallback();
      }
    };

    const errorCallback = (error: { message: string }) => {
      // RTDB listener failed (permission denied, network issue, etc.)
      console.debug('Credit RTDB listener error, falling back to API:', error.message);
      doApiFallback();
    };

    // Subscribe to RTDB — onValue returns an unsubscribe function
    const unsubscribe = onValue(creditsRef, valueCallback, errorCallback);

    return () => {
      // Clean up timer on unsubscribe
      if (animationTimer !== null) {
        clearTimeout(animationTimer);
        animationTimer = null;
      }
      if (loadingTimeout !== null) {
        clearTimeout(loadingTimeout);
        loadingTimeout = null;
      }
      // Use the returned unsubscribe function (not off())
      unsubscribe();
      // Remove from tracking set
      window.__creditSubscriptions?.delete(uid);
    };
  },
}));
