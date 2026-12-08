# Three-repository architecture

```text
weather0215-tw/weather-app    Expo app, design system, screens
weather0215-tw/weather-map    MapLibre package, map data, tile pipeline, tile worker
weather0215-tw/weather-api    Cloudflare Workers, KV/R2, VPS ingestion
```

## Responsibilities

### weather-app

- Expo Router screens and the SRDS design system
- Client-side data fetching and state
- Consumes `@weather0215-tw/taiwan-map` from GitHub Packages
- Talks to the weather API over HTTPS

### weather-map

- `packages/taiwan-map`: presentational MapLibre React Native package
- `tiles/`: Natural Earth + 內政部 boundaries + DTM pipeline
- `worker/`: R2 tile worker
- No weather business logic and no API calls inside the map package

### weather-api

- Public API routes
- KV bundle generation
- Temperature IDW and R2 artifacts
- Cron/manual ingestion
- VPS ingestion contract and scripts

## Data flow

```text
weather-app ── HTTPS ──> weather-api ──> KV / R2
     │
     └── npm package ──> weather-map
                            └── tile URL ──> weather-map-tiles-worker ──> R2
```

The map package receives stations, layers, and theme through props. The API
repo owns weather data. The app composes the two.
