import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { buildRealtimeBundlesFromSources } from '../src/cwa-weather-worker.mjs';
import { generateTemperatureArtifactsFromStations } from '../src/weather-temperature-worker.mjs';

test('empty realtime sources produce no bundles', async () => {
  const bundles = await buildRealtimeBundlesFromSources({});
  assert.deepEqual(bundles, {});
});

test('sample stations produce a regional realtime bundle', async () => {
  const fixture = JSON.parse(await readFile(new URL('./fixtures/realtime-sample.json', import.meta.url), 'utf8'));
  const bundles = await buildRealtimeBundlesFromSources(fixture);

  assert.ok(bundles['current:central']);
  assert.equal(bundles['current:central'].stations.length, 1);
  assert.equal(bundles['current:central'].stations[0].county, '臺中市');
  assert.equal(bundles['current:central'].stations[0].town, '北區');
  assert.ok(bundles['current:north']);
  assert.equal(bundles['current:north'].stations.length, 1);
});

test('temperature artifacts include bounds and palette metadata', async () => {
  const stations = [
    { latitude: 25.03, longitude: 121.56, temperature: 24 },
    { latitude: 24.15, longitude: 120.68, temperature: 27 },
    { latitude: 22.63, longitude: 120.3, temperature: 30 },
  ];

  const artifacts = await generateTemperatureArtifactsFromStations(
    stations,
    '2026-12-08T12:00:00+08:00',
    'test',
  );

  assert.ok(artifacts.png instanceof Uint8Array);
  assert.equal(artifacts.metadata.stationCount, 3);
  assert.equal(artifacts.metadata.time, '2026-12-08T12:00:00+08:00');
  assert.ok(artifacts.metadata.grid.bounds.west < artifacts.metadata.grid.bounds.east);
  assert.ok(artifacts.metadata.palette.stops.length > 5);
  assert.equal(artifacts.metadata.palette.stops[0].color.startsWith('#'), true);
});
