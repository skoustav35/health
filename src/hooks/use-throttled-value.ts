'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Throttles a rapidly-changing value to at most one update per `delayMs`.
 *
 * Used by the chat transcript so a streamed assistant string can be rendered as
 * real markdown *while* it streams: the expensive `react-markdown` parse runs on
 * a throttled copy (~70ms) while the live caret keeps animating at 60fps.
 *
 * Guarantees the *final* value always lands — a trailing timer flushes the last
 * update even when the source stops changing mid-window, so no tokens are ever
 * dropped from the rendered output.
 *
 * Purely presentational: it never touches the stream itself, only how often the
 * accumulated text is handed to the renderer.
 */
export function useThrottledValue<T>(value: T, delayMs = 70): T {
  const [throttled, setThrottled] = useState(value);
  const lastRun = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const now = Date.now();
    const elapsed = now - lastRun.current;

    if (elapsed >= delayMs) {
      lastRun.current = now;
      setThrottled(value);
      return;
    }

    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      lastRun.current = Date.now();
      setThrottled(value);
    }, delayMs - elapsed);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [value, delayMs]);

  return throttled;
}
