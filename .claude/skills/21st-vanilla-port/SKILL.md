---
name: 21st-vanilla-port
description: Porter un composant React/Tailwind (venu de 21st.dev ou de l'app Next.js) vers le build mono-fichier vanilla autotech-holographic-engine.src.html, et gérer la régénération des fichiers générés autotech-holographic-engine.html / index.html. À utiliser dès qu'on modifie la démo mono-fichier, la page déployée sur Vercel, l'écran d'intro, le Dynamic Island ou la recherche de plaque du fichier HTML unique. Use when editing the standalone single-file HTML build or porting a component into it.
---

# Portage vers le build mono-fichier

## Carte des fichiers

| Fichier | Rôle |
| --- | --- |
| `autotech-holographic-engine.src.html` | **source éditable** : CSS dans `<style>`, importmap three.js via CDN, logique dans un seul `<script type="module">` |
| `autotech-holographic-engine.html` | **généré** : three.js inliné + module bundlé/minifié, aucun accès réseau |
| `index.html` | **copie octet pour octet** du précédent (entrée Vercel, `vercel.json` sert la racine) |
| `echelon7-v2.html` | page autonome distincte — ne pas la synchroniser avec les deux autres |
| `autotech-holographic-engine/` | app Next.js — code séparé, ne partage rien à l'exécution |

Règle : **on édite `.src.html`, jamais les fichiers générés.** Modifier le `.html` minifié à la main
casse la parité entre les deux builds.

## Conversion React → vanilla

Il n'y a ni React, ni JSX, ni Tailwind dans ce build. Un composant se porte en trois morceaux :

1. **Markup** : JSX → HTML statique inséré dans `#screen` (ou `#routes` pour un écran), avec un `id`
   en camelCase cohérent avec l'existant (`plateInput`, `searchBtn`, `partDetail`…).
2. **Style** : classes Tailwind → règles CSS ajoutées au bloc `<style>`, en réutilisant les
   variables et classes déjà présentes plutôt qu'en recréant des valeurs :
   - variables : `--void`, `--panel`, `--cyan`, `--blue`, `--violet`, `--magenta`, `--green`,
     `--glass`, `--glass-strong`, `--border`, `--sans`, `--mono` ;
   - classes : `.card` (+ `.card .top`, `.card .body`), `.btn` (+ `.primary`, `.ghost`, `:disabled`),
     `.sphere`, `.sheen` ;
   - animations existantes : `float`, plus les keyframes déjà déclarées dans le bloc.
3. **Comportement** : hooks/état React → fonctions et variables de module dans le `<script type="module">`
   unique, `addEventListener` explicites. Pas de framework, pas d'import externe hors importmap.

Correspondances utiles : `useState` → variable + fonction de rendu appelée à la main ;
`useEffect` → appel direct ou `addEventListener` ; `framer-motion` → transitions CSS + classes ;
`className={cx(...)}` → `el.classList.toggle(...)`.

## Contraintes du fichier

- **Aucune dépendance réseau dans le build généré** : trois.js y est inliné. Ne pas introduire de
  `<link>`, `<script src>` ou `@import` externe dans `.src.html` autre que l'importmap existante.
- Le `.src.html` importe `three@0.169.0` et ses addons (`OrbitControls`, `EffectComposer`,
  `RenderPass`, `UnrealBloomPass`, `OutputPass`) — conserver la même version des deux côtés.
- Le document est en **français** (`<html lang="fr">`), sans scroll (`overflow:hidden`), cadré dans
  `#chassis` (`min(94vw,430px) × min(92vh,900px)`) : tout nouvel écran doit tenir dans ce gabarit.
- Le `<script type="module">` est enveloppé dans un `try/catch` qui affiche l'erreur dans `#loader` :
  garder ce filet, ne pas sortir de code au-dessus.

## Régénération des fichiers générés

Aucun script de build n'est versionné pour l'instant. Après modification de `.src.html` :

1. Regénérer `autotech-holographic-engine.html` (bundle du module + inline de three.js), puis
   `cp autotech-holographic-engine.html index.html`.
2. Vérifier la parité : `cmp autotech-holographic-engine.html index.html` doit être silencieux.
3. Si la régénération n'est pas possible dans la session, **le dire explicitement** : livrer le
   `.src.html` modifié et signaler que les deux fichiers générés sont en retard, plutôt que de les
   patcher à la main ou de les laisser diverger en silence.

## Vérification

```bash
cmp autotech-holographic-engine.html index.html          # parité des builds
python3 -m http.server 8000                              # puis ouvrir /autotech-holographic-engine.src.html
```

Contrôler dans la console : aucune erreur WebGL, l'intro s'ouvre sur « Pièces Auto », la saisie de
plaque `AA-123-AA` se formate, la vue éclatée s'anime, le Dynamic Island change d'état.
