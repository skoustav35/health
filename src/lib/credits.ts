import 'server-only';

import { adminRtdb } from '@/lib/firebase-admin';

export const STARTER_FREE_CREDITS = 5;

interface BillingNode {
  credits?: unknown;
  lastUpdated?: unknown;
  initializedAt?: unknown;
  starterGrantCredits?: unknown;
  processedTransactions?: unknown;
  [key: string]: unknown;
}

interface CreditMutationResult {
  success: boolean;
  balance: number;
}

function isBillingNode(value: unknown): value is BillingNode {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toBillingNode(value: unknown): BillingNode {
  return isBillingNode(value) ? { ...value } : {};
}

function toCreditNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;

  // Accept legacy/imported RTDB values stored as numeric strings. New writes
  // still normalize the field back to a number.
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function normalizeCredits(value: number): number {
  return Number(value.toFixed(2));
}

function hasProcessedTransaction(node: BillingNode, transactionId: string | undefined): boolean {
  return Boolean(
    transactionId &&
      node.processedTransactions &&
      typeof node.processedTransactions === 'object' &&
      (node.processedTransactions as Record<string, unknown>)[transactionId],
  );
}

function withProcessedTransaction(node: BillingNode, transactionId: string | undefined, now: number) {
  if (!transactionId) {
    return {};
  }

  return {
    processedTransactions: {
      ...(typeof node.processedTransactions === 'object' && node.processedTransactions !== null
        ? node.processedTransactions as Record<string, unknown>
        : {}),
      [transactionId]: now,
    },
  };
}

function assertCreditAmount(amount: number): void {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Credit amount must be a positive number. Received: ${amount}`);
  }
}

export async function getCreditBalance(uid: string): Promise<number> {
  const snapshot = await adminRtdb.ref(`billing/${uid}/credits`).get();
  return toCreditNumber(snapshot.val()) ?? 0;
}

export async function initializeStarterCredits(uid: string): Promise<{
  initialized: boolean;
  balance: number;
}> {
  const now = Date.now();
  const billingRef = adminRtdb.ref(`billing/${uid}`);

  const result = await billingRef.transaction((current: unknown) => {
    const node = toBillingNode(current);
    const existingCredits = toCreditNumber(node.credits);

    if (existingCredits !== null) {
      return undefined;
    }

    return {
      ...node,
      credits: STARTER_FREE_CREDITS,
      lastUpdated: now,
      initializedAt: toCreditNumber(node.initializedAt) ?? now,
      starterGrantCredits: toCreditNumber(node.starterGrantCredits) ?? STARTER_FREE_CREDITS,
    };
  });

  const value = result.snapshot.val() as BillingNode | null;
  return {
    initialized: result.committed,
    balance: toCreditNumber(value?.credits) ?? (await getCreditBalance(uid)),
  };
}

export async function debitCredits(uid: string, amount: number, transactionId?: string): Promise<CreditMutationResult> {
  assertCreditAmount(amount);

  const now = Date.now();
  const billingRef = adminRtdb.ref(`billing/${uid}`);

  // Pre-fetch to warm the cache. This prevents the transaction's initial local pass
  // from receiving `null` and prematurely aborting when the user actually has credits.
  const snapshot = await billingRef.get();
  const initialNode = toBillingNode(snapshot.val());
  const initialCredits = toCreditNumber(initialNode.credits) ?? 0;

  if (initialCredits < amount) {
    return { success: false, balance: initialCredits };
  }

  const result = await billingRef.transaction((current: unknown) => {
    // Firebase Admin SDK often does an initial local pass with `current === null`.
    // We use our pre-fetched `initialNode` in that case to prevent aborting early.
    // If it's a dummy pass, the server will reject the mismatched hash and retry with real data.
    const node = toBillingNode(current === null ? initialNode : current);
    if (hasProcessedTransaction(node, transactionId)) {
      return undefined;
    }
    const currentCredits = toCreditNumber(node.credits) ?? 0;

    if (currentCredits < amount) {
      return undefined;
    }

    return {
      ...node,
      credits: normalizeCredits(currentCredits - amount),
      lastUpdated: now,
      ...withProcessedTransaction(node, transactionId, now),
    };
  });

  if (!result.committed) {
    const value = result.snapshot.val() as BillingNode | null;
    if (hasProcessedTransaction(toBillingNode(value), transactionId)) {
      return { success: true, balance: toCreditNumber(value?.credits) ?? 0 };
    }
    return { success: false, balance: await getCreditBalance(uid) };
  }

  const value = result.snapshot.val() as BillingNode | null;
  return { success: true, balance: toCreditNumber(value?.credits) ?? 0 };
}

export async function addCredits(uid: string, amount: number, transactionId?: string): Promise<CreditMutationResult> {
  assertCreditAmount(amount);

  const now = Date.now();
  const billingRef = adminRtdb.ref(`billing/${uid}`);

  const result = await billingRef.transaction((current: unknown) => {
    const node = toBillingNode(current);
    if (hasProcessedTransaction(node, transactionId)) {
      return undefined;
    }

    const currentCredits = toCreditNumber(node.credits) ?? 0;

    return {
      ...node,
      credits: normalizeCredits(currentCredits + amount),
      lastUpdated: now,
      ...withProcessedTransaction(node, transactionId, now),
    };
  });

  const value = result.snapshot.val() as BillingNode | null;

  if (!result.committed && hasProcessedTransaction(toBillingNode(value), transactionId)) {
    // The original mutation completed; callers can safely retry after a network failure.
    return {
      success: true,
      balance: toCreditNumber(value?.credits) ?? 0,
    };
  }

  return {
    success: result.committed,
    balance: toCreditNumber(value?.credits) ?? 0,
  };
}

// ====== TEAM CREDIT POOL ======

function poolRef(clinicId: string) {
  return adminRtdb.ref(`billing/clinic_${clinicId}/pool`);
}

export async function getPoolBalance(clinicId: string): Promise<number> {
  const snapshot = await poolRef(clinicId).child('credits').get();
  return toCreditNumber(snapshot.val()) ?? 0;
}

export async function depositToPool(clinicId: string, amount: number, transactionId?: string): Promise<CreditMutationResult> {
  assertCreditAmount(amount);
  const now = Date.now();
  const ref = poolRef(clinicId);

  const result = await ref.transaction((current: unknown) => {
    const node = toBillingNode(current);
    if (hasProcessedTransaction(node, transactionId)) return undefined;
    const currentCredits = toCreditNumber(node.credits) ?? 0;
    return {
      ...node,
      credits: normalizeCredits(currentCredits + amount),
      lastUpdated: now,
      ...withProcessedTransaction(node, transactionId, now),
    };
  });

  const value = result.snapshot.val() as BillingNode | null;
  if (!result.committed && hasProcessedTransaction(toBillingNode(value), transactionId)) {
    return { success: true, balance: toCreditNumber(value?.credits) ?? 0 };
  }
  return { success: result.committed, balance: toCreditNumber(value?.credits) ?? 0 };
}

export async function withdrawFromPool(clinicId: string, amount: number, transactionId?: string): Promise<CreditMutationResult> {
  assertCreditAmount(amount);
  const now = Date.now();
  const ref = poolRef(clinicId);

  const snapshot = await ref.get();
  const initialCredits = toCreditNumber(toBillingNode(snapshot.val()).credits) ?? 0;
  if (initialCredits < amount) return { success: false, balance: initialCredits };

  const result = await ref.transaction((current: unknown) => {
    const node = toBillingNode(current);
    if (hasProcessedTransaction(node, transactionId)) return undefined;
    const currentCredits = toCreditNumber(node.credits) ?? 0;
    if (currentCredits < amount) return undefined;
    return {
      ...node,
      credits: normalizeCredits(currentCredits - amount),
      lastUpdated: now,
      ...withProcessedTransaction(node, transactionId, now),
    };
  });

  const value = result.snapshot.val() as BillingNode | null;
  if (!result.committed && hasProcessedTransaction(toBillingNode(value), transactionId)) {
    return { success: true, balance: toCreditNumber(value?.credits) ?? 0 };
  }
  return { success: result.committed, balance: toCreditNumber(value?.credits) ?? 0 };
}

/**
 * Transfers a clinician's own balance into their clinic pool. RTDB cannot make a
 * cross-path transaction, so both legs carry durable idempotency keys. A retry
 * always completes the same transfer instead of creating or losing credits.
 */
export async function transferCreditsToPool(
  uid: string,
  clinicId: string,
  amount: number,
  operationId: string,
): Promise<CreditMutationResult> {
  assertCreditAmount(amount);
  const debit = await debitCredits(uid, amount, `team_pool_debit_${operationId}`);
  if (!debit.success) return debit;

  const deposit = await depositToPool(clinicId, amount, `team_pool_credit_${operationId}`);
  return deposit.success ? deposit : { success: false, balance: deposit.balance };
}

/**
 * Returns pooled credits only to the authenticated clinician. Both legs are
 * idempotent so a timeout can be retried safely without duplicating credits.
 */
export async function transferCreditsFromPool(
  uid: string,
  clinicId: string,
  amount: number,
  operationId: string,
): Promise<CreditMutationResult> {
  assertCreditAmount(amount);
  const withdrawal = await withdrawFromPool(clinicId, amount, `team_pool_debit_${operationId}`);
  if (!withdrawal.success) return withdrawal;

  const credit = await addCredits(uid, amount, `team_pool_credit_${operationId}`);
  return credit.success ? { success: true, balance: withdrawal.balance } : { success: false, balance: withdrawal.balance };
}

export async function getPoolMembers(clinicId: string): Promise<string[]> {
  try {
    const snapshot = await poolRef(clinicId).child('members').get();
    const val = snapshot.val();
    return Array.isArray(val) ? val as string[] : [];
  } catch {
    return [];
  }
}

export async function addPoolMember(clinicId: string, uid: string): Promise<boolean> {
  const ref = poolRef(clinicId).child('members');
  try {
    await ref.transaction((current: unknown) => {
      const members = Array.isArray(current) ? [...(current as string[])] : [];
      if (!members.includes(uid)) members.push(uid);
      return members;
    });
    return true;
  } catch {
    return false;
  }
}
