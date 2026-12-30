// The day on the first screen runs by itself, so the weather between two hours has to exist too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { skyAt, skyFor } from '../src/ui/sky.js';

const hours = [{ clock: 22, pm25: 10, cloud: 0, sun: { altitude: 4 } }, { clock: 23, pm25: 30, cloud: 50, sun: { altitude: -8 } }];

test('halfway between two hours the weather is halfway too', () => {
  const half = skyAt(hours, 0.5); assert.equal(half.pm25, 20); assert.equal(half.cloud, 25); assert.equal(half.sun.altitude, -2);
  assert.deepEqual(skyAt(hours, 0).sun, hours[0].sun);
});
test('it gets darker step by step, never back and forth', () => {
  const dark = Array.from({ length: 11 }, (_, i) => skyFor(skyAt(hours, i / 10)).dark); dark.slice(1).forEach((d, i) => assert.ok(d >= dark[i]));
});
test('before the first and after the last hour the sky stays as it is there', () => {
  assert.equal(skyAt(hours, 1.6).pm25, 30); assert.ok(Number.isFinite(skyAt(hours, -0.02).pm25)); assert.equal(skyAt(hours, -0.02).clock, 22);
});
