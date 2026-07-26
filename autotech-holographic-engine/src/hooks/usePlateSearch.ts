'use client';

import { useCallback, useState } from 'react';
import { useVehicleStore } from '@/stores/useVehicleStore';
import { useIslandStore } from '@/stores/useIslandStore';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { formatPlateInput, validatePlate } from '@/lib/plate';

/**
 * Orchestrates the plate-search flow across three stores at once:
 *  - formats/validates the plate input,
 *  - drives the Dynamic Island through searching → loading → matched/error,
 *  - populates the vehicle store and switches the selected 3D model on success.
 *
 * Returns everything a search UI needs, so `PlateSearchModule` stays declarative.
 */
export function usePlateSearch() {
  const { plateInput, setPlateInput, search, status, vehicle, error } = useVehicleStore();
  const islandSet = useIslandStore((s) => s.set);
  const islandIdle = useIslandStore((s) => s.toIdle);
  const setSelectedModel = useExperienceStore((s) => s.setSelectedModel);
  const [isValid, setIsValid] = useState(false);

  const onChange = useCallback(
    (raw: string) => {
      const formatted = formatPlateInput(raw);
      setPlateInput(formatted);
      setIsValid(validatePlate(formatted).valid);
      if (formatted.length > 0) {
        islandSet('searching', { label: 'Recherche', detail: formatted });
      } else {
        islandIdle();
      }
    },
    [setPlateInput, islandSet, islandIdle],
  );

  const submit = useCallback(async () => {
    const validation = validatePlate(plateInput);
    if (!validation.valid) {
      islandSet('vehicleError', { label: 'Erreur', detail: 'Plaque invalide' });
      return;
    }
    islandSet('loading', { label: 'Identification', detail: 'SIV · TecDoc', progress: 0.2 });

    await search(validation.normalized);

    const state = useVehicleStore.getState();
    if (state.status === 'success' && state.vehicle) {
      setSelectedModel(state.vehicle.modelId);
      islandSet('vehicleMatched', {
        label: `${state.vehicle.make} ${state.vehicle.model}`,
        detail: `${state.vehicle.compatibleParts.length} pièces · IA ${Math.round(
          state.vehicle.aiScore * 100,
        )}%`,
        count: state.vehicle.compatibleParts.length,
      });
    } else {
      islandSet('vehicleError', {
        label: 'Introuvable',
        detail: state.error ?? 'Aucun résultat',
      });
    }
  }, [plateInput, search, setSelectedModel, islandSet]);

  return { plateInput, onChange, submit, isValid, status, vehicle, error } as const;
}
