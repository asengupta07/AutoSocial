# Generated Post Examples

Sample outputs from the AutoSocial content pipeline across assets, templates, languages, and platforms.

**Requirements:** Minimum 5 posts, 2 assets, 2 languages, 2 platforms (per sprint deliverable).

## Exporting from DB

Examples are fetched from the database. To refresh:

```bash
cd client && npm run export-examples
```

If the DB lacks variety, the script will list which combinations to generate (e.g. prensa-football + es, or instagram platform).

## Structure

- `netflu-*.json` — Netflu (Fluminense FC, PT-BR)
- `the-playoffs-*.json` — The Playoffs (NBA, multi-language)
- `prensa-football-*.json` — Prensa Football (Chilean football, Spanish)

Templates: `post-match`, `match-preview`, `trending-reaction`, `top-scorers`.  
Platforms: Twitter/X (280 chars), Instagram (up to 2200).
