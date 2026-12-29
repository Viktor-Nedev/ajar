// Makes feeds/cities.json for the board at the square and feeds/<city>.ics to subscribe to.
// If the weather service does not answer, the files that are already published are kept.
import { mkdir, writeFile } from 'node:fs/promises';
import { BASE, connected, PUBLIC_KEY } from '../src/account/config.js';
import { CITIES } from '../src/data/cities.js';
import { DAYS, packCity, planCity } from '../src/data/feed.js';
import { dayAfter, suggest, utcDay } from '../src/data/daily.js';
import { askPast, loadMany, toSeries } from '../src/data/openmeteo.js';
import { GAME_ROOM, weighRun } from '../src/engine/game.js';
import { DEFAULTS, planFor } from '../src/store.js';
import { nextMoves } from '../src/engine/week.js';
import { WORDS } from '../src/i18n/words.js';
import { makeCalendar } from '../src/ui/ics.js';

const out = process.argv[2] ?? 'public/feeds';
const SITE = 'https://viktor-nedev.github.io/ajar/';
const now = Date.now() / 1000;
await mkdir(out, { recursive: true });

async function fresh() {
  const rows = [];
  for (let i = 0; i < CITIES.length; i += 16) {
    const group = CITIES.slice(i, i + 16);
    const answers = await loadMany(group, { days: DAYS + 1, signal: AbortSignal.timeout(60_000) });
    for (const [j, city] of group.entries()) {
      const planned = planCity(answers[j], now);
      if (planned.plans.length < DAYS) throw new Error(`Only ${planned.plans.length} days for ${city.name}.`);
      rows.push(packCity(city, planned));
      const words = WORDS[city.lang];
      const moves = nextMoves([{ room: city.name, plans: planned.plans }], now);
      const hours = new Map(planned.plans.flatMap((p) => p.day.hours.map((h) => [h.t, h])));
      const events = moves.map((m) => ({ start: m.t, minutes: m.position === 'burst' ? 10 : 15, title: `${words.title}: ${words.act[m.position]}`, text: `PM2.5 ${Math.round(hours.get(m.t).pm25)} µg/m³, ${Math.round(hours.get(m.t).temp)}°. ${words.note} ${SITE}` }));
      await writeFile(`${out}/${city.id}.ics`, makeCalendar(events, { now, name: `Ajar, ${city.name}`, tag: `${city.id}.ajar`, every: 6 }));
    }
  }
  await writeFile(`${out}/cities.json`, JSON.stringify({ made: Math.round(now), days: DAYS, cities: rows }));
  console.log(`${rows.length} cities, ${DAYS} days`);
}

async function kept() {
  for (const name of ['cities.json', ...CITIES.map((c) => `${c.id}.ics`)]) {
    const answer = await fetch(`${SITE}feeds/${name}`, { signal: AbortSignal.timeout(20_000) });
    if (!answer.ok) throw new Error(`No published ${name}.`);
    await writeFile(`${out}/${name}`, new Uint8Array(await answer.arrayBuffer()));
  }
  console.log('Kept the files that are already published.');
}

try { await fresh(); } catch (error) {
  console.warn(`No new feeds: ${error.message}`);
  await kept().catch((e) => console.warn(`${e.message} The board will ask for the weather itself.`));
}

/* The game of the day: yesterday, today and the two days after. A day that is already out never changes. */
const WANT = 20; // how much worse the worst habit has to be than Ajar, or there is nothing to play for
async function daily() {
  const today = utcDay(); const days = [-1, 0, 1, 2].map((n) => dayAfter(today, n));
  const old = await fetch(`${SITE}feeds/daily.json`, { signal: AbortSignal.timeout(20_000) }).then((r) => (r.ok ? r.json() : null), () => null);
  const made = {};
  for (const day of days) {
    if (old?.[day]) { made[day] = old[day]; continue; }
    let best = null;
    for (let n = 0; n < 12 && (best?.gap ?? 0) < WANT; n += 1) {
      const { city, date } = suggest(day, n);
      try {
        const { air, weather } = await askPast(city, dayAfter(date, -1), dayAfter(date, 2), { signal: AbortSignal.timeout(30_000) });
        const { series } = toSeries(air, weather, city); const start = series.findIndex((h, i) => i >= 24 && h.clock === 7);
        if (start < 0 || series.length - start < 26) continue;
        const plan = planFor({ ...DEFAULTS, ...GAME_ROOM }, { series, start });
        const sum = (run) => weighRun(plan.day, run.hours).at(-1); const habits = Object.values(plan.habits).map((run) => sum(run) - sum(plan.run)); const gap = Math.min(Math.max(...habits), 3 * Math.min(...habits)); // no habit may be nearly as good
        if (gap > (best?.gap ?? 5)) best = { gap, day: { name: city.name, lat: city.lat, lon: city.lon, date, air: { hourly: slim(air.hourly) }, weather: { timezone: weather.timezone, hourly: slim(weather.hourly) } } };
      } catch (error) { console.warn(`${day}: ${city.name}, ${date}: ${error.message}`); }
    }
    if (best) { made[day] = best.day; console.log(`${day}: ${best.day.name}, ${best.day.date}, worth ${best.gap.toFixed(1)}`); }
  }
  if (Object.keys(made).length) await writeFile(`${out}/daily.json`, JSON.stringify(made));
}
const slim = (hourly) => Object.fromEntries(Object.entries(hourly).filter(([k]) => !k.endsWith('_pollen')));
await daily().catch((error) => console.warn(`No game of the day: ${error.message}`));

/* A free database falls asleep when nobody comes. This is the sign of life. */
if (connected) await fetch(`${BASE}/rest/v1/rpc/ping`, { method: 'POST', headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(20_000) }).then((r) => console.log(`The database says ${r.status}`), (error) => console.warn(`The database is silent: ${error.message}`));
