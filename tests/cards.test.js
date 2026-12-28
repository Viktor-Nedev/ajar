import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, WORDS } from '../src/i18n/words.js';
import { qrSvg } from '../src/ui/qr.js';
import { makeCalendar } from '../src/ui/ics.js';
import { bestAiring, kindOf, shutAround } from '../src/engine/best.js';
import { CITIES } from '../src/data/cities.js';
import { packCity, planCity } from '../src/data/feed.js';
import { readFile } from 'node:fs/promises';
import { toSeries } from '../src/data/openmeteo.js';

/** Reads a code of up to version 6 back from its picture, without correcting errors: nothing here is damaged. */
function readQr(svg) {
  const n = Number(svg.match(/viewBox="0 0 (\d+)/)[1]) - 8; const at = Array.from({ length: n }, () => Array(n).fill(0));
  for (const [, x, y, w] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) for (let i = 0; i < Number(w); i++) at[Number(y) - 4][Number(x) - 4 + i] = 1;
  const version = (n - 17) / 4; const align = version > 1 ? [n - 7, n - 7] : null;
  const format = [0, 1, 2, 3, 4, 5].map((c) => at[8][c]).concat(at[8][7], at[8][8], at[7][8], [5, 4, 3, 2, 1, 0].map((r) => at[r][8])).reduce((a, b) => a * 2 + b, 0) ^ 0b101010000010010;
  const level = 'MLHQ'[format >> 13]; const mask = (format >> 10) & 7;
  const flip = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2][mask];
  const fixed = (r, c) => (r < 9 && c < 9) || (r < 9 && c >= n - 8) || (r >= n - 8 && c < 9) || r === 6 || c === 6 || (align && Math.abs(r - align[0]) < 3 && Math.abs(c - align[1]) < 3);
  const bits = []; let up = true;
  for (let right = n - 1; right > 0; right -= 2) { if (right === 6) right--; for (let k = 0; k < n; k++) { const r = up ? n - 1 - k : k; for (const c of [right, right - 1]) if (!fixed(r, c)) bits.push(at[r][c] ^ (flip(r, c) === 0 ? 1 : 0)); } up = !up; }
  const words = []; for (let i = 0; i + 8 <= bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const blocks = { L: [0, [19], [34], [55], [80], [108], [68, 68]], M: [0, [16], [28], [44], [32, 32], [43, 43], [27, 27, 27, 27]] }[level][version];
  const parts = blocks.map(() => []); let k = 0; for (let i = 0; i < Math.max(...blocks); i++) blocks.forEach((size, b) => { if (i < size) parts[b].push(words[k++]); });
  const data = parts.flat(); assert.equal(data[0] >> 4, 4, 'byte mode'); const length = ((data[0] & 15) << 4) | (data[1] >> 4);
  return new TextDecoder().decode(new Uint8Array(Array.from({ length }, (_, i) => ((data[i + 1] & 15) << 4 | (data[i + 2] >> 4)) & 255).map((v, i) => ((data[i + 1] & 15) << 4) | (data[i + 2] >> 4))));
}

test('the code on a card can be read back, letter for letter', () => {
  for (const level of ['L', 'M']) for (const link of ['https://viktor-nedev.github.io/ajar/#day=krakow&profile=older&level=top', 'https://viktor-nedev.github.io/ajar/#at=42.70%2C23.32&name=Sofia']) assert.equal(readQr(qrSvg(link, { level })), link);
});

test('every language says everything, and none is left half in English', () => {
  const shape = (o) => Object.keys(o).filter((k) => k !== 'now').sort().join();
  assert.ok(LANGUAGES.length >= 10);
  for (const id of LANGUAGES) {
    const w = WORDS[id]; assert.equal(shape(w), shape(WORDS.en), id); assert.equal(shape(w.act), shape(WORDS.en.act)); assert.equal(shape(w.who), shape(WORDS.en.who)); assert.equal(w.stamp.length, 2);
    assert.ok(new Intl.DateTimeFormat(w.locale).format(0)); assert.match(w.act.burst, /10/, `${id} says for how long`);
    if (id === 'en') continue;
    for (const key of ['title', 'allShut', 'fire', 'child', 'hot', 'sick', 'note', 'heat', 'smog', 'best', 'shut', 'easy', 'scan', 'ask']) assert.notEqual(w[key], WORDS.en[key], `${id}.${key}`);
  }
  for (const [id, script] of [['bg', /[а-я]/i], ['uk', /[іїєґ]/i], ['el', /[α-ω]/i]]) assert.match(JSON.stringify(WORDS[id].act), script);
});

test('a subscribed calendar asks again, and its names do not collide with another city', () => {
  const event = { start: 1_800_000_000, minutes: 10, title: 'Air, now', text: 'x' };
  const a = makeCalendar([event], { now: 0, tag: 'sofia.ajar', every: 6 }); const b = makeCalendar([event], { now: 0 });
  assert.match(a, /REFRESH-INTERVAL;VALUE=DURATION:PT6H\r\nX-PUBLISHED-TTL:PT6H/); assert.match(a, /UID:\S+@sofia\.ajar/); assert.doesNotMatch(b, /REFRESH/); assert.match(b, /@ajar\r\n/);
});

test('the best hour is one in which the plan opens the window, and a smoky day is called smoky', async () => {
  for (const [id, kind] of [['krakow', 'smog'], ['athens', 'heat']]) {
    const file = JSON.parse(await readFile(new URL(`../src/data/replay/${id}.json`, import.meta.url))); const { series, zone } = toSeries(file.air, file.weather, file);
    const start = series.findIndex((h, i) => i >= 24 && h.clock === 7); const { plans } = planCity({ series, zone }, series[start].t, 2);
    const hours = plans[0].day.hours.slice(0, 24); assert.equal(kindOf(hours), kind);
    const best = bestAiring(plans[0]); assert.notEqual(plans[0].positions[best.i], 'closed'); assert.ok(best.clock >= 6 && best.clock <= 22);
    const shut = shutAround(plans[0]); assert.ok(shut.hours >= 1 && shut.hours <= 24);
    const row = packCity(CITIES[0], { zone, plans }); assert.equal(row.plan.length, 48); assert.equal(row.dust.length, 48); assert.match(row.plan, /^[caob]+$/); assert.ok(JSON.stringify(row).length < 900);
  }
});

test('the cities are real places, each only once', () => {
  assert.ok(CITIES.length >= 60); assert.equal(new Set(CITIES.map((c) => c.id)).size, CITIES.length);
  for (const c of CITIES) { assert.ok(Math.abs(c.lat) < 70 && Math.abs(c.lon) <= 180); assert.match(c.id, /^[a-z-]+$/); assert.ok(WORDS[c.lang], c.id); }
});
