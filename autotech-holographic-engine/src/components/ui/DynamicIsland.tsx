'use client';

import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useIslandStore } from '@/stores/useIslandStore';
import type { IslandContext, IslandState } from '@/types/island';
import { SPRING } from '@/lib/constants';
import { cx } from '@/lib/utils';

/**
 * DynamicIsland — an adaptive, morphing pill mirroring the iOS Dynamic Island.
 *
 * It reads its state from {@link useIslandStore} and animates its shape and
 * content between the seven supported states with a shared-layout spring, so
 * the pill fluidly grows/shrinks as the context changes.
 */

/** Visual geometry per state (width/height are the collapsed pill targets). */
const GEOMETRY: Record<IslandState, { width: number; height: number }> = {
  idle: { width: 132, height: 36 },
  searching: { width: 220, height: 44 },
  loading: { width: 240, height: 48 },
  vehicleMatched: { width: 300, height: 66 },
  vehicleError: { width: 250, height: 52 },
  partFocused: { width: 288, height: 60 },
  checkout: { width: 264, height: 56 },
};

const ACCENT: Record<IslandState, string> = {
  idle: '#8a93a6',
  searching: '#38e8ff',
  loading: '#2b7bff',
  vehicleMatched: '#2fe08a',
  vehicleError: '#ff4d6d',
  partFocused: '#7a5cff',
  checkout: '#38e8ff',
};

function StatusDot({ color, pulse }: { color: string; pulse?: boolean }) {
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0">
      {pulse && (
        <span
          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
          style={{ backgroundColor: color }}
        />
      )}
      <span
        className="relative inline-flex h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: color }}
      />
    </span>
  );
}

function IslandBody({ state, context }: { state: IslandState; context: IslandContext }) {
  const accent = ACCENT[state];

  switch (state) {
    case 'idle':
      return (
        <div className="flex items-center gap-2 px-4">
          <StatusDot color={accent} />
          <span className="font-mono text-[11px] tracking-wide text-white/80">
            {context.label ?? 'AutoTech'}
          </span>
        </div>
      );

    case 'searching':
      return (
        <div className="flex items-center gap-2.5 px-4">
          <StatusDot color={accent} pulse />
          <span className="text-[13px] font-medium text-white">Recherche</span>
          <span className="font-mono text-[12px] tracking-widest text-holo-cyan">
            {context.detail}
          </span>
        </div>
      );

    case 'loading':
      return (
        <div className="flex w-full items-center gap-3 px-4">
          <motion.span
            className="h-4 w-4 rounded-full border-2 border-white/25"
            style={{ borderTopColor: accent }}
            animate={{ rotate: 360 }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
          />
          <div className="flex flex-1 flex-col">
            <span className="text-[12px] font-medium text-white">{context.label}</span>
            <span className="font-mono text-[10px] tracking-wider text-white/60">
              {context.detail}
            </span>
          </div>
        </div>
      );

    case 'vehicleMatched':
      return (
        <div className="flex w-full items-center gap-3 px-4">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-full"
            style={{ backgroundColor: `${accent}22`, boxShadow: `inset 0 0 0 1px ${accent}55` }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2.5">
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="flex flex-1 flex-col">
            <span className="truncate text-[13px] font-semibold text-white">{context.label}</span>
            <span className="font-mono text-[10px] tracking-wide text-white/60">
              {context.detail}
            </span>
          </div>
          {typeof context.count === 'number' && (
            <span
              className="rounded-full px-2 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              {context.count}
            </span>
          )}
        </div>
      );

    case 'vehicleError':
      return (
        <div className="flex items-center gap-2.5 px-4">
          <div
            className="flex h-6 w-6 items-center justify-center rounded-full"
            style={{ backgroundColor: `${accent}22` }}
          >
            <span style={{ color: accent }} className="text-[14px] font-bold">
              !
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[12px] font-medium text-white">{context.label}</span>
            <span className="text-[10px] text-white/60">{context.detail}</span>
          </div>
        </div>
      );

    case 'partFocused':
      return (
        <div className="flex w-full items-center gap-3 px-4">
          <StatusDot color={accent} pulse />
          <div className="flex flex-1 flex-col">
            <span className="truncate text-[13px] font-semibold text-white">{context.label}</span>
            <span className="font-mono text-[10px] tracking-wide text-holo-violet">
              {context.detail}
            </span>
          </div>
        </div>
      );

    case 'checkout':
      return (
        <div className="flex w-full items-center gap-3 px-4">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2">
            <path d="M6 6h15l-1.5 9h-13z" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="9" cy="20" r="1.5" fill={accent} />
            <circle cx="18" cy="20" r="1.5" fill={accent} />
          </svg>
          <span className="flex-1 text-[13px] font-medium text-white">{context.label}</span>
          {typeof context.count === 'number' && (
            <span
              className="rounded-full px-2 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              {context.count}
            </span>
          )}
        </div>
      );
  }
}

export const DynamicIsland = memo(function DynamicIsland({ className }: { className?: string }) {
  const state = useIslandStore((s) => s.state);
  const context = useIslandStore((s) => s.context);
  const geo = GEOMETRY[state];

  return (
    <motion.div
      layout
      className={cx('relative flex items-center justify-center overflow-hidden', className)}
      style={{
        borderRadius: geo.height / 2,
        background: 'rgba(6,8,14,0.82)',
        backdropFilter: 'blur(18px) saturate(160%)',
        WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        boxShadow:
          '0 12px 40px -8px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.14), inset 0 0 0 1px rgba(255,255,255,0.06)',
      }}
      animate={{ width: geo.width, height: geo.height }}
      transition={SPRING.island}
    >
      {/* Loading progress underlay */}
      {state === 'loading' && typeof context.progress === 'number' && (
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: 'linear-gradient(90deg, rgba(43,123,255,0.35), rgba(56,232,255,0.15))' }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.round((context.progress ?? 0) * 100)}%` }}
          transition={{ ease: 'easeOut', duration: 0.6 }}
        />
      )}

      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={state}
          className="relative z-10 flex w-full items-center justify-center"
          initial={{ opacity: 0, y: 8, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
          transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
        >
          <IslandBody state={state} context={context} />
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
});
