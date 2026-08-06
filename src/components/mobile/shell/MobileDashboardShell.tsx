'use client';
import { useAuthStore } from '@/store/auth-store';
import { MobileHeader } from './MobileHeader';
import { MobileTabBar } from './MobileTabBar';
import { useViewportHeight } from '@/hooks/use-viewport-height';

export function MobileDashboardShell({ children }: { children: React.ReactNode }) {
  useViewportHeight();
  const { dbUser } = useAuthStore();
  return (
    <div className="flex min-h-[var(--app-vh,100dvh)] flex-col bg-transparent">
      <MobileHeader />
      <main id="main-content" className="flex-1 px-3 pb-[88px] pt-4" style={{ paddingBottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
        {!dbUser?.clinicId && (
          <div className="apple-card mb-4 p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Activation</p>
            <h2 className="mt-1 text-lg font-extrabold leading-tight">Finish clinic setup to unlock workspace</h2>
            <p className="mt-1 text-sm text-white/60">Create your virtual clinic to run diagnostics and clinic intake.</p>
          </div>
        )}
        {children}
      </main>
      <MobileTabBar />
    </div>
  );
}
