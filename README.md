# weather-api

Weather data API and ingestion layer for the Taiwan Weather app.

This repository contains:

- Cloudflare Workers for the public weather API
- Cron and manual generation of KV bundles and temperature R2 artifacts
- The Phase 2 VPS ingestion scripts and systemd units
- The ingestion contract used by the VPS

## Architecture

```text
Phase 1
Cloudflare Cron
  ├─ cwa-weather-worker        → KV
  └─ weather-temperature-worker → R2

Phase 2
Lazco VPS (systemd timer)
  └─ fetch CWA/MOENV
       └─ POST /internal/ingest/*
            ├─ Worker normalizes → KV
            └─ Worker computes temperature → R2

App → Worker API → KV / R2
```

The Worker never stores raw upstream data. KV holds only the light bundles; R2
holds the temperature PNG and metadata.

## Repository layout

```text
src/
  cwa-weather-worker.mjs
  weather-temperature-worker.mjs
scripts/            local generation scripts
vps/                Phase 2 fetcher, systemd units, install script
docs/               API, ingestion contract, cron notes
test/               Node tests for the build and temperature paths
wrangler.cwa.jsonc
wrangler.temperature.jsonc
```

## Local development

```bash
pnpm install
cp .dev.vars.example .dev.vars
# fill CWA_API_KEY, MOENV_API_KEY, INGEST_TOKEN
pnpm dev:cwa
pnpm dev:temperature
```

Test the Cron handler locally:

```bash
pnpm test:cron:cwa
curl "http://localhost:8787/cdn-cgi/local/scheduled?cron=8,23,38,53+*+*+*+*"
```

Run checks:

```bash
pnpm check
pnpm test
```

Generate artifacts locally without deploying:

```bash
pnpm generate:realtime
pnpm generate:temperature
```

Outputs go to `artifacts/`, which is gitignored.

## Secrets

Cloudflare Worker secrets:

| Worker | Secrets |
|---|---|
| `damp-term-b600` | `CWA_API_KEY`, `MOENV_API_KEY`, `INGEST_TOKEN` |
| `weather-temperature-worker` | `CWA_API_KEY`, `INGEST_TOKEN` |

GitHub Actions secrets:

| Secret | Purpose |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Deploy Workers |
| `CLOUDFLARE_ACCOUNT_ID` | Deploy Workers |

The VPS keeps `CWA_API_KEY`, `MOENV_API_KEY`, and `INGEST_TOKEN` in
`/etc/weather/weather.env` with mode `0600`.

## Deploy

```bash
pnpm deploy:cwa
pnpm deploy:temperature
```

Both commands keep the existing Worker names, so the public URLs and bindings
do not change.

## Phase switch

Phase 1 is Cron. Phase 2 is the VPS.

1. Set `INGEST_MODE=vps` in both Wrangler configs and deploy.
2. Start the VPS timers.
3. Remove Cron triggers with `"crons": []` and deploy again.
4. Keep `POST /internal/run` as the manual emergency fallback.

See [`docs/cron.md`](docs/cron.md) and [`vps/README.md`](vps/README.md).

## Data sources and attribution

- 中央氣象署開放資料平臺 (CWA Open Data)
- 環境部空氣品質指標 (MOENV AQI)
- Temperature palette follows the CWA real-time temperature map legend

CWA and MOENV data are used under their respective open data terms. API keys
must never be committed.

## Provenance

The initial Worker code came from the legacy repository at commit `10884dd`.
See [`PROVENANCE.md`](PROVENANCE.md).
