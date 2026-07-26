import { create } from 'zustand';
import type { VehicleIdentity, VehiclePart } from '@/types/vehicle';
import { lookupByPlate } from '@/services/vehicleService';

/** Async status of the current plate lookup. */
export type LookupStatus = 'idle' | 'loading' | 'success' | 'error';

interface VehicleState {
  status: LookupStatus;
  plateInput: string;
  vehicle: VehicleIdentity | null;
  error: string | null;
  /** Part currently selected for the detail / checkout flow. */
  selectedPart: VehiclePart | null;
  /** Cart of part ids → quantity. */
  cart: Record<string, number>;

  setPlateInput: (value: string) => void;
  search: (plate: string) => Promise<void>;
  selectPart: (part: VehiclePart | null) => void;
  addToCart: (partId: string) => void;
  removeFromCart: (partId: string) => void;
  clearCart: () => void;
  reset: () => void;
}

export const useVehicleStore = create<VehicleState>((set) => ({
  status: 'idle',
  plateInput: '',
  vehicle: null,
  error: null,
  selectedPart: null,
  cart: {},

  setPlateInput: (plateInput) => set({ plateInput }),

  search: async (plate) => {
    set({ status: 'loading', error: null });
    const result = await lookupByPlate(plate);
    switch (result.status) {
      case 'success':
        set({ status: 'success', vehicle: result.vehicle, error: null });
        break;
      case 'not_found':
        set({
          status: 'error',
          vehicle: null,
          error: `Aucun véhicule immatriculé ${result.plate} dans la base SIV.`,
        });
        break;
      case 'invalid':
        set({
          status: 'error',
          vehicle: null,
          error: `Immatriculation invalide : ${result.plate}.`,
        });
        break;
    }
  },

  selectPart: (selectedPart) => set({ selectedPart }),

  addToCart: (partId) =>
    set((s) => ({ cart: { ...s.cart, [partId]: (s.cart[partId] ?? 0) + 1 } })),

  removeFromCart: (partId) =>
    set((s) => {
      const next = { ...s.cart };
      const current = next[partId] ?? 0;
      if (current <= 1) {
        delete next[partId];
      } else {
        next[partId] = current - 1;
      }
      return { cart: next };
    }),

  clearCart: () => set({ cart: {} }),

  reset: () =>
    set({
      status: 'idle',
      plateInput: '',
      vehicle: null,
      error: null,
      selectedPart: null,
      cart: {},
    }),
}));

/** Derived selector: total number of items in the cart. */
export function selectCartCount(state: VehicleState): number {
  return Object.values(state.cart).reduce((a, b) => a + b, 0);
}
