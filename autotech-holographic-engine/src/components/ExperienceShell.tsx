'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { IPhoneFrame } from '@/components/ui/iPhoneFrame';
import { DynamicIsland } from '@/components/ui/DynamicIsland';
import { GlassSphereField } from '@/components/ui/GlassSphere';
import { NavigationStack } from '@/components/ui/NavigationStack';
import { ControlBar } from '@/components/ui/ControlBar';
import { renderRoute } from '@/components/screens/Screens';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { useIslandStore } from '@/stores/useIslandStore';
import { EASING } from '@/lib/constants';

/**
 * The heavy R3F canvases are code-split and client-only (no SSR) so the initial
 * HTML stays light and WebGL only initialises in the browser.
 */
const LaptopIntroScene = dynamic(
  () => import('@/components/scenes/LaptopIntroScene').then((m) => m.LaptopIntroScene),
  { ssr: false },
);
const HolographicCarScene = dynamic(
  () => import('@/components/scenes/HolographicCarScene').then((m) => m.HolographicCarScene),
  { ssr: false },
);

/**
 * ExperienceShell — top-level composition of the platform.
 *
 * Renders the Liquid Glass backdrop, the device chassis with the Dynamic Island,
 * and swaps between the laptop intro and the holographic experience based on the
 * current {@link ExperiencePhase}. The holographic phase overlays a native
 * navigation stack + control bar over the live 3D scene.
 */
export function ExperienceShell() {
  const phase = useExperienceStore((s) => s.phase);
  const islandToIdle = useIslandStore((s) => s.toIdle);
  const islandSet = useIslandStore((s) => s.set);

  // Reset the island to idle when we first mount.
  useEffect(() => {
    islandToIdle();
  }, [islandToIdle]);

  // Greet the user when the hologram scene comes online.
  useEffect(() => {
    if (phase === 'hologram') {
      islandSet('idle', { label: 'Moteur prêt', detail: 'Sélectionnez un modèle' });
    }
  }, [phase, islandSet]);

  const showLaptop = phase === 'laptop' || phase === 'transition';

  return (
    <main className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden p-3 sm:p-6">
      <GlassSphereField count={10} seed={11} />

      <IPhoneFrame islandSlot={<DynamicIsland />}>
        <AnimatePresence mode="wait">
          {showLaptop ? (
            <motion.div
              key="laptop"
              className="relative h-full w-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.15, filter: 'blur(8px)' }}
              transition={{ duration: 0.6, ease: EASING.ios }}
            >
              <LaptopIntroScene className="absolute inset-0" />
              <IntroHint />
            </motion.div>
          ) : (
            <motion.div
              key="hologram"
              className="relative h-full w-full"
              initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 0.8, ease: EASING.ios }}
            >
              {/* Live 3D scene fills the whole screen. */}
              <HolographicCarScene className="absolute inset-0" />

              {/* Floating controls under the island. */}
              <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex justify-center">
                <div className="pointer-events-auto">
                  <ControlBar />
                </div>
              </div>

              {/* Bottom native navigation sheet. */}
              <div className="absolute inset-x-0 bottom-0 z-30 h-[54%]">
                <div
                  className="relative h-full w-full overflow-hidden rounded-t-[32px]"
                  style={{
                    background: 'rgba(6,8,14,0.55)',
                    backdropFilter: 'blur(24px) saturate(170%)',
                    WebkitBackdropFilter: 'blur(24px) saturate(170%)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16), 0 -20px 60px rgba(0,0,0,0.5)',
                  }}
                >
                  {/* Grab handle */}
                  <div className="absolute left-1/2 top-2 z-40 h-1 w-10 -translate-x-1/2 rounded-full bg-white/25" />
                  <div className="h-full pt-3">
                    <NavigationStack renderRoute={renderRoute} />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </IPhoneFrame>
    </main>
  );
}

/** A subtle onboarding hint shown over the laptop before the transition. */
function IntroHint() {
  const phase = useExperienceStore((s) => s.phase);
  if (phase !== 'laptop') return null;
  return (
    <motion.div
      className="pointer-events-none absolute inset-x-0 bottom-8 z-20 flex justify-center"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1, duration: 0.6 }}
    >
      <span className="rounded-full bg-black/40 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.25em] text-white/70 backdrop-blur">
        Ouvrez « Pièces Auto » sur l&apos;écran
      </span>
    </motion.div>
  );
}
