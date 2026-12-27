import test from 'node:test';
import assert from 'node:assert/strict';
import { clockIn, fillGaps, hourIndex, toSeries } from '../src/data/openmeteo.js';

test('small gaps are bridged, big ones cut the series', () => {
  assert.deepEqual(fillGaps([1, null, 3]).values, [1, 2, 3]);
  assert.deepEqual(fillGaps([null, 4]).values, [4, 4]);
  assert.deepEqual(fillGaps([5, null]).values, [5, 5]);
  assert.equal(fillGaps([1, 2, ...Array(9).fill(null)]).complete, 2);
  assert.equal(fillGaps(Array(9).fill(null)).complete, 0);
});

test('clocks follow the city through both time changes', () => {
  const sofia = clockIn('Europe/Sofia');
  const day = (start, n) => Array.from({ length: n }, (_, i) => sofia(start + i * 3600));
  // 28 March 2027, 03:00 does not exist. 31 October 2027, 03:00 happens twice.
  assert.deepEqual(day(Date.UTC(2027, 2, 27, 22) / 1000, 5), [0, 1, 2, 4, 5]);
  assert.deepEqual(day(Date.UTC(2027, 9, 30, 21) / 1000, 6), [0, 1, 2, 3, 3, 4]);
});

function answer(n, extra = {}) {
  const time = Array.from({ length: n }, (_, i) => 1767225600 + i * 3600);
  const flat = (x) => Array(n).fill(x);
  return {
    air: { hourly: { time, pm2_5: flat(10), nitrogen_dioxide: flat(20), ozone: flat(30), ...extra } },
    weather: {
      timezone: 'Europe/Sofia',
      hourly: {
        time, temperature_2m: flat(-5), wind_speed_10m: flat(2), wind_gusts_10m: flat(4), precipitation: flat(0),
        cloud_cover: flat(50), shortwave_radiation: flat(0), direct_normal_irradiance: flat(0), diffuse_radiation: flat(0),
      },
    },
  };
}

test('both answers become one series, and frost stays frost', () => {
  const { air, weather } = answer(48);
  const { series, zone } = toSeries(air, weather, { lat: 42.7, lon: 23.3 });
  assert.equal(series.length, 48);
  assert.equal(zone, 'Europe/Sofia');
  assert.equal(series[0].temp, -5);
  assert.equal(series[0].clock, 2);
  assert.ok(series.every((h) => h.heatingSeason && h.dayMean === -5));
});

test('an air forecast that ends early shortens the series', () => {
  const pm = Array(48).fill(10).fill(null, 30);
  const { air, weather } = answer(48, { pm2_5: pm });
  assert.equal(toSeries(air, weather, { lat: 42.7, lon: 23.3 }).series.length, 30);
});

test('a missing column is reported by name', () => {
  const { air, weather } = answer(48);
  delete air.hourly.ozone;
  assert.throws(() => toSeries(air, weather, { lat: 0, lon: 0 }), /ozone/);
});

test('the current hour is found by time', () => {
  const { air, weather } = answer(48);
  const { series } = toSeries(air, weather, { lat: 0, lon: 0 });
  assert.equal(hourIndex(series, series[7].t + 1800), 7);
  assert.equal(hourIndex(series, series[7].t), 7);
});
