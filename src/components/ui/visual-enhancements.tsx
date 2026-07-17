'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { GlobalKeyframes } from '@/components/ui/global-keyframes';

// ============================================
// 1. ANIMATED GRADIENT BACKGROUND
// ============================================

interface AnimatedGradientBgProps {
  children: React.ReactNode;
  className?: string;
  intensity?: 'low' | 'medium' | 'high';
}

const intensityOpacity: Record<string, string> = {
  low: 'opacity-[0.07]',
  medium: 'opacity-[0.14]',
  high: 'opacity-[0.22]',
};

export function AnimatedGradientBg({
  children,
  className = '',
  intensity = 'medium',
}: AnimatedGradientBgProps) {
  return (
    <>
      <GlobalKeyframes />
      <div className={`relative overflow-hidden ${className}`}>
        <div
          className={`absolute inset-0 -z-10 ${intensityOpacity[intensity]}`}
          style={{
            background:
              'linear-gradient(135deg, #22d3ee 0%, #a855f7 33%, #10b981 66%, #22d3ee 100%)',
            backgroundSize: '400% 400%',
            animation: 'gradient-rotate 12s ease infinite',
          }}
        />
        {children}
      </div>
    </>
  );
}

// ============================================
// 2. GLOW CARD
// ============================================

interface GlowCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}

export function GlowCard({
  children,
  className = '',
  glowColor = '#22d3ee',
}: GlowCardProps) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      setMousePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    },
    [],
  );

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl transition-all duration-300 ${className}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        boxShadow: isHovered
          ? `radial-gradient(400px circle at ${mousePos.x}px ${mousePos.y}px, ${glowColor}18, transparent 60%)`
          : 'none',
      }}
    >
      {isHovered && (
        <div
          className="pointer-events-none absolute inset-0 z-0 rounded-2xl transition-opacity duration-500"
          style={{
            background: `radial-gradient(300px circle at ${mousePos.x}px ${mousePos.y}px, ${glowColor}15, transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

// ============================================
// 3. CELEBRATION PARTICLES
// ============================================

interface CelebrationParticlesProps {
  active: boolean;
  particleCount?: number;
  colors?: string[];
}

const defaultColors = ['#22d3ee', '#a855f7', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6'];

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

export function CelebrationParticles({
  active,
  particleCount = 24,
  colors = defaultColors,
}: CelebrationParticlesProps) {
  const particles = useMemo(() => {
    return Array.from({ length: particleCount }, (_, i) => {
      const r = seededRandom;
      const angle = r(i * 3 + 1) * 360;
      const distance = 40 + r(i * 3 + 2) * 100;
      const dx = Math.cos((angle * Math.PI) / 180) * distance;
      const rot = -180 + r(i * 3 + 3) * 360;
      return {
        id: i,
        color: colors[i % colors.length],
        left: 40 + r(i * 7) * 20,
        size: 4 + r(i * 11) * 6,
        delay: r(i * 13) * 0.3,
        duration: 0.8 + r(i * 17) * 0.6,
        dx: `${dx}px`,
        rot: `${rot}deg`,
        shape: r(i * 19) > 0.5 ? 'rounded-full' : 'rounded-sm',
      };
    });
  }, [particleCount, colors]);

  return (
    <AnimatePresence>
        {active && (
          <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
            {particles.map((p) => (
              <div
                key={p.id}
                className={`absolute ${p.shape}`}
                style={{
                  left: `${p.left}%`,
                  bottom: '40%',
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  '--dx': p.dx,
                  '--rot': p.rot,
                  animation: `particle-fly ${p.duration}s ease-out ${p.delay}s forwards`,
                  opacity: 0,
                  animationFillMode: 'forwards',
                } as React.CSSProperties}
              />
            ))}
          </div>
        )}
    </AnimatePresence>
  );
}

// ============================================
// 4. SHIMMER TEXT
// ============================================

interface ShimmerTextProps {
  children: React.ReactNode;
  className?: string;
  shimmerColor?: string;
}

export function ShimmerText({
  children,
  className = '',
  shimmerColor = 'rgba(255,255,255,0.35)',
}: ShimmerTextProps) {
  return (
    <span
        className={`relative inline-block bg-clip-text text-transparent ${className}`}
        style={{
          backgroundImage: `linear-gradient(
            90deg,
            currentColor 0%,
            currentColor 40%,
            ${shimmerColor} 50%,
            currentColor 60%,
            currentColor 100%
          )`,
          backgroundSize: '200% 100%',
          animation: 'shimmer-sweep 3s ease-in-out infinite',
          WebkitBackgroundClip: 'text',
        }}
      >
        {children}
    </span>
  );
}

// ============================================
// 5. FLOATING ORB
// ============================================

interface FloatingOrbProps {
  color?: string;
  size?: number;
  className?: string;
}

export function FloatingOrb({
  color = '#22d3ee',
  size = 200,
  className = '',
}: FloatingOrbProps) {
  return (
    <div
      className={`pointer-events-none absolute rounded-full blur-3xl ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: `${color}18`,
        animation: 'orb-orbit 14s ease-in-out infinite',
        willChange: 'transform',
      }}
    />
  );
}

// ============================================
// 6. PULSE RING
// ============================================

interface PulseRingProps {
  color?: string;
  className?: string;
}

export function PulseRing({ color = '#22d3ee', className = '' }: PulseRingProps) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="absolute inset-0 rounded-full"
            style={{
              border: `2px solid ${color}`,
              animation: `pulse-expand 2.4s ease-out infinite`,
              animationDelay: `${i * 0.8}s`,
            }}
          />
        ))}
    </div>
  );
}

// ============================================
// 7. GRADIENT BORDER
// ============================================

interface GradientBorderProps {
  children: React.ReactNode;
  className?: string;
  gradient?: string;
}

const defaultGradient = 'conic-gradient(from var(--angle, 0deg), #22d3ee, #a855f7, #10b981, #22d3ee)';

export function GradientBorder({
  children,
  className = '',
  gradient,
}: GradientBorderProps) {
  return (
    <div
      className={`relative rounded-2xl p-[1px] ${className}`}
      style={{
        background: gradient || defaultGradient,
        animation: 'border-spin 4s linear infinite',
        '--angle': '0deg',
      } as React.CSSProperties}
    >
      <div className="relative rounded-2xl bg-[#0a1628] backdrop-blur-xl">
        {children}
      </div>
    </div>
  );
}

// ============================================
// 8. SCORE RING (SVG)
// ============================================

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
}

export function ScoreRing({
  score,
  size = 100,
  strokeWidth = 8,
  color = '#22d3ee',
  label,
}: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, score));

  const motionScore = useMotionValue(0);
  const springScore = useSpring(motionScore, {
    stiffness: 80,
    damping: 18,
    mass: 1,
  });

  const strokeDashoffset = useTransform(
    springScore,
    (v) => circumference - (v / 100) * circumference,
  );

  useEffect(() => {
    motionScore.set(clampedScore);
  }, [clampedScore, motionScore]);

  const displayScore = useTransform(springScore, (v) => Math.round(v));

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          style={{ strokeDashoffset }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-lg font-bold"
          style={{ color }}
        >
          {displayScore}
        </motion.span>
        {label && (
          <span className="mt-0.5 text-[10px] uppercase tracking-wider text-white/40">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
