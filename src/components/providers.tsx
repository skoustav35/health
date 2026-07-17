'use client';

import { MotionConfig } from 'framer-motion';

export function Providers({ nonce, children }: { nonce: string; children: React.ReactNode }) {
  return <MotionConfig nonce={nonce}>{children}</MotionConfig>;
}
