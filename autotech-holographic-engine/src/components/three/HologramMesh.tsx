'use client';

import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  HologramMaterialImpl,
  HOLOGRAM_DEFAULTS,
  injectBarycentricCoordinates,
  type HologramUniforms,
} from '@/shaders/HologramShader';

/**
 * HologramMesh — a mesh that renders any geometry with the {@link HologramShader}
 * material. It injects the barycentric attribute required by the wireframe
 * branch and advances the material's `uTime` every frame. Uniform overrides can
 * be supplied to retune colour, glitch, fresnel etc. per instance.
 */
export interface HologramMeshProps {
  geometry: THREE.BufferGeometry;
  uniforms?: Partial<HologramUniforms>;
  /** Multiplier applied to time — lets certain parts shimmer faster. */
  timeScale?: number;
}

export const HologramMesh = forwardRef<THREE.Mesh, HologramMeshProps>(function HologramMesh(
  { geometry, uniforms, timeScale = 1 },
  ref,
) {
  const materialRef = useRef<InstanceType<typeof HologramMaterialImpl>>(null);

  // Ensure the geometry carries barycentric coordinates (idempotent per geo).
  const preparedGeometry = useMemo(() => injectBarycentricCoordinates(geometry), [geometry]);

  // Apply uniform overrides once (and whenever they change identity).
  useLayoutEffect(() => {
    const mat = materialRef.current;
    if (!mat || !uniforms) return;
    for (const [key, value] of Object.entries(uniforms)) {
      // Colors are cloned to avoid sharing THREE.Color instances across meshes.
      // @ts-expect-error dynamic uniform assignment onto the shaderMaterial
      mat[key] = value instanceof THREE.Color ? value.clone() : value;
    }
  }, [uniforms]);

  useFrame((_, delta) => {
    const mat = materialRef.current;
    if (mat) mat.uTime += delta * timeScale;
  });

  return (
    <mesh ref={ref} geometry={preparedGeometry}>
      <hologramMaterialImpl
        ref={materialRef}
        key={HologramMaterialImpl.key}
        {...HOLOGRAM_DEFAULTS}
      />
    </mesh>
  );
});
