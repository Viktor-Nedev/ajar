// How much would the plan have helped on real past days?
// Usage: node tools/backtest.mjs          the study of 1,488 room-days (about 100 requests to Open-Meteo, cached in .cache/)
//        node tools/backtest.mjs family   the same days again for a newborn and for somebody expecting a baby
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { loadPast } from '../src/data/openmeteo.js';
import { makeRoom } from '../src/engine/room.js';
import { makeDay, makeHousehold, makePlan, play, summarize } from '../src/engine/planner.js';

const CITIES = [
  ['Sofia', 42.7, 23.32], ['Pernik', 42.6, 23.03], ['Skopje', 42.0, 21.43], ['Sarajevo', 43.85, 18.41],
  ['Kraków', 50.06, 19.94], ['Milan', 45.46, 9.19], ['Athens', 37.98, 23.73], ['Madrid', 40.42, -3.7],
  ['Toronto', 43.65, -79.38], ['Los Angeles', 34.05, -118.24], ['Delhi', 28.61, 77.21], ['Santiago', -33.45, -70.67],
];
const SEASONS = { december: ['2025-12-01', '2026-03-03'], june: ['2026-06-01', '2026-09-03'] };
const EVERY = 3; // every third day, so that neighbouring days do not count twice
const HOMES = {
  asthma: { household: { profile: 'asthma', people: 2, out: [8, 16] }, room: {} },
  older: { household: { profile: 'older', people: 1 }, room: { topFloor: true } },
};

// The same rooms and habits as in the nursery. Counted on their own, so that the first study stays what it was.
const FAMILY = {
  baby: { household: { profile: 'baby', people: 3 }, room: {} },
  pregnant: { household: { profile: 'pregnant', people: 2 }, room: {} },
};
const family = (workerData?.family ?? process.argv[2] === 'family');

const pick = (s) => ({
  pm25: s.pm25, stale: s.staleHours, co2: s.co2Night, night: s.nightMax, max: s.tempMax, min: s.tempMin, actions: s.actions, cost: s.cost,
  damp: s.dampHours, pollen: s.pollen,
});

/** A forecast that is wrong the way forecasts are: too high or low for hours on end, and late or early. */
function spoil(series, random) {
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let dust = normal(); let warmth = normal();
  const late = Math.round(normal() * 1.2);
  return series.map((hour, i) => {
    dust = 0.92 * dust + Math.sqrt(1 - 0.92 ** 2) * normal();
    warmth = 0.95 * warmth + Math.sqrt(1 - 0.95 ** 2) * normal();
    const from = series[Math.min(series.length - 1, Math.max(0, i - late))];
    const factor = Math.exp(0.4 * dust);
    return { ...hour, pm25: from.pm25 * factor, no2: from.no2 * factor, o3: from.o3, temp: from.temp + 1.5 * warmth };
  });
}

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const wait = (seconds) => new Promise((resolve) => { setTimeout(resolve, seconds * 1000); });

/** Open-Meteo is free for everyone, so go slowly and step back when it asks us to. */
async function patiently(ask) {
  for (let attempt = 0; ; attempt++) {
    try { return await ask(); } catch (error) {
      if (attempt >= 4 || !/429|5\d\d/.test(error.message)) throw error;
      console.log('Asked to slow down, waiting a minute.');
      await wait(61);
    }
  }
}

async function past(name, lat, lon, season) {
  const file = new URL(`../.cache/${name}-${season}-2.json`, import.meta.url);
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { /* not cached yet */ }
  const data = await patiently(() => loadPast({ lat, lon }, ...SEASONS[season]));
  await mkdir(new URL('../.cache/', import.meta.url), { recursive: true });
  await writeFile(file, JSON.stringify(data));
  return data;
}

async function runCity([name, lat, lon], season) {
  const { series } = await past(name, lat, lon, season);
  const rows = [];
  const random = seeded([...`${name}${season}`].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  let day = 0;
  for (let i = 24; i + 30 < series.length; i++) {
    if (series[i].clock !== 7) continue;
    if (day++ % EVERY) continue;
    for (const [home, spec] of Object.entries(family ? FAMILY : HOMES)) {
      const room = makeRoom(spec.room); const household = makeHousehold(spec.household);
      const plan = makePlan(series, i, room, household);
      const wrong = makePlan(spoil(series, random), i, room, household);
      const real = makeDay(series, i, room, household);
      rows.push({
        city: name, season, home, t: series[i].t,
        plan: pick(plan.summary), spoiled: pick(summarize(real, play(real, wrong.run.positions))),
        ajar: pick(plan.habits.ajar.summary), closed: pick(plan.habits.closed.summary), routine: pick(plan.habits.routine.summary),
      });
    }
  }
  return rows;
}

if (!isMainThread) {
  parentPort.on('message', async ([city, season]) => parentPort.postMessage(await runCity(city, season)));
} else {
  const jobs = CITIES.flatMap((city) => Object.keys(SEASONS).map((season) => [city, season]));
  // Download one by one first. Later runs read the cache and skip this.
  for (const [[name, lat, lon], season] of jobs) {
    const started = Date.now();
    await past(name, lat, lon, season);
    if (Date.now() - started > 200) await wait(1.5);
  }
  const rows = [];
  const size = Math.max(2, Math.min(8, availableParallelism() - 2));
  await Promise.all(Array.from({ length: size }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { family } });
    const next = () => { const job = jobs.shift(); if (job) worker.postMessage(job); else { worker.terminate(); resolve(); } };
    worker.on('message', (part) => { rows.push(...part); next(); });
    worker.on('error', reject);
    next();
  })));
  await writeFile(new URL(`../.cache/rows${family ? '-family' : ''}.json`, import.meta.url), JSON.stringify(rows));
  const { report, readRows } = await import('./report.mjs');
  await report(await readRows('rows'), await readRows('rows-family'));
}
