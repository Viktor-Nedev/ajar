import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { anybody, cleanFace, DOORS, layers, PARTS, PLAIN } from '../src/avatar/face.js';
import { PLACE } from '../src/avatar/parts.js';
import { cleanMe, cleanName, forgetAll, allKept } from '../src/account/me.js';
import { cleanNick, FIRST, freshNick, nickName, SECOND } from '../src/account/nick.js';

test('a face from somebody else is never trusted', () => {
  assert.deepEqual(cleanFace(null), PLAIN); assert.deepEqual(cleanFace(['<b>', -1, 99, 1.5]).slice(0, 4), PLAIN.slice(0, 4));
  assert.equal(PARTS.length, PLAIN.length); assert.equal(PARTS.at(-1).size, DOORS.length); assert.ok(PARTS.length <= 16);
});
test('whatever is chosen together, every part of it is painted and has its place', async () => {
  const [face, hair, clothes, glasses, hat, beard, extra] = ['face', 'hair', 'clothes', 'glasses', 'hat', 'beard', 'extra'].map((id) => PARTS.findIndex((p) => p.id === id)); const sizes = (i) => [...Array(PARTS[i].size).keys()]; const used = new Set(); let count = 0;
  const wear = (choice) => { count += 1; const all = layers(PLAIN.map((x, i) => choice[i] ?? x)); for (const l of all) { if (l.part) used.add(l.part); assert.ok(Number.isFinite(l.down) && Object.keys(l).length > 1); } assert.equal(all.filter((l) => l.neck).length, 1); };
  for (const f of sizes(face)) for (const h of sizes(hair)) for (const t of sizes(hat)) for (const x of sizes(extra)) for (const c of sizes(clothes)) wear({ [face]: f, [hair]: h, [hat]: t, [extra]: x, [clothes]: c });
  for (const g of sizes(glasses)) for (const b of sizes(beard)) wear({ [glasses]: g, [beard]: b });
  const painted = new Set((await readdir(new URL('../src/art/face/', import.meta.url))).map((f) => f.replace('.webp', ''))); assert.ok(count > 40000);
  for (const part of used) assert.ok(PLACE[part]?.every(Number.isFinite) && painted.has(part), part); for (const part of painted) assert.ok(used.has(part), `${part} is never worn`);
});
test('a face made by chance is one that can be kept', () => { for (let i = 0; i < 300; i += 1) { const face = anybody(); assert.deepEqual(cleanFace(face), face); } });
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
