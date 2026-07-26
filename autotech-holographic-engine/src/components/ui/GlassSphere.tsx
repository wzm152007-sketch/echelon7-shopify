'use client';

import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { usePointerParallax } from '@/hooks/usePointerParallax';
import { seededRandom } from '@/lib/utils';
import { cx } from '@/lib/utils';

/**
 * A single "Glass Sphere" — a translucent, refractive bubble rendered with
 * layered radial gradients + backdrop blur. It floats gently and reacts to the
 * global pointer parallax with a depth-scaled offset.
 */
export interface GlassSphereProps {
  size: number;
  /** Position as viewport percentages. */
  top: number;
  left: number;
  /** Depth 0..1 — controls parallax strength and blur. */
  depth: number;
  /** Animation phase offset in seconds for desynchronised floating. */
  phase: number;
  /** Accent tint applied to the specular highlight. */
  tint: string;
  parallax: { x: number; y: number };
}

export const GlassSphere = memo(function GlassSphere({
  size,
  top,
  left,
  depth,
  phase,
  tint,
  parallax,
}: GlassSphereProps) {
  const parallaxStrength = 40 * depth;
  const dx = parallax.x * parallaxStrength;
  const dy = parallax.y * parallaxStrength;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute rounded-full will-change-transform"
      style={{
        width: size,
        height: size,
        top: `${top}%`,
        left: `${left}%`,
        transform: `translate3d(${dx}px, ${dy}px, 0)`,
        background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.55), rgba(255,255,255,0.08) 42%, rgba(255,255,255,0.0) 60%), radial-gradient(circle at 70% 78%, ${tint}, rgba(255,255,255,0) 55%)`,
        boxShadow: `inset 0 0 ${size * 0.4}px rgba(255,255,255,0.35), inset 0 -${size * 0.12}px ${size * 0.3}px rgba(40,60,120,0.35), 0 ${size * 0.15}px ${size * 0.4}px rgba(10,14,30,0.35)`,
        backdropFilter: `blur(${2 + depth * 6}px) saturate(140%)`,
        WebkitBackdropFilter: `blur(${2 + depth * 6}px) saturate(140%)`,
        opacity: 0.35 + depth * 0.45,
      }}
      animate={{
        y: [0, -18 - depth * 14, 0],
        x: [0, 8 * depth, 0],
      }}
      transition={{
        duration: 9 + phase,
        repeat: Infinity,
        ease: 'easeInOut',
        delay: phase * 0.4,
      }}
    />
  );
});

/**
 * A full-viewport field of glass spheres with deterministic layout (seeded, so
 * SSR and client match) and shared pointer parallax. Drop this behind the main
 * chassis to create the organic Liquid Glass backdrop.
 */
export interface GlassSphereFieldProps {
  count?: number;
  seed?: number;
  className?: string;
}

export function GlassSphereField({ count = 9, seed = 7, className }: GlassSphereFieldProps) {
  const parallax = usePointerParallax(5);

  const spheres = useMemo(() => {
    const rng = seededRandom(seed);
    const tints = [
      'rgba(56,232,255,0.35)',
      'rgba(43,123,255,0.32)',
      'rgba(122,92,255,0.3)',
      'rgba(255,62,165,0.25)',
    ];
    return Array.from({ length: count }, (_, i) => {
      const depth = 0.2 + rng() * 0.8;
      return {
        id: i,
        size: 80 + rng() * 260,
        top: rng() * 100,
        left: rng() * 100,
        depth,
        phase: rng() * 4,
        tint: tints[Math.floor(rng() * tints.length)]!,
      };
    });
  }, [count, seed]);

  return (
    <div
      aria-hidden
      className={cx('absolute inset-0 overflow-hidden', className)}
      style={{
        background:
          'radial-gradient(120% 120% at 50% 0%, #10162b 0%, #070a16 45%, #04050c 100%)',
      }}
    >
      {spheres.map((s) => (
        <GlassSphere key={s.id} {...s} parallax={parallax} />
      ))}
      {/* Subtle vignette + grain overlay to sell the depth. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 120% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)',
        }}
      />
    </div>
  );
}
