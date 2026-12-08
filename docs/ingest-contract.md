# Ingestion contract

The VPS fetches raw data and posts it to the Worker. The Worker is responsible
for normalization, bundle building, temperature interpolation, and storage.

## Authentication

```http
Authorization: Bearer <INGEST_TOKEN>
```

`INGEST_TOKEN` is a Cloudflare Worker secret and a VPS environment variable. It
is not an API key for CWA or MOENV.

## Realtime ingestion

`POST /internal/ingest/realtime`

```json
{
  "source": "vps",
  "fetchedAt": "2026-12-08T04:00:00.000Z",
  "automatic": {},
  "bureau": {},
  "sun": {},
  "hourly": { "臺北市": {} },
  "weekly": { "臺北市": {} },
  "air": [],
  "warnings": []
}
```

The Worker also accepts the same fields nested under `datasets`.

- `automatic` — raw `O-A0003-001` response
- `bureau` — raw `O-A0001-001` response
- `sun` — raw `A-B0062-001` response
- `hourly` — raw county forecast responses keyed by city
- `weekly` — raw `F-D0047-091` responses keyed by city
- `air` — raw MOENV AQI records
- `warnings` — optional upstream warnings

At least one dataset must be present. The Worker skips missing bundles, so a
failed upstream dataset does not overwrite the previous KV value.

### Freshness

The Worker stores `meta:lastIngest` with `source`, `at`, `fetchedAt`, `keys`, and
`warnings`. If an incoming `fetchedAt` is equal to or older than the stored
value, the Worker returns `409 STALE_INGEST` and does not write.

### Dry run

`POST /internal/ingest/realtime?dryRun=1` builds the bundles and returns the
keys without writing KV.

## Temperature ingestion

`POST /internal/ingest/temperature`

```json
{
  "source": "vps",
  "observedAt": "2026-12-08T12:00:00+08:00",
  "stations": [
    { "latitude": 25.03, "longitude": 121.56, "temperature": 24 }
  ]
}
```

The Worker accepts either the normalized station shape above or raw CWA station
objects with `GeoInfo.Coordinates[0]` and `WeatherElement.AirTemperature`.

The Worker computes the IDW grid, writes:

- `temperature/latest.png`
- `temperature/latest.json`

The metadata includes `grid.bounds` and `palette` so the app does not need to
duplicate the temperature color scale.

### Dry run

`POST /internal/ingest/temperature?dryRun=1` computes the artifacts and returns
the station count and timestamps without writing R2.

## Manual run

```http
POST /internal/run?job=realtime
POST /internal/run?job=temperature
```

These endpoints fetch upstream data from the Worker itself. They are intended
for emergency recovery, not for scheduled operation.
