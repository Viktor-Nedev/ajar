import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeSeries } from './helpers.js';
import { cornerHumidity, humidity, saturation } from '../src/engine/damp.js';
import { eventsAt, EVENTS } from '../src/engine/events.js';
import { airChangeFrom } from '../src/engine/calibrate.js';
import { nextMoves, planDays } from '../src/engine/week.js';
import { blocksOf, makeClass, planSchool } from '../src/engine/school.js';
import { makeRoom, simulateHour, startState } from '../src/engine/room.js';
import { makeHousehold, makePlan } from '../src/engine/planner.js';
import { bendForecast, readSensors } from '../src/data/sensors.js';
import { toSeries } from '../src/data/openmeteo.js';

const winter = () => fakeSeries(24 * 5, (clock) => ({ temp: 2, dew: 0, dayMean: 2, heatingSeason: true, pm25: clock > 17 ? 60 : 12 }));

test('air at 20 degrees holds about 17.3 g of water, at 0 about 4.8', () => {
  assert.ok(Math.abs(saturation(20) - 17.3) < 0.2);
  assert.ok(Math.abs(saturation(0) - 4.85) < 0.1);
  assert.ok(Math.abs(humidity(saturation(20) / 2, 20) - 50) < 1e-9);
});

test('at 20 degrees and half full, a wall at the DIN limit is dry when it is -5 outside up to about 80%', () => {
  const corner = cornerHumidity(saturation(20) / 2, 20, -5);
  assert.ok(corner > 76 && corner < 83, `${corner}`);
});

test('laundry makes a shut room damp and an airing dries it', () => {
  const [w] = winter(); const room = makeRoom();
  const live = (position, water) => { let s = startState(w, room); let m; for (let i = 0; i < 12; i++) ({ state: s, mean: m } = simulateHour(s, position, room, w, { people: 2, home: true, extra: { water } }, false)); return m; };
  const wet = live('closed', EVENTS.laundry.water); const dry = live('closed', 0); const aired = live('burst', EVENTS.laundry.water);
  assert.ok(wet.corner > dry.corner + 10); assert.ok(aired.corner < wet.corner);
});

test('frying shows up in the hour it happens and not before', () => {
  assert.equal(eventsAt(18, ['frying']).dust, 0);
  assert.equal(eventsAt(19, ['frying']).dust, EVENTS.frying.dust);
  assert.equal(eventsAt(1, [{ id: 'candles', clock: 23 }]).dust, EVENTS.candles.dust, 'an evening can run past midnight');
  assert.equal(eventsAt(12, ['nonsense']).dust, 0);
});

test('a plan answers to frying: the kitchen is aired after dinner', () => {
  const series = winter().map((h) => ({ ...h, pm25: 8 })); const room = makeRoom();
  const plan = makePlan(series, 31, room, makeHousehold({ events: ['frying'] }));
  const at = plan.day.hours.findIndex((h) => h.clock === 19);
  assert.ok(plan.positions.slice(at, at + 3).some((p) => p !== 'closed'), plan.positions.join(' '));
});

test('pollen keeps the window shut at its peak for someone with hay fever', () => {
  const spring = fakeSeries(72, (clock) => ({ temp: 19, dew: 10, dayMean: 18, pm25: 6, pollen: clock > 9 && clock < 20 ? 4 : 0.2 }));
  const hours = (profile) => { const p = makePlan(spring, 31, makeRoom(), makeHousehold({ profile })); return p.summary.pollen; };
  assert.ok(hours('hayfever') < hours('anyone') * 0.6);
});

test('two CO2 readings give the leak of the room back', () => {
  const ach = 0.6; const after = 425 + (2000 - 425) * Math.exp(-ach * 1.5);
  assert.ok(Math.abs(airChangeFrom(2000, after, 90).ach - ach) < 0.02);
  assert.ok(airChangeFrom(700, 600, 60).error); assert.ok(airChangeFrom(1500, 1600, 60).error); assert.ok(airChangeFrom('', 1, 2).error);
});

