// Does the model agree with measured homes? Outdoor dust, weather and the real window go in, indoor dust comes out,
// and we compare it with the sensor that stood in the room.
//
// Data: Van Rooyen et al., "Longitudinal environmental and ventilation practice data from seven occupied homes in
// England", Mendeley Data, V2, doi:10.17632/47gjkbm29h.2, CC BY 4.0. It is not in this repository. Download the
// "data_unprocessed" files of homes 5 and 7 into <folder>/p5 and <folder>/p7, then:
// Usage: node tools/validate.mjs <folder>
//
// Three questions:
//  1. Dust, with the outdoor sensor of the home as input: is the physics right?
//  2. Dust, with the CAMS model from Open-Meteo as input: what does a visitor of the site get?
//  3. How fast does a room really air? When CO2 falls smoothly the slope is the air change, window open or shut.
import { readFile, writeFile } from 'node:fs/promises';
import { airChanges } from '../src/engine/airflow.js';
import { CO2_OUT, POLLUTANTS, STEP_H } from '../src/engine/constants.js';
import { makeRoom, relax } from '../src/engine/room.js';

const folder = process.argv[2];
if (!folder) { console.error('Where is the data? node tools/validate.mjs <folder>'); process.exit(1); }

// These two homes have an air sensor outside, one in the living room, and notes on which magnet sits on which window.
// (Home 3 has the sensors but the notes do not say which magnet is which, so it is left out.)
// The magnet loggers write 1 when the magnet is near, so 1 is a shut window: in home 7 every window and the front
// door read 1 for 97 to 100% of November to March.
// Columns are counted from 1 after the time stamp, as in the logger files. `openings` are the magnets in the living room.
const HOMES = [
  { id: 'p5', name: 'Flat in central London', rooms: [{ co2: 33, magnets: ['210622_EI130840.csv'] }], log: 'K01830-12194.csv', out: 0, in: 20, openings: ['210622_EI130800.csv', '210622_EI130834.csv'] },
  { id: 'p7', name: 'Terraced house in London', rooms: [
    { co2: 23, magnets: ['220429_EI130815.csv', '220429_EI130814.csv'], room: { floor: 12.4, ceiling: 2.05, window: { width: 0.78, height: 1.16 } } }, // tilt and turn, two of them
    { co2: 26, magnets: ['220429_EI130816.csv'], room: { floor: 9.6, ceiling: 2.05, window: { width: 0.78, height: 1.37 } } },
  ], log: 'K01830-12197.csv', out: 10, in: 0, openings: ['220429_EI130824.csv'] },
];
const CELL = { temp: 1, rh: 2, co2: 3, pm1: 4, pm25: 5 };
const when = (day, time) => { const [d, m, y] = day.split('/').map(Number); const [h, i] = time.split(':').map(Number); return Date.UTC(y, m - 1, d, h, i) / 1000; };
const lines = async (file) => (await readFile(`${folder}/${file}`, 'utf8')).replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
const number = (text) => { const n = parseFloat((text ?? '').replace(/"/g, '')); return Number.isFinite(n) ? n : null; };

const day = (t) => new Date(t * 1000).toISOString().slice(0, 10);
async function cams(from, to) {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=51.52&longitude=-0.13&timeformat=unixtime&timezone=UTC&hourly=pm2_5&start_date=${day(from)}&end_date=${day(to)}`;
  const { hourly } = await (await fetch(url)).json();
  return new Map(hourly.time.map((t, i) => [t / 3600, hourly.pm2_5[i]]));
}

async function read(home) {
  const log = new Map();
  for (const line of await lines(`${home.id}/${home.log}`)) {
    if (!/^\d\d\/\d\d\/\d{4} /.test(line)) continue;
    const cells = line.split(',');
    const [day, time] = cells[0].split(' ');
    const pick = (base) => Object.fromEntries(Object.entries(CELL).map(([k, c]) => [k, number(cells[base + c])]));
    log.set(Math.round(when(day, time) / 300) * 300, { out: pick(home.out), in: pick(home.in), co2: home.rooms.map((r) => number(cells[r.co2])) });
  }
  const switches = (files) => Promise.all(files.map(async (file) => (await lines(`${home.id}/${file}`)).slice(1).map((l) => { const [d, t, s] = l.split(','); return [when(d, t), Number(s) < 0.5]; })));
  const magnets = await switches(home.openings);
  const bedrooms = await Promise.all(home.rooms.map((r) => switches(r.magnets)));
  const wind = new Map();
  for (const line of await lines(`${home.id}/weather.csv`)) {
    const c = line.split(',').map((x) => x.trim());
    const m = /^(\d\d\/\d\d\/\d{4}) (\d\d:\d\d)/.exec(c[0]);
    if (m && c[10] !== '') wind.set(Math.floor(when(m[1], m[2]) / 3600), Number(c[10]) * 0.514); // knots
  }
  const days = [...log.keys()].sort((a, b) => a - b);
  return { log, magnets, bedrooms, wind, cams: await cams(days[0], days.at(-1)) };
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const correlation = (a, b) => { const [ma, mb] = [mean(a), mean(b)]; let x = 0; let y = 0; let z = 0; a.forEach((v, i) => { x += (v - ma) * (b[i] - mb); y += (v - ma) ** 2; z += (b[i] - mb) ** 2; }); return x / Math.sqrt(y * z); };

/** Follows a list of magnets through time: is any of them open at t? */
const follow = (magnets) => { const at = magnets.map(() => 0); return (t) => magnets.some((list, k) => { while (at[k] + 1 < list.length && list[at[k] + 1][0] <= t) at[k]++; return list[at[k]][1]; }); };

/**
 * Slopes of ln(CO2 - 425) over stretches of 25 minutes that fall smoothly, with the window in one state. Next to each
 * slope stands what our model says for the same minutes. Fast airings are over before 25 minutes, so the list of
 * open windows leans towards slow ones.
 */
function airings(log, magnets, column, wind, room) {
  const isOpen = follow(magnets);
  const points = [...log].sort((a, b) => a[0] - b[0]).map(([t, m]) => ({ t, c: m.co2[column], open: isOpen(t), tIn: m.in.temp, tOut: m.out.temp }));
  const found = { open: [], shut: [] };
  const SPAN = 6;
  for (let i = 0; i + SPAN <= points.length; i++) {
    const part = points.slice(i, i + SPAN);
    if (part.at(-1).t - part[0].t !== (SPAN - 1) * 300 || part.some((p) => p.c === null || p.c < 500 || p.open !== part[0].open)) continue;
    if (part[0].c < 800 || part.at(-1).c > part[0].c - 60) continue;
    const x = part.map((p) => (p.t - part[0].t) / 3600); const y = part.map((p) => Math.log(p.c - CO2_OUT));
    const r = correlation(x, y);
    if (r > -0.98) continue;
    const mx = mean(x); const my = mean(y);
    const slope = x.reduce((sum, v, k) => sum + (v - mx) * (y[k] - my), 0) / x.reduce((sum, v) => sum + (v - mx) ** 2, 0);
    const { t, tIn, tOut, open } = part[2];
    const guess = airChanges(open ? 'ajar' : 'closed', room, wind.get(Math.floor(t / 3600)) ?? 3.5, tIn ?? 21, tOut ?? 10).total;
    found[open ? 'open' : 'shut'].push({ ach: -slope, guess, wind: wind.get(Math.floor(t / 3600)), dt: tIn - tOut });
    i += SPAN - 1;
  }
  return found;
}

const rows = [];
const slopes = { open: [], shut: [] };
for (const home of HOMES) {
  const { log, magnets, bedrooms, wind, cams: town } = await read(home);
  bedrooms.forEach((list, i) => { const f = airings(log, list, i, wind, makeRoom(home.rooms[i].room)); for (const k of ['open', 'shut']) slopes[k].push(...f[k].map((x) => ({ home: home.id, room: i, ...x }))); });
  const isOpen = follow(magnets);
  const room = makeRoom({ floor: 22 });
  let dust = null; let far = null; let last = 0; let warm = 0;
  let bin = null;
  const close = () => { if (bin && bin.n >= 10) rows.push({ home: home.id, t: bin.h * 3600, clock: bin.h % 24, model: bin.model / bin.n, far: bin.far / bin.n, cloud: bin.cloud / bin.n, real: bin.real / bin.n, out: bin.out / bin.n, open: bin.open / bin.n }); bin = null; };
  for (const [t, m] of [...log].sort((a, b) => a[0] - b[0])) {
    const open = isOpen(t);
    if ([m.out.pm25, m.in.pm25, m.out.temp, m.in.temp].some((x) => x === null)) { dust = null; continue; }
    if (dust === null || t - last > 900) { dust = m.in.pm25; far = dust; warm = 0; close(); }
    last = t; warm++;
    const ach = airChanges(open ? 'ajar' : 'closed', room, wind.get(Math.floor(t / 3600)) ?? 3.5, m.in.temp, m.out.temp);
    const { p, k } = POLLUTANTS.pm25;
    dust = relax(dust, (ach.cracks * p + ach.opening) * m.out.pm25, ach.total + k, STEP_H);
    const cloud = town.get(Math.floor(t / 3600)) ?? null;
    far = cloud === null ? far : relax(far, (ach.cracks * p + ach.opening) * cloud, ach.total + k, STEP_H);
    if (warm < 72) continue; // six hours to forget where it started
    const h = Math.floor(t / 3600);
    if (bin?.h !== h) { close(); bin = { h, n: 0, model: 0, far: 0, cloud: 0, real: 0, out: 0, open: 0 }; }
    bin.n++; bin.model += dust; bin.far += far; bin.cloud += cloud ?? 0; bin.real += m.in.pm25; bin.out += m.out.pm25; bin.open += open;
  }
  close();
}

// At night nobody fries or lights candles, so what is inside came through the window or the cracks.
const quiet = rows.filter((r) => r.clock >= 1 && r.clock < 6);
const score = (list, guess = 'model', input = 'out') => ({
  hours: list.length, outside: mean(list.map((r) => r[input])), real: mean(list.map((r) => r.real)), model: mean(list.map((r) => r[guess])),
  error: median(list.map((r) => Math.abs(r[guess] - r.real))), naive: median(list.map((r) => Math.abs(r[input] - r.real))),
  r: correlation(list.map((r) => r[guess]), list.map((r) => r.real)),
});
const show = (name, s) => console.log(name.padEnd(30), Object.entries(s).map(([k, v]) => `${k} ${k === 'hours' ? v : v.toFixed(2)}`).join('  '));
for (const { id } of HOMES) {
  const nights = quiet.filter((r) => r.home === id);
  show(`${id} night, own sensor`, score(nights));
  show(`${id} night, CAMS`, score(nights, 'far', 'cloud'));
}
show('all nights, own sensor', score(quiet));
show('all nights, CAMS', score(quiet, 'far', 'cloud'));
const middle = (list) => { const s = [...list].sort((a, b) => a - b); return [0.25, 0.5, 0.75].map((q) => s[Math.floor(q * s.length)]?.toFixed(2)).join(' / '); };
for (const { id, rooms } of HOMES) rooms.forEach((_, i) => {
  for (const k of ['shut', 'open']) {
    const l = slopes[k].filter((x) => x.home === id && x.room === i);
    console.log(`air changes, ${id} bedroom ${i + 1}, ${k}`.padEnd(38), `${l.length} stretches, measured ${middle(l.map((x) => x.ach))}, model ${middle(l.map((x) => x.guess))}`);
  }
});
if (process.argv[3]) await writeFile(process.argv[3], JSON.stringify({ rows, slopes }));
