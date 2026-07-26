'use client';

import { useEffect, useRef, useState } from 'react';
import { damp } from '@/lib/utils';

export interface ParallaxValue {
  /** Normalised pointer position, each in [-1, 1]. */
  x: number;
  y: number;
}

/**
 * Tracks the pointer (or device orientation on touch) and returns a smoothed,
 * normalised parallax vector in [-1, 1]. Uses rAF damping so consumers get a
 * fluid value without wiring their own animation loop. Respects passive
 * listeners and cleans up on unmount.
 *
 * @param smoothing - damping lambda; higher = snappier. Default 6.
 */
export function usePointerParallax(smoothing = 6): ParallaxValue {
  const [value, setValue] = useState<ParallaxValue>({ x: 0, y: 0 });
  const target = useRef<ParallaxValue>({ x: 0, y: 0 });
  const current = useRef<ParallaxValue>({ x: 0, y: 0 });
  const raf = useRef<number>(0);
  const lastTime = useRef<number>(0);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      target.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      // gamma: left/right [-90,90], beta: front/back [-180,180]
      const gx = (e.gamma ?? 0) / 45;
      const gy = (e.beta ?? 0) / 45;
      target.current = {
        x: Math.max(-1, Math.min(1, gx)),
        y: Math.max(-1, Math.min(1, gy)),
      };
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

    const tick = (t: number) => {
      const dt = lastTime.current ? (t - lastTime.current) / 1000 : 0.016;
      lastTime.current = t;
      current.current = {
        x: damp(current.current.x, target.current.x, smoothing, dt),
        y: damp(current.current.y, target.current.y, smoothing, dt),
      };
      setValue({ x: current.current.x, y: current.current.y });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      cancelAnimationFrame(raf.current);
    };
  }, [smoothing]);

  return value;
}
