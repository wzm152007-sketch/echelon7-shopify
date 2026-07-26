'use client';

import { type FormEvent, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePlateSearch } from '@/hooks/usePlateSearch';
import { LiquidCard } from './LiquidCard';
import { cx } from '@/lib/utils';
import { SPRING } from '@/lib/constants';

/**
 * PlateSearchModule — French licence-plate identification UI.
 *
 * Renders a realistic SIV plate (blue EU bands), a controlled, auto-formatting
 * input (`AA-123-AA`), inline validation feedback and a submit action wired to
 * the {@link usePlateSearch} orchestration hook (which drives the Dynamic Island
 * and the 3D model selection).
 */
export interface PlateSearchModuleProps {
  onMatched?: () => void;
  className?: string;
}

export function PlateSearchModule({ onMatched, className }: PlateSearchModuleProps) {
  const { plateInput, onChange, submit, isValid, status, error, vehicle } = usePlateSearch();

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      await submit();
      const state = status;
      if (state !== 'error') onMatched?.();
    },
    [submit, status, onMatched],
  );

  return (
    <div className={cx('flex flex-col items-center gap-5', className)}>
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-holo-cyan">
          Identification SIV · TecDoc
        </span>
        <h2 className="text-[22px] font-bold text-white">Recherche par immatriculation</h2>
        <p className="max-w-xs text-[12px] text-white/55">
          Saisissez votre plaque française pour identifier votre véhicule et ses pièces compatibles.
        </p>
      </div>

      {/* The visual French plate */}
      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <div
          className={cx(
            'relative flex h-16 items-stretch overflow-hidden rounded-xl transition-shadow',
            isValid ? 'shadow-[0_0_0_2px_rgba(47,224,138,0.6)]' : 'shadow-[0_0_0_1px_rgba(255,255,255,0.2)]',
          )}
          style={{ background: '#f4f6fb' }}
        >
          {/* Left EU band */}
          <PlateBand />
          {/* Input */}
          <input
            value={plateInput}
            onChange={(e) => onChange(e.target.value)}
            inputMode="text"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="AA-123-AA"
            aria-label="Plaque d'immatriculation"
            maxLength={9}
            className="flex-1 bg-transparent text-center font-mono text-[26px] font-bold uppercase tracking-[0.18em] text-siv-text outline-none placeholder:text-siv-text/30"
          />
          {/* Right band */}
          <PlateBand />
        </div>

        <button
          type="submit"
          disabled={!isValid || status === 'loading'}
          className={cx(
            'mt-4 flex h-12 w-full items-center justify-center rounded-full text-[15px] font-semibold transition-all active:scale-[0.98]',
            isValid && status !== 'loading'
              ? 'bg-holo-cyan text-holo-void'
              : 'cursor-not-allowed bg-white/10 text-white/40',
          )}
        >
          {status === 'loading' ? (
            <motion.span
              className="h-5 w-5 rounded-full border-2 border-holo-void/30 border-t-holo-void"
              animate={{ rotate: 360 }}
              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
            />
          ) : (
            'Identifier le véhicule'
          )}
        </button>
      </form>

      {/* Feedback area */}
      <AnimatePresence mode="wait">
        {status === 'error' && error && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SPRING.card}
            className="w-full max-w-sm"
          >
            <LiquidCard elevation="raised" className="border-red-400/30">
              <div className="flex items-center gap-3 p-3.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500/20 text-red-300">
                  !
                </span>
                <span className="text-[13px] text-white/80">{error}</span>
              </div>
            </LiquidCard>
          </motion.div>
        )}

        {status === 'success' && vehicle && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SPRING.card}
            className="w-full max-w-sm"
          >
            <LiquidCard elevation="floating">
              <div className="flex flex-col gap-1 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[16px] font-bold text-white">
                    {vehicle.make} {vehicle.model}
                  </span>
                  <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                    IA {Math.round(vehicle.aiScore * 100)}%
                  </span>
                </div>
                <span className="font-mono text-[11px] text-white/55">
                  {vehicle.engine} · {vehicle.powerHp} ch · {vehicle.year}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-white/40">
                  VIN {vehicle.vin}
                </span>
                <span className="mt-1 text-[12px] text-holo-cyan">
                  {vehicle.compatibleParts.length} pièces compatibles identifiées
                </span>
              </div>
            </LiquidCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** EU-style blue band used on both sides of the plate. */
function PlateBand() {
  return (
    <div
      className="flex w-9 shrink-0 flex-col items-center justify-center gap-1"
      style={{ background: '#0033a0' }}
    >
      <div className="flex flex-wrap items-center justify-center gap-[2px]" aria-hidden>
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className="text-[6px] leading-none text-amber-300">
            ★
          </span>
        ))}
      </div>
      <span className="text-[11px] font-bold text-white">F</span>
    </div>
  );
}
