'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { completeGoogleRedirectSignIn, isGoogleRedirectPending, signUpWithEmail, signInWithEmail, signInWithGoogle } from '@/lib/auth';
import { auth } from '@/lib/firebase';
import { useSearchParams } from 'next/navigation';
import { safeRedirect } from '@/lib/url-validation';

/* ─── Animated Particle ─── */
function FloatingParticle({ delay, x, y, size, color }: { delay: number; x: number; y: number; size: number; color: string }) {
  return (
    <motion.div
      className="absolute rounded-full"
      style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, background: color }}
      animate={{ y: [0, -30, 0], opacity: [0, 0.6, 0], scale: [0.5, 1, 0.5] }}
      transition={{ duration: 6, repeat: Infinity, delay, ease: 'easeInOut' }}
    />
  );
}

/* ─── Animated Grid Lines (Background) ─── */
function GridBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden opacity-[0.04]">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(34,211,238,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.3) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />
    </div>
  );
}

/* ─── Rotating Ring ─── */
function RotatingRing({ size, duration, delay, color }: { size: number; duration: number; delay: number; color: string }) {
  return (
    <motion.div
      className="absolute rounded-full border"
      style={{ width: size, height: size, borderColor: color, borderStyle: 'dashed', borderWidth: 1 }}
      animate={{ rotate: 360 }}
      transition={{ duration, repeat: Infinity, ease: 'linear', delay }}
    />
  );
}

/* ─── Pulse Dot ─── */
function PulseDot({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <motion.div
      className="absolute w-2 h-2 rounded-full bg-cyan-400"
      style={{ left: `${x}%`, top: `${y}%` }}
      animate={{ scale: [1, 2, 1], opacity: [0.3, 0.8, 0.3] }}
      transition={{ duration: 3, repeat: Infinity, delay, ease: 'easeInOut' }}
    />
  );
}

