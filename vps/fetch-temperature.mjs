import { fetchObservationStations } from '../src/weather-temperature-worker.mjs';
import { pingHealthcheck, postJson, requireEnv } from './lib/worker.mjs';

const workerBaseUrl = requireEnv('WORKER_BASE_URL').replace(/\/+$/, '');
const ingestToken = requireEnv('INGEST_TOKEN');
const cwaApiKey = requireEnv('CWA_API_KEY');
const healthcheckUrl = process.env.HEALTHCHECK_URL || undefined;

const { stations, observedAt } = await fetchObservationStations(cwaApiKey);

const result = await postJson(
  `${workerBaseUrl}/internal/ingest/temperature`,
  ingestToken,
  { source: 'vps', observedAt, stations },
  { timeoutMs: 120_000 },
);

console.log(JSON.stringify({
  event: 'vps_temperature_ingest',
  status: result.status,
  ok: result.ok,
  observedAt,
  stationCount: stations.length,
  metadata: result.body?.metadata
    ? {
        generatedAt: result.body.metadata.generatedAt,
        time: result.body.metadata.time,
        stationCount: result.body.metadata.stationCount,
      }
    : null,
}));

if (!result.ok) {
  process.exitCode = 1;
} else {
  await pingHealthcheck(healthcheckUrl);
}
