import { Variants, Transition } from 'framer-motion';

// ============================================
// SPRING TRANSITIONS
// ============================================
export const springTransition: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
};

export const smoothTransition: Transition = {
  type: 'spring',
  stiffness: 200,
  damping: 25,
  mass: 0.8,
};

export const gentleTransition: Transition = {
  type: 'spring',
  stiffness: 120,
  damping: 20,
};

// ============================================
// PAGE / TAB TRANSITIONS (with blur filter)
// ============================================
export const tabContentVariants: Variants = {
  initial: {
    opacity: 0,
    x: 20,
    filter: 'blur(8px)',
  },
  animate: {
    opacity: 1,
    x: 0,
    filter: 'blur(0px)',
  },
  exit: {
    opacity: 0,
    x: -20,
    filter: 'blur(8px)',
  },
};

export const slideInVariants: Variants = {
  initial: { opacity: 0, x: 50, filter: 'blur(4px)' },
  animate: { opacity: 1, x: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, x: -50, filter: 'blur(4px)' },
};

// ============================================
// FADE VARIANTS
// ============================================
export const fadeVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

// ============================================
// SCALE VARIANTS
// ============================================
export const scaleVariants: Variants = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.8 },
};

// ============================================
// STAGGER CHILDREN (GPU-accelerated)
// ============================================
export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.05,
    },
  },
};

export const staggerItem: Variants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    willChange: 'transform, opacity',
    transition: { type: 'spring', stiffness: 300, damping: 24 },
  },
};

// ============================================
// 3D CARD FLIP
// ============================================
export const cardFlipVariants: Variants = {
  front: { rotateY: 0 },
  back: { rotateY: 180 },
};

// ============================================
// CREDIT CAPSULE — Multi-Stage Kinetic Bounce
// ============================================
export const creditBounceVariants: Variants = {
  idle: { scale: 1 },
  bounce: {
    scale: [1, 1.25, 0.95, 1],
    transition: { duration: 0.6, ease: [0.36, 0, 0.66, -0.56] },
  },
};

// ============================================
// CREDIT CAPSULE — Ring Pulse Expansion
// ============================================
export const ringPulseVariants: Variants = {
  initial: { scale: 1, opacity: 0.6, borderWidth: '2px' },
  pulse: {
    scale: [1, 1.8, 2.2],
    opacity: [0.6, 0.3, 0],
    borderWidth: ['2px', '1px', '0px'],
    transition: { duration: 1, ease: 'easeOut' },
  },
};

// ============================================
// CREDIT CAPSULE — Glow Pulse
// ============================================
export const glowPulse: Variants = {
  idle: {
    boxShadow: '0 0 0px rgba(34, 211, 238, 0)',
    scale: 1,
  },
  glow: {
    boxShadow: [
      '0 0 0px rgba(34, 211, 238, 0)',
      '0 0 25px rgba(34, 211, 238, 0.6)',
      '0 0 45px rgba(34, 211, 238, 0.3)',
      '0 0 0px rgba(34, 211, 238, 0)',
    ],
    scale: [1, 1.25, 0.95, 1],
    transition: { duration: 1.2, ease: 'easeInOut' },
  },
};

// ============================================
// PROGRESS BAR — Spring Physics
// ============================================
export const progressBarVariants: Variants = {
  initial: { width: '0%' },
  animate: (probability: number) => ({
    width: `${probability}%`,
    transition: {
      type: 'spring',
      stiffness: 80,
      damping: 15,
      delay: 0.3,
    },
  }),
};

// ============================================
// OVERLAY
// ============================================
export const overlayVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

// ============================================
// HERO SECTION — hidden/visible key aliases
// ============================================
export const heroContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.2 },
  },
};

export const heroFadeUp: Variants = {
  hidden: { opacity: 0, y: 40, filter: 'blur(12px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export const heroScaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 200, damping: 20 },
  },
};

// ============================================
// LIST ITEM HOVER
// ============================================
export const listItemHover = {
  scale: 1.01,
  backgroundColor: 'rgba(255, 255, 255, 0.05)',
  transition: { duration: 0.2 },
};

// ============================================
// BUTTON PRESS
// ============================================
export const buttonTap = {
  scale: 0.97,
};

// ============================================
// FLOATING ANIMATION
// ============================================
export const floatingAnimation = {
  y: [0, -8, 0],
  transition: {
    duration: 3,
    repeat: Infinity,
    ease: 'easeInOut' as const,
  },
};

// ============================================
// MEDICATION EXPANDER — Spring Height
// ============================================
export const medicationExpandVariants: Variants = {
  collapsed: {
    height: 0,
    opacity: 0,
    marginTop: 0,
    transition: {
      type: 'spring',
      stiffness: 300,
      damping: 30,
      opacity: { duration: 0.15 },
    },
  },
  expanded: {
    height: 'auto',
    opacity: 1,
    marginTop: 12,
    transition: {
      type: 'spring',
      stiffness: 250,
      damping: 28,
      opacity: { duration: 0.25, delay: 0.05 },
    },
  },
};

