// The intercom: every link leads somewhere, everybody who answers lives here, and people find things in their own words.
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { ANSWERS, search, TOPICS } from '../src/data/answers.js';

test('every answer has a topic, a neighbour with a picture and a link that exists', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const x of ANSWERS) {
    assert.ok(TOPICS.some(([id]) => id === x.topic), x.q);
    await access(new URL(`../src/art/${x.who}-2.webp`, import.meta.url));
    if (!x.go) continue;
    if (x.go[1].startsWith('#')) assert.ok(html.includes(`id="${x.go[1].slice(1)}"`), x.go[1]); else await access(new URL(`../${x.go[1]}index.html`, import.meta.url));
  }
  for (const [id] of TOPICS) assert.equal(ANSWERS.filter((x) => x.topic === id).length, 5);
});

test('people find it in their own words', () => {
  const first = (typed) => search(typed)[0]?.q;
  assert.equal(first('mold'), 'Does a shut window not mean mould?'); assert.equal(first('PREGNANT'), 'A baby is on the way');
  assert.equal(first('hay fever'), 'The pollen is bad this week'); assert.equal(first('privacy'), 'What do you know about me?');
  assert.equal(first('noise'), 'I cannot sleep with the window open'); assert.equal(first('CO₂') ?? first('co'), first('co'));
});

test('nonsense and an empty box find nothing', () => {
  assert.deepEqual(search('   '), []); assert.deepEqual(search('xylophone'), []); assert.deepEqual(search('<b>'), search('b')); assert.ok(search('a').length <= 6);
});
