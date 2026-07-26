import { create } from 'zustand';
import type { IslandContext, IslandSnapshot, IslandState } from '@/types/island';

/**
 * Dynamic Island state machine store. The island is a pure view of this store;
 * feature code calls `set(state, context)` to morph it. Contexts are replaced
 * (not merged) unless a partial helper is used, keeping transitions predictable.
 */
interface IslandStore extends IslandSnapshot {
  set: (state: IslandState, context?: IslandContext) => void;
  patchContext: (context: Partial<IslandContext>) => void;
  toIdle: () => void;
}

const IDLE_CONTEXT: IslandContext = { label: 'AutoTech', detail: 'Prêt' };

export const useIslandStore = create<IslandStore>((set) => ({
  state: 'idle',
  context: IDLE_CONTEXT,

  set: (state, context = {}) => set({ state, context }),
  patchContext: (context) => set((s) => ({ context: { ...s.context, ...context } })),
  toIdle: () => set({ state: 'idle', context: IDLE_CONTEXT }),
}));
