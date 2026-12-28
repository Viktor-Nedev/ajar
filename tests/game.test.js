// "Beat Ajar": the same room and the same physics as the plan, so the same moves must give the same result.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { toSeries } from '../src/data/openmeteo.js';
import { AJAR_GAP } from '../src/engine/constants.js';
import { GAME_STEPS, newGame, points, weighRun } from '../src/engine/game.js';
import { makeHousehold, makePlan } from '../src/engine/planner.js';
import { makeRoom } from '../src/engine/room.js';

const planOf = async (id) => {
  const file = JSON.parse(await readFile(new URL(`../src/data/replay/${id}.json`, import.meta.url), 'utf8')); const { series } = toSeries(file.air, file.weather, file);
  return makePlan(series, series.findIndex((h, i) => i >= 24 && h.clock === 7), makeRoom({}), makeHousehold({ profile: 'asthma', people: 2 }));
};
const playWith = (plan, area) => { const game = newGame(plan); for (let s = 0; s < GAME_STEPS; s++) game.step(area(Math.floor(s / 12), s % 12)); return game; };

test('whoever follows the plan by hand gets exactly 100 points, on all five days', async () => {
  for (const id of ['sofia', 'toronto', 'athens', 'krakow', 'delhi']) {
    const plan = await planOf(id); const { width, height } = plan.day.room.window; const wide = width * height; const ajar = AJAR_GAP * (width + height);
    const game = playWith(plan, (h, m) => ({ closed: 0, ajar, open: wide, burst: m < 2 ? wide : 0 })[plan.positions[h]]);
    assert.ok(game.done); assert.equal(game.hours.length, 24);
    assert.ok(Math.abs(game.burden - weighRun(plan.day, plan.run.hours).at(-1)) < 1e-6, id); assert.equal(points(plan, game.burden), 100);
  }
});

test('the window wide open through a smoky night is worth nothing', async () => {
  const plan = await planOf('sofia'); assert.equal(points(plan, playWith(plan, () => 1.68).burden), 0);
});
