# Attribution

## Data sources

- 中央氣象署開放資料平臺 (CWA Open Data)
  - Observation datasets: `O-A0003-001`, `O-A0001-001`
  - Sun dataset: `A-B0062-001`
  - County forecasts: `F-D0047-*`
  - Weekly forecast: `F-D0047-091`
- 環境部空氣品質指標 (MOENV AQI), dataset `aqx_p_432`

CWA and MOENV data are used under their respective open data terms. Authorization
keys are stored only as Worker secrets or in the VPS environment file.

## Temperature palette

The temperature color scale follows the CWA real-time temperature distribution
map legend (2026-08-20). The Worker publishes the scale in the temperature
metadata so clients do not need to duplicate it.

## Code provenance

Parts of the Worker code were imported from the legacy weather app repository,
which is licensed under 0BSD. See [`PROVENANCE.md`](PROVENANCE.md) for the source
commit and file mapping.

## Runtime

- Cloudflare Workers, KV, R2, and Wrangler
- Node.js 22 for local scripts and the VPS fetcher
