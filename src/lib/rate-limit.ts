import { adminRtdb } from '@/lib/firebase-admin';

export interface RateLimitConfig {
  maxTokens: number;
  refillRate: number;
  identifier: string;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  retryAfterMs?: number;
}

export async function checkRateLimit(config: RateLimitConfig): Promise<RateLimitResult> {
  const { maxTokens, refillRate, identifier } = config;
  const now = Date.now();
  const safeIdentifier = identifier.replace(/[\.\#\$\/\[\]]/g, '_');
  const ref = adminRtdb.ref(`rate_limits/${safeIdentifier}`);

  let result;
  try {
    result = await ref.transaction((current: unknown) => {
      let entry: { tokens: number; lastRefill: number };

      if (typeof current !== 'object' || current === null) {
        entry = { tokens: maxTokens, lastRefill: now };
      } else {
        entry = current as { tokens: number; lastRefill: number };
      }

      const elapsed = (now - entry.lastRefill) / 1000;
      let tokens = Math.min(maxTokens, entry.tokens + elapsed * refillRate);

      if (tokens < 1) {
        return undefined;
      }

      tokens -= 1;
      return { tokens, lastRefill: now };
    });
  } catch {
    console.warn('[RateLimit] RTDB unavailable, failing closed');
    return { success: false, remaining: 0, retryAfterMs: 5000 };
  }

  if (!result.committed) {
    try {
      const snapshot = await ref.get();
      const entry = snapshot.val();
      if (entry && entry.tokens < 1) {
        const retryAfterMs = Math.ceil((1 - entry.tokens) / refillRate * 1000);
        return { success: false, remaining: 0, retryAfterMs };
      }
    } catch {
      console.warn('[RateLimit] RTDB get failed after aborted transaction, failing closed');
      return { success: false, remaining: 0, retryAfterMs: 5000 };
    }
    return { success: false, remaining: 0, retryAfterMs: 1000 };
  }

  const value = result.snapshot.val();
  if (!value || typeof value.tokens !== 'number') {
    return { success: true, remaining: maxTokens };
  }
  return { success: true, remaining: Math.floor(value.tokens) };
}
