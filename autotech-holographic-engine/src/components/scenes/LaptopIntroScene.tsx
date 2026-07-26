'use client';

import { Suspense, useCallback, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  Environment,
  Float,
  OrbitControls,
  RenderTexture,
  RoundedBox,
  Sparkles,
  Text,
} from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  DisintegrationMaterialImpl,
  DISINTEGRATION_DEFAULTS,
} from '@/shaders/DisintegrationShader';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { useIslandStore } from '@/stores/useIslandStore';
import { TRANSITION_DURATION_S } from '@/lib/constants';

/**
 * LaptopIntroScene — a premium MacBook-Pro-Space-Black inspired laptop rendered
 * with PBR materials, a backlit keyboard and trackpad. Its screen shows an
 * interactive mini-OS via Render-to-Texture (drei `<RenderTexture>`). Clicking
 * the "Pièces Auto" app launches a GSAP cinematic: the camera zooms in and the
 * laptop disintegrates (via {@link DisintegrationShader}) into particles, then
 * hands off to the holographic scene through the experience store.
 */

/* ------------------------------------------------------------------ */
/* Mini OS rendered into the laptop screen texture                     */
/* ------------------------------------------------------------------ */

interface MiniOSProps {
  onLaunch: () => void;
}

/** The interactive desktop OS drawn inside the RenderTexture scene. */
function MiniOS({ onLaunch }: MiniOSProps) {
  const hovered = useRef(false);
  const iconRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (iconRef.current) {
      const s = hovered.current ? 1.12 : 1;
      iconRef.current.scale.lerp(new THREE.Vector3(s, s, s), 0.15);
      iconRef.current.position.y =
        0.05 + Math.sin(state.clock.elapsedTime * 2) * (hovered.current ? 0.02 : 0.008);
    }
  });

  return (
    <>
      <color attach="background" args={['#0a0f1e']} />
      <ambientLight intensity={1.2} />

      {/* Wallpaper gradient plane */}
      <mesh position={[0, 0, -0.5]}>
        <planeGeometry args={[6, 4]} />
        <meshBasicMaterial>
          <GradientTexture />
        </meshBasicMaterial>
      </mesh>

      {/* Menu bar */}
      <Text position={[-2.5, 1.72, 0]} fontSize={0.14} color="#ffffff" anchorX="left">
        AutoTech OS
      </Text>
      <Text position={[2.5, 1.72, 0]} fontSize={0.12} color="#9fb2d6" anchorX="right">
        09:41
      </Text>

      {/* App icon: Pièces Auto */}
      <group position={[0, 0.1, 0]}>
        <mesh
          ref={iconRef}
          onPointerOver={() => (hovered.current = true)}
          onPointerOut={() => (hovered.current = false)}
          onPointerDown={onLaunch}
        >
          <RoundedBox args={[0.9, 0.9, 0.08]} radius={0.18} smoothness={4}>
            <meshStandardMaterial color="#2b7bff" emissive="#0a3fa0" emissiveIntensity={0.6} />
          </RoundedBox>
        </mesh>
        <Text position={[0, 0.02, 0.06]} fontSize={0.34} color="#eaf3ff">
          ⚙
        </Text>
        <Text position={[0, -0.62, 0]} fontSize={0.13} color="#dbe6ff">
          Pièces Auto
        </Text>
      </group>

      {/* Secondary dock icons (decorative) */}
      {[
        { x: -1.6, c: '#ff6b6b', label: 'Garage' },
        { x: 1.6, c: '#2fe08a', label: 'SIV' },
      ].map((it) => (
        <group key={it.label} position={[it.x, 0.1, 0]}>
          <RoundedBox args={[0.7, 0.7, 0.06]} radius={0.14} smoothness={4}>
            <meshStandardMaterial color={it.c} emissiveIntensity={0.3} emissive={it.c} />
          </RoundedBox>
          <Text position={[0, -0.5, 0]} fontSize={0.11} color="#c7d4ee">
            {it.label}
          </Text>
        </group>
      ))}

      <Text position={[0, -1.55, 0]} fontSize={0.1} color="#6f83a8">
        Cliquez sur « Pièces Auto » pour entrer dans le moteur holographique
      </Text>
    </>
  );
}