// ============================================
// URGENCY PULSE — Soft Amber Glow
// ============================================
export const urgencyPulseVariants: Variants = {
  idle: {
    boxShadow: '0 0 0px rgba(251, 191, 36, 0)',
  },
  pulse: {
    boxShadow: [
      '0 0 0px rgba(251, 191, 36, 0)',
      '0 0 12px rgba(251, 191, 36, 0.4)',
      '0 0 6px rgba(251, 191, 36, 0.15)',
      '0 0 0px rgba(251, 191, 36, 0)',
    ],
    transition: {
      duration: 2.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

// ============================================
// CONFIDENCE BADGE — Scale-In Spring
// ============================================
export const confidenceBadgeVariants: Variants = {
  initial: {
    scale: 0,
    opacity: 0,
  },
  animate: {
    scale: 1,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 400,
      damping: 20,
    },
  },
};

// ============================================
// TOOLTIP — Fade/Translate
// ============================================
export const tooltipVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 6,
    scale: 0.95,
    transition: { duration: 0.15 },
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 400,
      damping: 25,
    },
  },
};

// ============================================
// CLINIC — Staggered Treatment Cards
// ============================================
export const clinicStaggerContainer: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
    },
  },
};

export const fadeRiseVariant: Variants = {
  initial: {
    opacity: 0,
    y: 30,
    filter: 'blur(6px)',
  },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      type: 'spring',
      stiffness: 280,
      damping: 26,
    },
  },
};

// ============================================
// CHAT — Bubble Animations
// ============================================
export const chatBubbleUserVariant: Variants = {
  initial: {
    opacity: 0,
    x: 40,
    scale: 0.95,
    filter: 'blur(4px)',
  },
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      type: 'spring',
      stiffness: 350,
      damping: 25,
    },
  },
};

export const chatBubbleAIVariant: Variants = {
  initial: {
    opacity: 0,
    y: 20,
    scale: 0.95,
    filter: 'blur(4px)',
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      type: 'spring',
      stiffness: 350,
      damping: 25,
    },
  },
};

// ============================================
// CHAT — Evidence Drawer Expansion
// ============================================
export const evidenceDrawerVariant: Variants = {
  collapsed: {
    height: 0,
    opacity: 0,
    transition: {
      type: 'spring',
      stiffness: 300,
      damping: 30,
      opacity: { duration: 0.15 },
    },
  },
  expanded: {
    height: 'auto',
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 250,
      damping: 28,
      opacity: { duration: 0.25, delay: 0.08 },
    },
  },
};

// ============================================
// CHAT — SOAP Modal Entrance
// ============================================
export const soapModalVariant: Variants = {
  initial: {
    opacity: 0,
    scale: 0.88,
    y: 30,
    filter: 'blur(10px)',
  },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      type: 'spring',
      stiffness: 320,
      damping: 28,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.92,
    y: 20,
    filter: 'blur(8px)',
    transition: { duration: 0.2 },
  },
};

