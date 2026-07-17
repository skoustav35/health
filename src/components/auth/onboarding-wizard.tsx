'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/store/auth-store';

const steps = [
  {
    icon: '🎉',
    title: 'Welcome to MediScan AI!',
    description: 'Your AI-powered clinical decision support system is ready. Let us help you get started in under a minute.',
    action: 'Get Started',
  },
  {
    icon: '🏥',
    title: 'Create or Join a Clinic',
    description: 'Set up your clinic profile to manage patients, share reports, and invite team members. Solo practitioners can skip this.',
    action: 'Go to Clinic',
    link: '/dashboard/clinic',
  },
  {
    icon: '⚡',
    title: 'Get Credits',
    description: 'You have 5 free credits to start. Each AI analysis uses 1 credit. Buy a pack to continue after your trial.',
    action: 'Buy Credits',
    link: '/dashboard/billing',
  },
  {
    icon: '🔬',
    title: 'Run Your First Analysis',
    description: 'Upload patient vitals, symptoms, or lab reports for your first AI-powered diagnostic analysis.',
    action: 'Start Analysis',
    link: '/dashboard/diagnostic',
  },
  {
    icon: '✅',
    title: 'All Set!',
    description: 'You are ready to use MediScan AI. Explore the dashboard, invite your team, or run your first analysis.',
    action: 'Go to Dashboard',
    link: '/dashboard/diagnostic',
  },
];

export function OnboardingWizard() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    const checkOnboarding = async () => {
      if (!user?.uid) return;
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) return;
        const res = await fetch('/api/auth/init', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.isNewUser || !data.onboardingComplete) {
          setIsVisible(true);
        }
      } catch {
        // Fallback: check local storage
        const dismissed = localStorage.getItem('mediscan_onboarding_dismissed');
        if (!dismissed) {
          setIsVisible(true);
        }
      }
    };
    checkOnboarding();
  }, [user]);

  const completeOnboarding = async () => {
    localStorage.setItem('mediscan_onboarding_dismissed', 'true');
    setIsVisible(false);
  };

  const handleAction = () => {
    const step = steps[currentStep];
    if (step.link) {
      router.push(step.link);
    }
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeOnboarding();
    }
  };

  const handleSkip = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeOnboarding();
    }
  };

  const step = steps[currentStep];

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        >
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[#0f1a2e] to-[#0a0f1a] p-8 shadow-2xl"
          >
            {/* Progress dots */}
            <div className="flex justify-center gap-2 mb-8">
              {steps.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === currentStep
                      ? 'w-8 bg-cyan-400'
                      : i < currentStep
                        ? 'w-2 bg-emerald-400/50'
                        : 'w-2 bg-white/20'
                  }`}
                />
              ))}
            </div>

            {/* Close */}
            <button
              onClick={completeOnboarding}
              className="absolute right-4 top-4 text-white/30 hover:text-white/70 transition-colors"
            >
              ✕
            </button>

            {/* Content */}
            <div className="text-center mb-6">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/10 to-violet-500/10 text-4xl border border-white/10">
                {step.icon}
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">{step.title}</h2>
              <p className="text-sm text-white/50 leading-relaxed">{step.description}</p>
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <button
                onClick={handleAction}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 py-3 font-bold text-white shadow-lg hover:shadow-cyan-500/20 transition-all hover:scale-[1.02]"
              >
                {step.action}
              </button>
              {currentStep < steps.length - 1 && (
                <button
                  onClick={handleSkip}
                  className="w-full rounded-xl border border-white/10 py-2.5 text-sm text-white/40 hover:text-white/70 transition-colors"
                >
                  Skip
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
