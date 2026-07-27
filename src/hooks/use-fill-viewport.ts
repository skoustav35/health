'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Sizes an element to consume exactly the space between its own top edge and
 * the bottom of the viewport.
 *
 * The dashboard shell renders a variable stack above the tab content (sticky
 * header, nav, streak tracker, and an activation checklist that only some
 * users see), so a static `100vh - Xrem` height would either clip the composer
 * or leave dead space. Measuring the real offset keeps the chat transcript
 * self-scrolling and the composer glued to the bottom in every layout.
 *
 * On mobile the visual viewport (not `window.innerHeight`) is the honest
 * number once the browser chrome collapses or an on-screen keyboard opens, so
 * we prefer it when available and re-measure on its resize/scroll events.
 */
export function useFillViewport<T extends HTMLElement>(
  { minHeight = 420, bottomGap = 12 }: { minHeight?: number; bottomGap?: number } = {},
) {
  const ref = useRef<T>(null);
  const [height, setHeight] = useState<number | null>(null);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    // visualViewport reflects collapsed mobile browser chrome + keyboards.
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const available = viewportHeight - top - bottomGap;
    const next = Math.max(minHeight, Math.round(available));
    setHeight((prev) => (prev === next ? prev : next));
  }, [minHeight, bottomGap]);

  useEffect(() => {
    measure();

    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);

    // On-screen keyboards and collapsing mobile chrome only move the visual
    // viewport — window resize never fires for them on iOS Safari.
    const vv = window.visualViewport;
    vv?.addEventListener('resize', measure);
    vv?.addEventListener('scroll', measure);

    // The stack above the chat can change height (banners appearing/closing).
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    if (observer && document.body) observer.observe(document.body);

    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      vv?.removeEventListener('resize', measure);
      vv?.removeEventListener('scroll', measure);
      observer?.disconnect();
    };
  }, [measure]);

  return { ref, height };
}
