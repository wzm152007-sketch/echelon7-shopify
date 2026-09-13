# Outillage Claude Code du dépôt

## Skills (`.claude/skills/`)

| Skill | Quand elle se déclenche |
| --- | --- |
| `21st-ui` | Ajouter ou générer un composant d'interface depuis le catalogue 21st.dev, puis l'adapter aux conventions de l'app Next.js (tokens Liquid Glass, `cx`, TS strict, dépendances autorisées). |
| `21st-vanilla-port` | Porter un composant React vers le build mono-fichier `autotech-holographic-engine.src.html`, et gérer la régénération de `autotech-holographic-engine.html` / `index.html`. |

## Serveur MCP (`.mcp.json`)

Le serveur `21st` (HTTP, `https://21st.dev/api/mcp`) lit sa clé dans la variable d'environnement
`API_KEY_21ST` — aucune clé n'est versionnée. Détails et diagnostic :
`.claude/skills/21st-ui/references/mcp-setup.md`.
