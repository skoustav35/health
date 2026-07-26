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
 */
export function useFillViewport<T extends HTMLElement>(
  { minHeight = 480, bottomGap = 24 }: { minHeight?: number; bottomGap?: number } = {},
) {
  const ref = useRef<T>(null);
  const [height, setHeight] = useState<number | null>(null);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    const available = window.innerHeight - top - bottomGap;
    setHeight(Math.max(minHeight, Math.round(available)));
  }, [minHeight, bottomGap]);

  useEffect(() => {
    measure();

    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    // The stack above the chat can change height (banners appearing/closing).
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    if (observer && document.body) observer.observe(document.body);

    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      observer?.disconnect();
    };
  }, [measure]);

  return { ref, height };
}
