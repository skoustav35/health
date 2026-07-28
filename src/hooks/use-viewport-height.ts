'use client';

import { useEffect } from 'react';

/** CSS custom property published on `<html>` for layouts that must fit exactly. */
export const VIEWPORT_HEIGHT_VAR = '--app-vh';

/**
 * Publishes the *usable* viewport height as a CSS variable on `<html>`.
 *
 * Why a variable instead of measuring an element:
 *
 * The previous approach measured a single element's `getBoundingClientRect().top`
 * once at mount and froze the result into an inline pixel height. That number
 * silently went stale whenever the chrome stacked above the element changed
 * height — which is exactly what the dashboard does when the chat tab collapses
 * its header and nav — producing a chat workspace that was sometimes correct and
 * sometimes cropped, depending on whether the measurement happened before or
 * after the collapse animation.
 *
 * This hook has no element dependency at all: it only ever reports the viewport,
 * and the layout itself resolves the remaining space with flexbox. A number that
 * doesn't depend on layout can't be invalidated by layout.
 *
 * `visualViewport` (not `innerHeight`) is the honest number once mobile browser
 * chrome collapses or an on-screen keyboard opens, and its resize/scroll events
 * fire reliably in those cases.
 */
export function useViewportHeight(): void {
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let last = '';

    const apply = () => {
      frame = 0;
      const vv = window.visualViewport;
      // Round to whole pixels so sub-pixel jitter from pinch-zoom or a
      // settling keyboard never triggers a re-layout storm.
      const height = Math.round(vv?.height ?? window.innerHeight);
      if (!height) return;
      const next = `${height}px`;
      if (next === last) return;
      last = next;
      root.style.setProperty(VIEWPORT_HEIGHT_VAR, next);
    };

    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(apply);
    };

    apply();

    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);

    const vv = window.visualViewport;
    vv?.addEventListener('resize', schedule);
    vv?.addEventListener('scroll', schedule);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      vv?.removeEventListener('resize', schedule);
      vv?.removeEventListener('scroll', schedule);
      root.style.removeProperty(VIEWPORT_HEIGHT_VAR);
    };
  }, []);
}
