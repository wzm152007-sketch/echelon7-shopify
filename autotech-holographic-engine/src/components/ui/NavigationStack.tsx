'use client';

import { type ReactNode, useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigationStore } from '@/stores/useNavigationStore';
import { useSwipeBack } from '@/hooks/useSwipeBack';
import type { NavRoute } from '@/types/navigation';
import { EASING } from '@/lib/constants';
import { cx } from '@/lib/utils';

/**
 * NavigationStack — an iOS-native navigation stack renderer.
 *
 * It renders only the topmost route (with the previous one peeking beneath for
 * the parallax pop effect), animates push/pop with the correct directional
 * slide, and supports the interactive left-edge swipe-back gesture. The caller
 * supplies a `renderRoute` function mapping a {@link NavRoute} to content.
 */
export interface NavigationStackProps {
  renderRoute: (route: NavRoute) => ReactNode;
  className?: string;
}

export function NavigationStack({ renderRoute, className }: NavigationStackProps) {
  const stack = useNavigationStore((s) => s.stack);
  const direction = useNavigationStore((s) => s.direction);
  const pop = useNavigationStore((s) => s.pop);
  const canGoBack = useNavigationStore((s) => s.canGoBack());

  const [swipeProgress, setSwipeProgress] = useState(0);

  const swipeRef = useSwipeBack<HTMLDivElement>({
    onCommit: pop,
    onProgress: setSwipeProgress,
    enabled: canGoBack,
  });

  const top = stack[stack.length - 1]!;
  const beneath = stack.length > 1 ? stack[stack.length - 2] : undefined;

  const goBack = useCallback(() => pop(), [pop]);

  // Slide offsets depend on transition direction.
  const enterX = direction === 'pop' ? '-35%' : '100%';
  const exitX = direction === 'pop' ? '100%' : '-35%';

  return (
    <div ref={swipeRef} className={cx('relative h-full w-full overflow-hidden', className)}>
      {/* Underlying (previous) screen — parallax during swipe/pop. */}
      {beneath && (
        <motion.div
          className="absolute inset-0"
          initial={false}
          animate={{ x: `${-35 + swipeProgress * 35}%`, opacity: 0.4 + swipeProgress * 0.6 }}
          transition={{ ease: EASING.ios, duration: 0.35 }}
        >
          <div className="pointer-events-none h-full w-full">{renderRoute(beneath)}</div>
        </motion.div>
      )}

      <AnimatePresence mode="popLayout" custom={direction} initial={false}>
        <motion.div
          key={top.key}
          className="absolute inset-0 flex flex-col"
          style={{
            background: 'rgba(6,8,14,0.72)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
          initial={{ x: enterX }}
          animate={{ x: `${swipeProgress * 100}%` }}
          exit={{ x: exitX }}
          transition={{ ease: EASING.ios, duration: 0.4 }}
        >
          {/* Navigation bar */}
          <div className="relative flex h-12 shrink-0 items-center justify-center border-b border-white/10 px-4 pt-1">
            {canGoBack && (
              <button
                type="button"
                onClick={goBack}
                className="absolute left-3 flex items-center gap-1 text-[14px] font-medium text-holo-cyan"
                aria-label="Retour"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Retour
              </button>
            )}
            <span className="text-[15px] font-semibold text-white">{top.title}</span>
          </div>

          {/* Route content */}
          <div className="relative flex-1 overflow-y-auto">{renderRoute(top)}</div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
