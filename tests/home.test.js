import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanHome, home, ROOMS, settingsOf } from '../src/home.js';
import { specOf } from '../src/store.js';

test('a broken home in the storage becomes a usable one', () => {
  for (const raw of [null, 'oops', 7, [], { rooms: 3, events: 'frying', second: { place: {} }, diary: { today: {} } }]) {
    const h = cleanHome(raw);
    assert.deepEqual(Object.keys(h.rooms), ROOMS.map((r) => r.id)); assert.deepEqual(h.events, []); assert.equal(h.second, null); assert.deepEqual(h.diary, {});
  }
});

test('the home that was written down is the home that comes back', () => {
  const kept = { rooms: { study: { on: true, patch: { window: 'large' } }, bedroom: { on: false, patch: {} } }, events: ['frying', 'fireworks'], second: { who: 'x'.repeat(50), place: { name: 'Varna', lat: 43.2, lon: 27.9 }, settings: { profile: 'older' } }, diary: { '2026-12-28': { sleep: 2, cough: 9, note: 'windy', dust: 12 } } };
  const h = cleanHome(JSON.parse(JSON.stringify(kept)));
  assert.equal(h.rooms.study.on, true); assert.equal(h.rooms.bedroom.on, true, 'the bedroom cannot be switched off'); assert.deepEqual(h.events, ['frying']);
  assert.equal(h.second.who.length, 30); assert.equal(h.second.settings.profile, 'older'); assert.deepEqual(h.diary['2026-12-28'], { sleep: 2, cough: null, note: 'windy', dust: 12 });
});

test('every room has its own answers and its own events', () => {
  Object.assign(home, cleanHome({ events: ['frying', 'shower'], rooms: { kitchen: { on: true, patch: { level: 'ground' } } } }));
  assert.deepEqual(settingsOf('kitchen').events, ['frying']); assert.equal(settingsOf('kitchen').level, 'ground'); assert.equal(settingsOf('kitchen').sleeps, false);
  assert.deepEqual(settingsOf('bedroom').events, ['shower']); assert.equal(settingsOf('child').profile, 'asthma');
  const { room, household } = specOf({ ...settingsOf('living'), leak: 57 });
  assert.equal(room.ach, 0.57); assert.equal(household.sleeps, false);
});
