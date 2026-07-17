'use client';

import dynamic from 'next/dynamic';

const MainScene = dynamic(
  () => import('./MainScene').then((mod) => mod.MainScene),
  { 
    ssr: false,
    loading: () => <div className="absolute inset-0 z-0 bg-transparent flex items-center justify-center"><div className="w-10 h-10 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin"></div></div>
  }
);

export function SceneWrapper() {
  return <MainScene />;
}
