'use client';

import { create } from 'zustand';
import { onValue, ref } from 'firebase/database';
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

interface CreditsApiResponse {
  success: boolean;
  credits: number;
}

const AUTH_WAIT_INTERVAL_MS = 250;
const AUTH_WAIT_ATTEMPTS = 12;

function isCreditsApiResponse(value: unknown): value is CreditsApiResponse {
  if (typeof value !== 'object' || value === null) return false;

  const response = value as { success?: unknown; credits?: unknown };
  return response.success === true && typeof response.credits === 'number' && Number.isFinite(response.credits);
}

function normalizeCredits(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;

  // RTDB normally returns numbers as numbers. Accept numeric strings as well so
  // older records created by import scripts do not make the capsule look empty.
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

async function getAuthenticatedUser(uid: string) {
  for (let attempt = 0; attempt < AUTH_WAIT_ATTEMPTS; attempt += 1) {
    const user = auth.currentUser;
    if (user?.uid === uid) return user;

    // Never send a token for a different account while auth is changing.
    if (user && user.uid !== uid) return null;

    await new Promise((resolve) => setTimeout(resolve, AUTH_WAIT_INTERVAL_MS));
  }

  return auth.currentUser?.uid === uid ? auth.currentUser : null;
}

/**
 * Fetch the balance through the authenticated server route. This is a fallback
 * for deployments where the browser cannot open an RTDB WebSocket, and it also
 * initializes the starter balance for accounts that have no billing node yet.
 */
async function fetchCreditsFromApi(uid: string): Promise<CreditsApiResponse | null> {
  const user = await getAuthenticatedUser(uid);
  if (!user) return null;

  try {
    const idToken = await user.getIdToken();
    const response = await fetch(`/api/billing/credits?uid=${encodeURIComponent(uid)}`, {
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Authorization: `Bearer ${idToken}` },
    });

    if (!response.ok) {
      console.warn(`[CreditStore] Credit API returned ${response.status}. Using RTDB when available.`);
      return null;
    }

    const payload: unknown = await response.json();
    return isCreditsApiResponse(payload) ? payload : null;
  } catch (error) {
    console.warn('[CreditStore] Credit API request failed. Using RTDB when available.', error);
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
    if (!uid) return;

    const data = await fetchCreditsFromApi(uid);
    if (!data || auth.currentUser?.uid !== uid) return;

    const current = get().credits;
    set({
      previousCredits: current,
      credits: data.credits,
      loading: false,
      _sourceIsRtdb: false,
    });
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
    if (typeof window === 'undefined' || !uid) {
      return () => {};
    }

    // A new account must never inherit the previous account's balance or the
    // previous RTDB/API winner. This also makes sign-out/sign-in reliable.
    set({
      credits: 0,
      loading: true,
      previousCredits: 0,
      animating: false,
      _sourceIsRtdb: false,
    });

    let active = true;
    let settled = false;
    let animationTimer: ReturnType<typeof setTimeout> | null = null;
    let loadingTimeout: ReturnType<typeof setTimeout> | null = null;

    const markSettled = () => {
      if (!active || settled) return;
      settled = true;
      if (loadingTimeout !== null) {
        clearTimeout(loadingTimeout);
        loadingTimeout = null;
      }
      set({ loading: false });
    };

    const triggerAnimation = (oldCredits: number, newCredits: number) => {
      if (!active) return;
      if (animationTimer !== null) clearTimeout(animationTimer);

      if (oldCredits !== newCredits) {
        set({ animating: true });
        animationTimer = setTimeout(() => {
          animationTimer = null;
          if (active) set({ animating: false });
        }, 1500);
      } else {
        animationTimer = null;
      }
    };

    // Start the API fallback immediately. It runs in parallel with RTDB so a
    // slow or blocked browser transport does not leave the balance at zero.
    void fetchCreditsFromApi(uid).then((data) => {
      if (!active) return;

      if (data && auth.currentUser?.uid === uid && !get()._sourceIsRtdb) {
        const current = get().credits;
        triggerAnimation(current, data.credits);
        set({
          previousCredits: current,
          credits: data.credits,
        });
      }
      markSettled();
    });

    loadingTimeout = setTimeout(() => {
      if (get().loading) {
        console.warn('[CreditStore] Credit loading timed out; showing the current balance.');
        markSettled();
      }
    }, 5000);

    let unsubscribe: () => void = () => {};

    try {
      const creditsRef = ref(rtdb, `billing/${uid}/credits`);
      unsubscribe = onValue(
        creditsRef,
        (snapshot: { val: () => unknown }) => {
          if (!active) return;

          const newCredits = normalizeCredits(snapshot.val());
          if (newCredits !== null) {
            const current = get().credits;
            triggerAnimation(current, newCredits);
            set({
              previousCredits: current,
              credits: newCredits,
              _sourceIsRtdb: true,
            });
          }
          markSettled();
        },
        (error: { message?: string }) => {
          if (active) {
            console.warn('[CreditStore] RTDB subscription failed; keeping the API fallback active.', error.message ?? error);
            markSettled();
          }
        },
      );
    } catch (error) {
      // A missing/invalid databaseURL should not crash the dashboard. The API
      // request above can still load the balance from the server.
      console.warn('[CreditStore] Could not create RTDB subscription; using the API fallback.', error);
      markSettled();
    }

    return () => {
      active = false;
      if (animationTimer !== null) clearTimeout(animationTimer);
      if (loadingTimeout !== null) clearTimeout(loadingTimeout);
      unsubscribe();
    };
  },
}));
