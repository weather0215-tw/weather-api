import { fetchRealtimeSources } from '../src/cwa-weather-worker.mjs';
import { pingHealthcheck, postJson, requireEnv } from './lib/worker.mjs';

const workerBaseUrl = requireEnv('WORKER_BASE_URL').replace(/\/+$/, '');
const ingestToken = requireEnv('INGEST_TOKEN');
const cwaApiKey = requireEnv('CWA_API_KEY');
const moenvApiKey = process.env.MOENV_API_KEY || undefined;
const healthcheckUrl = process.env.HEALTHCHECK_URL || undefined;

const sources = await fetchRealtimeSources({
  CWA_API_KEY: cwaApiKey,
  MOENV_API_KEY: moenvApiKey,
});

const result = await postJson(
  `${workerBaseUrl}/internal/ingest/realtime`,
  ingestToken,
  { source: 'vps', ...sources },
  { timeoutMs: 30_000 },
);

console.log(JSON.stringify({
  event: 'vps_realtime_ingest',
  status: result.status,
  ok: result.ok,
  fetchedAt: sources.fetchedAt,
  warnings: sources.warnings,
  keys: result.body?.keys ?? [],
  lastIngest: result.body?.lastIngest ?? null,
}));

if (result.status === 409) {
  console.warn(JSON.stringify({
    event: 'vps_realtime_stale',
    message: result.body?.error?.message ?? 'Worker rejected a stale ingest',
  }));
} else if (!result.ok) {
  process.exitCode = 1;
} else {
  await pingHealthcheck(healthcheckUrl);
}
