/**
 * French SIV licence plate helpers (format `AA-123-AA`, in service since 2009).
 *
 * Rules enforced:
 *  - Two letters, three digits, two letters.
 *  - The letters `I`, `O`, `U` are never used (avoid confusion with 1/0/V).
 *  - The combinations `SS`, `WW` and `SS`-prefixed series are excluded by the SIV.
 *  - Formatting inserts hyphens and upper-cases input as the user types.
 */

/** Letters excluded from the SIV alphabet. */
const EXCLUDED_LETTERS = new Set(['I', 'O', 'U']);

/** Strict SIV pattern once normalised (no hyphens). */
const SIV_CORE = /^[A-Z]{2}[0-9]{3}[A-Z]{2}$/;

export interface PlateValidation {
  readonly valid: boolean;
  /** Normalised, hyphenated form `AA-123-AA` when valid, else best-effort. */
  readonly normalized: string;
  /** Machine-readable reason when invalid. */
  readonly reason?: 'length' | 'pattern' | 'excluded_letter' | 'forbidden_series';
}

/** Strip everything that is not an alphanumeric and upper-case. */
export function sanitizePlate(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 7);
}

/**
 * Progressive formatter for use in a controlled input: turns raw keystrokes
 * into `AA-123-AA` as the user types, without blocking partial entry.
 */
export function formatPlateInput(input: string): string {
  const core = sanitizePlate(input);
  const first = core.slice(0, 2);
  const digits = core.slice(2, 5);
  const last = core.slice(5, 7);
  return [first, digits, last].filter((seg) => seg.length > 0).join('-');
}

/** Validate a (possibly hyphenated) plate against the SIV ruleset. */
export function validatePlate(input: string): PlateValidation {
  const core = sanitizePlate(input);
  if (core.length !== 7) {
    return { valid: false, normalized: formatPlateInput(core), reason: 'length' };
  }
  if (!SIV_CORE.test(core)) {
    return { valid: false, normalized: formatPlateInput(core), reason: 'pattern' };
  }
  const letters = [core[0], core[1], core[5], core[6]];
  if (letters.some((l) => l !== undefined && EXCLUDED_LETTERS.has(l))) {
    return { valid: false, normalized: formatPlateInput(core), reason: 'excluded_letter' };
  }
  const firstPair = core.slice(0, 2);
  if (firstPair === 'SS' || firstPair === 'WW') {
    return { valid: false, normalized: formatPlateInput(core), reason: 'forbidden_series' };
  }
  return { valid: true, normalized: `${core.slice(0, 2)}-${core.slice(2, 5)}-${core.slice(5, 7)}` };
}

/** Human readable French error copy for a validation reason. */
export function plateErrorMessage(reason: PlateValidation['reason']): string {
  switch (reason) {
    case 'length':
      return "Le format attendu est AA-123-AA (7 caractères).";
    case 'pattern':
      return "Format invalide : 2 lettres, 3 chiffres, 2 lettres.";
    case 'excluded_letter':
      return "Les lettres I, O et U ne sont pas utilisées par le SIV.";
    case 'forbidden_series':
      return "Cette série d'immatriculation n'est pas attribuée.";
    default:
      return 'Immatriculation invalide.';
  }
}
