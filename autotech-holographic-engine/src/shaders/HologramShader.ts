import * as THREE from 'three';
import { shaderMaterial } from '@react-three/drei';
import { extend, type ThreeElement } from '@react-three/fiber';
import { HOLO_COLORS } from '@/lib/constants';

/**
 * HologramShader
 * --------------
 * A production hologram material combining, in a single pass:
 *   - triangle-barycentric wireframe (no geometry duplication needed)
 *   - view-dependent Fresnel rim glow
 *   - animated horizontal scanlines
 *   - time-driven glitch (row displacement + RGB split-ready flicker)
 *   - procedural simplex-style value noise for surface shimmer
 *   - global pulsation (breathing intensity)
 *   - additive transparency with soft depth fade
 *   - HDR emissive output tuned to feed a bloom post-process pass
 *
 * Barycentric coordinates are supplied per-vertex via the `aBary` attribute,
 * injected by {@link injectBarycentricCoordinates}. This keeps the wireframe
 * crisp and resolution-independent using `fwidth`.
 */

const vertexShader = /* glsl */ `
  attribute vec3 aBary;

  uniform float uTime;
  uniform float uGlitchStrength;
  uniform float uNoiseScale;

  varying vec3 vBary;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;
  varying float vElevation;

  // Hash + value noise (cheap, GPU-friendly).
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }

  void main() {
    vBary = aBary;
    vUv = uv;

    vec3 pos = position;

    // Procedural surface shimmer along the normal.
    float n = noise(position * uNoiseScale + vec3(0.0, uTime * 0.6, 0.0));
    vElevation = n;
    pos += normal * (n - 0.5) * 0.015;

    // Horizontal glitch banding: displace whole rows at random intervals.
    float band = step(0.985, fract(sin(floor(position.y * 40.0) + uTime * 8.0) * 43758.5453));
    pos.x += band * uGlitchStrength * (hash(vec3(position.y, uTime, 0.0)) - 0.5) * 0.4;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3  uColorA;
  uniform vec3  uColorB;
  uniform vec3  uColorRim;
  uniform float uFresnelPower;
  uniform float uScanlineDensity;
  uniform float uScanlineSpeed;
  uniform float uPulseSpeed;
  uniform float uOpacity;
  uniform float uWireframeWidth;
  uniform float uGlitchStrength;
  uniform float uEmissiveBoost;

  varying vec3 vBary;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;
  varying float vElevation;

  // Anti-aliased barycentric wireframe factor (1 on edges, 0 inside).
  float wireframe(vec3 bary, float width) {
    vec3 d = fwidth(bary);
    vec3 a = smoothstep(vec3(0.0), d * width, bary);
    return 1.0 - min(min(a.x, a.y), a.z);
  }

  void main() {
    vec3 normal = normalize(vWorldNormal);
    vec3 viewDir = normalize(vViewDir);

    // Fresnel rim.
    float fres = pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), uFresnelPower);

    // Vertical gradient between the two hologram colours + shimmer.
    vec3 baseColor = mix(uColorA, uColorB, clamp(vUv.y + vElevation * 0.4, 0.0, 1.0));

    // Animated scanlines.
    float scan = sin((vUv.y * uScanlineDensity) - uTime * uScanlineSpeed);
    scan = 0.5 + 0.5 * scan;
    float scanMask = mix(0.55, 1.0, scan);

    // Global pulsation (breathing).
    float pulse = 0.75 + 0.25 * sin(uTime * uPulseSpeed);

    // Wireframe overlay.
    float wire = wireframe(vBary, uWireframeWidth);

    // Occasional full-frame glitch flicker.
    float flicker = 1.0 - uGlitchStrength * step(0.7, fract(sin(uTime * 30.0) * 91.0)) * 0.5;

    vec3 color = baseColor * scanMask * pulse;
    color += uColorRim * fres * 1.6;
    color += uColorRim * wire * 1.2;
    color *= flicker;

    // HDR emissive boost so the bloom pass can bleed the brightest zones.
    color *= uEmissiveBoost;

    // Alpha: body faintly visible, edges + rim + wire strongly visible.
    float alpha = uOpacity;
    alpha = max(alpha, fres * 0.9);
    alpha = max(alpha, wire * 0.95);
    alpha *= scanMask;

    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/** Uniform contract for the hologram material (typed for R3F props). */
export interface HologramUniforms {
  uTime: number;
  uColorA: THREE.Color;
  uColorB: THREE.Color;
  uColorRim: THREE.Color;
  uFresnelPower: number;
  uScanlineDensity: number;
  uScanlineSpeed: number;
  uPulseSpeed: number;
  uOpacity: number;
  uWireframeWidth: number;
  uGlitchStrength: number;
  uNoiseScale: number;
  uEmissiveBoost: number;
}

/** Default uniform values — tuned for a cyan/blue premium hologram. */
export const HOLOGRAM_DEFAULTS: HologramUniforms = {
  uTime: 0,
  uColorA: new THREE.Color().fromArray(HOLO_COLORS.blue as unknown as number[]),
  uColorB: new THREE.Color().fromArray(HOLO_COLORS.cyan as unknown as number[]),
  uColorRim: new THREE.Color().fromArray(HOLO_COLORS.cyan as unknown as number[]),
  uFresnelPower: 2.4,
  uScanlineDensity: 320,
  uScanlineSpeed: 6.0,
  uPulseSpeed: 2.2,
  uOpacity: 0.12,
  uWireframeWidth: 1.0,
  uGlitchStrength: 0.35,
  uNoiseScale: 1.6,
  uEmissiveBoost: 1.9,
};

/**
 * drei `shaderMaterial` class. Registered with R3F's catalogue via `extend`
 * below so it can be used declaratively as `<hologramMaterial ... />`.
 */
export const HologramMaterialImpl = shaderMaterial(
  { ...HOLOGRAM_DEFAULTS },
  vertexShader,
  fragmentShader,
);

// Additive-friendly defaults applied once on the prototype instance.
HologramMaterialImpl.prototype.transparent = true;
HologramMaterialImpl.prototype.depthWrite = false;
HologramMaterialImpl.prototype.blending = THREE.AdditiveBlending;
HologramMaterialImpl.prototype.side = THREE.DoubleSide;

extend({ HologramMaterialImpl });

/** Ambient module augmentation so TSX knows about `<hologramMaterialImpl />`. */
declare module '@react-three/fiber' {
  interface ThreeElements {
    hologramMaterialImpl: ThreeElement<typeof HologramMaterialImpl> &
      Partial<HologramUniforms>;
  }
}

/**
 * Injects a per-vertex barycentric coordinate attribute (`aBary`) into a
 * (non-indexed) geometry so the wireframe branch of the shader works. The
 * geometry is de-indexed if necessary. Safe to call multiple times.
 */
export function injectBarycentricCoordinates(
  geometry: THREE.BufferGeometry,
): THREE.BufferGeometry {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry;
  const count = geo.getAttribute('position').count;
  const bary = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 3) {
    bary.set([1, 0, 0], i * 3);
    bary.set([0, 1, 0], (i + 1) * 3);
    bary.set([0, 0, 1], (i + 2) * 3);
  }
  geo.setAttribute('aBary', new THREE.BufferAttribute(bary, 3));
  return geo;
}
