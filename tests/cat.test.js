import test from 'node:test';
import assert from 'node:assert/strict';
import { live, newCat, NEXT, picture, RESTS, STRIDE } from '../src/shell/cat.js';
import { canStand, route } from '../src/shell/walk.js';

test('the cat only takes ways along the picture, because she is painted from the side', () => {
  assert.equal(NEXT.length, RESTS.length);
  RESTS.forEach((from, i) => {
    assert.ok(canStand(...from), `${from} is no street`); assert.ok(NEXT[i].length, `no way on from ${from}`);
    for (const j of NEXT[i]) {
      const way = route(from, RESTS[j]); assert.ok(way.length, `${from} to ${RESTS[j]}`); const side = Math.sign(way[0][0] - from[0]);
      way.reduce((a, b) => { assert.ok(Math.abs(b[1] - a[1]) <= 0.5 * Math.abs(b[0] - a[0]), `too steep: ${a} to ${b}`); assert.equal(Math.sign(b[0] - a[0]), side, `turns round on the way from ${from} to ${RESTS[j]}`); return b; }, from);
    }
  });
  const seen = new Set([0]); for (const i of seen) for (const j of NEXT[i]) seen.add(j); assert.equal(seen.size, RESTS.length, 'some places are never reached');
});

test('her legs move exactly as far as she does, and she sits whenever she is not walking', () => {
  let n = 0; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; }; const cat = newCat(); let walked = 0; let sat = 0; let rests = 0;
  for (let now = 1000, dt = 1 / 60; now < 400000; now += 1000 * dt) {
    const { at: [x, y], gone, sits } = { ...cat }; live(cat, now, dt, random); const far = Math.hypot(cat.at[0] - x, cat.at[1] - y);
    assert.ok(Math.abs(far - (cat.gone - gone)) < 0.02, 'paws slide'); assert.ok(far < 0.7, `jumps by ${far}`); assert.ok(!(far && sits), 'moves while she sits');
    if (Math.abs(cat.at[0] - x) > 0.01) assert.equal(cat.side, cat.at[0] < x ? 1 : -1, 'walks backwards'); walked += far; if (cat.sits) sat += 1; if (cat.sits && !sits) { rests += 1; assert.deepEqual(cat.at, RESTS[cat.place]); }
  }
  assert.ok(walked > 2000 && rests > 12 && sat > 2000, `${walked} ${rests} ${sat}`);
});

test('the stride goes through all its pictures and starts again', () => {
  const all = Array.from({ length: STRIDE.pictures }, (_, i) => picture(((i + 0.5) / STRIDE.pictures) * STRIDE.length).join()); assert.equal(new Set(all).size, STRIDE.pictures); assert.equal(STRIDE.across * STRIDE.down, STRIDE.pictures);
  assert.deepEqual(picture(0), [0, 0]); assert.deepEqual(picture(STRIDE.length * 3 + 0.001), [0, 0]);
});
