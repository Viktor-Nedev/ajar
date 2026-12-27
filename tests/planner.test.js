import test from 'node:test';
import assert from 'node:assert/strict';
import {
  actionsFor, airsRoom, habitPositions, isAllowed, isFeasible, makeDay, makeHousehold, makePlan, play, whoAt,
} from '../src/engine/planner.js';
import { makeRoom } from '../src/engine/room.js';
import { PROFILES } from '../src/engine/health.js';
import { makeSteps, stretches } from '../src/engine/explain.js';
import { fakeSeries } from './helpers.js';

const smog = (c) => ({ pm25: c >= 18 || c < 2 ? 100 : 14, temp: 3, dayMean: 3, heatingSeason: true });
const heat = (c) => ({ temp: 29 + 8 * Math.cos(((c - 15) / 12) * Math.PI), dayMean: 29, pm25: 10, ghi: c > 6 && c < 19 ? 600 : 0, dhi: 100 });

const cases = [
  ['smog', smog, {}, {}],
  ['smog, home all day, asthma', smog, {}, { profile: 'asthma' }],
  ['heat, top floor, older', heat, { topFloor: true, facing: 'west' }, { profile: 'older', people: 1 }],
  ['heat, ground floor, out all day', heat, {}, { groundFloor: true, out: [8, 17] }],
  ['calm day, few moves', () => ({}), {}, { maxActions: 2 }],
];

for (const [name, shape, room, household] of cases) {
  test(`plan: ${name}`, () => {
    const home = makeHousehold(household);
    const plan = makePlan(fakeSeries(80, shape), 26, makeRoom(room), home);
    assert.equal(plan.positions.length, 24);
    assert.ok(isFeasible(plan.day, plan.run.positions), 'the plan breaks its own rules');
    assert.ok(plan.summary.actions <= home.maxActions);
    for (const [habit, list] of Object.entries(habitPositions(plan.day))) {
      if (isFeasible(plan.day, list) && airsRoom(plan.day, list)) {
        assert.ok(plan.run.cost <= play(plan.day, list).cost + 1e-9, `${habit} beats the plan`);
      }
    }
  });
}

test('the window is never touched in the middle of the night', () => {
  const plan = makePlan(fakeSeries(80, smog), 26, makeRoom(), makeHousehold());
  plan.positions.forEach((p, i) => {
    if (i && plan.day.who[i].asleep && plan.day.who[i - 1].asleep) {
      assert.equal(actionsFor(plan.positions[i - 1], p), 0, `moved at ${plan.day.hours[i].clock}:00`);
    }
  });
});

test('evening smog keeps the window shut, a hot night opens it', () => {
  const winter = makePlan(fakeSeries(80, smog), 34, makeRoom(), makeHousehold({ profile: 'asthma' }));
  const summer = makePlan(fakeSeries(80, heat), 34, makeRoom({ topFloor: true }), makeHousehold({ profile: 'older' }));
  const at = (plan, clock) => plan.positions[plan.day.hours.findIndex((h) => h.clock === clock)];
  assert.equal(at(winter, 20), 'closed');
  assert.notEqual(at(summer, 3), 'closed');
  assert.ok(winter.summary.pm25 < winter.habits.ajar.summary.pm25 * 0.7);
  assert.ok(summer.summary.nightMax < summer.habits.closed.summary.nightMax - 1);
});

test('rules of the house', () => {
  const home = makeHousehold({ groundFloor: true, out: [9, 17] });
  const awake = whoAt(20, home); const asleep = whoAt(2, home); const away = whoAt(12, home);
  const calm = { gust: 3, rain: 0 };
  assert.ok(isAllowed('closed', 'open', awake, awake, calm, home));
  assert.ok(!isAllowed('closed', 'open', awake, awake, { gust: 20, rain: 0 }, home), 'storm');
  assert.ok(!isAllowed('closed', 'open', awake, awake, { gust: 3, rain: 6 }, home), 'downpour');
  assert.ok(!isAllowed('open', 'open', asleep, awake, calm, home), 'ground floor at night');
  assert.ok(!isAllowed('ajar', 'ajar', away, awake, calm, home), 'ground floor, nobody home');
  assert.ok(!isAllowed('closed', 'ajar', asleep, asleep, calm, home), 'nobody gets up for a window');
  assert.ok(!isAllowed('open', 'burst', awake, awake, calm, home), 'an open window cannot be aired');
});

