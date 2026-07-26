# AutoTech Holographic Engine

Plateforme e-commerce automobile **WebGL nouvelle génération** : interface **Liquid Glass**,
navigation native iOS, **moteur 3D holographique** (shaders GLSL), recherche par **immatriculation
française (SIV / TecDoc)** et **vue technique éclatée**.

Stack : **React 19 · Next.js 15 (App Router) · TypeScript strict · Three.js · React Three Fiber 9 ·
drei 10 · @react-three/postprocessing · GLSL · Framer Motion 12 · GSAP 3 · Zustand 5 · TailwindCSS 3**.

> État de build : `tsc --noEmit` ✅ · `next lint` ✅ · `next build` ✅ (First Load JS ≈ 158 kB).

---

## Démarrage

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build production
npm run typecheck  # tsc --noEmit (strict)
npm run lint       # eslint (next/core-web-vitals + next/typescript)
```

Node ≥ 18.18. Aucun asset externe n'est requis : les véhicules sont générés par des géométries
procédurales et le simulateur SIV/TecDoc fonctionne hors-ligne. Pour brancher de vrais modèles GLB,
renseignez `modelUrl` dans `src/config/vehicles.ts` ; pour une vraie API, remplacez l'implémentation
de `src/services/vehicleService.ts` (le contrat de retour reste identique).

---

## Parcours utilisateur

1. **Scène d'intro** — un MacBook Pro Space Black (matériaux PBR, clavier rétroéclairé, trackpad) dont
   l'écran affiche un mini-OS interactif via **Render-to-Texture**. OrbitControls amortis.
2. **Transition cinématique** — au clic sur l'app *Pièces Auto*, une timeline **GSAP** déclenche un
   zoom caméra + une **désintégration par shader** avec émission de particules, puis bascule vers…
3. **Moteur holographique** — le véhicule s'affiche en hologramme (wireframe, Fresnel, scanlines,
   glitch, bruit, pulsation, bloom). **Vue éclatée** interactive : chaque sous-ensemble s'anime
   indépendamment et expose une **LiquidCard** ancrée en 3D avec badge *IA Verified Match*.
4. **Recherche SIV** — saisie `AA-123-AA` validée/formatée en direct, identification simulée
   (make/model/engine/vin/year/compatibleParts/OEM/score IA), panier et checkout.

Le **Dynamic Island** adaptatif morphe entre `idle · searching · loading · vehicleMatched ·
vehicleError · partFocused · checkout`. La **NavigationStack** reproduit les transitions push/pop iOS
avec geste *swipe-back* sur le bord gauche.

---

## Arborescence

```
autotech-holographic-engine/
├── next.config.mjs            # transpilePackages three/*, optimizePackageImports
├── tailwind.config.ts         # tokens Liquid Glass (couleurs, blur, radii, easings)
├── tsconfig.json              # strict + noUncheckedIndexedAccess, alias @/*
├── postcss.config.mjs
├── .eslintrc.json / .prettierrc
└── src/
    ├── app/
    │   ├── layout.tsx          # métadonnées SEO, viewport dark, fonts
    │   ├── page.tsx            # monte ExperienceShell
    │   ├── providers.tsx       # MotionConfig + détection capacités WebGL
    │   └── globals.css         # base Tailwind + utilitaires verre
    ├── components/
    │   ├── ExperienceShell.tsx        # composition top-level (phases, overlays)
    │   ├── scenes/
    │   │   ├── LaptopIntroScene.tsx    # laptop PBR + RTT OS + transition GSAP
    │   │   ├── HolographicCarScene.tsx # Canvas + bloom/N8AO/vignette + adaptatif
    │   │   └── CameraRig.tsx           # OrbitControls amortis + keyframes GSAP
    │   ├── three/
    │   │   ├── HologramMesh.tsx        # mesh + matériau hologramme + uTime
    │   │   └── HolographicVehicle.tsx  # parts procédurales + exploded + cartes 3D
    │   ├── ui/
    │   │   ├── iPhoneFrame.tsx         # châssis rounded-48 alu brossé (export IPhoneFrame)
    │   │   ├── DynamicIsland.tsx       # machine à états morphante (Framer Motion)
    │   │   ├── GlassSphere.tsx         # bulles de verre + parallax pointeur
    │   │   ├── LiquidCard.tsx          # carte verre + PartLiquidCard + VerifiedBadge
    │   │   ├── NavigationStack.tsx     # stack iOS push/pop + swipe-back
    │   │   ├── PlateSearchModule.tsx   # plaque SIV visuelle + validation
    │   │   └── ControlBar.tsx          # switch modèle + toggle vue éclatée
    │   └── screens/Screens.tsx         # routes: home/search/garage/part-detail/checkout
    ├── shaders/
    │   ├── HologramShader.ts           # GLSL hologramme (wireframe barycentrique, Fresnel…)
    │   └── DisintegrationShader.ts     # dissolve à seuil de bruit + ember émissif
    ├── controllers/
    │   └── ExplodedViewController.ts   # interpolation staggered assemblé↔éclaté
    ├── services/
    │   └── vehicleService.ts           # simulation SIV/TecDoc typée + VIN déterministe
    ├── hooks/
    │   ├── usePointerParallax.ts       # parallax pointeur/orientation amorti (rAF)
    │   ├── usePlateSearch.ts           # orchestration recherche ↔ island ↔ scène
    │   ├── useSwipeBack.ts             # geste retour bord gauche interactif
    │   └── useReducedMotion.ts         # préférence accessibilité
    ├── stores/
    │   ├── useExperienceStore.ts       # phase, progression, modèle, éclaté, focus
    │   ├── useVehicleStore.ts          # recherche, véhicule, sélection, panier
    │   ├── useIslandStore.ts           # état + contexte du Dynamic Island
    │   └── useNavigationStore.ts       # pile de navigation
    ├── config/
    │   └── vehicles.ts                 # configs 4 véhicules + sous-ensembles éclatés
    ├── lib/
    │   ├── constants.ts                # tokens partagés JS/WebGL
    │   ├── utils.ts                    # clamp/lerp/damp/cx/formatEuro/seededRandom…
    │   └── plate.ts                    # validation/formatage plaque SIV
    └── types/                          # vehicle · navigation · island · scene (+ barrel)
