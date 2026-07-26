/**
 * Domain types for the vehicle / SIV / TecDoc layer.
 *
 * These types describe the shape returned by {@link import('../services/vehicleService')}
 * and are the single source of truth consumed by the UI, the 3D scene and the
 * stores. Keep them strictly typed — no `any`, no loose index signatures.
 */

/** Supported vehicle silhouettes the holographic engine can render. */
export type VehicleModelId = 'bmw-serie-3' | 'mercedes-classe-c' | 'renault-megane' | 'peugeot-308';

/** Vehicle energy source, used for badge rendering and filtering. */
export type FuelType = 'essence' | 'diesel' | 'hybride' | 'electrique';

/** Functional group a part belongs to inside the exploded view. */
export type PartCategory =
  | 'moteur'
  | 'freinage'
  | 'suspension'
  | 'transmission'
  | 'echappement'
  | 'electronique'
  | 'carrosserie'
  | 'refroidissement';

/**
 * A single catalogue part matched against a vehicle.
 * `oemReferences` are manufacturer references, `aftermarketRefs` are equivalents.
 */
export interface VehiclePart {
  readonly id: string;
  readonly name: string;
  readonly category: PartCategory;
  /** OEM (manufacturer) reference numbers. */
  readonly oemReferences: readonly string[];
  /** Cross-referenced aftermarket equivalents. */
  readonly aftermarketRefs: readonly string[];
  /** Manufacturer / brand of the reference part. */
  readonly brand: string;
  /** Price in euro cents to avoid floating point drift. */
  readonly priceCents: number;
  /** Stock availability flag. */
  readonly inStock: boolean;
  /** Confidence of the compatibility match, 0..1 — drives the "IA Verified" badge. */
  readonly matchScore: number;
  /** Anchor identifier tying the part to a node of the exploded view. */
  readonly anchorId: string;
}

/** Fully resolved vehicle identity returned by the SIV/TecDoc simulation. */
export interface VehicleIdentity {
  readonly make: string;
  readonly model: string;
  readonly modelId: VehicleModelId;
  readonly engine: string;
  readonly fuel: FuelType;
  readonly vin: string;
  readonly year: number;
  readonly powerHp: number;
  readonly compatibleParts: readonly VehiclePart[];
  /** Aggregate AI confidence for the whole identification, 0..1. */
  readonly aiScore: number;
  /** Normalised plate the lookup resolved. */
  readonly plate: string;
}

/** Discriminated result of a plate lookup. */
export type VehicleLookupResult =
  | { readonly status: 'success'; readonly vehicle: VehicleIdentity }
  | { readonly status: 'not_found'; readonly plate: string }
  | { readonly status: 'invalid'; readonly plate: string; readonly reason: string };

/** Error raised inside the vehicle service for typed catch handling. */
export class VehicleServiceError extends Error {
  public readonly code: 'INVALID_PLATE' | 'NOT_FOUND' | 'NETWORK';
  constructor(code: VehicleServiceError['code'], message: string) {
    super(message);
    this.name = 'VehicleServiceError';
    this.code = code;
  }
}
