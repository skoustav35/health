'use client';

import { Canvas } from '@react-three/fiber';
import { ContactShadows, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { DoctorBuddy } from './DoctorBuddy';
import { Suspense, useEffect, useState } from 'react';

export function MainScene() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const handleChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none w-full h-full bg-transparent">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.3} />
        <directionalLight position={[10, 10, 5]} intensity={1.0} color="#ffffff" castShadow />
        <directionalLight position={[-10, 5, -5]} intensity={0.6} color="#22d3ee" />
        
        <DoctorBuddy />

        {/* Ambient floating tech particles (reduced opacity) */}
        <Sparkles count={60} scale={12} size={1.5} speed={0.4} opacity={0.15} color="#22d3ee" />
        <Sparkles count={30} scale={10} size={2.5} speed={0.2} opacity={0.1} color="#a78bfa" />

        {/* Realistic grounding shadow */}
        <ContactShadows position={[0, -3.5, 0]} opacity={0.5} scale={20} blur={2} far={4} color="#000000" />

          {/* Cinematic glow effects (polarized & reduced brightness) - disabled on mobile */}
          {!isMobile && (
            <EffectComposer>
              <Bloom luminanceThreshold={0.8} mipmapBlur intensity={0.5} />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