/** A vertical gradient texture used for the OS wallpaper. */
function GradientTexture() {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#0b1230');
    g.addColorStop(0.5, '#101a3d');
    g.addColorStop(1, '#060a18');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }, []);
  return <primitive attach="map" object={texture} />;
}

/* ------------------------------------------------------------------ */
/* Laptop model                                                        */
/* ------------------------------------------------------------------ */

interface LaptopModelProps {
  onLaunch: () => void;
  progressRef: React.MutableRefObject<number>;
  transitioning: boolean;
}

function LaptopModel({ onLaunch, progressRef, transitioning }: LaptopModelProps) {
  const baseMat = useRef<InstanceType<typeof DisintegrationMaterialImpl>>(null);
  const lidMat = useRef<InstanceType<typeof DisintegrationMaterialImpl>>(null);

  // Push the current dissolve progress into both disintegration materials.
  useFrame(() => {
    if (baseMat.current) baseMat.current.uProgress = progressRef.current;
    if (lidMat.current) lidMat.current.uProgress = progressRef.current;
  });

  const bodyColor = new THREE.Color('#1a1c22'); // Space Black

  return (
    <group rotation={[0, -0.35, 0]}>
      {/* Base / keyboard deck */}
      <group position={[0, -0.15, 0]}>
        <mesh castShadow receiveShadow>
          <RoundedBox args={[3.4, 0.12, 2.3]} radius={0.06} smoothness={4}>
            {transitioning ? (
              <disintegrationMaterialImpl
                ref={baseMat}
                key={DisintegrationMaterialImpl.key}
                {...DISINTEGRATION_DEFAULTS}
                uBaseColor={bodyColor}
              />
            ) : (
              <meshPhysicalMaterial
                color={bodyColor}
                metalness={0.9}
                roughness={0.35}
                clearcoat={0.6}
                clearcoatRoughness={0.25}
              />
            )}
          </RoundedBox>
        </mesh>

        {/* Backlit keyboard: a grid of emissive keys */}
        <Keyboard />

        {/* Trackpad */}
        <mesh position={[0, 0.065, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.1, 0.75]} />
          <meshPhysicalMaterial color="#26282f" metalness={0.5} roughness={0.2} clearcoat={1} />
        </mesh>
      </group>

      {/* Lid + screen, hinged open */}
      <group position={[0, -0.09, -1.05]} rotation={[-1.92, 0, 0]}>
        <mesh position={[0, 1.05, 0]}>
          <RoundedBox args={[3.4, 2.1, 0.08]} radius={0.06} smoothness={4}>
            {transitioning ? (
              <disintegrationMaterialImpl
                ref={lidMat}
                key={DisintegrationMaterialImpl.key}
                {...DISINTEGRATION_DEFAULTS}
                uBaseColor={bodyColor}
              />
            ) : (
              <meshPhysicalMaterial
                color={bodyColor}
                metalness={0.9}
                roughness={0.35}
                clearcoat={0.6}
              />
            )}
          </RoundedBox>
        </mesh>

        {/* Screen surface with the render-to-texture OS */}
        {!transitioning && (
          <mesh position={[0, 1.05, 0.05]}>
            <planeGeometry args={[3.1, 1.85]} />
            <meshBasicMaterial toneMapped={false}>
              <RenderTexture attach="map" anisotropy={16}>
                <MiniOS onLaunch={onLaunch} />
              </RenderTexture>
            </meshBasicMaterial>
          </mesh>
        )}
      </group>
    </group>
  );
}

