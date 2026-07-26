'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Client-side providers for the whole app:
 *  - `MotionConfig` propagates reduced-motion preference to all Framer Motion
 *    components and sets the default iOS-like transition.
 *  - `WebGLContext` exposes whether WebGL2 is available so the shell can fall
 *    back gracefully on unsupported devices.
 */

interface WebGLCapabilities {
  supported: boolean;
  webgl2: boolean;
  /** True once the client-side capability probe has run. */
  ready: boolean;
}

const WebGLContext = createContext<WebGLCapabilities>({
  supported: true,
  webgl2: true,
  ready: false,
});

/** Access the detected WebGL capabilities. */
export function useWebGLCapabilities(): WebGLCapabilities {
  return useContext(WebGLContext);
}

function probeWebGL(): Omit<WebGLCapabilities, 'ready'> {
  if (typeof document === 'undefined') return { supported: true, webgl2: true };
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    if (gl2) return { supported: true, webgl2: true };
    const gl1 = canvas.getContext('webgl') ?? canvas.getContext('experimental-webgl');
    return { supported: Boolean(gl1), webgl2: false };
  } catch {
    return { supported: false, webgl2: false };
  }
}

export function Providers({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [caps, setCaps] = useState<WebGLCapabilities>({
    supported: true,
    webgl2: true,
    ready: false,
  });

  useEffect(() => {
    setCaps({ ...probeWebGL(), ready: true });
  }, []);

  const value = useMemo(() => caps, [caps]);

  return (
    <WebGLContext.Provider value={value}>
      <MotionConfig
        reducedMotion={reducedMotion ? 'always' : 'never'}
        transition={{ ease: [0.32, 0.72, 0, 1], duration: 0.4 }}
      >
        {children}
      </MotionConfig>
    </WebGLContext.Provider>
  );
}
