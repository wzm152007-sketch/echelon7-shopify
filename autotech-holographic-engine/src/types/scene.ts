import type { Vector3Tuple } from 'three';
import type { VehicleModelId, PartCategory } from './vehicle';

/** High level phase of the cinematic experience. */
export type ExperiencePhase = 'laptop' | 'transition' | 'hologram';

/** A named sub-assembly of a vehicle in the exploded view. */
export interface ExplodedPart {
  readonly id: string;
  readonly label: string;
  readonly category: PartCategory;
  /** Resting position (assembled state). */
  readonly assembled: Vector3Tuple;
  /** Target position when fully exploded. */
  readonly exploded: Vector3Tuple;
  /** Base scale of the proxy mesh. */
  readonly scale: Vector3Tuple;
  /** Per-part animation delay (0..1) for staggered explosion. */
  readonly delay: number;
  /** Anchor id used to attach a floating LiquidCard. */
  readonly anchorId: string;
}

/** Declarative description of one renderable vehicle. */
export interface VehicleSceneConfig {
  readonly modelId: VehicleModelId;
  readonly displayName: string;
  /** Optional GLB url; when absent a procedural proxy is generated. */
  readonly modelUrl?: string;
  /** Overall bounding scale applied to the model group. */
  readonly modelScale: number;
  readonly parts: readonly ExplodedPart[];
}

/** Camera keyframe used by the CameraRig / GSAP timeline. */
export interface CameraKeyframe {
  readonly position: Vector3Tuple;
  readonly target: Vector3Tuple;
  readonly fov: number;
  readonly duration: number;
  readonly ease: string;
}
