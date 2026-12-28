import test from 'node:test';
import assert from 'node:assert/strict';
import { walkDay, walkHour } from '../src/engine/walk.js';
import { CHECKS } from '../src/data/roomcheck.js';

const fine = { clock: 12, pm25: 8, temp: 16, rain: 0, gust: 4, o3: 60, cloud: 80, sun: { altitude: 30 } };

test('a mild, dry, clean hour is a good one for the pram and smog, storm, heat or rain is not', () => {
  assert.equal(walkHour(fine).verdict, 'go'); assert.deepEqual(walkHour(fine).reasons, []);
  for (const bad of [{ pm25: 40 }, { temp: 34 }, { temp: -12 }, { rain: 2 }, { gust: 20 }]) assert.equal(walkHour({ ...fine, ...bad }).verdict, 'stay', JSON.stringify(bad));
  assert.equal(walkHour({ ...fine, pm25: 22 }).verdict, 'short');
});

test('the best hour lies in the day, and of two equal hours the cleaner one wins', () => {
  const day = Array.from({ length: 24 }, (_, clock) => ({ ...fine, clock, pm25: clock === 3 ? 1 : clock === 15 ? 4 : 9, sun: { altitude: clock > 6 && clock < 19 ? 30 : -20 } }));
  assert.equal(walkDay(day).best.h.clock, 15); assert.equal(walkDay(day).list.length, 14);
  assert.equal(walkDay([]).best, null);
});

test('every check of the nursery has a source that can be opened', () => {
  assert.equal(new Set(CHECKS.map((c) => c.id)).size, CHECKS.length);
  for (const c of CHECKS) for (const [name, url] of [c.source, c.also].filter(Boolean)) { assert.ok(name.length > 3); assert.match(url, /^https:\/\//); }
});
