'use client';

import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Float, Sphere, MeshDistortMaterial } from '@react-three/drei';

interface PatientEducation3DProps {
  diagnosisCategory?: string; // e.g., 'cardiology', 'pulmonology', 'neurology'
}

export function PatientEducation3D({ diagnosisCategory = 'general' }: PatientEducation3DProps) {
  return (
    <div className="w-full h-80 rounded-2xl overflow-hidden relative glass-strong border border-white/10">
      <div className="absolute top-4 left-4 z-10">
        <h3 className="text-white font-bold text-lg drop-shadow-md">3D Patient Education</h3>
        <p className="text-cyan-400 text-sm drop-shadow-md capitalize">Category: {diagnosisCategory}</p>
        <div className="mt-2 bg-black/50 backdrop-blur-md rounded-lg px-3 py-1.5 text-xs text-white/80 inline-block border border-white/10">
          Premium Feature - Corporate Pack
        </div>
      </div>
      
      <div className="absolute bottom-4 right-4 z-10 flex gap-2">
        <button className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg backdrop-blur-md transition-all text-sm">
          Reset View
        </button>
        <button className="px-4 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg backdrop-blur-md transition-all border border-cyan-500/30 text-sm">
          Expand Fullscreen
        </button>
      </div>

      <Canvas camera={{ position: [0, 0, 5], fov: 45 }} className="bg-gradient-to-br from-slate-900 to-black">
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <directionalLight position={[-10, -10, -5]} intensity={0.5} color="#22d3ee" />
        
        <Suspense fallback={null}>
          <Float speed={2} floatIntensity={0.5} rotationIntensity={0.5}>
            {/* Placeholder for actual anatomical models based on diagnosisCategory */}
            <Sphere args={[1.5, 64, 64]}>
              <MeshDistortMaterial 
                color={diagnosisCategory === 'cardiology' ? '#ef4444' : '#22d3ee'} 
                distort={0.4} 
                speed={2} 
                roughness={0.2}
                metalness={0.8}
              />
            </Sphere>
          </Float>
          {/* Removed Environment preset to prevent HDR fetch failures */}
          <OrbitControls enableZoom={true} enablePan={false} autoRotate autoRotateSpeed={1} />
        </Suspense>
      </Canvas>
    </div>
  );
}
