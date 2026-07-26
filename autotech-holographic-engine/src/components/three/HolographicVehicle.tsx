'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { HologramMesh } from './HologramMesh';
import { ExplodedViewController } from '@/controllers/ExplodedViewController';
import { VEHICLE_SCENES } from '@/config/vehicles';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { useVehicleStore } from '@/stores/useVehicleStore';
import { useIslandStore } from '@/stores/useIslandStore';
import { PartLiquidCard } from '@/components/ui/LiquidCard';
import { HOLO_COLORS } from '@/lib/constants';
import type { ExplodedPart, VehicleSceneConfig } from '@/types/scene';
import type { PartCategory } from '@/types/vehicle';

/**
 * HolographicVehicle — renders the selected vehicle as a set of holographic
 * sub-assemblies, animates the exploded view via {@link ExplodedViewController},
 * and anchors {@link PartLiquidCard}s to focused parts using drei's `<Html>`.
 *
 * Geometry is procedural (category-driven proxies) so the scene renders without
 * external GLB assets; when a `modelUrl` is present on the config the same rig
 * would drive the loaded meshes instead.
 */

/** Build a category-appropriate proxy geometry for a part. */
function geometryForCategory(category: PartCategory): THREE.BufferGeometry {
  switch (category) {
    case 'moteur':
      return new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
    case 'refroidissement':
      return new THREE.BoxGeometry(1, 1, 1, 1, 4, 4);
    case 'freinage':
      return new THREE.CylinderGeometry(1, 1, 1, 24, 2).rotateZ(Math.PI / 2);
    case 'suspension':
      return new THREE.CylinderGeometry(0.6, 0.6, 1, 16, 3);
    case 'transmission':
      return new THREE.BoxGeometry(1, 1, 1, 2, 2, 4);
    case 'echappement':
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 4).rotateZ(Math.PI / 2);
    case 'electronique':
      return new THREE.BoxGeometry(1, 1, 1, 2, 1, 2);
    case 'carrosserie':
      return buildCarBodyGeometry();
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

/** A stylised sedan silhouette assembled from merged boxes (no external asset). */
function buildCarBodyGeometry(): THREE.BufferGeometry {
  const lower = new THREE.BoxGeometry(4.4, 0.9, 1.8, 6, 2, 3);
  lower.translate(0, 0, 0);
  const cabin = new THREE.BoxGeometry(2.2, 0.8, 1.6, 4, 2, 2);
  cabin.translate(-0.1, 0.75, 0);
  // Taper the cabin front for a windscreen feel.
  const pos = cabin.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    if (y > 0.2 && x > 0.6) pos.setX(i, x - 0.5);
    if (y > 0.2 && x < -0.6) pos.setX(i, x + 0.3);
  }
  pos.needsUpdate = true;

  const geometries = [lower, cabin];
  const merged = mergeGeometries(geometries);
  lower.dispose();
  cabin.dispose();
  return merged;
}

