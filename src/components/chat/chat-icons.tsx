'use client';

/**
 * Chat iconography.
 *
 * Emoji were previously used for glyphs (🧬 ⚕️ 🩺 …). They render at different
 * sizes, weights and colours on every OS/browser, can't inherit `currentColor`,
 * and sit inconsistently on the baseline — which reads as unfinished next to the
 * crisp stroked SVGs used elsewhere in the dashboard. These are a single
 * optically-matched set: 24px grid, 1.75 stroke, round caps/joins.
 */

type IconProps = {
  className?: string;
  size?: number;
  strokeWidth?: number;
};

function Svg({
  className = '',
  size = 16,
  strokeWidth = 1.75,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Caduceus-ish medical mark used for the assistant identity. */
export function IconStethoscope(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M4.5 3v5a4.5 4.5 0 0 0 9 0V3" />
      <path d="M3 3h3M12 3h3" />
      <path d="M9 12.5v2a5.5 5.5 0 0 0 11 0v-1" />
      <circle cx="20" cy="10.5" r="2" />
    </Svg>
  );
}

export function IconShieldCheck(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </Svg>
  );
}

export function IconClock(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </Svg>
  );
}

export function IconLock(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="3.5" y="10.5" width="17" height="10.5" rx="2.5" />
      <path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5" />
    </Svg>
  );
}

export function IconFileText(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M14 2.5H7A2 2 0 0 0 5 4.5v15a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7.5Z" />
      <path d="M14 2.5v5h5" />
      <path d="M9 13h6M9 17h4" />
    </Svg>
  );
}

export function IconPlus(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function IconPaperclip(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </Svg>
  );
}

export function IconMic(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="9" y="2" width="6" height="11" rx="3" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <path d="M12 19v3" />
    </Svg>
  );
}

export function IconSend(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M21.5 2.5 11 13" />
      <path d="M21.5 2.5 15 21.5 11 13 2.5 9l19-6.5Z" />
    </Svg>
  );
}

export function IconCopy(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="9" y="9" width="12.5" height="12.5" rx="2.5" />
      <path d="M5 15H4.5A2.5 2.5 0 0 1 2 12.5v-8A2.5 2.5 0 0 1 4.5 2h8A2.5 2.5 0 0 1 15 4.5V5" />
    </Svg>
  );
}

export function IconCheck(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="m4.5 12.5 5 5 10-11" />
    </Svg>
  );
}

export function IconRefresh(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </Svg>
  );
}

export function IconArrowDown(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 5v14M19 12l-7 7-7-7" />
    </Svg>
  );
}

export function IconChevronRight(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="m9 5 7 7-7 7" />
    </Svg>
  );
}

export function IconClose(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M18 6 6 18M6 6l12 12" />
    </Svg>
  );
}

export function IconAlert(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5h.01" />
    </Svg>
  );
}

export function IconImage(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </Svg>
  );
}

export function IconSparkle(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="M12 8.5a3.5 3.5 0 0 0 3.5 3.5A3.5 3.5 0 0 0 12 15.5 3.5 3.5 0 0 0 8.5 12 3.5 3.5 0 0 0 12 8.5Z" />
    </Svg>
  );
}

export function IconMicroscope(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M6 21h12" />
      <path d="M9 21v-3a5 5 0 0 0 5-5" />
      <path d="M10.5 4.5 8 7l3.5 3.5L14 8Z" />
      <path d="m12.5 9.5 2 2" />
      <path d="M14 13a5 5 0 0 0-1.5-6" />
      <path d="M5 21a9 9 0 0 1 4-7.5" />
    </Svg>
  );
}

export function IconClipboardList(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
      <path d="M9 10h6M9 14h6M9 18h3" />
    </Svg>
  );
}

export function IconPulse(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M2.5 12h4l2-5 3.5 10 2.5-5h7" />
    </Svg>
  );
}

/** Enter focus mode — arrows pushing outward to the corners. */
export function IconExpand(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M9 3.5H3.5V9M15 3.5h5.5V9M9 20.5H3.5V15M15 20.5h5.5V15" />
    </Svg>
  );
}

/** Leave focus mode — arrows pulling inward. */
export function IconCollapse(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3.5 9H9V3.5M20.5 9H15V3.5M3.5 15H9v5.5M20.5 15H15v5.5" />
    </Svg>
  );
}

export function IconChevronDown(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="m5 9 7 7 7-7" />
    </Svg>
  );
}

export function IconChevronUp(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="m5 15 7-7 7 7" />
    </Svg>
  );
}

export function IconThumbUp(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M7 21V10.5l4.2-7.2a1.4 1.4 0 0 1 2.6.7V9h4.6a2 2 0 0 1 1.96 2.4l-1.3 7A2 2 0 0 1 17.1 20H7Z" />
      <path d="M7 10.5H4.5A1.5 1.5 0 0 0 3 12v7a1.5 1.5 0 0 0 1.5 1.5H7" />
    </Svg>
  );
}

export function IconThumbDown(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M17 3v10.5l-4.2 7.2a1.4 1.4 0 0 1-2.6-.7V15H5.6a2 2 0 0 1-1.96-2.4l1.3-7A2 2 0 0 1 6.9 4H17Z" />
      <path d="M17 13.5h2.5A1.5 1.5 0 0 0 21 12V5a1.5 1.5 0 0 0-1.5-1.5H17" />
    </Svg>
  );
}

/** Markdown mark — bracket pair around a down-caret. */
export function IconMarkdown(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <path d="M6 15V9l3 3.5L12 9v6" />
      <path d="M15.5 9v4.5M15.5 13.5 17.5 15l2-1.5" />
    </Svg>
  );
}

export function IconSlash(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M15.5 3.5 8.5 20.5" />
    </Svg>
  );
}

export function IconMore(p: IconProps) {
  return (
    <Svg {...p} strokeWidth={p.strokeWidth ?? 2.4}>
      <path d="M5 12h.01M12 12h.01M19 12h.01" />
    </Svg>
  );
}
