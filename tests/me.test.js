import test from 'node:test';
import assert from 'node:assert/strict';
import { anybody, cleanFace, DOORS, drawFace, drawSitting, PARTS, PLAIN } from '../src/avatar/face.js';
import { cleanMe, cleanName, forgetAll, allKept } from '../src/account/me.js';
import { cleanNick, FIRST, freshNick, nickName, SECOND } from '../src/account/nick.js';

test('a face from somebody else is never trusted', () => {
  assert.deepEqual(cleanFace(null), PLAIN); assert.deepEqual(cleanFace(['<b>', -1, 99, 1.5]).slice(0, 4), PLAIN.slice(0, 4));
  assert.equal(PARTS.length, PLAIN.length); assert.equal(PARTS.at(-1).size, DOORS.length); assert.ok(PARTS.length <= 16);
});
test('every choice can be drawn, standing and sitting', () => {
  PARTS.forEach(({ size }, i) => { for (let v = 0; v < size; v += 1) { const face = PLAIN.map((x, k) => (k === i ? v : x)); for (const svg of [drawFace(face), drawSitting(face)]) assert.ok(!/NaN|undefined/.test(svg) && svg.endsWith('</svg>'), `${i}:${v}`); } });
  for (let i = 0; i < 300; i += 1) { const face = anybody(); assert.deepEqual(cleanFace(face), face); assert.ok(!/NaN|undefined/.test(drawFace(face))); }
});
test('a nickname is two ready words and a number', () => {
  assert.equal(nickName([0, 0, 42]), 'Blue Pigeon 42'); assert.deepEqual(cleanNick(['x', 500, -4]), [0, 0, 0]);
  for (let i = 0; i < 200; i += 1) { const n = freshNick(); assert.deepEqual(cleanNick(n), n); } assert.ok(FIRST.length < 100 && SECOND.length < 100);
});
test('names lose brackets, hidden letters and everything after 24', () => {
  assert.equal(cleanName('  <Maya>\u202e  Lee '), 'Maya Lee'); assert.equal(cleanName('a'.repeat(60)).length, 24); assert.equal(cleanMe({ name: 7, pins: ['bell', 'evil'], since: 'x' }).since, null);
  assert.deepEqual(cleanMe({ pins: ['bell', 'evil'] }).pins, ['bell']);
});
test('the key to the database is never part of the file, and clearing takes only what is ours', () => {
  const map = new Map([['ajar:me:v1', '{"a":1}'], ['ajar:key', '"secret"'], ['other', '1'], ['ajar:v1', '{}']]);
  const store = { get length() { return map.size; }, key: (i) => [...map.keys()][i], getItem: (k) => map.get(k), removeItem: (k) => map.delete(k) };
  assert.deepEqual(Object.keys(allKept(store)), ['ajar:me:v1', 'ajar:v1']); forgetAll(store); assert.deepEqual([...map.keys()], ['other']);
});
