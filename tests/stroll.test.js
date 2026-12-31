// The walk through the town: streets where people can go, houses where they cannot, and only honest steps of strangers.
import assert from 'node:assert/strict';
import test from 'node:test';
import { canStand, cleanSpot, farOf, nearest, route, step, straight } from '../src/shell/walk.js';
import { cleanCrowd, strides } from '../src/account/crowd.js';
import { STREETS } from '../src/shell/streets.js';
import { readFileSync } from 'node:fs';

const map = readFileSync(new URL('../src/shell/map.js', import.meta.url), 'utf8'); // the pictures of the map cannot be loaded here, its numbers can
const DOORS = Object.fromEntries([...map.matchAll(/^ {2}(\w+): \{ house:.*step: \[(\d+), (\d+)\]/gm)].map((m) => [m[1], [Number(m[2]), Number(m[3])]]));
const finds = [...readFileSync(new URL('../src/shell/finds.js', import.meta.url), 'utf8').matchAll(/at: \[(\d+), (\d+)\]/g)].map((m) => [Number(m[1]), Number(m[2])]);

test('the map of the streets has its size, and every door is on a street', () => {
  const rows = STREETS.trim().split('\n'); assert.equal(rows.length, 90); assert.ok(rows.every((r) => /^[0-9a-f]{40}$/.test(r)));
  assert.deepEqual(Object.keys(DOORS).sort(), ['building', 'home', 'nursery', 'pharmacy', 'school', 'square']); for (const [id, at] of Object.entries(DOORS)) assert.ok(canStand(...at), id);
  for (const wall of [[620, 300], [1500, 400], [1440, 800], [600, 800], [1000, 640], [-5, 10], [2100, 400], [400, 1200]]) assert.ok(!canStand(...wall), String(wall));
});
test('from every door people reach every other door and everything there is to find, without going through a wall', () => {
  assert.equal(finds.length, 8); const spots = Object.values(DOORS);
  for (const a of spots) for (const b of [...spots, ...finds]) {
    const way = route(a, b); const end = nearest(b); if (farOf(a, end) < 1) { assert.deepEqual(way, []); continue; }
    assert.ok(way.length, `${a} to ${b}`); assert.deepEqual(way.at(-1), end); let at = a; for (const next of way) { assert.ok(straight(at, next), `${at} to ${next}`); at = next; }
  }
});
test('whoever points at a roof is led to the nearest street, and the arrow keys never lead into a house', () => {
  assert.ok(canStand(...nearest([1440, 800]))); assert.deepEqual(nearest(DOORS.home), DOORS.home); assert.deepEqual(route(DOORS.home, DOORS.home), []);
  let at = DOORS.square; for (let i = 0; i < 4000; i++) { at = step(at, [[1, 0], [0, -1], [-1, 0], [0, 1], [1, 1]][Math.floor(i / 90) % 5], 3); assert.ok(canStand(...at)); }
  assert.deepEqual(step(DOORS.home, [0, 0], 5), DOORS.home);
});
test('the steps of strangers are checked: only spots of the street, not too many of them', () => {
  assert.deepEqual(cleanSpot([1000.4, 772.2]), [1000, 772]);
  for (const bad of [null, 'x', [1], [1, 2, 3], ['1000', '772'], [NaN, 5], [1e9, 1e9], [1440, 800], { 0: 1000, 1: 772 }]) assert.equal(cleanSpot(bad), null);
  const hear = strides(200); assert.deepEqual(hear({ key: 'aaaaaaaa', at: [1000, 772] }, 0), { key: 'aaaaaaaa', at: [1000, 772] }); assert.equal(hear({ key: 'aaaaaaaa', at: [1000, 772] }, 100), null); assert.ok(hear({ key: 'aaaaaaaa', at: [1000, 772] }, 300)); assert.equal(hear({ key: 5, at: [1000, 772] }, 900), null); assert.equal(hear(null, 900), null);
  const [one, two] = cleanCrowd({ 'aaaaaaaa-1': [{ face: [1], place: 'home', at: [1000, 772] }], 'bbbbbbbb-2': [{ face: [1], place: 'home', at: [1440, 800] }] }); assert.deepEqual([one.at, two.at], [[1000, 772], null]);
});
