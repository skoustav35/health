'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';

/**
 * Keeps the credit balance connected independently of the desktop/mobile shell.
 * The credit capsule is rendered by both shells, so the subscription must live
 * above that branching point as well.
 */
export function CreditSync() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const subscribe = useCreditStore((state) => state.subscribe);

  useEffect(() => {
    if (!uid) return;
    return subscribe(uid);
  }, [uid, subscribe]);

  return null;
}
