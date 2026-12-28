// The machine in the boiler room has to agree with the engine and with common sense.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BOXES, readMachine } from '../src/engine/machine.js';

const calm = { wind: 1, temp: 10, open: 0 };

test('opening more never brings in less air', () => {
  let last = 0; for (let open = 0; open <= 1.001; open += 0.05) { const { ach } = readMachine({ ...calm, open }); assert.ok(ach >= last - 1e-9, `at ${open}`); last = ach; }
});

test('wind and cold both push the air', () => {
  const at = (x) => readMachine({ wind: 2, temp: 15, open: 0.3, ...x }).ach;
  assert.ok(at({ wind: 8 }) > at({})); assert.ok(at({ temp: -10 }) > at({}));
});

test('the bargain of every window: less CO2 means more of the dust outside', () => {
  const shut = readMachine(calm); const open = readMachine({ ...calm, open: 1 });
  assert.ok(shut.co2 > 1500 && open.co2 < 500); assert.ok(shut.dust < 0.45 && open.dust > 0.9);
  assert.ok(Math.abs(shut.minutes - 400) < 1); // three times 60 / 0.45
});

test('every step on the bench cleans more air than the one before', () => {
  assert.deepEqual(BOXES.map((b) => b.clean), [0, 189, 265, 421, 681]);
});
