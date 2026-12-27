// The parts of the page that can be wrong without anybody noticing: warnings, reminders, wording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeAlerts } from '../src/engine/alerts.js';
import { makePlan, makeHousehold } from '../src/engine/planner.js';
import { makeRoom } from '../src/engine/room.js';
import { fold, makeCalendar } from '../src/ui/ics.js';
import { cleanSettings, decodeLink, DEFAULTS, encodeLink } from '../src/settings.js';
import { fakeSeries } from './helpers.js';

const plan = (weather, household = {}) => makePlan(fakeSeries(72, () => weather), 24, makeRoom(), makeHousehold(household));
const ids = (p, options) => makeAlerts(p, options).map((a) => a.id);

test('dangerous heat comes first, whatever the plan does', () => {
  const list = makeAlerts(plan({ temp: 39, dayMean: 39 }), { fire: true });
  assert.equal(list[0].id, 'heat');
  assert.equal(list[0].level, 'danger');
});
test('a stove always brings the carbon monoxide warning', () => {
  assert.ok(ids(plan({}), { fire: true }).includes('fire'));
  assert.ok(!ids(plan({})).includes('fire'));
});
test('heavy smog says that a shut window is not enough', () => {
  assert.ok(ids(plan({ pm25: 300 })).includes('smog'));
  assert.ok(!ids(plan({ pm25: 8 })).includes('smog'));
});
test('opening a window near a small child asks for a guard', () => {
  assert.ok(ids(plan({ pm25: 2, temp: 21 }, { profile: 'baby', out: null })).includes('child'));
  assert.ok(!ids(plan({ pm25: 2, temp: 21 }, { profile: 'anyone', out: null })).includes('child'));
});

const event = { start: Date.UTC(2026, 0, 30, 15, 0) / 1000, minutes: 10, title: 'Проветри 10 минути; сега, моля', text: 'Това е оценка от модел, не медицински съвет.\nhttps://example.org/' };
test('the calendar file follows the standard', () => {
  const file = makeCalendar([event], { now: event.start, name: 'Ajar, Sofia' });
  assert.ok(file.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && file.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(file), 'every line ends with CRLF');
  assert.ok(file.includes('DTSTART:20260130T150000Z') && file.includes('DTEND:20260130T151000Z'));
  for (const line of file.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  const whole = file.replace(/\r\n /g, '');
  assert.ok(whole.includes('SUMMARY:Проветри 10 минути\\; сега\\, моля'));
  assert.ok(whole.includes('съвет.\\nhttps://example.org/'));
  assert.equal(file.match(/^BEGIN:/gm).length, file.match(/^END:/gm).length);
});
test('folding keeps every letter', () => {
  const line = 'DESCRIPTION:' + 'Щъркел с прозорец 🪟 '.repeat(12);
  assert.equal(fold(line).replace(/\r\n /g, ''), line);
});

test('a link brings back the same city and the same room', () => {
  const settings = { ...DEFAULTS, profile: 'baby', level: 'top', away: false, fire: true, floor: 22, cleaner: 200 };
  const place = { name: 'Kraków', lat: 50.0614, lon: 19.9366 };
  const back = decodeLink(`#${encodeLink({ settings, live: true, place })}`);
  assert.deepEqual(back.settings, settings);
  assert.deepEqual(back.place, { name: 'Kraków', region: '', lat: 50.06, lon: 19.94 });
});
test('a broken or hostile link cannot break the page', () => {
  assert.equal(decodeLink('#at=abc,def'), null);
  assert.equal(decodeLink('#day=__proto__', ['sofia']), null);
  const { settings } = decodeLink('#day=sofia&floor=1e9&bed=7&wake=7&profile=<script>&people=-4&cleaner=NaN', ['sofia']);
  assert.equal(settings.floor, 45);
  assert.equal(settings.people, 1);
  assert.equal(settings.profile, DEFAULTS.profile);
  assert.equal(settings.cleaner, 0);
  assert.notEqual(settings.bed, settings.wake);
  assert.deepEqual(cleanSettings(undefined), DEFAULTS);
});
