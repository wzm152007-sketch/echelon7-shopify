import { create } from 'zustand';
import type { ExperiencePhase } from '@/types/scene';
import type { VehicleModelId } from '@/types/vehicle';

/**
 * Global orchestration store for the cinematic experience: which phase we are
 * in (laptop OS → transition → hologram), the transition progress driving the
 * disintegration shader, and the currently focused vehicle model.
 */
interface ExperienceState {
  phase: ExperiencePhase;
  /** 0..1 progress of the laptop → hologram cinematic. */
  transitionProgress: number;
  selectedModel: VehicleModelId;
  /** Whether the exploded view is currently expanded. */
  exploded: boolean;
  /** Index of the currently focused part anchor, or null. */
  focusedAnchorId: string | null;

  setPhase: (phase: ExperiencePhase) => void;
  setTransitionProgress: (t: number) => void;
  beginTransition: () => void;
  completeTransition: () => void;
  setSelectedModel: (model: VehicleModelId) => void;
  toggleExploded: () => void;
  setExploded: (v: boolean) => void;
  focusAnchor: (anchorId: string | null) => void;
  reset: () => void;
}

export const useExperienceStore = create<ExperienceState>((set) => ({
  phase: 'laptop',
  transitionProgress: 0,
  selectedModel: 'bmw-serie-3',
  exploded: false,
  focusedAnchorId: null,

  setPhase: (phase) => set({ phase }),
  setTransitionProgress: (t) => set({ transitionProgress: Math.min(1, Math.max(0, t)) }),
  beginTransition: () => set({ phase: 'transition', transitionProgress: 0 }),
  completeTransition: () => set({ phase: 'hologram', transitionProgress: 1 }),
  setSelectedModel: (selectedModel) => set({ selectedModel }),
  toggleExploded: () => set((s) => ({ exploded: !s.exploded })),
  setExploded: (exploded) => set({ exploded }),
  focusAnchor: (focusedAnchorId) => set({ focusedAnchorId }),
  reset: () =>
    set({
      phase: 'laptop',
      transitionProgress: 0,
      exploded: false,
      focusedAnchorId: null,
    }),
}));
