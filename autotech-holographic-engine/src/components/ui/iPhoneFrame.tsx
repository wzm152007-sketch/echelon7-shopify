'use client';

import { type ReactNode, forwardRef } from 'react';
import { cx } from '@/lib/utils';

/**
 * iPhoneFrame — the premium "chassis" container.
 *
 * Simulates a mobile/tablet device shell with extra-rounded corners
 * (`rounded-chassis` = 48px), a translucent brushed-aluminium bezel, specular
 * edge highlights and soft drop shadows. The content is clipped to the inner
 * screen area; the notch/Dynamic-Island slot is provided via `islandSlot`.
 */
export interface IPhoneFrameProps {
  children: ReactNode;
  /** Content rendered in the top status/island region (the Dynamic Island). */
  islandSlot?: ReactNode;
  className?: string;
}

/**
 * Exported capitalised (`IPhoneFrame`) so JSX treats it as a component, not a
 * DOM tag. The file keeps the spec-mandated `iPhoneFrame.tsx` name.
 */
export const IPhoneFrame = forwardRef<HTMLDivElement, IPhoneFrameProps>(function IPhoneFrame(
  { children, islandSlot, className },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cx(
        'relative mx-auto flex h-[min(92vh,900px)] w-[min(94vw,430px)] flex-col',
        'rounded-chassis p-[3px]',
        'shadow-chassis',
        className,
      )}
      style={{
        // Brushed-aluminium translucent bezel: layered conic + linear gradients.
        background:
          'linear-gradient(145deg, rgba(220,224,235,0.55), rgba(120,128,150,0.25) 30%, rgba(200,206,220,0.5) 55%, rgba(90,98,120,0.3) 80%, rgba(210,216,230,0.5))',
      }}
    >
      {/* Inner screen surface */}
      <div
        className={cx(
          'relative flex h-full w-full flex-col overflow-hidden rounded-[45px]',
          'bg-holo-void',
        )}
        style={{
          boxShadow:
            'inset 0 0 0 1px rgba(255,255,255,0.14), inset 0 2px 40px rgba(0,0,0,0.6)',
        }}
      >
        {/* Specular sheen sweeping the bezel edge */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[45px]"
          style={{
            background:
              'linear-gradient(120deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 22%, rgba(255,255,255,0) 78%, rgba(255,255,255,0.08) 100%)',
          }}
        />

        {/* Dynamic Island region */}
        <div className="pointer-events-none absolute left-0 right-0 top-0 z-40 flex justify-center pt-3">
          <div className="pointer-events-auto">{islandSlot}</div>
        </div>

        {/* Screen content */}
        <div className="relative z-10 flex h-full w-full flex-col">{children}</div>

        {/* Home indicator */}
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-2 left-1/2 z-40 h-[5px] w-[38%] -translate-x-1/2 rounded-full bg-white/45"
        />
      </div>
    </div>
  );
});
