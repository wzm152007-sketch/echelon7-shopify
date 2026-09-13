---
name: 21st-ui
description: Chercher, générer et intégrer des composants UI React/Tailwind depuis le catalogue 21st.dev (21st MCP, ex-Magic MCP) dans l'app Next.js autotech-holographic-engine. À utiliser dès qu'on demande un nouveau composant d'interface, un bloc marketing, une navbar, un hero, un modal, un carousel, un logo de marque, ou qu'on mentionne 21st, 21st.dev, magic mcp, /ui, /21, shadcn, un composant « tout fait ». Couvre aussi l'adaptation aux conventions du dépôt (tokens Liquid Glass, `cx`, dépendances autorisées, TS strict). Use when adding or generating UI components from the 21st.dev catalogue.
---

# Composants 21st.dev → AutoTech Holographic Engine

Le catalogue 21st.dev fournit des composants **React 19 + Tailwind**, la plupart écrits pour une base
shadcn/ui. Ce dépôt **n'utilise pas shadcn** : tout composant importé doit être réécrit pour le design
system « Liquid Glass » maison. La valeur ajoutée est la structure et le mouvement du composant, pas
son habillage — l'habillage se refait toujours avec les tokens locaux.

## 1. Vérifier l'accès au MCP

Le serveur 21st est déclaré dans `.mcp.json` à la racine et lit la clé dans `API_KEY_21ST`
(alias accepté : `TWENTY_FIRST_API_KEY`).

- Aucun outil `21st` disponible dans la session → lire `references/mcp-setup.md` et **le dire à
  l'utilisateur** au lieu d'inventer du code « façon 21st ».
- Sans clé API, on continue sans le MCP : on écrit le composant à la main en suivant §3, on ne
  fabrique pas d'URL ni de code attribués à 21st.dev.

## 2. Workflow

1. **Chercher avant de générer.** `search` sur le catalogue (composants / thèmes / templates) avec
   des mots-clés anglais (`glass card`, `bottom sheet`, `marquee`), même si la demande est en
   français. `search_logo` pour les logos de marques (constructeurs auto, moyens de paiement).
2. **Comparer 2–3 candidats** et garder celui dont la structure DOM et les interactions sont les plus
   proches du besoin — pas celui dont les couleurs plaisent (les couleurs seront remplacées).
3. **Récupérer le code** (`generate` / récupération catalogue). Certains composants sont payants ou
   soumis à licence : si l'outil renvoie une licence ou un auteur, conserver l'en-tête d'attribution
   (§3, dernière règle).
4. **Adapter** au dépôt : `references/repo-conventions.md` contient la table de correspondance
   complète (imports, tokens, dépendances, a11y). C'est l'étape la plus longue, ne pas la sauter.
5. **Vérifier** dans `autotech-holographic-engine/` :
   ```bash
   npm run typecheck && npm run lint && npm run format
   ```
   `npm run build` en plus si le composant touche `src/app/` ou une scène 3D.
6. **Rendre compte** : nommer le composant source (auteur + URL 21st si fournie par le MCP) et lister
   ce qui a été réécrit.

## 3. Règles d'intégration non négociables

- **Pas de nouvelle dépendance sans accord explicite.** Sont déjà installés : `framer-motion@12`,
  `gsap@3`, `zustand@5`, `three` + `@react-three/{fiber,drei,postprocessing}`. Ne sont **pas**
  installés : `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`, `@radix-ui/*`.
  Un composant qui en dépend se réécrit (voir `references/repo-conventions.md`).
- **`cn` n'existe pas** : utiliser `cx` depuis `@/lib/utils`.
- **Zéro couleur en dur.** `#38e8ff`, `rgba(255,255,255,.08)`… deviennent `text-holo-cyan`,
  `bg-glass-base`, etc. Un token manquant s'ajoute dans `tailwind.config.ts` **et** dans
  `src/lib/constants.ts` (les deux mondes doivent rester synchronisés).
- **`'use client'`** en tête de tout composant avec hooks, handlers, `framer-motion` ou Three.js.
  L'App Router rend en RSC par défaut.
- **TypeScript strict + `noUncheckedIndexedAccess`** : props typées explicitement, pas de `any`, pas
  de `!` sur un accès indexé.
- **Copie en français**, montants via `formatEuro` (`@/lib/utils`), locale `fr-FR`.
- **Mouvement conditionnel** : toute animation respecte `useReducedMotion` (`@/hooks/useReducedMotion`).
- **Attribution** : en tête du fichier, un commentaire `/* Source: 21st.dev — <auteur> — <url> */`
  quand le composant vient du catalogue, suivi d'une ligne disant ce qui a été adapté.

## 4. Où poser les fichiers

| Nature | Emplacement |
| --- | --- |
| Élément d'UI réutilisable (carte, bouton, sheet, island) | `src/components/ui/` |
| Écran / vue complète | `src/components/screens/` |
| Scène ou objet 3D | `src/components/scenes/` ou `src/components/three/` |
| Hook extrait du composant | `src/hooks/` |
| Token de design | `tailwind.config.ts` + `src/lib/constants.ts` |

Le build mono-fichier (`autotech-holographic-engine.src.html`) ne consomme pas de React : pour y
porter un composant, passer à la skill `21st-vanilla-port`.
