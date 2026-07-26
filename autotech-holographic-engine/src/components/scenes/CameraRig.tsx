'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type * as THREE from 'three';
import gsap from 'gsap';
import type { CameraKeyframe } from '@/types/scene';
import { usePointerParallax } from '@/hooks/usePointerParallax';

/**
 * CameraRig — damped orbit controls plus programmatic GSAP keyframe playback and
 * a subtle pointer-driven parallax sway. Feature code can request a cinematic
 * move by passing a `keyframe`; the rig tweens position/target/fov and hands
 * control back to OrbitControls afterwards.
 */
export interface CameraRigProps {
  /** Optional cinematic target; when it changes the camera tweens to it. */
  keyframe?: CameraKeyframe;
  /** Enable user orbit controls (disabled during cinematic transitions). */
  enableControls?: boolean;
  /** Parallax sway amplitude in radians. */
  parallaxAmount?: number;
  target?: [number, number, number];
}

export function CameraRig({
  keyframe,
  enableControls = true,
  parallaxAmount = 0.06,
  target = [0, 0, 0],
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const parallax = usePointerParallax(4);
  const baseAzimuth = useRef(0);
  const tweening = useRef(false);

  // Play a cinematic keyframe whenever it changes.
  useEffect(() => {
    if (!keyframe) return;
    const cam = camera as THREE.PerspectiveCamera;
    tweening.current = true;
    if (controlsRef.current) controlsRef.current.enabled = false;

    const proxy = {
      px: cam.position.x,
      py: cam.position.y,
      pz: cam.position.z,
      tx: controlsRef.current?.target.x ?? target[0],
      ty: controlsRef.current?.target.y ?? target[1],
      tz: controlsRef.current?.target.z ?? target[2],
      fov: cam.fov,
    };

    const tl = gsap.to(proxy, {
      px: keyframe.position[0],
      py: keyframe.position[1],
      pz: keyframe.position[2],
      tx: keyframe.target[0],
      ty: keyframe.target[1],
      tz: keyframe.target[2],
      fov: keyframe.fov,
      duration: keyframe.duration,
      ease: keyframe.ease,
      onUpdate: () => {
        cam.position.set(proxy.px, proxy.py, proxy.pz);
        cam.fov = proxy.fov;
        cam.updateProjectionMatrix();
        if (controlsRef.current) {
          controlsRef.current.target.set(proxy.tx, proxy.ty, proxy.tz);
        }
      },
      onComplete: () => {
        tweening.current = false;
        if (controlsRef.current && enableControls) controlsRef.current.enabled = true;
      },
    });

    return () => {
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyframe]);

  // Pointer parallax sway on top of user/controls, skipped while tweening.
  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls || tweening.current) return;
    if (baseAzimuth.current === 0) baseAzimuth.current = controls.getAzimuthalAngle();
    controls.setAzimuthalAngle(controls.getAzimuthalAngle() + parallax.x * parallaxAmount * 0.02);
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={enableControls}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={3}
      maxDistance={14}
      minPolarAngle={Math.PI * 0.15}
      maxPolarAngle={Math.PI * 0.72}
      target={target}
    />
  );
}
