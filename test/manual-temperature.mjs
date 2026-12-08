const base = process.env.WORKER_BASE_URL || 'http://127.0.0.1:8788';
const token = process.env.INGEST_TOKEN || 'local-dev-token';
const dryRun = process.argv.includes('--dry-run');

const body = {
  source: 'test',
  observedAt: '2026-12-08T12:00:00+08:00',
  stations: [
    { latitude: 25.03, longitude: 121.56, temperature: 24 },
    { latitude: 24.15, longitude: 120.68, temperature: 27 },
    { latitude: 22.63, longitude: 120.3, temperature: 30 },
  ],
};

const response = await fetch(
  `${base}/internal/ingest/temperature${dryRun ? '?dryRun=1' : ''}`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  },
);

console.log(response.status);
console.log(await response.text());
