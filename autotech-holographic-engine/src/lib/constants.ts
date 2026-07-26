/**
 * Global design + engine constants shared across the JS/WebGL layers.
 * Mirror of the Tailwind tokens declared in `tailwind.config.ts`.
 */

/** Liquid Glass palette (hex / rgba). */
export const GLASS = {
  base: 'rgba(255,255,255,0.08)',
  strong: 'rgba(255,255,255,0.16)',
  border: 'rgba(255,255,255,0.24)',
  blurPx: 28,
  saturate: 1.8,
} as const;

/** Holographic accent colours used by the shader and UI, as [r,g,b] 0..1. */
export const HOLO_COLORS = {
  cyan: [0.22, 0.91, 1.0],
  blue: [0.17, 0.48, 1.0],
  violet: [0.48, 0.36, 1.0],
  magenta: [1.0, 0.24, 0.65],
} as const;

/** iOS-like spring / easing curves reused by Framer Motion and GSAP. */
export const EASING = {
  ios: [0.32, 0.72, 0, 1] as const,
  spring: [0.34, 1.56, 0.64, 1] as const,
  gsapIos: 'power3.inOut',
  gsapSpring: 'back.out(1.7)',
} as const;

/** Framer Motion spring presets. */
export const SPRING = {
  island: { type: 'spring', stiffness: 520, damping: 34, mass: 0.9 } as const,
  card: { type: 'spring', stiffness: 340, damping: 30 } as const,
  nav: { type: 'spring', stiffness: 380, damping: 38 } as const,
} as const;

/** Frame-budget targets for the adaptive quality manager. */
export const PERF = {
  targetFps: 60,
  /** DPR clamps [min, max] applied by drei's <PerformanceMonitor>. */
  dprRange: [1, 2] as const,
  /** Degrade quality below this fps for a sustained window. */
  degradeBelowFps: 48,
} as const;

/** Duration (seconds) of the laptop → hologram cinematic transition. */
export const TRANSITION_DURATION_S = 2.4;

/** Swipe-back gesture threshold in px before a `pop` commits. */
export const SWIPE_BACK_THRESHOLD_PX = 96;