```

---

## Composants clés (cahier des charges)

| Fichier demandé | Emplacement |
| --- | --- |
| `HologramShader.ts` | `src/shaders/HologramShader.ts` |
| `iPhoneFrame.tsx` | `src/components/ui/iPhoneFrame.tsx` |
| `LaptopIntroScene.tsx` | `src/components/scenes/LaptopIntroScene.tsx` |
| `HolographicCarScene.tsx` | `src/components/scenes/HolographicCarScene.tsx` |
| `PlateSearchModule.tsx` | `src/components/ui/PlateSearchModule.tsx` |
| `vehicleService.ts` | `src/services/vehicleService.ts` |
| `DynamicIsland.tsx` | `src/components/ui/DynamicIsland.tsx` |
| `GlassSphere.tsx` | `src/components/ui/GlassSphere.tsx` |
| `NavigationStack.tsx` | `src/components/ui/NavigationStack.tsx` |
| `ExplodedViewController.ts` | `src/controllers/ExplodedViewController.ts` |
| `CameraRig.tsx` | `src/components/scenes/CameraRig.tsx` |
| `LiquidCard.tsx` | `src/components/ui/LiquidCard.tsx` |

---

## Architecture & performance

- **Découplage** : la logique métier vit dans `services/` + `stores/` ; les composants restent
  déclaratifs. Le contrat SIV (`VehicleLookupResult`) est stable → l'implémentation mock est
  remplaçable par un vrai `fetch` sans changement en amont (DIP / SOLID).
- **Shaders** : `shaderMaterial` (drei) enregistrés via `extend`, augmentation de types R3F pour
  l'usage déclaratif `<hologramMaterialImpl />`. Wireframe barycentrique anti-aliasé (`fwidth`),
  sortie HDR calibrée pour le bloom.
- **60 FPS** : `PerformanceMonitor` + `AdaptiveDpr` ajustent le DPR sous charge ; matériaux
  additifs sans `depthWrite`, scratch-vectors réutilisés dans `ExplodedViewController` (zéro GC),
  canvases R3F code-splittés (`next/dynamic`, `ssr: false`).
- **Accessibilité** : `prefers-reduced-motion` propagé via `MotionConfig` et CSS.
- **TypeScript strict** : `strict` + `noUncheckedIndexedAccess` + `noUnusedLocals/Parameters`.

## Véhicules supportés

BMW Série 3 (G20) · Mercedes Classe C (W206) · Renault Mégane IV · Peugeot 308 III.
Plaques de démonstration : préfixe `AA` → BMW, `BB` → Mercedes, `CC` → Renault, `DD` → Peugeot
(ex. `AA-123-AA`).
