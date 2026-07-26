'use client';

import { useEffect, useRef } from 'react';
import { SWIPE_BACK_THRESHOLD_PX } from '@/lib/constants';

interface SwipeBackOptions {
  /** Called when a left-edge → right swipe crosses the threshold. */
  onCommit: () => void;
  /** Live progress 0..1 while dragging (for interactive transition). */
  onProgress?: (progress: number) => void;
  /** Whether the gesture is currently enabled (e.g. `canGoBack`). */
  enabled: boolean;
  /** Width of the active left edge zone in px. Default 32. */
  edgeWidth?: number;
}

/**
 * iOS-style interactive "swipe from left edge to go back" gesture. Only starts
 * when the pointer begins within `edgeWidth` of the left screen edge, reports
 * live progress, and commits `onCommit` past {@link SWIPE_BACK_THRESHOLD_PX}.
 * Attach the returned ref to the swipeable container.
 */
export function useSwipeBack<T extends HTMLElement>({
  onCommit,
  onProgress,
  enabled,
  edgeWidth = 32,
}: SwipeBackOptions) {
  const ref = useRef<T>(null);
  const startX = useRef<number | null>(null);
  const active = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    const onDown = (e: PointerEvent) => {
      if (e.clientX <= edgeWidth) {
        startX.current = e.clientX;
        active.current = true;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!active.current || startX.current === null) return;
      const dx = Math.max(0, e.clientX - startX.current);
      onProgress?.(Math.min(1, dx / SWIPE_BACK_THRESHOLD_PX));
    };

    const onUp = (e: PointerEvent) => {
      if (!active.current || startX.current === null) return;
      const dx = Math.max(0, e.clientX - startX.current);
      if (dx >= SWIPE_BACK_THRESHOLD_PX) {
        onCommit();
      }
      onProgress?.(0);
      active.current = false;
      startX.current = null;
    };

    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [enabled, edgeWidth, onCommit, onProgress]);

  return ref;
}
