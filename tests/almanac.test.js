// The calendar in the hall must tell the same story as the backtest, and a link to a past day must survive.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { because, classOf, isoDay, placeOf, readDay, savedBy, WAYS } from '../src/data/almanac.js';
import { decodeLink, DEFAULTS, encodeLink } from '../src/settings.js';

const json = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const days = await json('../src/data/days.json');

test('every city has two seasons of 31 days and a place on the map', () => {
  assert.equal(Object.keys(days).length, 12);
  for (const [city, seasons] of Object.entries(days)) {
    assert.ok(Number.isFinite(placeOf(city)?.lat), city);
    for (const id of ['december', 'june']) { assert.equal(seasons[id].length, 31); const dates = seasons[id].map(([t]) => isoDay(t)); assert.equal(new Set(dates).size, 31); }
  }
});

test('the squares and the board show the same backtest', async () => {
  const { rows } = await json('../src/data/backtest.json');
  assert.equal(Object.values(days).flatMap((c) => Object.values(c).flat()).length * 2, rows); // the board also counts the second home
});

test('classes run from worse to much better', () => {
  assert.deepEqual([-20, -5, 0, 4, 5, 24, 25, 60].map(classOf), [0, 1, 1, 1, 2, 3, 4, 5]);
});

test('no day claims more than its own numbers', () => {
  for (const row of Object.values(days).flatMap((c) => Object.values(c).flat())) {
    const day = readDay(row);
    for (const [habit] of WAYS.slice(1)) {
      const text = because(day, habit); assert.ok(text.endsWith('.'));
      if (/Fine dust stayed/.test(text)) assert.ok(day.plan.dust < day[habit].dust);
      if (/hottest hour/.test(text)) assert.ok(day.plan.night < day[habit].night);
      assert.ok(savedBy(day, habit) <= 100);
    }
  }
});

test('a link to a past day comes back, and nonsense does not', () => {
  const place = { name: 'Kraków', lat: 50.06, lon: 19.94 };
  const back = decodeLink(`#${encodeLink({ settings: DEFAULTS, live: false, place, savedId: null, past: '2026-01-19' })}`);
  assert.equal(back.past, '2026-01-19'); assert.equal(back.place.name, 'Kraków');
  for (const bad of ['yesterday', '2026-13-40', '<b>']) assert.equal(decodeLink(`#at=50,19&past=${bad}`).past, null);
  assert.equal(decodeLink('#past=2026-01-19'), null);
});