/** Minimal buffer-geometry merge (position + normal), avoids extra deps. */
function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
  let vertexCount = 0;
  for (const g of nonIndexed) vertexCount += g.getAttribute('position').count;

  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  let offset = 0;
  for (const g of nonIndexed) {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const n = (g.getAttribute('normal') as THREE.BufferAttribute | null) ?? null;
    positions.set(p.array as Float32Array, offset * 3);
    if (n) normals.set(n.array as Float32Array, offset * 3);
    offset += p.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Colour override per category so groups are visually distinguishable. */
const CATEGORY_COLORS: Record<PartCategory, readonly number[]> = {
  moteur: HOLO_COLORS.cyan,
  refroidissement: HOLO_COLORS.blue,
  freinage: HOLO_COLORS.magenta,
  suspension: HOLO_COLORS.violet,
  transmission: HOLO_COLORS.blue,
  echappement: HOLO_COLORS.magenta,
  electronique: HOLO_COLORS.cyan,
  carrosserie: HOLO_COLORS.blue,
};

function categoryColor(category: PartCategory): THREE.Color {
  return new THREE.Color().fromArray(CATEGORY_COLORS[category] as unknown as number[]);
}

interface PartNodeProps {
  part: ExplodedPart;
  controller: ExplodedViewController;
  config: VehicleSceneConfig;
}

function PartNode({ part, controller, config }: PartNodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const geometry = useMemo(() => geometryForCategory(part.category), [part.category]);
  const focusedAnchorId = useExperienceStore((s) => s.focusedAnchorId);
  const focusAnchor = useExperienceStore((s) => s.focusAnchor);
  const vehicle = useVehicleStore((s) => s.vehicle);
  const addToCart = useVehicleStore((s) => s.addToCart);
  const cart = useVehicleStore((s) => s.cart);
  const islandSet = useIslandStore((s) => s.set);

  // Register / unregister this node with the controller.
  useEffect(() => {
    const g = groupRef.current;
    if (!g) return;
    g.position.set(part.assembled[0], part.assembled[1], part.assembled[2]);
    g.scale.set(part.scale[0], part.scale[1], part.scale[2]);
    controller.register(part.id, g);
    return () => controller.unregister(part.id);
  }, [controller, part]);

  const matchedPart = vehicle?.compatibleParts.find((p) => p.anchorId === part.anchorId);
  const isFocused = focusedAnchorId === part.anchorId;

  const uniforms = useMemo(
    () => ({
      uColorA: categoryColor(part.category),
      uColorRim: categoryColor(part.category),
      uEmissiveBoost: part.category === 'carrosserie' ? 1.4 : 2.0,
      uOpacity: part.category === 'carrosserie' ? 0.06 : 0.14,
    }),
    [part.category],
  );

  return (
    <group ref={groupRef}>
      <group
        scale={config.modelScale}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          const next = isFocused ? null : part.anchorId;
          focusAnchor(next);
          if (next && matchedPart) {
            islandSet('partFocused', {
              label: matchedPart.name,
              detail: `OEM ${matchedPart.oemReferences[0] ?? '—'}`,
            });
          }
        }}
      >
        <HologramMesh geometry={geometry} uniforms={uniforms} timeScale={isFocused ? 1.6 : 1} />
      </group>

      {/* Floating LiquidCard anchored to the part, shown when focused. */}
      {isFocused && matchedPart && (
        <Html
          position={[0, 0.9, 0]}
          center
          distanceFactor={7}
          occlude={false}
          className="pointer-events-auto"
          zIndexRange={[50, 0]}
        >
          <PartLiquidCard
            part={matchedPart}
            compact
            inCart={Boolean(cart[matchedPart.id])}
            onAdd={(p) => addToCart(p.id)}
          />
        </Html>
      )}
    </group>
  );
}

export function HolographicVehicle() {
  const selectedModel = useExperienceStore((s) => s.selectedModel);
  const exploded = useExperienceStore((s) => s.exploded);
  const focusedAnchorId = useExperienceStore((s) => s.focusedAnchorId);
  const config = VEHICLE_SCENES[selectedModel];

  const controller = useMemo(() => new ExplodedViewController(config.parts), [config]);

  useEffect(() => {
    controller.setParts(config.parts);
  }, [controller, config.parts]);

  useEffect(() => {
    controller.setTarget(exploded ? 1 : 0);
  }, [controller, exploded]);

  useEffect(() => {
    controller.setFocus(focusedAnchorId);
  }, [controller, focusedAnchorId]);

  useFrame((state, delta) => {
    controller.update(Math.min(delta, 0.05), state.clock.elapsedTime);
  });

  return (
    <group>
      {config.parts.map((part) => (
        <PartNode key={`${selectedModel}-${part.id}`} part={part} controller={controller} config={config} />
      ))}
      {/* Holographic ground projector ring. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, 0]}>
        <ringGeometry args={[2.6, 3.2, 64]} />
        <meshBasicMaterial color={new THREE.Color().fromArray(HOLO_COLORS.cyan as unknown as number[])} transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
