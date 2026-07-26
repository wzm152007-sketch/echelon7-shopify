import type { VehicleModelId, PartCategory } from '@/types/vehicle';
import type { ExplodedPart, VehicleSceneConfig } from '@/types/scene';

/**
 * Declarative scene configuration for every supported vehicle.
 *
 * When a real GLB is provided via `modelUrl`, the {@link HolographicCarScene}
 * loads it and applies the hologram material; otherwise a procedural proxy body
 * is generated so the experience is always renderable without external assets.
 *
 * Positions are expressed in the vehicle's local space (metres, roughly 1:1),
 * x = length (front +), y = height (up +), z = width (right +).
 */

interface PartSpec {
  readonly id: string;
  readonly label: string;
  readonly category: PartCategory;
  readonly assembled: readonly [number, number, number];
  readonly explodedOffset: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly delay: number;
}

/**
 * A canonical set of sub-assemblies shared by all sedans/compacts we support.
 * Each vehicle can tweak scale via its `modelScale`. Explosion targets are the
 * assembled position plus the offset, so the whole rig stays coherent.
 */
const BASE_PART_SPECS: readonly PartSpec[] = [
  {
    id: 'engine-block',
    label: 'Bloc moteur',
    category: 'moteur',
    assembled: [1.35, 0.35, 0],
    explodedOffset: [1.4, 0.9, 0],
    scale: [0.9, 0.7, 0.9],
    delay: 0,
  },
  {
    id: 'radiator',
    label: 'Radiateur / refroidissement',
    category: 'refroidissement',
    assembled: [1.95, 0.3, 0],
    explodedOffset: [1.6, 0.4, 0],
    scale: [0.15, 0.7, 1.0],
    delay: 0.05,
  },
  {
    id: 'gearbox',
    label: 'Boîte de vitesses',
    category: 'transmission',
    assembled: [0.65, 0.15, 0],
    explodedOffset: [0.4, -0.7, 0],
    scale: [0.7, 0.55, 0.6],
    delay: 0.1,
  },
  {
    id: 'exhaust',
    label: "Ligne d'échappement",
    category: 'echappement',
    assembled: [-1.4, -0.15, 0.12],
    explodedOffset: [-1.5, -0.6, 0.3],
    scale: [2.4, 0.12, 0.12],
    delay: 0.15,
  },
  {
    id: 'front-brakes',
    label: 'Freins avant',
    category: 'freinage',
    assembled: [1.25, -0.25, 0.78],
    explodedOffset: [0.2, 0, 1.1],
    scale: [0.32, 0.32, 0.14],
    delay: 0.2,
  },
  {
    id: 'rear-brakes',
    label: 'Freins arrière',
    category: 'freinage',
    assembled: [-1.25, -0.25, 0.78],
    explodedOffset: [-0.2, 0, 1.1],
    scale: [0.32, 0.32, 0.14],
    delay: 0.24,
  },
  {
    id: 'front-suspension',
    label: 'Suspension avant',
    category: 'suspension',
    assembled: [1.2, -0.1, 0.6],
    explodedOffset: [0.3, 0.5, 0.9],
    scale: [0.16, 0.5, 0.16],
    delay: 0.28,
  },
  {
    id: 'ecu',
    label: 'Calculateur ECU',
    category: 'electronique',
    assembled: [0.9, 0.55, -0.35],
    explodedOffset: [0.9, 1.1, -0.7],
    scale: [0.3, 0.12, 0.22],
    delay: 0.32,
  },
  {
    id: 'body-shell',
    label: 'Carrosserie / châssis',
    category: 'carrosserie',
    assembled: [0, 0, 0],
    explodedOffset: [0, -0.05, 0],
    scale: [1, 1, 1],
    delay: 0.4,
  },
];

/** Convert a compact {@link PartSpec} into a fully resolved {@link ExplodedPart}. */
function resolvePart(spec: PartSpec): ExplodedPart {
  return {
    id: spec.id,
    label: spec.label,
    category: spec.category,
    assembled: [...spec.assembled] as [number, number, number],
    exploded: [
      spec.assembled[0] + spec.explodedOffset[0],
      spec.assembled[1] + spec.explodedOffset[1],
      spec.assembled[2] + spec.explodedOffset[2],
    ],
    scale: [...spec.scale] as [number, number, number],
    delay: spec.delay,
    anchorId: `anchor-${spec.id}`,
  };
}

const RESOLVED_PARTS: readonly ExplodedPart[] = BASE_PART_SPECS.map(resolvePart);

/** Per-model display metadata + optional model url. */
const MODEL_META: Record<VehicleModelId, { displayName: string; modelScale: number }> = {
  'bmw-serie-3': { displayName: 'BMW Série 3', modelScale: 1.0 },
  'mercedes-classe-c': { displayName: 'Mercedes Classe C', modelScale: 1.02 },
  'renault-megane': { displayName: 'Renault Mégane', modelScale: 0.94 },
  'peugeot-308': { displayName: 'Peugeot 308', modelScale: 0.92 },
};

/** Build the immutable scene config map. */
export const VEHICLE_SCENES: Record<VehicleModelId, VehicleSceneConfig> = (
  Object.keys(MODEL_META) as VehicleModelId[]
).reduce(
  (acc, modelId) => {
    const meta = MODEL_META[modelId];
    acc[modelId] = {
      modelId,
      displayName: meta.displayName,
      modelScale: meta.modelScale,
      // `modelUrl` intentionally omitted → procedural proxy is generated.
      parts: RESOLVED_PARTS,
    };
    return acc;
  },
  {} as Record<VehicleModelId, VehicleSceneConfig>,
);

/** Ordered list of models for pickers / carousels. */
export const VEHICLE_MODEL_ORDER: readonly VehicleModelId[] = [
  'bmw-serie-3',
  'mercedes-classe-c',
  'renault-megane',
  'peugeot-308',
];
