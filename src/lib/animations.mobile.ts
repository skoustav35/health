import { Variants, Transition } from 'framer-motion';

export const appleSpring: Transition = { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 };
export const appleGentle: Transition = { type: 'spring', stiffness: 280, damping: 30 };
export const appleSnappy: Transition = { type: 'spring', stiffness: 520, damping: 34 };
export const appleSmooth: Transition = { type: 'spring', stiffness: 320, damping: 30 };

export const mobilePageVariant: Variants = {
  initial: { opacity: 0, y: 16, filter: 'blur(8px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)', transition: appleGentle },
  exit: { opacity: 0, y: -8, filter: 'blur(8px)', transition: { duration: 0.18 } },
};

export const mobileCardStagger: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.06, delayChildren: 0.08 } },
};

export const mobileCardVariant: Variants = {
  initial: { opacity: 0, y: 18, scale: 0.97, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', transition: appleGentle },
};

export const mobileSheetVariant: Variants = {
  initial: { y: '100%' },
  animate: { y: 0, transition: appleSpring },
  exit: { y: '100%', transition: { duration: 0.24 } },
};

export const mobileTabIndicator: Transition = { type: 'spring', stiffness: 500, damping: 32 };

export const mobileBottomBarVariant: Variants = {
  initial: { y: 80, opacity: 0 },
  animate: { y: 0, opacity: 1, transition: appleSpring },
  exit: { y: 80, opacity: 0, transition: { duration: 0.2 } },
};