test('four days follow one another and start where the last one ended', () => {
  const series = winter(); const room = makeRoom(); const plans = planDays(series, 24, room, makeHousehold(), 4);
  assert.equal(plans.length, 4);
  assert.deepEqual(plans[1].day.state, plans[0].run.hours[23].end);
  assert.equal(plans[1].day.hours[0].t - plans[0].day.hours[0].t, 86400);
  const moves = nextMoves([{ room: 'a', plans }, { room: 'b', plans }], series[24].t);
  assert.ok(moves.length > 3); assert.ok(moves.every((m, i) => !i || m.t >= moves[i - 1].t));
});

test('a school day is cut into lessons and breaks', () => {
  const blocks = blocksOf(makeClass({ start: 480, lesson: 45, breaks: [10, 20] }));
  assert.deepEqual(blocks.map((b) => b.kind), ['before', 'lesson', 'break', 'lesson', 'break', 'lesson']);
  assert.equal(blocks.at(-1).from, 480 + 45 + 10 + 45 + 20);
});

test('a shut class passes 2000 ppm and the plan keeps it far lower without freezing anyone', () => {
  const { plan, shut } = planSchool(winter(), 24, makeClass());
  assert.ok(shut.summary.peak > 2000, `${shut.summary.peak}`);
  assert.ok(plan.summary.co2 < shut.summary.co2 / 1.8, `${plan.summary.co2} ${shut.summary.co2}`);
  assert.ok(plan.summary.coldest > 13, `${plan.summary.coldest}`);
});

test('nobody throws the class windows open in a storm', () => {
  const { plan } = planSchool(winter().map((h) => ({ ...h, gust: 25 })), 24, makeClass());
  assert.ok(plan.trace.every((x) => x.position === 'closed'));
});

const sensor = (id, dust, indoor = 0) => ({ location: { id, latitude: '42.7', longitude: '23.3', indoor }, sensordatavalues: [{ value_type: 'P2', value: String(dust) }] });
test('street sensors: a broken one and one in a kitchen do not count', () => {
  const read = readSensors([sensor(1, 20), sensor(2, 24), sensor(3, 22), sensor(4, 428), sensor(5, 60, 1), sensor(1, 20), null]);
  assert.equal(read.dust, 22); assert.equal(read.sensors.length, 3); assert.equal(read.dropped, 1);
  assert.equal(readSensors([sensor(1, 20), sensor(2, 21)]).dust, null); assert.equal(readSensors('oops').dust, null);
});

test('the forecast bends towards the sensors and goes back to itself', () => {
  const series = fakeSeries(48, () => ({ pm25: 20 })); const now = series[10].t + 60;
  const { series: bent, factor } = bendForecast(series, now, 30);
  assert.equal(factor, 1.5); assert.equal(bent[9].pm25, 20); assert.equal(bent[10].pm25, 30);
  assert.ok(bent[40].pm25 < 20.5); assert.equal(bendForecast(series, now, 900).factor, 2); assert.equal(bendForecast(series, now, null).factor, 1);
});

test('pollen is read where there is any and left out where there is none', () => {
  const time = Array.from({ length: 48 }, (_, i) => 1767225600 + i * 3600); const flat = (v) => time.map(() => v);
  const weather = { utc_offset_seconds: 0, timezone: 'UTC', hourly: { time, temperature_2m: flat(15), wind_speed_10m: flat(2), wind_gusts_10m: flat(4), precipitation: flat(0), cloud_cover: flat(0), shortwave_radiation: flat(0), direct_normal_irradiance: flat(0), diffuse_radiation: flat(0), dew_point_2m: flat(8) } };
  const air = (extra) => ({ hourly: { time, pm2_5: flat(5), nitrogen_dioxide: flat(5), ozone: flat(5), ...extra } });
  const place = { lat: 45, lon: 7 };
  const europe = toSeries(air({ birch_pollen: flat(140), grass_pollen: flat(null) }), weather, place).series[0];
  assert.equal(europe.pollen, 2); assert.equal(europe.dew, 8);
  assert.equal(toSeries(air({ birch_pollen: flat(null) }), weather, place).series[0].pollen, undefined);
});
