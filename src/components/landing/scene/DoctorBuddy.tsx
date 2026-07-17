'use client';

import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Float, RoundedBox, MeshDistortMaterial } from '@react-three/drei';

const targetVec = new THREE.Vector3();
const pointerSmoothed = new THREE.Vector2(0, 0);

// Module-level listener so all buddy instances share one window handler
// and work even though the canvas overlay is pointer-events-none.
let pointerNdcX = 0;
let pointerNdcY = 0;
let pointerListenerBound = false;
let pointerListenerRefs = 0;
const handlePointerMove = (e: PointerEvent) => {
  pointerNdcX = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNdcY = -((e.clientY / window.innerHeight) * 2 - 1);
};

function bindPointerListener() {
  if (pointerListenerBound || typeof window === 'undefined') return;
  pointerListenerBound = true;
  window.addEventListener('pointermove', handlePointerMove, { passive: true });
}

function retainPointerListener() {
  pointerListenerRefs += 1;
  bindPointerListener();
}

function releasePointerListener() {
  pointerListenerRefs = Math.max(0, pointerListenerRefs - 1);
  if (pointerListenerRefs === 0 && pointerListenerBound && typeof window !== 'undefined') {
    window.removeEventListener('pointermove', handlePointerMove);
    pointerListenerBound = false;
  }
}

// Realistic ECG-style heartbeat wave. Spikes twice (lub-dub) per beat.
function heartbeat(phase: number, bpm = 70): number {
  const beatDuration = 60 / bpm; // seconds per beat
  const t = (phase % beatDuration) / beatDuration; // 0..1 within one beat
  // First spike at ~8%, second spike at ~28% of the beat
  const spike = (center: number, width: number) => {
    const d = Math.abs(t - center);
    return Math.max(0, 1 - (d / width) ** 2);
  };
  return spike(0.08, 0.025) + spike(0.28, 0.04) * 0.7;
}

