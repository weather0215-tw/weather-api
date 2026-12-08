import { readFile } from 'node:fs/promises';

const base = process.env.WORKER_BASE_URL || 'http://127.0.0.1:8787';
const token = process.env.INGEST_TOKEN || 'local-dev-token';
const dryRun = process.argv.includes('--dry-run');
const body = await readFile(new URL('./fixtures/realtime-sample.json', import.meta.url), 'utf8');

const response = await fetch(
  `${base}/internal/ingest/realtime${dryRun ? '?dryRun=1' : ''}`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body,
  },
);

console.log(response.status);
console.log(await response.text());
