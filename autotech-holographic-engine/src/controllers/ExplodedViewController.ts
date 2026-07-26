import * as THREE from 'three';
import type { ExplodedPart } from '@/types/scene';
import { clamp, smoothstep } from '@/lib/utils';

/**
 * ExplodedViewController
 * ----------------------
 * Framework-agnostic controller that drives the staggered explosion of a
 * vehicle's sub-assemblies. It owns:
 *   - a global 0→1 `progress` value it eases toward a `target` each frame,
 *   - per-part staggering via each part's `delay`,
 *   - interpolation between the assembled and exploded positions,
 *   - a subtle idle float + per-part focus highlighting.
 *
 * It writes directly into `THREE.Object3D` transforms for zero-GC updates, so
 * it is meant to be instantiated once (via `useRef`) and ticked from `useFrame`.
 */
export class ExplodedViewController {
  private parts: ReadonlyArray<ExplodedPart>;
  private objects = new Map<string, THREE.Object3D>();
  private progress = 0;
  private target = 0;
  private focusedAnchorId: string | null = null;

  /** Vector scratch objects reused every frame to avoid allocations. */
  private readonly vA = new THREE.Vector3();
  private readonly vB = new THREE.Vector3();
  private readonly vScratch = new THREE.Vector3();

  /** Easing speed of the global progress toward its target. */
  public lambda = 4.5;
  /** Amplitude of the idle floating motion (metres). */
  public floatAmplitude = 0.015;

  constructor(parts: ReadonlyArray<ExplodedPart>) {
    this.parts = parts;
  }

  /** Replace the part set (e.g. when switching vehicle model). */
  public setParts(parts: ReadonlyArray<ExplodedPart>): void {
    this.parts = parts;
  }

  /** Register the live Object3D for a given part id. */
  public register(partId: string, object: THREE.Object3D): void {
    this.objects.set(partId, object);
  }

  public unregister(partId: string): void {
    this.objects.delete(partId);
  }

  /** Set the desired explosion target (0 = assembled, 1 = fully exploded). */
  public setTarget(target: number): void {
    this.target = clamp(target, 0, 1);
  }

  /** Highlight a single part; pass null to clear focus. */
  public setFocus(anchorId: string | null): void {
    this.focusedAnchorId = anchorId;
  }

  /** Current eased global progress (read-only accessor). */
  public getProgress(): number {
    return this.progress;
  }

  /**
   * Compute the per-part local progress given the global progress and the
   * part's stagger delay. Each part occupies the window [delay, delay+span].
   */
  private partProgress(globalP: number, delay: number): number {
    const span = 0.6; // portion of the timeline a single part animates over
    const local = (globalP - delay) / span;
    return smoothstep(clamp(local, 0, 1));
  }

  /**
   * Advance the simulation by `dt` seconds and write transforms.
   * @param dt      - delta time in seconds.
   * @param elapsed - total elapsed time in seconds (for idle float phase).
   */
  public update(dt: number, elapsed: number): void {
    // Ease global progress toward target (frame-rate independent).
    this.progress += (this.target - this.progress) * (1 - Math.exp(-this.lambda * dt));

    for (const part of this.parts) {
      const obj = this.objects.get(part.id);
      if (!obj) continue;

      const p = this.partProgress(this.progress, part.delay);

      this.vA.set(part.assembled[0], part.assembled[1], part.assembled[2]);
      this.vB.set(part.exploded[0], part.exploded[1], part.exploded[2]);
      this.vScratch.copy(this.vA).lerp(this.vB, p);

      // Idle float, scaled by how exploded the part is (still when assembled).
      const floatPhase = elapsed * 1.3 + part.delay * 10;
      this.vScratch.y += Math.sin(floatPhase) * this.floatAmplitude * p;

      obj.position.copy(this.vScratch);

      // Focused part scales up subtly and the others recede.
      const isFocused = this.focusedAnchorId === part.anchorId;
      const isDimmed = this.focusedAnchorId !== null && !isFocused;
      const targetScaleMul = isFocused ? 1.12 : isDimmed ? 0.94 : 1.0;
      const s = 1 - Math.exp(-8 * dt);
      obj.scale.x += (part.scale[0] * targetScaleMul - obj.scale.x) * s;
      obj.scale.y += (part.scale[1] * targetScaleMul - obj.scale.y) * s;
      obj.scale.z += (part.scale[2] * targetScaleMul - obj.scale.z) * s;

      // Slow spin only while exploded, adds life to the technical view.
      obj.rotation.y += dt * 0.15 * p;
    }
  }

  /** Reset every registered object back to its assembled transform instantly. */
  public snapToAssembled(): void {
    this.progress = 0;
    this.target = 0;
    for (const part of this.parts) {
      const obj = this.objects.get(part.id);
      if (!obj) continue;
      obj.position.set(part.assembled[0], part.assembled[1], part.assembled[2]);
      obj.scale.set(part.scale[0], part.scale[1], part.scale[2]);
      obj.rotation.set(0, 0, 0);
    }
  }

  /** World position of a part's anchor, for attaching HTML LiquidCards. */
  public getAnchorWorldPosition(anchorId: string, out: THREE.Vector3): THREE.Vector3 | null {
    const part = this.parts.find((p) => p.anchorId === anchorId);
    if (!part) return null;
    const obj = this.objects.get(part.id);
    if (!obj) return null;
    return obj.getWorldPosition(out);
  }
}
