import * as THREE from 'three';
import { shaderMaterial } from '@react-three/drei';
import { extend, type ThreeElement } from '@react-three/fiber';

/**
 * DisintegrationShader
 * --------------------
 * Screen-space-progressing dissolve driven by a `uProgress` uniform (0 → 1).
 * A 3D noise field selects which fragments burn away first; near the dissolve
 * front an emissive "ember" edge glows, feeding the bloom pass. Used on the
 * laptop mesh during the cinematic transition into the hologram scene.
 *
 * Fragments above the moving noise threshold are `discard`-ed; the thin band
 * just below the threshold is tinted with the ember colour.
 */

const vertexShader = /* glsl */ `
  uniform float uProgress;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    vLocalPos = position;
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);

    // Fragments push slightly outward along their normal as they burn.
    vec3 pos = position + normal * uProgress * 0.04;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uProgress;
  uniform float uNoiseScale;
  uniform float uEdgeWidth;
  uniform vec3  uEmberInner;
  uniform vec3  uEmberOuter;
  uniform vec3  uBaseColor;
  uniform float uOpacity;

  varying vec3 vLocalPos;
  varying vec2 vUv;
  varying vec3 vNormal;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }

  void main() {
    float n = noise(vLocalPos * uNoiseScale);

    // Threshold sweeps from 0→1; add a bias so nothing burns at progress 0.
    float threshold = uProgress * 1.15;

    // Fully burned away.
    if (n < threshold - uEdgeWidth) discard;

    vec3 color = uBaseColor;

    // Ember band near the dissolve front.
    if (n < threshold) {
      float t = smoothstep(threshold - uEdgeWidth, threshold, n);
      vec3 ember = mix(uEmberInner, uEmberOuter, t);
      color = ember * 3.0; // HDR for bloom
      gl_FragColor = vec4(color, 1.0);
      return;
    }

    // Intact body with a soft rim.
    float rim = pow(1.0 - abs(vNormal.z), 2.0);
    color += rim * 0.4;
    gl_FragColor = vec4(color, uOpacity);
    #include <colorspace_fragment>
  }
`;

export interface DisintegrationUniforms {
  uProgress: number;
  uNoiseScale: number;
  uEdgeWidth: number;
  uEmberInner: THREE.Color;
  uEmberOuter: THREE.Color;
  uBaseColor: THREE.Color;
  uOpacity: number;
}

export const DISINTEGRATION_DEFAULTS: DisintegrationUniforms = {
  uProgress: 0,
  uNoiseScale: 4.5,
  uEdgeWidth: 0.08,
  uEmberInner: new THREE.Color('#9ff6ff'),
  uEmberOuter: new THREE.Color('#2b7bff'),
  uBaseColor: new THREE.Color('#0b0e18'),
  uOpacity: 1,
};

export const DisintegrationMaterialImpl = shaderMaterial(
  { ...DISINTEGRATION_DEFAULTS },
  vertexShader,
  fragmentShader,
);

DisintegrationMaterialImpl.prototype.transparent = true;
DisintegrationMaterialImpl.prototype.side = THREE.DoubleSide;

extend({ DisintegrationMaterialImpl });

declare module '@react-three/fiber' {
  interface ThreeElements {
    disintegrationMaterialImpl: ThreeElement<typeof DisintegrationMaterialImpl> &
      Partial<DisintegrationUniforms>;
  }
}
