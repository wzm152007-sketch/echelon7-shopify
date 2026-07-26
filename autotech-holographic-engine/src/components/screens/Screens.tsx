'use client';

import { motion } from 'framer-motion';
import { useNavigationStore } from '@/stores/useNavigationStore';
import { useVehicleStore, selectCartCount } from '@/stores/useVehicleStore';
import { useIslandStore } from '@/stores/useIslandStore';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { PlateSearchModule } from '@/components/ui/PlateSearchModule';
import { PartLiquidCard, LiquidCard } from '@/components/ui/LiquidCard';
import type { NavRoute } from '@/types/navigation';
import { formatEuro } from '@/lib/utils';

/**
 * Screens — the content rendered for each navigation route. `renderRoute` is
 * passed to {@link NavigationStack}; each screen is a self-contained panel that
 * reads/writes the shared stores.
 */
export function renderRoute(route: NavRoute) {
  switch (route.name) {
    case 'home':
      return <HomeScreen />;
    case 'search':
      return <SearchScreen />;
    case 'garage':
      return <GarageScreen />;
    case 'part-detail':
      return <PartDetailScreen />;
    case 'checkout':
      return <CheckoutScreen />;
    default:
      return null;
  }
}

function HomeScreen() {
  const push = useNavigationStore((s) => s.push);
  const vehicle = useVehicleStore((s) => s.vehicle);

  return (
    <div className="flex h-full flex-col items-center justify-end gap-4 p-5 pb-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, ease: [0.32, 0.72, 0, 1] }}
        className="flex flex-col items-center gap-2 text-center"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.4em] text-holo-cyan">
          Holographic Engine
        </span>
        <h1 className="text-[26px] font-black leading-[1.05] text-white">
          Vos pièces auto
          <br />
          en réalité holographique
        </h1>
        <p className="max-w-xs text-[12px] text-white/55">
          Identifiez votre véhicule par immatriculation et explorez chaque pièce compatible dans une
          vue technique éclatée.
        </p>
      </motion.div>

      <div className="flex w-full max-w-sm flex-col gap-2">
        <button
          type="button"
          onClick={() => push('search')}
          className="flex h-12 w-full items-center justify-center rounded-full bg-holo-cyan text-[15px] font-semibold text-holo-void transition-transform active:scale-[0.98]"
        >
          Rechercher par plaque
        </button>
        {vehicle && (
          <button
            type="button"
            onClick={() => push('garage')}
            className="flex h-11 w-full items-center justify-center rounded-full bg-white/10 text-[14px] font-medium text-white"
          >
            Reprendre : {vehicle.make} {vehicle.model}
          </button>
        )}
      </div>
    </div>
  );
}

function SearchScreen() {
  const push = useNavigationStore((s) => s.push);
  return (
    <div className="flex h-full flex-col justify-center p-5">
      <PlateSearchModule onMatched={() => push('garage')} />
    </div>
  );
}

function GarageScreen() {
  const vehicle = useVehicleStore((s) => s.vehicle);
  const selectPart = useVehicleStore((s) => s.selectPart);
  const addToCart = useVehicleStore((s) => s.addToCart);
  const cart = useVehicleStore((s) => s.cart);
  const push = useNavigationStore((s) => s.push);
  const focusAnchor = useExperienceStore((s) => s.focusAnchor);
  const setExploded = useExperienceStore((s) => s.setExploded);
  const islandSet = useIslandStore((s) => s.set);

  if (!vehicle) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-[13px] text-white/50">
        Aucun véhicule identifié. Lancez une recherche par immatriculation.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <LiquidCard elevation="raised">
        <div className="flex items-center justify-between p-3.5">
          <div className="flex flex-col">
            <span className="text-[15px] font-bold text-white">
              {vehicle.make} {vehicle.model}
            </span>
            <span className="font-mono text-[11px] text-white/55">
              {vehicle.engine} · {vehicle.year}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setExploded(true)}
            className="rounded-full bg-holo-violet/25 px-3 py-1.5 text-[11px] font-semibold text-white"
          >
            Vue éclatée
          </button>
        </div>
      </LiquidCard>

      {vehicle.compatibleParts.map((part) => (
        <PartLiquidCard
          key={part.id}
          part={part}
          inCart={Boolean(cart[part.id])}
          onAdd={(p) => {
            addToCart(p.id);
            islandSet('checkout', {
              label: 'Ajouté au panier',
              detail: p.name,
              count: selectCartCount(useVehicleStore.getState()),
            });
          }}
          onFocus={(p) => {
            selectPart(p);
            focusAnchor(p.anchorId);
            setExploded(true);
            push('part-detail', { title: p.name });
          }}
        />
      ))}
    </div>
  );
}

