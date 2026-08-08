'use client';
import { Suspense } from 'react';
import { useIsMobile } from '@/hooks/use-device';
import { AuthGuard } from '@/components/auth/auth-guard';
import { OnboardingWizard } from '@/components/auth/onboarding-wizard';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { MobileDashboardShell } from '@/components/mobile/shell/MobileDashboardShell';
import { MobilePage } from '@/components/mobile/MobilePage';
import { CreditSync } from '@/components/billing/credit-sync';

export function DashboardShellSwitch({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  return (
    <AuthGuard>
      <CreditSync />
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center bg-[#0a0e1a]">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-500/30 border-t-cyan-400" />
          </div>
        }
      >
        {isMobile ? (
          <MobileDashboardShell>
            <OnboardingWizard />
            <MobilePage>{children}</MobilePage>
          </MobileDashboardShell>
        ) : (
          <DashboardLayout>
            <OnboardingWizard />
            {children}
          </DashboardLayout>
        )}
      </Suspense>
    </AuthGuard>
  );
}
