# Brancher le 21st MCP

Le serveur 21st (ex-« Magic MCP ») est un serveur MCP **HTTP** hébergé par 21st.dev. Il donne accès
au catalogue de composants React/Tailwind, aux logos de marques et, si le compte y a droit, à la
génération d'UI.

## Configuration du dépôt

`.mcp.json` à la racine déclare le serveur pour tous les collaborateurs :

```json
{
  "mcpServers": {
    "21st": {
      "type": "http",
      "url": "https://21st.dev/api/mcp",
      "headers": { "x-api-key": "${API_KEY_21ST}" }
    }
  }
}
```

La clé n'est **jamais** commitée : elle est lue dans l'environnement.

## Clé API

1. Créer une clé gratuite sur <https://21st.dev/mcp>.
2. L'exporter avant de lancer Claude Code :
   ```bash
   export API_KEY_21ST="21st_..."       # alias reconnu : TWENTY_FIRST_API_KEY
   ```
   (shell profile, `direnv`, ou gestionnaire de secrets — pas de fichier versionné.)
3. Les anciennes clés « Magic » ont été invalidées côté 21st : une clé d'avant la migration ne
   fonctionne plus, il faut en régénérer une.

## Alternatives d'installation

```bash
# CLI officielle (écrit la config du client choisi)
npx @21st-dev/cli@latest init --client claude

# ou en plugin Claude Code
claude plugin marketplace add 21st-dev/magic-mcp
/plugin install 21st
```

## Outils exposés (noms actuels)

| Outil | Usage |
| --- | --- |
| `search` | recherche dans le catalogue : composants, thèmes, templates |
| `get_inspiration` | références visuelles (ex-`21st_magic_component_inspiration`) |
| `generate` | génération d'un composant (ex-`21st_magic_component_builder`) |
| `iterate_generation` | itération sur une génération précédente |
| `search_logo` | logos de marques (SVG/JSX) |
| `get_usage` | quota et droits du compte (`aiGenerationEnabled`) |

`generate` et `iterate_generation` n'apparaissent que si la génération IA est activée sur le compte ;
sinon, seule la recherche catalogue est disponible.

Les déclencheurs historiques `/ui` et `/21` ne sont plus d'actualité : on formule la demande en
langage naturel et l'agent choisit l'outil.

## Diagnostic

| Symptôme | Cause probable |
| --- | --- |
| Aucun outil `21st` listé | `API_KEY_21ST` absente au démarrage, ou serveur non approuvé dans ce projet |
| 401 / 403 | clé expirée, révoquée, ou ancienne clé Magic |
| Seuls `search`/`search_logo` répondent | génération IA non activée sur le compte |
| Blocage réseau | en session distante, l'egress vers `21st.dev` peut être filtré — le signaler plutôt que de contourner |
