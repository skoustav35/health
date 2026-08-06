'use client';
import { motion } from 'framer-motion';
import { usePathname, useRouter } from 'next/navigation';
import { hapticLight } from '@/hooks/use-haptics';
import { Drawer } from 'vaul';
import type { TabId } from '@/types';

const primaryTabs: { id: TabId; path: string; label: string; icon: string }[] = [
  { id: 'diagnostic', path: '/dashboard/diagnostic', label: 'Lab', icon: 'LAB' },
  { id: 'clinic', path: '/dashboard/clinic', label: 'Clinic', icon: 'CLN' },
  { id: 'chat', path: '/dashboard/chat', label: 'Chat', icon: 'AI' },
  { id: 'history', path: '/dashboard/history', label: 'History', icon: 'LOG' },
];

const moreTabs: { id: TabId; path: string; label: string; icon: string }[] = [
  { id: 'analytics', path: '/dashboard/analytics', label: 'Analytics', icon: 'DATA' },
  { id: 'research', path: '/dashboard/research', label: 'Research', icon: 'R&D' },
  { id: 'premium', path: '/dashboard/premium', label: 'AI Suite', icon: '✦' },
  { id: 'billing', path: '/dashboard/billing', label: 'Billing', icon: 'PAY' },
];

export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const active = [...primaryTabs, ...moreTabs].find((t) => pathname.startsWith(t.path))?.id ?? 'diagnostic';
  const isMoreActive = moreTabs.some((t) => pathname.startsWith(t.path));

  const go = (path: string) => {
    hapticLight();
    router.push(path);
  };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 mobile-safe-bottom" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
      <div className="mx-auto flex max-w-md items-center justify-around rounded-[28px] border border-white/10 bg-[rgba(10,14,26,0.92)] px-2 py-2 backdrop-blur-2xl shadow-[0_16px_48px_rgba(0,0,0,0.6)]">
        {primaryTabs.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => go(tab.path)}
              className={`relative flex flex-col items-center gap-1 rounded-2xl px-3 py-2 transition-colors ${isActive ? 'text-white' : 'text-white/40'}`}
            >
              {isActive && (
                <motion.div layoutId="mobile-tab-indicator" className="absolute inset-0 rounded-2xl bg-white/10 border border-white/10" transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
              )}
              <span className="relative text-[10px] font-black tracking-wide border border-white/15 bg-white/5 rounded-lg px-1.5 py-0.5">{tab.icon}</span>
              <span className="relative text-[10px] font-bold">{tab.label}</span>
            </button>
          );
        })}

        <Drawer.Root>
          <Drawer.Trigger asChild>
            <button
              onClick={() => hapticLight()}
              className={`relative flex flex-col items-center gap-1 rounded-2xl px-3 py-2 ${isMoreActive ? 'text-white' : 'text-white/40'}`}
            >
              {isMoreActive && <span className="absolute inset-0 rounded-2xl bg-white/10 border border-white/10" />}
              <span className="relative text-[10px] font-black">⋯</span>
              <span className="relative text-[10px] font-bold">More</span>
            </button>
          </Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
            <Drawer.Content className="fixed inset-x-3 bottom-3 z-50 apple-sheet rounded-[28px] p-4">
              <div className="mx-auto h-1.5 w-10 rounded-full bg-white/20 mb-4" />
              <Drawer.Title className="text-sm font-bold text-white/60 mb-3">More</Drawer.Title>
              <div className="grid grid-cols-2 gap-3">
                {moreTabs.map((t) => (
                  <Drawer.Close key={t.id} asChild>
                    <button
                      onClick={() => go(t.path)}
                      className={`apple-card flex items-center gap-3 p-4 text-left ${active === t.id ? 'ring-1 ring-cyan-400/40' : ''}`}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-xs font-bold">{t.icon}</span>
                      <span className="text-sm font-bold">{t.label}</span>
                    </button>
                  </Drawer.Close>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button onClick={() => go('/dashboard/clinic-admin')} className="rounded-2xl bg-white/5 border border-white/10 py-3 text-sm font-semibold">Clinic Admin</button>
                <button onClick={() => go('/dashboard/notifications')} className="rounded-2xl bg-white/5 border border-white/10 py-3 text-sm font-semibold">Notifications</button>
              </div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      </div>
    </nav>
  );
}