test('sleep and absence can wrap around midnight', () => {
  const nightShift = makeHousehold({ bed: 8, wake: 15, out: [21, 6] });
  assert.ok(whoAt(10, nightShift).asleep && whoAt(10, nightShift).home);
  assert.ok(!whoAt(23, nightShift).home && !whoAt(3, nightShift).home);
  assert.ok(whoAt(18, nightShift).home && !whoAt(18, nightShift).asleep);
});

test('someone who asks at 2 am can still act right away', () => {
  const plan = makePlan(fakeSeries(80, heat), 26, makeRoom({ topFloor: true }), makeHousehold({ profile: 'older' }));
  assert.equal(plan.day.hours[0].clock, 2);
  assert.notEqual(plan.positions[0], 'closed');
});

test('a storm that breaks at night does not break the plan', () => {
  const series = fakeSeries(80, (c) => ({ ...heat(c), gust: c === 3 ? 30 : 4 }));
  const plan = makePlan(series, 34, makeRoom(), makeHousehold());
  assert.equal(plan.positions.length, 24);
  assert.equal(plan.positions[plan.day.hours.findIndex((h) => h.clock === 3)], 'closed');
});

test('every step explains itself with the hazard it avoids', () => {
  const plan = makePlan(fakeSeries(80, smog), 34, makeRoom(), makeHousehold({ profile: 'asthma' }));
  const steps = makeSteps(plan);
  assert.equal(steps.reduce((a, s) => a + s.hours, 0), 24);
  const evening = steps.find((s) => s.position === 'closed' && s.key === 'pm25');
  assert.ok(evening, 'no step mentions the smog');
  assert.ok(evening.altValue > evening.value);
  assert.ok(steps.every((s) => s.text.length > 10 && !/NaN|undefined|Infinity/.test(s.text)));
});

test('too short a forecast is an error, not a wrong plan', () => {
  assert.throws(() => makeDay(fakeSeries(20), 0, makeRoom(), makeHousehold()), /forecast hours/);
});

test('profiles only reorder priorities, they never switch a hazard off', () => {
  for (const p of Object.values(PROFILES)) {
    for (const key of ['pm25', 'no2', 'o3', 'heat', 'cold', 'stale']) assert.ok(p[key] > 0);
  }
});

test('after a 10-minute airing the window is shut at ten past, not on the hour', () => {
  const hours = fakeSeries(24);
  const list = stretches(['closed', 'burst', 'closed', 'open'], hours);
  assert.equal(list.length, 4);
  assert.equal(list[2].start, `${list[1].start.slice(0, 2)}:10`);
  assert.match(list[3].start, /:00$/);
});

test('every plan airs the room once, in the cleanest hours, unless the smoke never lifts', () => {
  const alone = makeHousehold({ people: 1 });
  const draughty = makeRoom({ leakage: 'draughty' });
  const day = makePlan(fakeSeries(80, (c) => ({ pm25: c === 13 ? 30 : 60, temp: 3, dayMean: 3, heatingSeason: true })), 26, draughty, alone);
  const opened = day.positions.flatMap((p, i) => (p === 'closed' ? [] : [day.day.hours[i].clock]));
  assert.ok(opened.length > 0, 'the room is never aired');
  assert.ok(opened.includes(13), `aired at ${opened} and not in the clean hour`);
  const smoke = makePlan(fakeSeries(80, () => ({ pm25: 220 })), 26, draughty, alone);
  assert.ok(smoke.positions.every((p) => p === 'closed'), 'sent somebody to open a window into thick smoke');
});
