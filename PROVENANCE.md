# Provenance

This repository starts with code imported from the legacy weather app repository.

- Source repository: `https://github.com/bernie23361/weatehr-app`
- Source commit: `10884dddf4cbbeae0d72e0fe60719887fb43a3e0`
- Import date: 2026-12-08

## Imported files

| New path | Legacy path |
|---|---|
| `src/cwa-weather-worker.mjs` | `cloudflare-worker/cwa-weather-worker.mjs` |
| `src/weather-temperature-worker.mjs` | `cloudflare-worker/weather-temperature-worker.mjs` |
| `scripts/generate-realtime-weather.mjs` | `scripts/generate-realtime-weather.mjs` |
| `scripts/generate-temperature-map.mjs` | `scripts/generate-temperature-map.mjs` |
| `wrangler.cwa.jsonc` | `wrangler.cwa.jsonc` |
| `wrangler.temperature.jsonc` | `wrangler.jsonc` |

The legacy repository did not contain the new ingestion endpoints, systemd
units, VPS scripts, or Phase 1/Phase 2 ingestion split. Those are new in this
repository.