/** Backlit keyboard: emissive key grid. */
function Keyboard() {
  const keys = useMemo(() => {
    const arr: Array<[number, number]> = [];
    const cols = 14;
    const rows = 5;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        arr.push([(c - cols / 2 + 0.5) * 0.2, (r - rows / 2 + 0.5) * 0.2 - 0.2]);
      }
    }
    return arr;
  }, []);

  return (
    <group position={[0, 0.065, -0.15]}>
      {keys.map(([x, z], i) => (
        <mesh key={i} position={[x, 0, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.16, 0.16]} />
          <meshStandardMaterial
            color="#0c0d10"
            emissive="#8fbaff"
            emissiveIntensity={0.35}
            roughness={0.6}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Scene wrapper                                                       */
/* ------------------------------------------------------------------ */

function LaptopRig() {
  const progressRef = useRef(0);
  const transitioningRef = useRef(false);
  const beginTransition = useExperienceStore((s) => s.beginTransition);
  const completeTransition = useExperienceStore((s) => s.completeTransition);
  const setTransitionProgress = useExperienceStore((s) => s.setTransitionProgress);
  const islandSet = useIslandStore((s) => s.set);
  const phase = useExperienceStore((s) => s.phase);
  const transitioning = phase === 'transition';

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const launch = useCallback(() => {
    if (transitioningRef.current) return;
    transitioningRef.current = true;
    beginTransition();
    islandSet('loading', { label: 'Initialisation', detail: 'Moteur holographique', progress: 0.1 });

    gsap.to(progressRef, {
      current: 1,
      duration: TRANSITION_DURATION_S,
      ease: 'power2.in',
      onUpdate: () => setTransitionProgress(progressRef.current),
      onComplete: () => {
        completeTransition();
      },
    });
  }, [beginTransition, completeTransition, setTransitionProgress, islandSet]);

  // Camera dolly-in during the transition.
  useFrame((state) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    cameraRef.current = cam;
    if (transitioning) {
      const p = progressRef.current;
      cam.position.lerp(new THREE.Vector3(0, 0.2, 3.2 - p * 2.3), 0.06);
      cam.lookAt(0, 0, 0);
      cam.updateProjectionMatrix();
    }
  });

  return (
    <>
      <Float speed={transitioning ? 0 : 1.2} rotationIntensity={transitioning ? 0 : 0.15} floatIntensity={transitioning ? 0 : 0.4}>
        <LaptopModel onLaunch={launch} progressRef={progressRef} transitioning={transitioning} />
      </Float>

      {/* Burst particles that appear as the laptop disintegrates. */}
      {transitioning && (
        <Sparkles
          count={400}
          scale={[5, 3, 3]}
          size={4}
          speed={2}
          opacity={1}
          color="#7fdcff"
        />
      )}
    </>
  );
}

export interface LaptopIntroSceneProps {
  className?: string;
}

export function LaptopIntroScene({ className }: LaptopIntroSceneProps) {
  const phase = useExperienceStore((s) => s.phase);
  const transitioning = phase === 'transition';

  return (
    <Canvas
      className={className}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      camera={{ position: [0.2, 1.2, 4.2], fov: 40 }}
    >
      <color attach="background" args={['#05060c']} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} color="#ffffff" />
      <pointLight position={[-4, 2, 3]} intensity={20} color="#3a7bff" />

      <Suspense fallback={null}>
        <Environment preset="studio" environmentIntensity={0.6} />
        <LaptopRig />
      </Suspense>

      {/* User can inspect the laptop until the transition starts. */}
      <OrbitControls
        enablePan={false}
        enableZoom={!transitioning}
        enabled={!transitioning}
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={Math.PI * 0.2}
        maxPolarAngle={Math.PI * 0.62}
        minDistance={3}
        maxDistance={7}
      />

      <EffectComposer multisampling={4}>
        <Bloom
          intensity={transitioning ? 2.4 : 0.8}
          luminanceThreshold={0.25}
          luminanceSmoothing={0.9}
          mipmapBlur
        />
        <Vignette offset={0.3} darkness={0.8} />
      </EffectComposer>
    </Canvas>
  );
}
