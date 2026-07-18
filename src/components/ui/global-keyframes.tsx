'use client';

import { useEffect, useRef } from 'react';

const allKeyframes = `
@keyframes gradient-rotate {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

@keyframes particle-fly {
  0% {
    transform: translateY(0) translateX(0) scale(1) rotate(0deg);
    opacity: 1;
  }
  100% {
    transform: translateY(-180px) translateX(var(--dx)) scale(0.2) rotate(var(--rot));
    opacity: 0;
  }
}

@keyframes shimmer-sweep {
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
}

@keyframes orb-orbit {
  0%   { transform: translate(0, 0) scale(1); }
  25%  { transform: translate(30px, -20px) scale(1.05); }
  50%  { transform: translate(-10px, -40px) scale(0.95); }
  75%  { transform: translate(-30px, -10px) scale(1.02); }
  100% { transform: translate(0, 0) scale(1); }
}

@keyframes pulse-expand {
  0% {
    transform: scale(0.5);
    opacity: 0.7;
    border-width: 2px;
  }
  100% {
    transform: scale(2.5);
    opacity: 0;
    border-width: 0.5px;
  }
}

@keyframes border-spin {
  0%   { --angle: 0deg; }
  100% { --angle: 360deg; }
}
`;

export function GlobalKeyframes() {
  const injected = useRef(false);

  useEffect(() => {
    if (injected.current) return;
    injected.current = true;

    const style = document.createElement('style');
    style.setAttribute('data-global-keyframes', '');
    style.textContent = allKeyframes;
    document.head.appendChild(style);

    return () => {
      style.remove();
      injected.current = false;
    };
  }, []);

  return null;
}
