import test from 'node:test';
import assert from 'node:assert/strict';
import { airChanges, openArea, openingSpeed } from '../src/engine/airflow.js';
import { indoorShare, makeRoom, relax, simulateHour, startState } from '../src/engine/room.js';
import { POLLUTANTS, CO2_OUT } from '../src/engine/constants.js';
import { sunPosition, wallSun } from '../src/engine/solar.js';
import { fakeSeries } from './helpers.js';

const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);
const nobody = { people: 0, asleep: false, home: false };

test('opening speed matches the De Gids and Phaff formula worked by hand', () => {
  near(openingSpeed(3, 20, 10, 1.2), Math.sqrt(0.001 * 9 + 0.0035 * 1.2 * 10 + 0.01), 1e-12);
  assert.ok(openingSpeed(0, 20, 20, 1.2) > 0, 'turbulence moves air even on a still day');
});

test('ajar lets in less than open, and more than closed', () => {
  const room = makeRoom();
  const [closed, ajar, open] = ['closed', 'ajar', 'open'].map((s) => airChanges(s, room, 2, 20, 5).total);
  assert.ok(closed < ajar && ajar < open);
  assert.ok(openArea('ajar', { width: 0.2, height: 0.2 }) <= 0.04 + 1e-9, 'a tilt can never be bigger than the window');
  assert.ok(open > 5 && open < 40, `a wide-open window gave ${open} air changes per hour`);
});

test('relax lands on the analytical steady state and never overshoots', () => {
  near(relax(100, 30, 2, 50), 15, 1e-9);
  const path = [0.1, 0.5, 1, 3].map((h) => relax(0, 30, 2, h));
  assert.ok(path.every((c, i) => c <= 15 && (i === 0 || c > path[i - 1])));
});

test('the simulated room settles where the mass balance says it should', () => {
  const room = makeRoom({ heating: false });
  const [w] = fakeSeries(1, () => ({ pm25: 80, temp: 20, dayMean: 17.5 }));
  let state = { ...startState(w, room), tAir: 20, tMass: 20 };
  let mean;
  for (let i = 0; i < 48; i++) ({ state, mean } = simulateHour(state, 'closed', room, w, nobody, false));
  const { p, k } = POLLUTANTS.pm25;
  near(mean.pm25, (80 * 0.45 * p) / (0.45 + k), 0.01);
  near(mean.co2, CO2_OUT, 0.5);
});

test('the share of outdoor dust found indoors sits in the range measured in MESA Air homes', () => {
  // Allen et al. 2012: 0.62 +/- 0.21 over all homes and seasons.
  const room = makeRoom();
  const share = (state) => indoorShare(airChanges(state, room, 2.5, 21, 14), POLLUTANTS.pm25);
  const closed = share('closed');
  const ajar = share('ajar');
  assert.ok(closed > 0.3 && closed < 0.62, `closed ${closed}`);
  assert.ok(ajar > 0.62 && ajar < 1, `ajar ${ajar}`);
  near((closed + ajar) / 2, 0.62, 0.1); // window open half of the time
});

test('an air cleaner helps with dust and does nothing for stale air', () => {
  const [w] = fakeSeries(1, () => ({ pm25: 60 }));
  const who = { people: 2, asleep: true, home: true };
  const run = (cleaner) => {
    const room = makeRoom({ cleaner });
    let state = startState(w, room); let mean;
    for (let i = 0; i < 8; i++) ({ state, mean } = simulateHour(state, 'closed', room, w, who, false));
    return mean;
  };
  const without = run(0); const with200 = run(200);
  assert.ok(with200.pm25 < without.pm25 * 0.3);
  near(with200.co2, without.co2, 1e-9);
});

test('two sleepers behind a shut window end up in stale air, and a tilt fixes it', () => {
  const [w] = fakeSeries(1);
  const room = makeRoom();
  const who = { people: 2, asleep: true, home: true };
  const night = (position) => {
    let state = { ...startState(w, room), co2: 500 }; let mean;
    for (let i = 0; i < 8; i++) ({ state, mean } = simulateHour(state, position, room, w, who, false));
    return mean.co2;
  };
  assert.ok(night('closed') > 1150);
  assert.ok(night('ajar') < 1150);
});

test('the heat balance stays stable with a huge window in a tiny room', () => {
  const room = makeRoom({ floor: 6, window: { width: 3, height: 2.2 } });
  const [w] = fakeSeries(1, () => ({ temp: -10, wind: 15, heatingSeason: true }));
  let state = startState(w, room);
  for (let i = 0; i < 24; i++) {
    ({ state } = simulateHour(state, 'open', room, w, nobody, false));
    assert.ok(state.tAir >= -10.001 && state.tAir <= 21, `air went to ${state.tAir}`);
  }
});

test('the sun is where it should be', () => {
  // Greenwich, 21 June 2026, 12:00 UTC: altitude is 90 - 51.48 + 23.44, due south.
  const noon = sunPosition(Date.UTC(2026, 5, 21, 12) / 1000, 51.48, 0);
  near(noon.altitude, 61.96, 0.2);
  near(noon.azimuth, 180, 2);
  assert.ok(sunPosition(Date.UTC(2026, 5, 21, 0) / 1000, 51.48, 0).altitude < 0);
  const morning = sunPosition(Date.UTC(2026, 5, 21, 6) / 1000, 51.48, 0);
  assert.ok(wallSun({ dni: 600, dhi: 50 }, morning, 'east') > wallSun({ dni: 600, dhi: 50 }, morning, 'west'));
});
