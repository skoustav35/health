'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type DeviceType = 'mobile' | 'desktop';

const DeviceContext = createContext<DeviceType>('desktop');

export function DeviceProvider({
  initialDevice,
  children,
}: {
  initialDevice: DeviceType;
  children: React.ReactNode;
}) {
  const [device, setDevice] = useState<DeviceType>(initialDevice);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => {
      const next: DeviceType = mq.matches ? 'mobile' : 'desktop';
      setDevice((prev) => {
        if (prev === next) return prev;
        document.documentElement.dataset.device = next;
        try {
          document.cookie = `ms_device=${next}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
        } catch {}
        return next;
      });
    };
    // ensure dataset matches initial state
    document.documentElement.dataset.device = device;
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keep dataset in sync if device changes via state
  useEffect(() => {
    document.documentElement.dataset.device = device;
  }, [device]);

  return <DeviceContext.Provider value={device}>{children}</DeviceContext.Provider>;
}

export function useDevice(): DeviceType {
  return useContext(DeviceContext);
}

export function useIsMobile(): boolean {
  return useContext(DeviceContext) === 'mobile';
}
