// Turns the rows of the backtest into docs/backtest.md and the numbers shown on the site.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const sd = (list) => { const m = mean(list); return Math.sqrt(mean(list.map((x) => (x - m) ** 2))); };
const pct = (a, b) => Math.round((1 - a / b) * 100);
const f1 = (x) => x.toFixed(1);

export const readRows = async (name) => { try { return JSON.parse(await readFile(new URL(`../.cache/${name}.json`, import.meta.url), 'utf8')); } catch { return []; } };
const DUSTY = (r) => r.ajar.pm25 > 25; const HOT = (r) => r.closed.night > 27;

export async function report(rows, family = []) {
  const avg = (list, who, key) => mean(list.map((r) => r[who][key]).filter(Number.isFinite));
  const names = [['plan', 'Ajar plan'], ['spoiled', 'Ajar plan, wrong forecast'], ['routine', 'Morning and evening airing'], ['ajar', 'Always ajar'], ['closed', 'Always shut']];
  const table = (list) => ['| | PM2.5 indoors, µg/m³ | Hours in stale air | Hottest at night, °C | Burden |', '|---|---:|---:|---:|---:|',
    ...names.map(([k, label]) => `| ${label} | ${f1(avg(list, k, 'pm25'))} | ${f1(avg(list, k, 'stale'))} | ${f1(avg(list, k, 'night'))} | ${f1(avg(list, k, 'cost'))} |`)].join('\n');

  const dusty = rows.filter(DUSTY);
  const hot = rows.filter(HOT);
  const clean = rows.filter((r) => r.ajar.pm25 <= 10 && r.closed.night <= 25);
  const share = (list, test) => Math.round((100 * list.filter(test).length) / list.length);
  // Who is better off, person by person: dust on dusty days, the hottest hour of the night on hot ones.
  const person = (all, home) => {
    const list = all.filter((r) => r.home === home); const d = list.filter(DUSTY); const h = list.filter(HOT); const habits = ['plan', 'routine', 'ajar', 'closed'];
    return { n: list.length, atStake: share(list, (r) => DUSTY(r) || HOT(r)), dustyDays: d.length, hotDays: h.length,
      dust: Object.fromEntries(habits.map((k) => [k, +f1(avg(d, k, 'pm25'))])), stale: Object.fromEntries(habits.map((k) => [k, +f1(avg(d, k, 'stale'))])), night: Object.fromEntries(habits.map((k) => [k, +f1(avg(h, k, 'night'))])),
      vsAjar: pct(avg(d, 'plan', 'pm25'), avg(d, 'ajar', 'pm25')), cooler: +(avg(h, 'closed', 'night') - avg(h, 'plan', 'night')).toFixed(1), moreDustThanRoutine: share(d, (r) => r.plan.pm25 > r.routine.pm25 * 1.05) };
  };
  const people = { asthma: person(rows, 'asthma'), older: person(rows, 'older'), ...(family.length ? { baby: person(family, 'baby'), pregnant: person(family, 'pregnant') } : {}) };
  const called = { asthma: 'A child with asthma', older: 'An older person under the roof', baby: 'A newborn', pregnant: 'Somebody expecting a baby' };
  const cities = [...new Set(rows.map((r) => r.city))];
  const byCity = cities.map((city) => {
    const d = dusty.filter((r) => r.city === city); const h = hot.filter((r) => r.city === city);
    return { city, dusty: d.length, dustSaved: d.length > 5 ? pct(avg(d, 'plan', 'pm25'), avg(d, 'ajar', 'pm25')) : null,
      hot: h.length, cooler: h.length > 5 ? +(avg(h, 'closed', 'night') - avg(h, 'plan', 'night')).toFixed(1) : null };
  });
  const out = {
    rows: rows.length, cities: cities.length,
    dusty: { n: dusty.length, plan: +f1(avg(dusty, 'plan', 'pm25')), spoiled: +f1(avg(dusty, 'spoiled', 'pm25')), ajar: +f1(avg(dusty, 'ajar', 'pm25')), closed: +f1(avg(dusty, 'closed', 'pm25')), routine: +f1(avg(dusty, 'routine', 'pm25')),
      vsAjar: pct(avg(dusty, 'plan', 'pm25'), avg(dusty, 'ajar', 'pm25')), vsRoutine: pct(avg(dusty, 'plan', 'pm25'), avg(dusty, 'routine', 'pm25')),
      stalePlan: +f1(avg(dusty, 'plan', 'stale')), staleClosed: +f1(avg(dusty, 'closed', 'stale')), staleRoutine: +f1(avg(dusty, 'routine', 'stale')),
      moreDustThanRoutine: share(dusty, (r) => r.plan.pm25 > r.routine.pm25 * 1.05) },
    hot: { n: hot.length, plan: +f1(avg(hot, 'plan', 'night')), spoiled: +f1(avg(hot, 'spoiled', 'night')), ajar: +f1(avg(hot, 'ajar', 'night')), closed: +f1(avg(hot, 'closed', 'night')), routine: +f1(avg(hot, 'routine', 'night')),
      stillHot: share(hot, (r) => r.plan.night > 24) },
    burden: Object.fromEntries(names.map(([k]) => [k, +f1(avg(rows, k, 'cost'))])),
    clean: { n: clean.length, plan: +f1(avg(clean, 'plan', 'cost')), ajar: +f1(avg(clean, 'ajar', 'cost')), routine: +f1(avg(clean, 'routine', 'cost')) },
    spoiledWorseThanBestHabit: share(rows, (r) => r.spoiled.cost > Math.min(r.ajar.cost, r.closed.cost, r.routine.cost)),
    actions: +f1(avg(rows, 'plan', 'actions')), byCity, people,
  };
  await writeFile(new URL('../src/data/backtest.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
  // Every day on its own, for the board on the ground floor: one line per city and season.
  const days = {};
  for (const r of rows.filter((x) => x.home === 'asthma')) {
    ((days[r.city] ??= {})[r.season] ??= []).push([r.t, ...['plan', 'routine', 'ajar', 'closed'].flatMap((k) => [Math.round(r[k].cost), Math.round(r[k].pm25), +f1(r[k].night)])]);
  }
  for (const city of Object.values(days)) for (const list of Object.values(city)) list.sort((a, b) => a[0] - b[0]);
  await writeFile(new URL('../src/data/days.json', import.meta.url), `${JSON.stringify(days)}\n`);
  await writeFile(new URL('../docs/backtest.md', import.meta.url), `# Backtest: would the plan have helped?

We replayed real past days from Open-Meteo (CAMS air quality, ERA5 weather) in ${cities.length} cities, every third day of
December 2025 to February 2026 and June to August 2026, for two homes:

- a child with asthma, two people in the room, nobody home from 8 to 16;
- an older person alone on the top floor, home all day.

That gives **${rows.length} room-days**. Every number below is the output of our model, not a measurement in a real room.
Run it yourself with \`npm run backtest\`.

## Dusty days (${dusty.length} room-days)

Days on which an always-ajar room would average above 25 µg/m³ of PM2.5.

${table(dusty)}

The plan cuts the dust people breathe at home by **${out.dusty.vsAjar}%** against a window left ajar, and by **${out.dusty.vsRoutine}%** against
airing the room every morning and evening. On ${out.dusty.moreDustThanRoutine}% of these days it lets in at least 5% *more* dust than the
morning-and-evening habit, because it trades some dust for less heat or less stale air.

## Hot days (${hot.length} room-days)

Days on which a shut room would stay above 27 °C at night.

${table(hot)}

A plan is not air conditioning: on ${out.hot.stillHot}% of these days the room still passes the 24 °C that WHO advises for the night.
That is why the site says so and sends people to a cooler place.

## All days

${table(rows)}

"Burden" is the score the planner minimises (see [model.md](model.md)). It is a priority score, not a medical risk.
The plan asks for ${out.actions} moves a day on average.

## When it does not help

- On ${clean.length} clean and mild room-days there is little at stake. The plan scores ${out.clean.plan} and a window simply left ajar ${out.clean.ajar}, while dusty days start at ${f1(avg(dusty, 'plan', 'cost'))}. Nobody needs an app on such days.
- With a wrong forecast (dust off by a typical factor of 1.5 for hours on end, shifted by an hour or so, temperature off by 1.5 °C)
  the plan does worse than the best of the three habits on ${out.spoiledWorseThanBestHabit}% of days. Of course, nobody knows in the morning which habit that will be.
- Always shut gives the least dust of all, ${out.dusty.closed} µg/m³ on dusty days, but leaves people in stale air for ${out.dusty.staleClosed} hours a day.

## By city

| City | Dusty room-days | Less dust than always ajar | Hot room-days | Cooler nights than always shut |
|---|---:|---:|---:|---:|
${byCity.map((c) => `| ${c.city} | ${c.dusty} | ${c.dustSaved === null ? 'too few days' : `${c.dustSaved}%`} | ${c.hot} | ${c.cooler === null ? 'too few days' : `${c.cooler} °C`} |`).join('\n')}

## Person by person

The newborn and the pregnancy were added later, on the same days and cities, and are **not** part of the ${rows.length} above. They are at home
all day, in an ordinary bedroom, the newborn together with both parents.

| | Days | With dust or heat | Dusty days: plan / morning and evening / always ajar / shut, µg/m³ | Hot nights: plan / always shut, °C |
|---|---:|---:|---:|---:|
${Object.entries(people).map(([k, p]) => `| ${called[k]} | ${p.n} | ${p.atStake}% | ${p.dust.plan} / ${p.dust.routine} / ${p.dust.ajar} / ${p.dust.closed} | ${p.night.plan} / ${p.night.closed} |`).join('\n')}
${people.baby ? `
For a newborn the plan takes ${people.baby.vsAjar}% of the dust away against a window left ajar, and makes the hottest hour of a hot night ${people.baby.cooler} °C cooler than a shut
window. Against airing in the morning and in the evening it is ${people.baby.dust.plan > people.baby.dust.routine ? 'worse' : 'better'} on dust (${people.baby.dust.plan} against ${people.baby.dust.routine} µg/m³), and ${people.baby.stale.plan > people.baby.stale.routine ? 'worse' : 'better'} on stale air (${people.baby.stale.plan} against ${people.baby.stale.routine} hours on dusty days).
` : ''}
Spread between days is large. On dusty days the saving against always ajar has a standard deviation of ${Math.round(sd(dusty.map((r) => 100 * (1 - r.plan.pm25 / r.ajar.pm25))))} percentage points.
`);
  console.log(JSON.stringify(out, null, 1));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await report(await readRows('rows'), await readRows('rows-family'));
