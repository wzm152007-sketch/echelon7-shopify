import {
  type VehicleIdentity,
  type VehicleLookupResult,
  type VehiclePart,
  type VehicleModelId,
  VehicleServiceError,
} from '@/types/vehicle';
import { validatePlate } from '@/lib/plate';
import { delay, seededRandom, uid } from '@/lib/utils';

/**
 * vehicleService — simulated SIV / TecDoc / Autodoc identification layer.
 *
 * In production this module would call the real SIV registry and a TecDoc parts
 * catalogue. Here it is a deterministic, network-latency-simulating mock that
 * returns strongly-typed data, so the entire UI/3D pipeline is exercisable
 * offline. The public API (`lookupByPlate`) is what the rest of the app depends
 * on; swapping the implementation for real `fetch` calls requires no changes
 * upstream because the return contract is stable.
 */

/** A seed plate → model routing table for the demo dataset. */
const PLATE_MODEL_MAP: ReadonlyArray<{ prefix: string; modelId: VehicleModelId }> = [
  { prefix: 'AA', modelId: 'bmw-serie-3' },
  { prefix: 'BB', modelId: 'mercedes-classe-c' },
  { prefix: 'CC', modelId: 'renault-megane' },
  { prefix: 'DD', modelId: 'peugeot-308' },
];

interface ModelTemplate {
  readonly make: string;
  readonly model: string;
  readonly engines: readonly string[];
  readonly fuel: VehicleIdentity['fuel'];
  readonly powerHp: readonly number[];
  readonly vinWmi: string; // World Manufacturer Identifier prefix
}

const MODEL_TEMPLATES: Record<VehicleModelId, ModelTemplate> = {
  'bmw-serie-3': {
    make: 'BMW',
    model: 'Série 3 (G20)',
    engines: ['320d 2.0 TDI', '330i 2.0 TwinPower', '320i 2.0'],
    fuel: 'diesel',
    powerHp: [190, 258, 184],
    vinWmi: 'WBA',
  },
  'mercedes-classe-c': {
    make: 'Mercedes-Benz',
    model: 'Classe C (W206)',
    engines: ['C220d 2.0', 'C300 2.0 Hybrid', 'C200 1.5 EQ Boost'],
    fuel: 'hybride',
    powerHp: [200, 258, 204],
    vinWmi: 'WDD',
  },
  'renault-megane': {
    make: 'Renault',
    model: 'Mégane IV',
    engines: ['1.5 Blue dCi 115', '1.3 TCe 140', 'E-Tech 160'],
    fuel: 'essence',
    powerHp: [115, 140, 160],
    vinWmi: 'VF1',
  },
  'peugeot-308': {
    make: 'Peugeot',
    model: '308 III',
    engines: ['1.5 BlueHDi 130', '1.2 PureTech 130', 'Hybrid 225'],
    fuel: 'essence',
    powerHp: [130, 130, 225],
    vinWmi: 'VF3',
  },
};

/** Reference part templates per model (OEM refs are realistic-looking, synthetic). */
const PART_TEMPLATES: Record<
  VehicleModelId,
  ReadonlyArray<Omit<VehiclePart, 'id' | 'matchScore'>>
> = {
  'bmw-serie-3': [
    partTemplate('Plaquettes de frein avant', 'freinage', ['34116888458'], ['P06099', 'BP1234'], 'Brembo', 8990, 'anchor-front-brakes'),
    partTemplate('Disques de frein avant', 'freinage', ['34116860907'], ['DDF1980', '09.C395'], 'ATE', 15490, 'anchor-front-brakes'),
    partTemplate('Filtre à huile', 'moteur', ['11428583898'], ['OX254D4', 'HU6009z'], 'MANN', 1490, 'anchor-engine-block'),
    partTemplate('Amortisseur avant', 'suspension', ['31316888968'], ['B4-3648'], 'Bilstein', 22900, 'anchor-front-suspension'),
    partTemplate('Calculateur DME', 'electronique', ['12148676351'], ['0261S12345'], 'Bosch', 48900, 'anchor-ecu'),
    partTemplate('Radiateur moteur', 'refroidissement', ['17118672103'], ['58436'], 'Nissens', 18700, 'anchor-radiator'),
  ],
  'mercedes-classe-c': [
    partTemplate('Plaquettes de frein avant', 'freinage', ['A0004205604'], ['P50123', 'GDB2078'], 'TRW', 9490, 'anchor-front-brakes'),
    partTemplate('Filtre à air', 'moteur', ['A6540940004'], ['C30005', 'LX4185'], 'MAHLE', 2790, 'anchor-engine-block'),
    partTemplate('Bougies de préchauffage', 'moteur', ['A0011597601'], ['0250403001'], 'Bosch', 3990, 'anchor-engine-block'),
    partTemplate('Amortisseur arrière', 'suspension', ['A2063202800'], ['B4-1234'], 'Bilstein', 20900, 'anchor-front-suspension'),
    partTemplate('Batterie 48V hybride', 'electronique', ['A0009824108'], ['EQB48'], 'Mercedes', 129900, 'anchor-ecu'),
    partTemplate("Vanne EGR", 'echappement', ['A6541400460'], ['88123'], 'Pierburg', 24900, 'anchor-exhaust'),
  ],
  'renault-megane': [
    partTemplate('Plaquettes de frein avant', 'freinage', ['410603905R'], ['GDB1789'], 'TRW', 3990, 'anchor-front-brakes'),
    partTemplate('Filtre à carburant', 'moteur', ['164005493R'], ['KL788'], 'MANN', 2290, 'anchor-engine-block'),
    partTemplate('Courroie de distribution', 'moteur', ['130C17529R'], ['KTB123'], 'Dayco', 8900, 'anchor-engine-block'),
    partTemplate("Embrayage complet", 'transmission', ['302057539R'], ['624301909'], 'LuK', 34900, 'anchor-gearbox'),
    partTemplate('Silencieux arrière', 'echappement', ['200A03354R'], ['EX1123'], 'Bosal', 11900, 'anchor-exhaust'),
    partTemplate('Radiateur', 'refroidissement', ['214100017R'], ['63024A'], 'Valeo', 13900, 'anchor-radiator'),
  ],
  'peugeot-308': [
    partTemplate('Plaquettes de frein avant', 'freinage', ['1621464980'], ['GDB1957'], 'TRW', 3690, 'anchor-front-brakes'),
    partTemplate('Filtre à particules FAP', 'echappement', ['1731EY'], ['P9901'], 'Bosal', 45900, 'anchor-exhaust'),
    partTemplate('Filtre à huile', 'moteur', ['1109AY'], ['OX1153D'], 'MANN', 1190, 'anchor-engine-block'),
    partTemplate("Boîtier papillon", 'moteur', ['1635QW'], ['TB3123'], 'Valeo', 15900, 'anchor-engine-block'),
    partTemplate('Amortisseur avant', 'suspension', ['5208S8'], ['B4-9012'], 'Bilstein', 18900, 'anchor-front-suspension'),
    partTemplate('Calculateur moteur', 'electronique', ['9807909480'], ['0261S18888'], 'Bosch', 39900, 'anchor-ecu'),
  ],
};

