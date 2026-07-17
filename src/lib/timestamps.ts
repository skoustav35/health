export type TimestampLike = unknown;

export function timestampToDate(timestamp: TimestampLike): Date | null {
  if (!timestamp) return null;

  if (timestamp instanceof Date) {
    return Number.isNaN(timestamp.getTime()) ? null : timestamp;
  }

  if (typeof timestamp === 'number') {
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof timestamp === 'string') {
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof timestamp !== 'object') return null;

  const maybeTimestamp = timestamp as {
    toMillis?: unknown;
    seconds?: unknown;
  };

  if (typeof maybeTimestamp.toMillis === 'function') {
    const date = new Date(maybeTimestamp.toMillis());
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof maybeTimestamp.seconds === 'number') {
    const date = new Date(maybeTimestamp.seconds * 1000);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

export function formatTimestamp(timestamp: TimestampLike, fallback = 'Pending'): string {
  return timestampToDate(timestamp)?.toLocaleString() ?? fallback;
}
