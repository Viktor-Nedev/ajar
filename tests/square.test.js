// The square: the map, the night on it, the rows of the board and the sensors of the neighbours.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { CITIES } from '../src/data/cities.js';
import { byDate, dateStart } from '../src/data/feed.js';
import { nightPath, sunOver, VIEWS } from '../src/data/geo.js';
import { bendForecast } from '../src/data/sensors.js';

test('north is up, east is right, and every city is on the map of the world', () => {
  for (const view of Object.values(VIEWS)) {
    const [sofia, oslo, athens, lisbon] = [[23.3, 42.7], [10.7, 59.9], [23.7, 38], [-9.1, 38.7]].map(([lon, lat]) => view.at(lon, lat));
    assert.ok(oslo[1] < sofia[1] && sofia[1] < athens[1]); assert.ok(lisbon[0] < sofia[0]);
  }
  const { width, height, at } = VIEWS.world;
  for (const c of CITIES) { const [x, y] = at(c.lon, c.lat); assert.ok(x > 0 && x < width && y > 0 && y < height, c.name); }
});

test('the sun stands where the almanac says', () => {
  const noon = (iso) => sunOver(Date.parse(iso) / 1000);
  const june = noon('2026-06-21T12:00:00Z'); assert.ok(Math.abs(june.declination - 23.4) < 0.5); assert.ok(Math.abs(june.noon) < 2);
  const december = noon('2026-12-21T12:00:00Z'); assert.ok(Math.abs(december.declination + 23.4) < 0.5);
  const evening = noon('2026-03-20T18:00:00Z'); assert.ok(Math.abs(evening.declination) < 1); assert.ok(Math.abs(evening.noon + 90) < 4);
  assert.match(nightPath('world', june), /^M[-\d. ,LZHV]+$/i);
});

test('the outlines of the countries are drawn for both maps', async () => {
  const world = JSON.parse(await readFile(new URL('../src/data/world.json', import.meta.url), 'utf8'));
  for (const id of Object.keys(VIEWS)) { assert.match(world[id].land, /^M/); assert.match(world[id].border, /^M/); assert.ok(world[id].land.length > 5000); assert.doesNotMatch(world[id].land, /NaN|undefined/); }
});

test('the board counts by the date in the city, not by twenty-four hours from now', () => {
  const hours = Array.from({ length: 50 }, (_, i) => ({ clock: (20 + i) % 24, pm25: 10 + ((i * 7) % 13), temp: 15, wind: 5, humidity: 50, ozone: 40, no2: 10 }));
  const positions = hours.map((h) => (h.clock === 9 ? 'closed' : 'ajar')); const dates = byDate(hours, positions);
  assert.equal(dates.length, 3); assert.deepEqual([0, 1, 2].map((d) => dateStart(20, d)), [0, 4, 28]);
  dates.forEach(({ best }, d) => { if (best === null) return; assert.ok(best >= dateStart(20, d) && best < dateStart(20, d + 1)); assert.ok(hours[best].clock >= 6 && hours[best].clock <= 22); assert.notEqual(hours[best].clock, 9); });
  assert.equal(byDate(hours, hours.map(() => 'closed')).every((d) => d.best === null), true);
});

test('the sensors may not change the forecast by more than a factor of two', () => {
  const now = 1_700_000_000; const series = Array.from({ length: 48 }, (_, i) => ({ t: now + i * 3600, time: now + i * 3600, pm25: 20 }));
  for (const measured of [1, 400]) { const { series: bent, factor } = bendForecast(series, now, measured); assert.ok(factor >= 0.5 && factor <= 2); assert.ok(bent.every((h) => h.pm25 >= 10 - 1e-6 && h.pm25 <= 40 + 1e-6)); }
});
