// Mr Petrov: does he have something to say everywhere, does he point at things that exist, and does he keep out of the way?
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { NEEDS, TOUR } from '../src/data/tour.js';
import { hull, lap, place, settle } from '../src/shell/spots.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const code = ['src/ui', 'src/places', 'src/shell', 'src/account', 'src/avatar'].flatMap((d) => readdirSync(new URL(`../${d}`, import.meta.url)).filter((f) => f.endsWith('.js') && !['tour.js', 'guide.js'].includes(f)).map((f) => read(`${d}/${f}`))).join('\n') + read('index.html');
const PAGES = ['building', 'home', 'nursery', 'school', 'pharmacy', 'square', 'door'];

test('there is a walk for every page, and every page can be the next one', () => {
  assert.deepEqual(Object.keys(TOUR), PAGES); assert.deepEqual(NEEDS.map(([id]) => id).sort(), [...PAGES].sort());
  for (const t of Object.values(TOUR)) { assert.ok(t.hello && t.shall && t.off.length); assert.ok(t.stops.length >= 5 && t.stops.length <= 12); assert.ok(t.stops.at(-1).fixed, 'the last stop is the way around'); }
});
test('every stop points at something that the pages really have', () => {
  for (const [page, t] of Object.entries(TOUR)) for (const selector of [...t.stops.flatMap((s) => [...s.at, ...(s.off ?? [])]), ...t.off]) for (const name of selector.match(/[.#][\w-]+/g)) {
    assert.match(code, new RegExp(name[0] === '#' ? `id="${name.slice(1)}"` : `["' .]${name.slice(1)}(?![\\w-])`), `${page}: ${selector}`);
  }
});
test('he speaks in short, plain sentences', () => {
  for (const [page, t] of Object.entries(TOUR)) for (const s of t.stops) {
    for (const text of [s.say, s.phone, s.todo].filter(Boolean)) { assert.ok(text.length <= 260, `${page}, ${s.name}: ${text.length} letters`); assert.ok(/[.?!”]$/.test(text)); assert.ok(!/[—;]/.test(text)); for (const line of text.split(/[.?!]\s/)) assert.ok(line.split(' ').length <= 26, `${page}, ${s.name}: ${line}`); }
    assert.ok(s.name.length <= 28, s.name); if (s.todo) assert.ok(s.todo.length <= 60, s.todo);
  }
  const names = Object.values(TOUR).flatMap((t) => t.stops.filter((s) => !s.fixed).map((s) => s.name)); assert.equal(new Set(names).size, names.length);
});
test('the card stays at home when it is in nobody’s way', () => {
  const card = place([400, 200], [20, 0, 1600, 800], [[900, 100, 1500, 700]]); assert.deepEqual([card.x, card.y, card.over], [20, 600, 0]);
});
test('the card moves aside for the thing it talks about', () => {
  const thing = [20, 560, 600, 790]; const card = place([400, 200], [20, 0, 1600, 800], [thing]);
  assert.equal(lap([card.x, card.y, card.x + 400, card.y + 200], thing), 0); assert.ok(card.x >= 20 && card.y >= 0 && card.x + 400 <= 1600 && card.y + 200 <= 800);
});
test('the page scrolls until the thing and the card both fit, and never past its ends', () => {
  const at = settle({ box: [300, 2000, 1400, 2400], size: [450, 250], view: [20, 0, 1660, 840], up: 1000, down: 5000 });
  assert.equal(at.over, 0); assert.ok(at.there[1] >= 58 && at.there[3] <= 840); assert.equal(Math.round(at.there[3] - at.there[1]), 400);
  const end = settle({ box: [300, 700, 1400, 1100], size: [450, 250], view: [20, 0, 1660, 840], up: 1000, down: 120 }); assert.ok(end.by <= 120);
  const roof = settle({ box: [40, 400, 600, 480], size: [450, 250], view: [20, 0, 1660, 840], up: 0, down: 0 }); assert.ok(roof.by === 0);
});
test('something taller than the window begins at the top, under the pigeon', () => {
  const at = settle({ box: [300, 3000, 1400, 4200], size: [450, 250], view: [20, 0, 1660, 840], up: 3000, down: 5000 }); assert.equal(at.there[1], 58); assert.equal(at.there[3], 840);
});
test('one frame goes around several things', () => { assert.deepEqual(hull([[10, 20, 30, 40], [5, 25, 28, 90]]), [5, 20, 30, 90]); });
