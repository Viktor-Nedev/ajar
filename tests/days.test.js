import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanPlayed, dayAfter, playedRow, squares, suggest, utcDay } from '../src/data/daily.js';
import { byDay, calendar, cleanLog, justNow, longest, schoolWeek, streak } from '../src/account/log.js';
import { joinLogs, packHome } from '../src/account/cloud.js';
import { cleanCode, sayCode } from '../src/account/family.js';
import { ALL_PINS, earned } from '../src/account/pins.js';
import { PINS, today } from '../src/account/me.js';

const at = (day, h = 12) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).getTime(); const NOW = at('2026-12-29', 20);
const list = (...days) => cleanLog(days.map((d) => ({ at: at(d), room: 'bedroom', what: 'burst' })), NOW);

test('everybody gets the same day, and it lies in the past', () => {
  assert.deepEqual(suggest('2026-12-29', 3), suggest('2026-12-29', 3)); const seen = new Set();
  for (let i = 0; i < 60; i += 1) { const day = dayAfter('2026-12-01', i); const { city, date } = suggest(day); seen.add(city.id); assert.ok(date < dayAfter(day, -13) && date > dayAfter(day, -716)); }
  assert.ok(seen.size > 25); assert.equal(dayAfter('2026-12-31'), '2027-01-01'); assert.equal(utcDay(Date.UTC(2026, 11, 29, 23, 59)), '2026-12-29');
});
test('the squares tell how it went, not what to do', () => {
  const ajar = Array(24).fill(2); assert.equal(squares(ajar, ajar), '🟩'.repeat(8)); const bad = [...ajar]; bad[4] = 30; assert.equal([...squares(bad, ajar)][1], '🟥');
  assert.deepEqual(cleanPlayed({ '2026-12-29': { points: 900, squares: '<b>', city: 'x' }, evil: { points: 1 } }), { '2026-12-29': { points: 130, squares: '', city: 'x' } });
  assert.equal(playedRow({ '2026-12-27': {}, '2026-12-28': {} }, '2026-12-29'), 2); assert.equal(playedRow({ '2026-12-27': {} }, '2026-12-29'), 0);
});
test('a day that is not over does not break a row', () => {
  assert.equal(streak(list('2026-12-26', '2026-12-27', '2026-12-28'), '2026-12-29'), 3); assert.equal(streak(list('2026-12-26', '2026-12-27', '2026-12-29'), '2026-12-29'), 1);
  assert.equal(streak([], '2026-12-29'), 0); assert.equal(longest(list('2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30', '2026-04-02')), 4); // over the change to summer time
});
test('the calendar has whole weeks and ends with this one', () => {
  const days = calendar(list('2026-12-29', '2026-12-29'), 4, '2026-12-29'); assert.equal(days.length, 28); assert.equal(days[0].day, '2026-12-07'); assert.equal(days.at(-1).day, '2027-01-03');
  assert.equal(days.find((d) => d.day === '2026-12-29').list.length, 2); assert.equal(days.filter((d) => d.future).length, 5);
});
test('a broken log is thrown away, a fresh airing can be taken back', () => {
  assert.deepEqual(cleanLog([null, { at: 'x' }, { at: 1, room: 'bedroom' }, { at: NOW, room: 'cellar' }], NOW), []); const fresh = cleanLog([{ at: NOW - 60000, room: 'kitchen', co2: 12, what: '?' }], NOW);
  assert.deepEqual(fresh[0], { at: NOW - 60000, room: 'kitchen', what: 'burst', co2: null, on: false, sent: false }); assert.ok(justNow('kitchen', fresh, NOW)); assert.equal(justNow('kitchen', fresh, NOW + 3e6), null); assert.equal(byDay(fresh).size, 1); assert.equal(today(new Date(NOW)), '2026-12-29');
});
test('pins are earned and never guessed', () => {
  assert.deepEqual(ALL_PINS.map((p) => p.id).sort(), [...PINS].sort()); assert.deepEqual(earned({ list: [] }), []);
  const week = list(...Array.from({ length: 7 }, (_, i) => dayAfter('2026-12-20', i))); week[2].on = true;
  assert.deepEqual(earned({ list: week, daily: { x: { points: 104 } }, nursery: { fixed: Array(9).fill('a') }, myths: 14, seen: ['building', 'home', 'school', 'nursery', 'pharmacy', 'square', 'door'], family: true }).sort(), [...PINS].sort());
});

test('the logbook of the class counts Monday to Friday and only the classroom', () => {
  const read = cleanLog([[at('2026-12-28', 9), 1400], [at('2026-12-28', 11), 1800], [at('2026-12-29', 9), null]].map(([t, co2]) => ({ at: t, room: 'class', co2 })).concat({ at: at('2026-12-28', 7), room: 'kitchen' }), NOW);
  const week = schoolWeek(read, '2026-12-29'); assert.deepEqual(week.map((d) => [d.count, d.co2]), [[2, 1600], [1, null], [0, null], [0, null], [0, null]]); assert.equal(week[2].future, true);
});
test('a code survives being read aloud, two logs become one', () => {
  assert.equal(cleanCode(' abcd-efgh '), 'ABCDEFGH'); assert.equal(sayCode('ABCDEFGH'), 'ABCD EFGH'); const [a, b] = [{ at: 1, room: 'kitchen' }, { at: 1, room: 'bedroom' }];
  assert.equal(joinLogs([a, b], [a]).length, 2); assert.equal(packHome({ 'ajar:log:v1': Array(400).fill(a), 'ajar:me:v1': {} })['ajar:log:v1'].length, 250); assert.ok(!('ajar:me:v1' in packHome({ 'ajar:me:v1': {} })));
});