/** Helper to reduce boilerplate when declaring part templates. */
function partTemplate(
  name: string,
  category: VehiclePart['category'],
  oem: string[],
  aftermarket: string[],
  brand: string,
  priceCents: number,
  anchorId: string,
): Omit<VehiclePart, 'id' | 'matchScore'> {
  return {
    name,
    category,
    oemReferences: oem,
    aftermarketRefs: aftermarket,
    brand,
    priceCents,
    inStock: true,
    anchorId,
  };
}

/** Build a deterministic VIN from a WMI prefix + numeric seed. */
function buildVin(wmi: string, seed: number): string {
  const rng = seededRandom(seed);
  const alphabet = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  let tail = '';
  for (let i = 0; i < 14; i += 1) {
    tail += alphabet.charAt(Math.floor(rng() * alphabet.length));
  }
  return `${wmi}${tail}`.slice(0, 17);
}

/** Turn 7 plate chars into a stable numeric seed. */
function plateSeed(plate: string): number {
  let h = 2166136261;
  for (let i = 0; i < plate.length; i += 1) {
    h ^= plate.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Look up a vehicle by its French plate.
 *
 * @param rawPlate - user input (may contain spaces / lower case / no hyphens).
 * @returns a discriminated {@link VehicleLookupResult}.
 * @throws never — all failure modes are encoded in the result union. The
 *         {@link VehicleServiceError} class exists for callers wiring a real API.
 */
export async function lookupByPlate(rawPlate: string): Promise<VehicleLookupResult> {
  const validation = validatePlate(rawPlate);
  if (!validation.valid) {
    // Simulate the immediate client-side rejection latency.
    await delay(180);
    return {
      status: 'invalid',
      plate: validation.normalized,
      reason: validation.reason ?? 'pattern',
    };
  }

  const plate = validation.normalized;
  // Simulate SIV → TecDoc round trip latency (deterministic-ish).
  await delay(650 + (plateSeed(plate) % 400));

  const prefix = plate.slice(0, 2);
  const route = PLATE_MODEL_MAP.find((r) => r.prefix === prefix);
  if (!route) {
    return { status: 'not_found', plate };
  }

  const seed = plateSeed(plate);
  const rng = seededRandom(seed);
  const template = MODEL_TEMPLATES[route.modelId];
  const engineIdx = Math.floor(rng() * template.engines.length);
  const year = 2019 + Math.floor(rng() * 6); // 2019..2024

  const parts: VehiclePart[] = PART_TEMPLATES[route.modelId].map((p, idx) => ({
    ...p,
    id: uid('part'),
    // Match score biased high (0.86..0.99) — this is the "IA Verified" driver.
    matchScore: Number((0.86 + rng() * 0.13).toFixed(3)),
    // Occasionally mark an item out of stock for realism.
    inStock: idx % 5 !== 4,
  }));

  const aiScore = Number(
    (parts.reduce((s, p) => s + p.matchScore, 0) / parts.length).toFixed(3),
  );

  const vehicle: VehicleIdentity = {
    make: template.make,
    model: template.model,
    modelId: route.modelId,
    engine: template.engines[engineIdx] ?? template.engines[0]!,
    fuel: template.fuel,
    vin: buildVin(template.vinWmi, seed),
    year,
    powerHp: template.powerHp[engineIdx] ?? template.powerHp[0]!,
    compatibleParts: parts,
    aiScore,
    plate,
  };

  return { status: 'success', vehicle };
}

/**
 * Convenience wrapper that throws typed errors instead of returning a union —
 * useful for React Query / suspense integrations.
 */
export async function lookupByPlateOrThrow(rawPlate: string): Promise<VehicleIdentity> {
  const result = await lookupByPlate(rawPlate);
  switch (result.status) {
    case 'success':
      return result.vehicle;
    case 'invalid':
      throw new VehicleServiceError('INVALID_PLATE', `Plaque invalide : ${result.plate}`);
    case 'not_found':
      throw new VehicleServiceError('NOT_FOUND', `Aucun véhicule pour ${result.plate}`);
  }
}
