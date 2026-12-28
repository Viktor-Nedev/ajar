// Makes feeds/cities.json for the board at the square and feeds/<city>.ics to subscribe to.
// If the weather service does not answer, the files that are already published are kept.
import { mkdir, writeFile } from 'node:fs/promises';
import { CITIES } from '../src/data/cities.js';
import { DAYS, packCity, planCity } from '../src/data/feed.js';
import { loadMany } from '../src/data/openmeteo.js';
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
