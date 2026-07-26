/**
 * State machine types for the adaptive Dynamic Island.
 * The island morphs between discrete states, each with its own layout + copy.
 */

export type IslandState =
  | 'idle'
  | 'searching'
  | 'loading'
  | 'vehicleMatched'
  | 'vehicleError'
  | 'partFocused'
  | 'checkout';

/** Contextual payload attached to certain island states. */
export interface IslandContext {
  /** Human readable primary label. */
  readonly label?: string;
  /** Secondary label / detail line. */
  readonly detail?: string;
  /** Progress 0..1 for the `loading` state. */
  readonly progress?: number;
  /** Count badge (e.g. matched parts, cart items). */
  readonly count?: number;
}

/** Full island snapshot held by the store. */
export interface IslandSnapshot {
  readonly state: IslandState;
  readonly context: IslandContext;
}
