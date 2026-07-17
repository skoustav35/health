'use client';

import { Suspense } from 'react';
import { AuthGuard } from '@/components/auth/auth-guard';
import { OnboardingWizard } from '@/components/auth/onboarding-wizard';
import { DashboardLayout } from '@/components/layout/dashboard-layout';

export default function RootDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <Suspense fallback={
        <div className="flex h-screen items-center justify-center bg-[#0a0e1a]">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-500/30 border-t-cyan-400" />
        </div>
      }>
        <DashboardLayout>
          <OnboardingWizard />
          {children}
        </DashboardLayout>
      </Suspense>
    </AuthGuard>
  );
}
