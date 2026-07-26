'use client';

import { type ReactNode, memo } from 'react';
import { motion } from 'framer-motion';
import { cx, formatEuro } from '@/lib/utils';
import { SPRING } from '@/lib/constants';
import type { VehiclePart } from '@/types/vehicle';

/**
 * LiquidCard — the reusable frosted-glass card of the design system.
 *
 * Two forms are exported:
 *  - {@link LiquidCard}: a generic glass container (used across the UI).
 *  - {@link PartLiquidCard}: a specialised card for a matched vehicle part,
 *    including the "IA Verified Match" badge and price/stock affordances. This
 *    is the card anchored into the 3D scene via drei's `<Html>`.
 */

export interface LiquidCardProps {
  children: ReactNode;
  className?: string;
  /** Elevation intensity → stronger blur + shadow. */
  elevation?: 'flat' | 'raised' | 'floating';
  /** Interactive hover/tap micro-animations. */
  interactive?: boolean;
  onClick?: () => void;
}

const ELEVATION_BLUR: Record<NonNullable<LiquidCardProps['elevation']>, string> = {
  flat: 'blur(14px) saturate(150%)',
  raised: 'blur(22px) saturate(170%)',
  floating: 'blur(28px) saturate(180%)',
};

export const LiquidCard = memo(function LiquidCard({
  children,
  className,
  elevation = 'raised',
  interactive = false,
  onClick,
}: LiquidCardProps) {
  return (
    <motion.div
      className={cx(
        'relative overflow-hidden rounded-card border border-white/20 shadow-card',
        interactive && 'cursor-pointer',
        className,
      )}
      style={{
        background:
          'linear-gradient(150deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05) 55%, rgba(255,255,255,0.1))',
        backdropFilter: ELEVATION_BLUR[elevation],
        WebkitBackdropFilter: ELEVATION_BLUR[elevation],
      }}
      whileHover={interactive ? { scale: 1.02, y: -2 } : undefined}
      whileTap={interactive ? { scale: 0.98 } : undefined}
      transition={SPRING.card}
      onClick={onClick}
    >
      {/* Specular top edge */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)' }}
      />
      {/* Animated sheen */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -inset-y-4 left-0 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/12 to-transparent" />
      </div>
      {children}
    </motion.div>
  );
});

/** The "IA Verified Match" pill, coloured by confidence. */
export function VerifiedBadge({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const strong = score >= 0.92;
  const color = strong ? '#2fe08a' : '#38e8ff';
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide"
      style={{ backgroundColor: `${color}1f`, color, boxShadow: `inset 0 0 0 1px ${color}44` }}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3">
        <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      IA Verified · {pct}%
    </div>
  );
}

export interface PartLiquidCardProps {
  part: VehiclePart;
  /** Whether the part is currently in the cart. */
  inCart?: boolean;
  onAdd?: (part: VehiclePart) => void;
  onFocus?: (part: VehiclePart) => void;
  compact?: boolean;
  className?: string;
}

/** A matched-part card, used both in lists and anchored in the 3D scene. */
export const PartLiquidCard = memo(function PartLiquidCard({
  part,
  inCart = false,
  onAdd,
  onFocus,
  compact = false,
  className,
}: PartLiquidCardProps) {
  return (
    <LiquidCard
      elevation="floating"
      interactive
      onClick={() => onFocus?.(part)}
      className={cx(compact ? 'w-56' : 'w-full', className)}
    >
      <div className="flex flex-col gap-2 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-[13px] font-semibold leading-tight text-white">{part.name}</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-white/50">
              {part.brand} · {part.category}
            </span>
          </div>
          <VerifiedBadge score={part.matchScore} />
        </div>

        <div className="flex flex-wrap gap-1">
          {part.oemReferences.map((ref) => (
            <span
              key={ref}
              className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-holo-cyan"
            >
              OEM {ref}
            </span>
          ))}
        </div>

        <div className="mt-1 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[15px] font-bold text-white">{formatEuro(part.priceCents)}</span>
            <span
              className={cx(
                'text-[10px] font-medium',
                part.inStock ? 'text-emerald-300' : 'text-amber-300',
              )}
            >
              {part.inStock ? 'En stock' : 'Sur commande'}
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAdd?.(part);
            }}
            className={cx(
              'rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-transform active:scale-95',
              inCart ? 'bg-emerald-400/20 text-emerald-200' : 'bg-holo-cyan/20 text-holo-cyan',
            )}
            style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)' }}
          >
            {inCart ? 'Ajouté ✓' : 'Ajouter'}
          </button>
        </div>
      </div>
    </LiquidCard>
  );
});
