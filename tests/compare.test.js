import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { hoursApart, whyDifferent } from '../src/engine/compare.js';
import { DEFAULTS } from '../src/settings.js';

const flat = (name, set) => ({ name, set: { ...DEFAULTS, ...set } });

test('the same person gives no reasons', () => {
  assert.deepEqual(whyDifferent(flat('Ada', {}), flat('Ada', {})), []);
});

test('the roof is named for whoever lives under it, in both orders', () => {
  const top = flat('Elena', { level: 'top' }); const mid = flat('Mila', { level: 'middle' });
  for (const pair of [[top, mid], [mid, top]]) assert.match(whyDifferent(...pair)[0], /^Elena lives right under the roof/);
});

test('no more than three reasons, and "your room" for the visitor', () => {
  const a = flat('You', { level: 'top', away: true, awayFrom: 8, awayTo: 16, people: 3, profile: 'asthma', bed: 21 });
  const b = flat('Mr Petrov', { level: 'ground', away: false, people: 1, profile: 'heart', bed: 23 });
  const list = whyDifferent(a, b);
  assert.equal(list.length, 3);
  assert.ok(list.every((t) => !t.includes("You's")));
});

test('hours apart counts only the hours of the plan', () => {
  const day = (x) => ({ positions: Array.from({ length: 24 }, (_, i) => (i < x ? 'open' : 'closed')) });
  assert.equal(hoursApart(day(5), day(2)), 3);
  assert.equal(hoursApart(day(5), day(5)), 0);
});

test('every language on the fridge has what the card needs', async () => {
  const { WORDS, LANGUAGES } = await import('../src/i18n/words.js');
  assert.equal(LANGUAGES.length, 12);
  for (const id of LANGUAGES) for (const key of ['name', 'title', 'act', 'who', 'fire', 'child', 'sick', 'note', 'stamp', 'scan']) assert.ok(WORDS[id][key], `${id} ${key}`);
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /English or Bulgarian/);
});
