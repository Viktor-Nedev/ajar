import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deg, gap, inUnit, readsFahrenheit, setFahrenheit, unitName } from '../src/data/units.js';
import { CITIES } from '../src/data/cities.js';

test('the clock decides who reads Fahrenheit, not the language', () => {
  for (const zone of ['America/New_York', 'America/Los_Angeles', 'Pacific/Honolulu', 'America/Indiana/Knox']) assert.ok(readsFahrenheit(zone), zone);
  for (const zone of ['America/Toronto', 'America/Vancouver', 'America/Mexico_City', 'America/Sao_Paulo', 'Europe/London', 'Asia/Kolkata', 'UTC', '']) assert.ok(!readsFahrenheit(zone), zone);
});
test('temperatures and differences are not the same sum', () => {
  setFahrenheit(false, { save: false }); assert.equal(deg(21.4), '21°'); assert.equal(deg(-0.3), '0°'); assert.equal(deg(-7), '−7°'); assert.equal(gap(1.9), '1.9°');
  setFahrenheit(true, { save: false }); assert.equal(deg(24), '75°'); assert.equal(deg(-25), '−13°'); assert.equal(gap(1.9), '3.4°'); assert.equal(inUnit(100), 212); assert.equal(unitName(), '°F');
  setFahrenheit(false, { save: false }); assert.equal(unitName(), '°C');
});
test('the first page of the board shows more than one continent', () => {
  const part = (c) => (c.lon < -30 ? 'america' : c.lon < 45 && c.lat > 35 ? 'europe' : 'rest');
  for (let i = 0; i < 24; i += 8) assert.equal(new Set(CITIES.slice(i, i + 8).map(part)).size, 3);
});
