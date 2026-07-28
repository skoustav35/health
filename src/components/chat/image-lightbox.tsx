'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

/** Portal mounting is a static client/server fact — nothing to subscribe to. */
const subscribeNoop = () => () => {};

interface ImageLightboxProps {
  src: string | null;
  alt: string;
  onClose: () => void;
}

/**
 * Full-bleed preview for attached medical images.
 *
 * Rendered through a portal to `document.body`. The chat tab animates
 * `transform` and sets `will-change`, both of which make an ancestor the
 * containing block for `position: fixed` descendants — so without the portal
 * this overlay would be positioned against (and clipped by) the chat shell
 * instead of the viewport.
 */
export function ImageLightbox({ src, alt, onClose }: ImageLightboxProps) {
  // Portals need a DOM target, which doesn't exist during SSR. This returns
  // false on the server and during hydration, then true on the client — with no
  // setState-in-effect cascade.
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);

  // Prevent the page behind the overlay from scrolling while it's open.
  useEffect(() => {
    if (!src) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [src]);

  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [src, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {src && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-6 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`Preview of ${alt}`}
        >
          <motion.div
            className="relative max-h-full max-w-4xl"
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              className="max-h-[80vh] w-auto rounded-2xl border border-white/10 object-contain shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
            />
            <div className="mt-3 flex items-center justify-between gap-4">
              <p className="truncate text-xs text-white/50">{alt}</p>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/70 outline-none transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:ring-2 focus-visible:ring-cyan-400/60"
              >
                Close (Esc)
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
