# Adapter un composant 21st.dev aux conventions du dépôt

Table de correspondance à appliquer ligne par ligne sur le code récupéré depuis le catalogue.

## Imports à réécrire

| Code 21st / shadcn | Remplacement ici |
| --- | --- |
| `import { cn } from "@/lib/utils"` | `import { cx } from '@/lib/utils'` (puis `cn(` → `cx(`) |
| `clsx(...)` / `twMerge(...)` | `cx(...)` — attention : `cx` **ne fusionne pas** les classes Tailwind en conflit, supprimer les doublons à la main |
| `cva(...)` (class-variance-authority) | objet `const VARIANTS = { primary: '…', ghost: '…' } as const` + `cx(base, VARIANTS[variant])` |
| `lucide-react` | SVG inline (`<svg viewBox="0 0 24 24" aria-hidden>`), ou glyphe existant du dépôt |
| `@radix-ui/react-*` | primitives natives : `<dialog>`, `<details>`, `role="tablist"`, ou un état Zustand + `framer-motion` |
| `next/image` avec domaine externe | asset local, ou géométrie/CSS ; aucun domaine n'est autorisé dans `next.config.mjs` |
| `motion/react` | `framer-motion` (v12 installée) |
| `react-icons`, `sonner`, `vaul`, `embla-carousel` | à réimplémenter, ou demander l'accord avant d'ajouter la dépendance |

## Couleurs et effets → tokens Tailwind

| Valeur brute fréquente | Token |
| --- | --- |
| `#38e8ff` | `holo-cyan` |
| `#2b7bff` | `holo-blue` |
| `#7a5cff` | `holo-violet` |
| `#ff3ea5` | `holo-magenta` |
| `#05060c` | `holo-void` |
| `#0b0e18` | `holo-panel` |
| `rgba(255,255,255,.08)` | `glass-base` |
| `rgba(255,255,255,.16)` | `glass-strong` |
| `rgba(255,255,255,.24)` | `glass-border` |
| `rounded-2xl` sur une carte | `rounded-card` (22px) |
| `rounded-3xl` sur le Dynamic Island | `rounded-island` (28px) |
| ombre portée de carte | `shadow-card` (ou `shadow-island`, `shadow-chassis`) |
| `backdrop-blur-xl` | `backdrop-blur-glass` (28px) ou `backdrop-blur-island` (18px) |
| `ease-out` / `ease-in-out` de transition iOS | `ease-ios` |
| ressort d'apparition | `ease-spring` |
| plaque d'immatriculation | `siv-plate`, `siv-band`, `siv-text` |

Animations déjà définies : `animate-glass-float`, `animate-sheen`, `animate-scan`.

Un token réellement absent s'ajoute **aux deux endroits** : `tailwind.config.ts` (`theme.extend`) et
`src/lib/constants.ts`, sinon la couche WebGL/JS et la couche CSS divergent.

## Squelette attendu

```tsx
'use client';

/* Source: 21st.dev — <auteur> — <url>
   Adapté : tokens Liquid Glass, cn→cx, Radix retiré, copie FR, reduced-motion. */

import { motion } from 'framer-motion';
import { cx, formatEuro } from '@/lib/utils';
import { useReducedMotion } from '@/hooks/useReducedMotion';

type PartCardProps = {
  label: string;
  priceCents: number;
  className?: string;
  onSelect?: () => void;
};

export function PartCard({ label, priceCents, className, onSelect }: PartCardProps) {
  const reduced = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.32, ease: [0.32, 0.72, 0, 1] }}
      className={cx(
        'rounded-card border border-glass-border bg-glass-base shadow-card backdrop-blur-glass',
        'px-4 py-3 text-left transition-transform duration-200 ease-ios active:scale-[0.98]',
        className,
      )}
    >
      <span className="font-sans text-sm text-white">{label}</span>
      <span className="font-mono text-xs text-holo-cyan">{formatEuro(priceCents)}</span>
    </motion.button>
  );
}
```

## Pièges TypeScript

- `noUncheckedIndexedAccess` : `items[0]` est `T | undefined`. Utiliser une garde, pas `!`.
- Props d'un élément DOM : étendre `React.ComponentPropsWithoutRef<'button'>` plutôt que `any`.
- React 19 : `ref` est une prop normale, `forwardRef` des snippets 21st peut être retiré.
- Pas d'export default pour les composants d'UI — le dépôt utilise des exports nommés.

## Accessibilité

- Bouton icône seul → `aria-label` en français.
- SVG décoratif → `aria-hidden="true"`.
- Overlay/sheet → piège de focus + fermeture `Escape` (voir `NavigationStack.tsx` et `useSwipeBack.ts`).
- Cibles tactiles ≥ 44 px : l'app est cadrée dans un châssis iPhone (`min(94vw, 430px)`).

## Vérification finale

```bash
cd autotech-holographic-engine
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # next lint
npm run format      # prettier + plugin tailwind (ordre des classes)
npm run build       # si src/app/ ou une scène 3D est touchée
```
