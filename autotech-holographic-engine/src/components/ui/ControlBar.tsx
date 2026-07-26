'use client';

import { motion } from 'framer-motion';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { VEHICLE_MODEL_ORDER, VEHICLE_SCENES } from '@/config/vehicles';
import { cx } from '@/lib/utils';

/**
 * ControlBar — floating glass controls overlaid on the holographic scene:
 * a vehicle model switcher and the exploded-view toggle. Reads and writes the
 * {@link useExperienceStore} so the 3D scene reacts instantly.
 */
export function ControlBar({ className }: { className?: string }) {
  const selectedModel = useExperienceStore((s) => s.selectedModel);
  const setSelectedModel = useExperienceStore((s) => s.setSelectedModel);
  const exploded = useExperienceStore((s) => s.exploded);
  const toggleExploded = useExperienceStore((s) => s.toggleExploded);

  return (
    <div className={cx('flex flex-col items-center gap-2.5', className)}>
      {/* Model switcher */}
      <div
        className="flex items-center gap-1 rounded-full p-1"
        style={{
          background: 'rgba(6,8,14,0.6)',
          backdropFilter: 'blur(18px) saturate(160%)',
          WebkitBackdropFilter: 'blur(18px) saturate(160%)',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)',
        }}
      >
        {VEHICLE_MODEL_ORDER.map((id) => {
          const active = id === selectedModel;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedModel(id)}
              className="relative rounded-full px-3 py-1.5 text-[11px] font-semibold text-white/70"
            >
              {active && (
                <motion.span
                  layoutId="model-pill"
                  className="absolute inset-0 rounded-full bg-holo-cyan/25"
                  style={{ boxShadow: 'inset 0 0 0 1px rgba(56,232,255,0.5)' }}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className={cx('relative z-10', active && 'text-white')}>
                {VEHICLE_SCENES[id].displayName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Exploded toggle */}
      <button
        type="button"
        onClick={toggleExploded}
        className={cx(
          'flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold transition-colors',
          exploded ? 'bg-holo-violet/30 text-white' : 'bg-white/10 text-white/70',
        )}
        style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M18 6l-2.5 2.5M6 18l2.5-2.5M18 18l-2.5-2.5" strokeLinecap="round" />
        </svg>
        {exploded ? 'Vue assemblée' : 'Vue éclatée'}
      </button>
    </div>
  );
}