export function DoctorBuddy() {
  const groupRef = useRef<THREE.Group>(null);
  const robotRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Mesh>(null);
  const irisRef = useRef<THREE.Mesh>(null);
  const ringsRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const crossGroupRef = useRef<THREE.Group>(null);
  const crossMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const thrusterCoreRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const scanBeamRef = useRef<THREE.Mesh>(null);
  const scanBeamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const pulseMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);

  // Bind a single global pointer listener on mount (works despite the
  // pointer-events-none canvas overlay).
  useEffect(() => {
    retainPointerListener();
    return () => releasePointerListener();
  }, []);

  // Pre-build the orbiting particle nodes once
  const orbitNodes = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, i) => ({
        angle: (i / 6) * Math.PI * 2,
        radius: 1.9 + (i % 2) * 0.35,
        speed: 0.25 + (i % 3) * 0.08,
        yOff: (i % 2 === 0 ? 0.3 : -0.3) + (i - 2.5) * 0.15,
        size: 0.06 + (i % 2) * 0.04,
        color: i % 2 === 0 ? [0, 1.2, 1.2] : [1.0, 0.3, 1.5],
      })),
    [],
  );

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    // ---- Pointer parallax (subtle "alive" tracking) ----
    pointerSmoothed.x += (pointerNdcX - pointerSmoothed.x) * 0.04;
    pointerSmoothed.y += (pointerNdcY - pointerSmoothed.y) * 0.04;

    // ---- Responsive placement ----
    const isMobile = state.viewport.width < 10;
    const targetX = isMobile ? 0 : state.viewport.width / 4;
    const targetY = isMobile ? -2 : 0;
    const targetZ = -2;
    targetVec.set(targetX, targetY, targetZ);
    groupRef.current.position.lerp(targetVec, 0.05);

    // ---- Whole-buddy reactive motion ----
    if (robotRef.current) {
      // Layered breathing: slow vertical bob + micro vertical breathing
      robotRef.current.position.y =
        Math.sin(t * 1.4) * 0.18 + Math.sin(t * 3.2) * 0.03;
      // Weight-shift sway side to side
      robotRef.current.position.x = Math.sin(t * 0.7) * 0.06;
      // Slow yaw + gentle roll, influenced by pointer
      robotRef.current.rotation.y = Math.sin(t * 0.45) * 0.18 + pointerSmoothed.x * 0.25;
      robotRef.current.rotation.z = Math.sin(t * 0.8) * 0.04 + pointerSmoothed.y * -0.05;
      // Subtle forward/back pitch on breathing
      robotRef.current.rotation.x = Math.sin(t * 1.4) * 0.02;
    }

    // ---- Head group: leads the look direction (predictive) ----
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.6 + 0.5) * 0.12 + pointerSmoothed.x * 0.3;
      headRef.current.rotation.x = Math.sin(t * 0.9) * 0.05 + pointerSmoothed.y * 0.15;
      headRef.current.position.y = 0.4 + Math.sin(t * 2.2) * 0.015;
    }

    // ---- Eye: periodic blink + iris dilation + sweep ----
    if (eyeRef.current) {
      // Blink: squash on a quick cycle (every ~4.5s)
      const blinkCycle = t % 4.5;
      let blink = 1;
      if (blinkCycle > 4.25 && blinkCycle < 4.45) {
        const bt = (blinkCycle - 4.25) / 0.2; // 0..1
        blink = Math.abs(Math.cos(bt * Math.PI)); // 1 -> 0 -> 1
        blink = Math.max(0.08, blink);
      }
      eyeRef.current.scale.y = blink;
      // Gentle sweep
      eyeRef.current.position.x = Math.sin(t * 1.8) * 0.22;
    }
    if (irisRef.current) {
      // Iris dilates with pointer proximity to center + idle pulse
      const proximity = 1 - Math.min(1, pointerSmoothed.length());
      irisRef.current.scale.setScalar(0.85 + proximity * 0.25 + Math.sin(t * 4) * 0.04);
    }

    // ---- Scanning beam that fires on a periodic "scan" event ----
    if (scanBeamRef.current) {
      // The beam travels downward across the visor during a scan
      const beamT = (t % 5.0) / 5.0; // 0..1
      const active = beamT < 0.25;
      const localT = active ? beamT / 0.25 : 0; // 0..1 during scan window
      scanBeamRef.current.position.y = 0.4 + (localT - 0.5) * 0.55;
      scanBeamRef.current.position.z = 0.88;
      const visibility = active ? Math.sin(localT * Math.PI) : 0;
      scanBeamRef.current.scale.y = 1 + visibility * 0.2;
      if (scanBeamMatRef.current) {
        scanBeamMatRef.current.opacity = visibility * 0.85;
      }
    }

    // ---- Expanding shockwave ring synced to the scan ----
    if (pulseRingRef.current && pulseMatRef.current) {
      const beamT = (t % 5.0) / 5.0;
      const active = beamT < 0.5;
      const localT = active ? beamT / 0.5 : 0;
      const scale = 0.6 + localT * 2.6;
      pulseRingRef.current.scale.setScalar(scale);
      pulseMatRef.current.opacity = (1 - localT) * 0.4 * (active ? 1 : 0);
      pulseRingRef.current.rotation.z = t * 0.4;
    }

    // ---- Medical cross: heartbeat glow ----
    const beat = heartbeat(t, 72);
    if (crossMatRef.current) {
      const intensity = 1.0 + beat * 1.4;
      crossMatRef.current.color.setRGB(0, intensity, intensity * 0.5);
    }
    if (crossGroupRef.current) {
      crossGroupRef.current.scale.setScalar(1 + beat * 0.08);
    }

    // ---- Thruster core: pulsing energy with a 2-speed layer ----
    if (thrusterCoreRef.current) {
      const energy = 0.7 + Math.sin(t * 6) * 0.15 + Math.sin(t * 13) * 0.08;
      thrusterCoreRef.current.scale.setScalar(energy);
      thrusterCoreRef.current.position.y = -1.25 + Math.sin(t * 6) * 0.02;
    }
    if (haloRef.current && (haloRef.current.material as THREE.MeshBasicMaterial)) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.3 + Math.sin(t * 4) * 0.12;
    }

    // ---- Holographic tech rings: layered counter-rotation + tilt ----
    if (ringsRef.current) {
      ringsRef.current.rotation.z -= delta * 0.25;
      ringsRef.current.rotation.x = Math.sin(t * 0.4) * 0.12 + pointerSmoothed.y * 0.1;
      ringsRef.current.rotation.y = Math.cos(t * 0.4) * 0.12 + pointerSmoothed.x * 0.1;
    }
    if (ring1Ref.current) ring1Ref.current.rotation.z = t * 0.5;
    if (ring2Ref.current) ring2Ref.current.rotation.z = -t * 0.35;
    if (ring3Ref.current) ring3Ref.current.rotation.z = t * 0.22;

    // ---- Orbiting energy nodes ----
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.y = t * 0.1 + pointerSmoothed.x * 0.3;
      const children = orbitGroupRef.current.children;
      orbitNodes.forEach((node, i) => {
        const child = children[i] as THREE.Mesh | undefined;
        if (!child) return;
        const a = node.angle + t * node.speed;
        child.position.set(
          Math.cos(a) * node.radius,
          node.yOff + Math.sin(a * 1.5) * 0.15,
          Math.sin(a) * node.radius * 0.5 - 1.0,
        );
        const pulse = 1 + Math.sin(t * 3 + i) * 0.25;
        child.scale.setScalar(pulse);
      });
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={2.0} rotationIntensity={0.25} floatIntensity={0.5}>
        <group ref={robotRef}>

          {/* Expanding scan shockwave ring (in robot's local space, behind body) */}
          <mesh ref={pulseRingRef} position={[0, 0.3, 0.9]} rotation={[0, 0, 0]}>
            <ringGeometry args={[0.4, 0.45, 48]} />
            <meshBasicMaterial
              ref={pulseMatRef}
              color={[0, 1.2, 1.2]}
              transparent
              opacity={0}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>

          {/* Premium Ceramic Main Body */}
          <mesh position={[0, 0, 0]}>
            <capsuleGeometry args={[0.8, 1.2, 32, 32]} />
            <meshPhysicalMaterial
              color="#ffffff"
              roughness={0.1}
              metalness={0.1}
              clearcoat={1}
              clearcoatRoughness={0.05}
            />
          </mesh>

          {/* Head group (visually the head region) — leads look direction */}
          <group ref={headRef} position={[0, 0.4, 0.65]}>
            {/* High-End Glass Visor */}
            <RoundedBox args={[1.3, 0.6, 0.4]} position={[0, 0, 0]} radius={0.15} smoothness={4}>
              <meshPhysicalMaterial
                color="#0f172a"
                roughness={0.1}
                metalness={0.9}
                clearcoat={1}
                transmission={0.5}
                thickness={0.5}
              />
            </RoundedBox>

            {/* Animated Scanning Eye */}
            <mesh ref={eyeRef} position={[0, 0, 0.21]} rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.08, 0.2, 16, 16]} />
              <meshBasicMaterial color={[0, 1.2, 1.2]} toneMapped={false} />
            </mesh>

            {/* Iris (dilating inner core) */}
            <mesh ref={irisRef} position={[0, 0, 0.24]}>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshBasicMaterial color={[1.4, 1.4, 1.4]} toneMapped={false} />
            </mesh>

            {/* Scanning beam that sweeps during a scan event */}
            <mesh ref={scanBeamRef} position={[0, 0, 0.21]}>
              <planeGeometry args={[1.0, 0.04]} />
              <meshBasicMaterial
                ref={scanBeamMatRef}
                color={[0, 1.6, 1.6]}
                transparent
                opacity={0}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Glowing Medical Cross with heartbeat */}
          <group ref={crossGroupRef} position={[0, -0.4, 0.78]}>
            <RoundedBox args={[0.4, 0.12, 0.05]} radius={0.05} smoothness={2}>
              <meshBasicMaterial ref={crossMatRef} color={[0, 1.2, 0.6]} toneMapped={false} />
            </RoundedBox>
            <RoundedBox args={[0.12, 0.4, 0.05]} radius={0.05} smoothness={2}>
              <meshBasicMaterial color={[0, 1.2, 0.6]} toneMapped={false} />
            </RoundedBox>
          </group>

          {/* Sleek Thruster Base */}
          <mesh position={[0, -1.1, 0]}>
            <cylinderGeometry args={[0.5, 0.7, 0.3, 32]} />
            <meshPhysicalMaterial color="#1e293b" metalness={0.9} roughness={0.2} clearcoat={1} />
          </mesh>

          {/* Thruster Core — pulsing */}
          <mesh ref={thrusterCoreRef} position={[0, -1.25, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 0.1, 32]} />
            <meshBasicMaterial color={[0, 0.8, 1.2]} toneMapped={false} />
          </mesh>

          {/* Halo Glow Underneath — breathing opacity */}
          <mesh ref={haloRef} position={[0, -1.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.2, 0.7, 32]} />
            <meshBasicMaterial color={[0, 0.6, 1.2]} transparent opacity={0.4} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>

          {/* Cute Antennae */}
          <group position={[-0.4, 1.1, 0]}>
            <mesh>
              <cylinderGeometry args={[0.02, 0.05, 0.4, 16]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.25, 0]}>
              <sphereGeometry args={[0.08, 16, 16]} />
              <meshBasicMaterial color={[0, 1.2, 1.2]} toneMapped={false} />
            </mesh>
          </group>

          {/* Holographic Medical Data Screens + Orbiting nodes */}
          <group position={[0, 0, -1.5]}>
            {/* Massive Tech Rings (Background) with layered rotation */}
            <group ref={ringsRef} position={[0, 0, -1]}>
              <mesh ref={ring1Ref}>
                <ringGeometry args={[2.5, 2.55, 64]} />
                <meshBasicMaterial color={[0, 1.2, 1.2]} transparent opacity={0.2} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
              <mesh ref={ring2Ref} rotation={[0, 0, Math.PI / 3]}>
                <ringGeometry args={[3.0, 3.05, 64]} />
                <meshBasicMaterial color={[1.0, 0.5, 1.5]} transparent opacity={0.18} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
              <mesh ref={ring3Ref} rotation={[0, 0, Math.PI / 6]}>
                <ringGeometry args={[3.6, 3.63, 64]} />
                <meshBasicMaterial color={[0.3, 0.9, 1.2]} transparent opacity={0.14} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
            </group>

            {/* Orbiting energy nodes */}
            <group ref={orbitGroupRef}>
              {orbitNodes.map((node, i) => (
                <mesh key={i}>
                  <sphereGeometry args={[node.size, 16, 16]} />
                  <meshBasicMaterial color={node.color as [number, number, number]} toneMapped={false} />
                </mesh>
              ))}
            </group>

            {/* Floating Data Nodes */}
            <Float speed={3} floatIntensity={2}>
              <mesh position={[2, 1.5, 1]}>
                <sphereGeometry args={[0.2, 32, 32]} />
                <MeshDistortMaterial color={[0, 1.2, 1.2]} toneMapped={false} distort={0.4} speed={2} transparent opacity={0.6} />
              </mesh>
            </Float>
            <Float speed={2.5} floatIntensity={1.5}>
              <mesh position={[-2.5, -0.5, 1.5]}>
                <sphereGeometry args={[0.15, 32, 32]} />
                <MeshDistortMaterial color={[1.0, 0.3, 1.5]} toneMapped={false} distort={0.5} speed={3} transparent opacity={0.6} />
              </mesh>
            </Float>

            {/* Floating Data Panels */}
            <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
              <mesh position={[-2.2, 1.2, 0]} rotation={[0.2, 0.4, -0.1]}>
                <planeGeometry args={[1.5, 1]} />
                <meshBasicMaterial color={[0, 0.8, 0.8]} transparent opacity={0.08} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[-2.2, 1.2, 0]} rotation={[0.2, 0.4, -0.1]}>
                <planeGeometry args={[1.5, 1]} />
                <meshBasicMaterial color={[0, 1.2, 1.2]} wireframe transparent opacity={0.3} toneMapped={false} />
              </mesh>
            </Float>

            <Float speed={2} rotationIntensity={0.3} floatIntensity={0.4}>
              <mesh position={[2.2, -0.5, 0.5]} rotation={[-0.1, -0.5, 0.1]}>
                <planeGeometry args={[1.2, 1.8]} />
                <meshBasicMaterial color={[0.8, 0, 1.5]} transparent opacity={0.08} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[2.2, -0.5, 0.5]} rotation={[-0.1, -0.5, 0.1]}>
                <planeGeometry args={[1.2, 1.8]} />
                <meshBasicMaterial color={[1.0, 0.3, 1.5]} wireframe transparent opacity={0.3} toneMapped={false} />
              </mesh>
            </Float>

          </group>
        </group>
      </Float>
    </group>
  );
}
