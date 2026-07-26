/**
 * Small, dependency-free utilities. Pure functions only — trivially testable.
 */

/** Clamp `v` into the inclusive range [min, max]. */
export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Linear interpolation between `a` and `b` by `t` (0..1, unclamped). */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Framerate-independent damping toward `target`. `lambda` ~ smoothing speed. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/** Smoothstep easing on the [0,1] domain. */
export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/**
 * Concatenate class names, dropping falsy values.
 * A minimal `clsx` replacement to avoid a dependency.
 */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/** Format euro cents into a localised `€` string. */
export function formatEuro(cents: number, locale = 'fr-FR'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(cents / 100);
}

/** Deterministic pseudo-random in [0,1) from an integer seed (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Promise-based delay used to simulate async network latency. */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Stable unique id generator (no external dep). */
let __idCounter = 0;
export function uid(prefix = 'id'): string {
  __idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${__idCounter.toString(36)}`;
}