// ============================================
// CHAT — Session Countdown Pulse
// ============================================
export const sessionCountdownPulse: Variants = {
  idle: {
    boxShadow: '0 0 0px rgba(251, 191, 36, 0)',
  },
  active: {
    boxShadow: [
      '0 0 0px rgba(251, 191, 36, 0)',
      '0 0 8px rgba(251, 191, 36, 0.25)',
      '0 0 0px rgba(251, 191, 36, 0)',
    ],
    transition: {
      duration: 3,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

// ============================================
// CHAT — Suggestion Chip Hover
// ============================================
export const chipHoverVariant: Variants = {
  initial: { scale: 1, y: 0 },
  hover: {
    scale: 1.04,
    y: -2,
    transition: { type: 'spring', stiffness: 400, damping: 20 },
  },
  tap: { scale: 0.96 },
};

// ============================================
// CHAT — Dropzone Pulse Glow
// ============================================
export const dropzonePulseGlow: Variants = {
  idle: {
    boxShadow: '0 0 0px rgba(34, 211, 238, 0)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  active: {
    boxShadow: [
      '0 0 0px rgba(34, 211, 238, 0)',
      '0 0 20px rgba(34, 211, 238, 0.3)',
      '0 0 10px rgba(34, 211, 238, 0.15)',
      '0 0 0px rgba(34, 211, 238, 0)',
    ],
    borderColor: 'rgba(34, 211, 238, 0.5)',
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

// ============================================
// CLINIC — Confidence Ring Glow (Circular)
// ============================================
export const confidenceRingGlow: Variants = {
  initial: {
    boxShadow: '0 0 0px rgba(16, 185, 129, 0)',
    scale: 0.8,
    opacity: 0,
  },
  animate: {
    boxShadow: '0 0 18px rgba(16, 185, 129, 0.3)',
    scale: 1,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 300,
      damping: 22,
      delay: 0.2,
    },
  },
};

// ============================================
// REPORT LIST — Row Hover Elevation
// ============================================
export const reportRowHover = {
  y: -4,
  backgroundColor: 'rgba(255, 255, 255, 0.05)',
  transition: { type: 'spring' as const, stiffness: 400, damping: 25 },
};

// ============================================
// CHAT — Message Row Entrance (direction aware)
// ============================================
export const chatRowVariant: Variants = {
  initial: (fromUser: boolean) => ({
    opacity: 0,
    y: 14,
    x: fromUser ? 16 : -16,
    scale: 0.985,
  }),
  animate: {
    opacity: 1,
    y: 0,
    x: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 420, damping: 32, mass: 0.7 },
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.98,
    transition: { duration: 0.16 },
  },
};

// ============================================
// CHAT — Hover Action Toolbar
// ============================================
export const messageActionsVariant: Variants = {
  hidden: { opacity: 0, y: 4, scale: 0.94 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 500, damping: 30 },
  },
};

// ============================================
// CHAT — Jump-to-latest Pill
// ============================================
export const jumpPillVariant: Variants = {
  initial: { opacity: 0, y: 12, scale: 0.9 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 460, damping: 28 },
  },
  exit: { opacity: 0, y: 8, scale: 0.92, transition: { duration: 0.15 } },
};

// ============================================
// CHAT — Composer Focus / Drag States
// ============================================
export const composerVariant: Variants = {
  idle: {
    borderColor: 'rgba(255,255,255,0.10)',
    boxShadow: '0 8px 32px rgba(0,0,0,0.30)',
  },
  focus: {
    borderColor: 'rgba(34,211,238,0.42)',
    boxShadow: '0 12px 44px rgba(0,0,0,0.38), 0 0 34px rgba(34,211,238,0.14)',
    transition: { type: 'spring', stiffness: 320, damping: 30 },
  },
  drag: {
    borderColor: 'rgba(34,211,238,0.75)',
    boxShadow: '0 12px 48px rgba(0,0,0,0.40), 0 0 46px rgba(34,211,238,0.28)',
    transition: { type: 'spring', stiffness: 320, damping: 26 },
  },
};

// ============================================
// CHAT — Starter Card Grid
// ============================================
export const starterGridVariant: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.06, delayChildren: 0.12 } },
};

export const starterCardVariant: Variants = {
  initial: { opacity: 0, y: 18, filter: 'blur(6px)' },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { type: 'spring', stiffness: 300, damping: 26 },
  },
};

// ============================================
// CHAT v3 — Immersive console (append-only; existing exports untouched)
// ============================================

/**
 * Assistant/user turn entrance for the borderless reading column.
 * Softer than `chatRowVariant` (no horizontal travel) because turns now span
 * the full column width instead of arriving as bubbles from either edge.
 */
export const chatTurnVariant: Variants = {
  initial: (fromUser: boolean) => ({
    opacity: 0,
    y: 12,
    x: fromUser ? 10 : 0,
  }),
  animate: {
    opacity: 1,
    y: 0,
    x: 0,
    transition: { type: 'spring', stiffness: 400, damping: 34, mass: 0.7 },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.15 },
  },
};

/** In-flow meta row (timestamp + copy/regenerate/feedback) under each turn. */
export const chatMetaVariant: Variants = {
  hidden: { opacity: 0, y: 2 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 520, damping: 34 },
  },
};

/** Slash-command palette anchored above the composer. */
export const slashMenuVariant: Variants = {
  initial: { opacity: 0, y: 10, scale: 0.97 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 440, damping: 32 },
  },
  exit: { opacity: 0, y: 6, scale: 0.98, transition: { duration: 0.12 } },
};

/** Sticky day pill that fades in while scrolling a long transcript. */
export const dayPillVariant: Variants = {
  initial: { opacity: 0, y: -8, scale: 0.94 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 460, damping: 32 },
  },
  exit: { opacity: 0, y: -6, scale: 0.96, transition: { duration: 0.14 } },
};

/** Floating restore rail shown while focus mode hides the dashboard chrome. */
/** No CSS `filter` — ancestors with filter break backdrop-filter on glass chrome. */
export const focusRailVariant: Variants = {
  initial: { opacity: 0, y: -14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 380, damping: 30 },
  },
  exit: { opacity: 0, y: -10, transition: { duration: 0.16 } },
};

/** Composer dock entrance — rises into place under the transcript. */
export const composerDockVariant: Variants = {
  initial: { opacity: 0, y: 18 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 340, damping: 30, delay: 0.05 },
  },
};