/* ─── Typewriter Tagline ─── */
function TypewriterText() {
  const words = ['Predict', 'Analyze', 'Diagnose', 'Heal'];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <span className="inline-block min-w-[180px] text-left">
      <AnimatePresence mode="wait">
        <motion.span
          key={words[index]}
          className="inline-block bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4 }}
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
      <motion.span
        className="inline-block w-[2px] h-[1em] bg-cyan-400 ml-1 align-middle"
        animate={{ opacity: [1, 0, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
      />
    </span>
  );
}

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/dashboard';
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => isGoogleRedirectPending());
  const [showPassword, setShowPassword] = useState(false);

  const handlePostAuth = useCallback(() => {
    safeRedirect(redirectTo);
  }, [redirectTo]);

  useEffect(() => {
    let active = true;

    if (auth.currentUser) {
      handlePostAuth();
      return () => {
        active = false;
      };
    }

    completeGoogleRedirectSignIn()
      .then((credential) => {
        if (!active) return;
        if (credential?.user || auth.currentUser) {
          handlePostAuth();
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Google sign-in failed');
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [handlePostAuth]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'signup') {
        await signUpWithEmail(email, password, displayName);
      } else {
        await signInWithEmail(email, password);
      }
      handlePostAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const credential = await signInWithGoogle();
      if (credential?.user) {
        handlePostAuth();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-[#060a14] overflow-hidden">
      {/* ═══════════════════════════════════════════
          LEFT PANEL — Hero / Motto
      ═══════════════════════════════════════════ */}
      <div className="relative hidden lg:flex lg:w-[55%] xl:w-[60%] flex-col items-center justify-center overflow-hidden">
        {/* Background layers */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#060a14] via-[#0a1628] to-[#0d0f1a]" />
        <GridBackground />

        {/* Ambient Orbs */}
        <motion.div
          className="absolute top-[10%] left-[15%] h-[500px] w-[500px] rounded-full bg-cyan-500/[0.07] blur-[120px]"
          animate={{ x: [0, 60, 0], y: [0, 40, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-[10%] right-[10%] h-[400px] w-[400px] rounded-full bg-violet-600/[0.06] blur-[100px]"
          animate={{ x: [0, -50, 0], y: [0, -30, 0], scale: [1, 1.2, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
        />
        <motion.div
          className="absolute top-[45%] left-[55%] h-[300px] w-[300px] rounded-full bg-emerald-500/[0.04] blur-[80px]"
          animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        />

        {/* Rotating Rings */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <motion.div className="relative" style={{ width: 500, height: 500 }}>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <RotatingRing size={500} duration={40} delay={0} color="rgba(34,211,238,0.06)" />
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <RotatingRing size={380} duration={30} delay={1} color="rgba(139,92,246,0.05)" />
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <RotatingRing size={260} duration={25} delay={2} color="rgba(16,185,129,0.04)" />
            </div>
          </motion.div>
        </div>

        {/* Floating Particles */}
        <FloatingParticle delay={0} x={15} y={20} size={3} color="rgba(34,211,238,0.5)" />
        <FloatingParticle delay={1.5} x={75} y={30} size={4} color="rgba(139,92,246,0.4)" />
        <FloatingParticle delay={3} x={40} y={70} size={2} color="rgba(16,185,129,0.4)" />
        <FloatingParticle delay={2} x={85} y={65} size={3} color="rgba(34,211,238,0.3)" />
        <FloatingParticle delay={4} x={25} y={80} size={5} color="rgba(139,92,246,0.3)" />
        <FloatingParticle delay={0.5} x={60} y={15} size={2} color="rgba(16,185,129,0.5)" />

        {/* Pulse Dots */}
        <PulseDot x={20} y={25} delay={0} />
        <PulseDot x={70} y={20} delay={1} />
        <PulseDot x={50} y={75} delay={2} />
        <PulseDot x={80} y={55} delay={0.5} />
        <PulseDot x={30} y={60} delay={1.5} />

        {/* Main Content — Hero */}
        <motion.div
          className="relative z-10 max-w-xl px-12 text-center"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Logo Mark */}
          <motion.div
            className="mx-auto mb-10 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-cyan-500/20 via-blue-500/10 to-violet-600/20 border border-cyan-500/20 shadow-[0_0_60px_-15px_rgba(34,211,238,0.3)] backdrop-blur-xl"
            animate={{ rotate: [0, 3, 0, -3, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className="text-4xl font-black bg-gradient-to-br from-cyan-300 to-violet-400 bg-clip-text text-transparent">M</span>
          </motion.div>

          {/* Main Tagline */}
          <motion.h1
            className="text-5xl xl:text-6xl font-extrabold leading-[1.1] tracking-tight text-white mb-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7 }}
          >
            <span className="block">The Future of</span>
            <span className="block mt-2">
              <TypewriterText />{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                Medicine
              </span>
            </span>
          </motion.h1>

          {/* Sub Tagline */}
          <motion.p
            className="text-lg text-white/40 leading-relaxed max-w-md mx-auto mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
          >
            AI-powered clinical intelligence that transforms patient data into{' '}
            <span className="text-cyan-400/80 font-medium">actionable diagnoses</span>,{' '}
            <span className="text-violet-400/80 font-medium">prognostic insights</span>, and{' '}
            <span className="text-emerald-400/80 font-medium">evidence-based treatment plans</span>.
          </motion.p>

          {/* Stats Row */}
          <motion.div
            className="flex items-center justify-center gap-8 mt-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
          >
            {[
              { value: '99.2%', label: 'Accuracy', color: 'text-cyan-400' },
              { value: '<3s', label: 'Analysis', color: 'text-blue-400' },
              { value: '50+', label: 'Conditions', color: 'text-violet-400' },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                className="text-center"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + i * 0.1 }}
              >
                <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-white/30 mt-1 uppercase tracking-widest">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>

          {/* Bottom CTA */}
          <motion.div
            className="mt-12 flex items-center justify-center gap-3 text-sm text-white/25"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
          >
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Trusted by healthcare professionals worldwide</span>
          </motion.div>
        </motion.div>
      </div>

      {/* ═══════════════════════════════════════════
          RIGHT PANEL — Auth Form
      ═══════════════════════════════════════════ */}
      <div className="relative flex w-full lg:w-[45%] xl:w-[40%] items-center justify-center px-6 py-12 overflow-hidden">
        {/* ── Aurora Background ── */}
        <div className="absolute inset-0">
          <motion.div
            className="absolute top-[-20%] right-[-10%] h-[700px] w-[700px] rounded-full bg-gradient-to-br from-cyan-500/[0.09] via-blue-600/[0.05] to-transparent blur-[140px]"
            animate={{ x: [0, -40, 0], y: [0, 30, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-[-15%] left-[-5%] h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-violet-600/[0.08] via-fuchsia-500/[0.04] to-transparent blur-[120px]"
            animate={{ x: [0, 30, 0], y: [0, -25, 0], scale: [1, 1.2, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          />
          <motion.div
            className="absolute top-[40%] left-[30%] h-[350px] w-[350px] rounded-full bg-gradient-to-r from-emerald-500/[0.05] to-teal-400/[0.03] blur-[100px]"
            animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          />
        </div>

        {/* ── Floating Geometric Accents ── */}
        <motion.div
          className="absolute top-[12%] right-[15%] h-16 w-16 rounded-xl border border-cyan-400/[0.08] bg-cyan-400/[0.03] backdrop-blur-sm"
          animate={{ rotate: [0, 90, 180, 270, 360], y: [0, -15, 0] }}
          transition={{ rotate: { duration: 20, repeat: Infinity, ease: 'linear' }, y: { duration: 6, repeat: Infinity, ease: 'easeInOut' } }}
        />
        <motion.div
          className="absolute bottom-[18%] right-[20%] h-10 w-10 rounded-full border border-violet-400/[0.08] bg-violet-400/[0.03]"
          animate={{ y: [0, -20, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        />
        <motion.div
          className="absolute top-[55%] right-[8%] h-3 w-3 rounded-full bg-emerald-400/[0.15]"
          animate={{ scale: [1, 1.8, 1], opacity: [0.15, 0.4, 0.15] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-[25%] left-[8%] h-6 w-6 rotate-45 border border-cyan-400/[0.06]"
          animate={{ rotate: [45, 135, 45], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
        />
        <motion.div
          className="absolute bottom-[30%] left-[12%] h-2 w-2 rounded-full bg-cyan-400/[0.2]"
          animate={{ y: [0, -12, 0], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />

        {/* ── Form Card ── */}
        <motion.div
          className="relative z-10 w-full max-w-[440px]"
          initial={{ opacity: 0, x: 40, filter: 'blur(8px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Mobile-only Logo */}
          <div className="lg:hidden text-center mb-8">
            <motion.div
              className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/20 via-blue-500/10 to-violet-600/20 border border-cyan-500/20 shadow-[0_0_40px_-10px_rgba(34,211,238,0.3)]"
              animate={{ rotate: [0, 3, 0, -3, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <span className="text-3xl font-black bg-gradient-to-br from-cyan-300 to-violet-400 bg-clip-text text-transparent">M</span>
            </motion.div>
            <h2 className="mt-4 text-2xl font-bold text-white">MediScan AI</h2>
            <p className="text-sm text-white/40 mt-1">Clinical Decision Support</p>
          </div>

          {/* Glassmorphic Form Container */}
          <div className="relative rounded-[2rem] p-[1px]">
            {/* Animated gradient border */}
            <motion.div
              className="absolute inset-0 rounded-[2rem] opacity-40"
              style={{
                background: 'conic-gradient(from 0deg, rgba(34,211,238,0.3), rgba(139,92,246,0.3), rgba(16,185,129,0.2), rgba(34,211,238,0.3))',
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            />
            <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-br from-white/[0.08] via-white/[0.02] to-white/[0.06] opacity-60" />

            <div className="relative rounded-[2rem] bg-gradient-to-br from-[#0a0f1e]/95 via-[#080c18]/98 to-[#0a0f1e]/95 backdrop-blur-3xl p-8 md:p-9">
              {/* Top highlight */}
              <div className="absolute top-0 left-10 right-10 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent" />

              {/* Welcome Text */}
              <div className="mb-7">
                <motion.h2
                  className="text-2xl font-bold tracking-tight"
                  key={mode}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <span className="bg-gradient-to-r from-white via-white to-white/70 bg-clip-text text-transparent">
                    {mode === 'signin' ? 'Welcome back' : 'Create your account'}
                  </span>
                </motion.h2>
                <motion.p
                  className="text-sm text-white/35 mt-2"
                  key={mode + '-sub'}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.05 }}
                >
                  {mode === 'signin'
                    ? 'Sign in to access your clinical workspace'
                    : 'Start with 5 free diagnostic credits'}
                </motion.p>
              </div>

              {/* Mode Toggle */}
              <div className="relative mb-6 flex rounded-xl border border-white/[0.06] bg-white/[0.02] p-1">
                <motion.div
                  className="absolute top-1 bottom-1 rounded-lg bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-white/[0.08] shadow-[0_0_20px_-5px_rgba(34,211,238,0.15)]"
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  style={{
                    left: mode === 'signin' ? '4px' : '50%',
                    width: 'calc(50% - 4px)',
                  }}
                />
                {(['signin', 'signup'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => { setMode(m); setError(null); }}
                    className={`relative z-10 flex-1 rounded-lg py-2.5 text-sm font-semibold transition-colors duration-200 ${
                      mode === m ? 'text-white' : 'text-white/30 hover:text-white/50'
                    }`}
                  >
                    {m === 'signin' ? 'Sign In' : 'Sign Up'}
                  </button>
                ))}
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <AnimatePresence mode="wait">
                  {mode === 'signup' && (
                    <motion.div
                      key="displayName"
                      initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginBottom: 0 }}
                      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <label htmlFor="displayName" className="flex items-center gap-1.5 text-xs font-medium text-white/40 mb-2 ml-1">
                        <svg className="w-3.5 h-3.5 text-white/25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        Full Name
                      </label>
                      <div className="relative group">
                        <div className="absolute -inset-[1px] rounded-xl bg-gradient-to-r from-cyan-500/15 via-blue-500/10 to-violet-500/15 opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 blur-sm" />
                        <input
                          id="displayName"
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Dr. Jane Smith"
                          className="relative w-full rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-sm text-white placeholder-white/15 outline-none transition-all duration-300 focus:border-cyan-400/25 focus:bg-white/[0.05]"
                          required
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div>
                  <label htmlFor="email" className="flex items-center gap-1.5 text-xs font-medium text-white/40 mb-2 ml-1">
                    <svg className="w-3.5 h-3.5 text-white/25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="M22 4l-10 8L2 4" />
                    </svg>
                    Email Address
                  </label>
                  <div className="relative group">
                    <div className="absolute -inset-[1px] rounded-xl bg-gradient-to-r from-cyan-500/15 via-blue-500/10 to-violet-500/15 opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 blur-sm" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="doctor@clinic.com"
                      className="relative w-full rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-sm text-white placeholder-white/15 outline-none transition-all duration-300 focus:border-cyan-400/25 focus:bg-white/[0.05]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="flex items-center gap-1.5 text-xs font-medium text-white/40 mb-2 ml-1">
                    <svg className="w-3.5 h-3.5 text-white/25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0110 0v4" />
                    </svg>
                    Password
                  </label>
                  <div className="relative group">
                    <div className="absolute -inset-[1px] rounded-xl bg-gradient-to-r from-cyan-500/15 via-blue-500/10 to-violet-500/15 opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 blur-sm" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="relative w-full rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 pr-11 text-sm text-white placeholder-white/15 outline-none transition-all duration-300 focus:border-cyan-400/25 focus:bg-white/[0.05]"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/60 transition-colors duration-200 p-0.5"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4.5 h-4.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                        </svg>
                      ) : (
                        <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4.5 h-4.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Error */}
                <div aria-live="polite" className="min-h-[1px]">
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        className="rounded-xl border border-red-500/20 bg-red-500/[0.06] px-4 py-3 text-xs text-red-400 mt-1"
                        initial={{ opacity: 0, y: -8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ duration: 0.25 }}
                      >
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                          </svg>
                          <span>{error}</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Submit */}
                <motion.button
                  type="submit"
                  disabled={loading}
                  className="group/btn relative w-full overflow-hidden rounded-xl py-3.5 text-sm font-bold text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  whileHover={!loading ? { scale: 1.01 } : {}}
                  whileTap={!loading ? { scale: 0.98 } : {}}
                >
                  {/* Gradient background */}
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-600 rounded-xl" />
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-500 rounded-xl opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300" />
                  {/* Shimmer */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent"
                    animate={{ x: ['-200%', '200%'] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: 'linear', repeatDelay: 1 }}
                  />
                  {/* Glow */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-violet-600/20 rounded-xl blur-lg opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500 -z-10" />
                  <span className="relative flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <motion.div
                          className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                        />
                        Authenticating...
                      </>
                    ) : (
                      <>
                        {mode === 'signin' ? 'Sign In' : 'Create Account'}
                        <motion.svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          animate={{ x: [0, 3, 0] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                        </motion.svg>
                      </>
                    )}
                  </span>
                </motion.button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-4 my-6">
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
                <span className="text-[10px] text-white/20 uppercase tracking-[0.2em] font-medium">or continue with</span>
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
              </div>

              {/* Google */}
              <motion.button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="group/google relative flex w-full items-center justify-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] py-3.5 text-sm font-medium text-white/60 transition-all duration-300 hover:bg-white/[0.05] hover:border-white/[0.12] hover:text-white/85 disabled:opacity-50 overflow-hidden"
                whileHover={!loading ? { scale: 1.01 } : {}}
                whileTap={!loading ? { scale: 0.98 } : {}}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/[0.03] via-transparent to-violet-500/[0.03] opacity-0 group-hover/google:opacity-100 transition-opacity duration-500" />
                <svg className="relative" width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84Z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" fill="#EA4335" />
                </svg>
                <span className="relative">Continue with Google</span>
              </motion.button>

              {/* Social Proof Badges */}
              <div className="flex items-center justify-center gap-4 mt-6 pt-5 border-t border-white/[0.04]">
                {[
                  { icon: '🔒', label: 'End-to-end encrypted' },
                  { icon: '⚡', label: '<3s analysis' },
                  { icon: '🏥', label: '50+ clinics' },
                ].map((badge) => (
                  <div key={badge.label} className="flex items-center gap-1.5 text-[10px] text-white/25">
                    <span className="text-xs">{badge.icon}</span>
                    <span>{badge.label}</span>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <motion.p
                className="text-center text-[11px] text-white/18 mt-5 leading-relaxed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                By continuing, you agree to our{' '}
                <span className="text-white/35 hover:text-white/55 cursor-pointer transition-colors underline underline-offset-2 decoration-white/10">Terms</span>
                {' '}&{' '}
                <span className="text-white/35 hover:text-white/55 cursor-pointer transition-colors underline underline-offset-2 decoration-white/10">Privacy Policy</span>
              </motion.p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
