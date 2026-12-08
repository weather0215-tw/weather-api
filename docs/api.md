# API

Base URL:

- Weather worker: `https://damp-term-b600.weather0215.workers.dev`
- Temperature worker: `https://weather-temperature-worker.weather0215.workers.dev`

## Public endpoints

### `GET /health`

Returns the worker mode, KV availability, last generated time, and last ingest
metadata.

```json
{
  "ok": true,
  "service": "cwa-weather-worker",
  "status": "running",
  "mode": "cron",
  "cache": { "kv": true, "lastGeneratedAt": "2026-12-08T04:00:00.000Z" },
  "lastIngest": {
    "source": "worker-cron",
    "at": "2026-12-08T04:00:02.000Z",
    "fetchedAt": "2026-12-08T04:00:00.000Z",
    "keys": ["current:north"],
    "warnings": []
  }
}
```

### `GET /weather/current?city=臺中市&district=北區`

Returns the current weather payload for a district.

### `GET /weather/weekly?city=臺中市&district=北區`

Returns the weekly forecast for a city. `district` is accepted for interface
compatibility.

### `GET /weather/observation?county=臺中市`

Returns all observation stations, optionally filtered by county.

### `GET /air-quality?latitude=25.03&longitude=121.56`

Returns the nearest AQI station.

## Internal endpoints

All internal endpoints require:

```http
Authorization: Bearer <INGEST_TOKEN>
```

They only accept `POST`.

### `POST /internal/ingest/realtime`

Accepts raw CWA/MOENV sources and rebuilds the KV bundles. See
[`ingest-contract.md`](./ingest-contract.md).

Query:

- `dryRun=1` builds bundles but does not write KV.

Responses:

- `200` — `{ ok, keys, lastIngest }`
- `400` — invalid or empty body
- `401` — bad token
- `409` — `STALE_INGEST`, the body is older than the current `fetchedAt`

### `POST /internal/ingest/temperature`

Accepts usable station data and computes the temperature PNG and metadata in the
temperature worker.

```json
{
  "source": "vps",
  "observedAt": "2026-12-08T12:00:00+08:00",
  "stations": [
    { "latitude": 25.03, "longitude": 121.56, "temperature": 24 }
  ]
}
```

Query:

- `dryRun=1` computes the artifacts but does not write R2.

### `POST /internal/run?job=realtime`

Manually fetches the upstream data and writes KV. This is the emergency fallback
when the VPS is unavailable.

### `POST /internal/run?job=temperature`

Manually fetches CWA stations, computes the temperature artifacts, and writes
R2.