function PartDetailScreen() {
  const part = useVehicleStore((s) => s.selectedPart);
  const addToCart = useVehicleStore((s) => s.addToCart);
  const cart = useVehicleStore((s) => s.cart);
  const push = useNavigationStore((s) => s.push);

  if (!part) {
    return (
      <div className="flex h-full items-center justify-center text-[13px] text-white/50">
        Aucune pièce sélectionnée.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-holo-cyan">
          {part.brand} · {part.category}
        </span>
        <h2 className="text-[22px] font-bold text-white">{part.name}</h2>
        <span className="text-[24px] font-black text-white">{formatEuro(part.priceCents)}</span>
      </div>

      <LiquidCard elevation="raised">
        <div className="flex flex-col gap-3 p-4">
          <DetailRow label="Références OEM" values={part.oemReferences} accent="#38e8ff" />
          <DetailRow label="Équivalences" values={part.aftermarketRefs} accent="#7a5cff" />
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-white/60">Score de compatibilité IA</span>
            <span className="text-[13px] font-bold text-emerald-300">
              {Math.round(part.matchScore * 100)}%
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-white/60">Disponibilité</span>
            <span className={part.inStock ? 'text-emerald-300' : 'text-amber-300'}>
              {part.inStock ? 'En stock' : 'Sur commande'}
            </span>
          </div>
        </div>
      </LiquidCard>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => addToCart(part.id)}
          className="flex h-12 flex-1 items-center justify-center rounded-full bg-holo-cyan text-[15px] font-semibold text-holo-void active:scale-[0.98]"
        >
          {cart[part.id] ? `Dans le panier (${cart[part.id]})` : 'Ajouter au panier'}
        </button>
        <button
          type="button"
          onClick={() => push('checkout')}
          className="flex h-12 items-center justify-center rounded-full bg-white/10 px-5 text-[14px] font-medium text-white"
        >
          Panier
        </button>
      </div>
    </div>
  );
}

function DetailRow({ label, values, accent }: { label: string; values: readonly string[]; accent: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-wide text-white/40">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {values.length === 0 && <span className="text-[12px] text-white/40">—</span>}
        {values.map((v) => (
          <span
            key={v}
            className="rounded-md px-2 py-0.5 font-mono text-[11px]"
            style={{ background: `${accent}18`, color: accent }}
          >
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

function CheckoutScreen() {
  const vehicle = useVehicleStore((s) => s.vehicle);
  const cart = useVehicleStore((s) => s.cart);
  const addToCart = useVehicleStore((s) => s.addToCart);
  const removeFromCart = useVehicleStore((s) => s.removeFromCart);
  const clearCart = useVehicleStore((s) => s.clearCart);

  type CartLine = { part: NonNullable<typeof vehicle>['compatibleParts'][number]; qty: number };
  const lines: CartLine[] = Object.entries(cart).flatMap(([id, qty]) => {
    const part = vehicle?.compatibleParts.find((p) => p.id === id);
    return part ? [{ part, qty }] : [];
  });

  const totalCents = lines.reduce((sum, l) => sum + l.part.priceCents * l.qty, 0);

  if (lines.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-[13px] text-white/50">
        Votre panier est vide.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto">
        {lines.map(({ part, qty }) => (
          <LiquidCard key={part.id} elevation="flat">
            <div className="flex items-center gap-3 p-3">
              <div className="flex flex-1 flex-col">
                <span className="text-[13px] font-semibold text-white">{part.name}</span>
                <span className="font-mono text-[10px] text-white/50">{formatEuro(part.priceCents)}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => removeFromCart(part.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white"
                >
                  −
                </button>
                <span className="w-5 text-center text-[13px] font-bold text-white">{qty}</span>
                <button
                  type="button"
                  onClick={() => addToCart(part.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white"
                >
                  +
                </button>
              </div>
            </div>
          </LiquidCard>
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-3 border-t border-white/10 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] text-white/60">Total</span>
          <span className="text-[20px] font-black text-white">{formatEuro(totalCents)}</span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={clearCart}
            className="flex h-11 items-center justify-center rounded-full bg-white/10 px-4 text-[13px] font-medium text-white/70"
          >
            Vider
          </button>
          <button
            type="button"
            className="flex h-11 flex-1 items-center justify-center rounded-full bg-holo-cyan text-[15px] font-semibold text-holo-void active:scale-[0.98]"
          >
            Payer {formatEuro(totalCents)}
          </button>
        </div>
      </div>
    </div>
  );
}
