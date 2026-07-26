'use client';

import { Suspense, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  AdaptiveDpr,
  Environment,
  PerformanceMonitor,
  Preload,
  Sparkles,
} from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { CameraRig } from './CameraRig';
import { HolographicVehicle } from '@/components/three/HolographicVehicle';
import { PERF, HOLO_COLORS } from '@/lib/constants';
import type { CameraKeyframe } from '@/types/scene';

/**
 * HolographicCarScene — the immersive R3F scene.
 *
 * Composes the holographic vehicle, a damped {@link CameraRig}, an HDRI
 * environment for subtle reflections, and a post-processing stack
 * (N8AO ambient occlusion + selective Bloom + Vignette). An
 * `PerformanceMonitor` + `AdaptiveDpr` pair keeps the frame budget near 60 FPS
 * by scaling the device pixel ratio under load.
 */
export interface HolographicCarSceneProps {
  className?: string;
}

/** Opening cinematic camera keyframe played when the scene mounts. */
const INTRO_KEYFRAME: CameraKeyframe = {
  position: [5.5, 2.4, 6.5],
  target: [0, 0, 0],
  fov: 42,
  duration: 2.2,
  ease: 'power3.inOut',
};

export function HolographicCarScene({ className }: HolographicCarSceneProps) {
  const [dpr, setDpr] = useState<number>(PERF.dprRange[1]);

  const glowColor = useMemo(
    () => new THREE.Color().fromArray(HOLO_COLORS.cyan as unknown as number[]),
    [],
  );

  return (
    <Canvas
      className={className}
      dpr={dpr}
      shadows={false}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      camera={{ position: [8, 3, 9], fov: 46, near: 0.1, far: 100 }}
    >
      <color attach="background" args={['#04050c']} />
      <fog attach="fog" args={['#04050c', 10, 26]} />

      <PerformanceMonitor
        onDecline={() => setDpr(PERF.dprRange[0])}
        onIncline={() => setDpr(PERF.dprRange[1])}
      />

      {/* Key + rim lighting for the faint reflective response of the hologram. */}
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 8, 4]} intensity={1.1} color="#bcd4ff" />
      <pointLight position={[-6, 2, -4]} intensity={40} color={glowColor} distance={20} decay={2} />

      <Suspense fallback={null}>
        <Environment preset="city" environmentIntensity={0.35} />
        <HolographicVehicle />
        {/* Ambient holographic dust. */}
        <Sparkles
          count={120}
          scale={[10, 6, 10]}
          size={2}
          speed={0.3}
          opacity={0.5}
          color={glowColor}
        />
        <Preload all />
      </Suspense>

      <CameraRig keyframe={INTRO_KEYFRAME} enableControls parallaxAmount={0.05} />

      <EffectComposer enableNormalPass multisampling={0}>
        <N8AO aoRadius={1.2} intensity={2.0} distanceFalloff={1.0} quality="performance" />
        <Bloom
          intensity={1.35}
          luminanceThreshold={0.22}
          luminanceSmoothing={0.9}
          mipmapBlur
          blendFunction={BlendFunction.SCREEN}
        />
        <Vignette eskil={false} offset={0.25} darkness={0.85} />
      </EffectComposer>

      <AdaptiveDpr pixelated={false} />
    </Canvas>
  );
}
