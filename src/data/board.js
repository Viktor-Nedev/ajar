// The next three days of every city: from the ready file if it is fresh, or worked out here.
import { DAYS, packCity, plainHome, plainRoom } from './feed.js';
import { hourIndex, loadMany } from './openmeteo.js';
import { planRooms } from '../planner-desk.js';

const OLD = 18 * 3600; // the file is made four times a day
const COVERS = 36 * 3600; // an older one still knows the next day, so it may stand in while the new plans are worked out
let file = null;

const ready = () => (file ??= fetch(new URL('../feeds/cities.json', document.baseURI)).then((r) => (r.ok ? r.json() : null)).then((d) => (Array.isArray(d?.cities) ? d : null)).catch(() => null));

/** Sixty-six cities take many seconds, so the plans are made next to the page, not in it. */
async function workOut(cities, now, tick) {
  const answers = await loadMany(cities); let made = 0;
  return Promise.all(answers.map(({ series, zone }, i) => new Promise((done, fail) => {
    const { id } = cities[i];
    planRooms('board', { series, start: hourIndex(series, now) }, [{ key: id, room: plainRoom(), household: plainHome(), days: DAYS }], (_, plans) => { done(packCity(cities[i], { zone, plans })); tick?.(++made); }).then(() => fail(new Error(`no plan for ${id}`)), fail); // after a plan this changes nothing
  })));
}

/** Rows as packCity makes them, in the order of `cities`. With `later`, rows that are a little old come first and the new ones follow. `tick` counts the finished cities. */
export async function cityRows(cities, { now = Date.now() / 1000, later = null, tick = null } = {}) {
  const saved = await ready(); const age = saved ? now - saved.made : Infinity;
  const byId = new Map(saved?.cities.map((c) => [c.id, c])); const rows = cities.map((c) => byId.get(c.id));
  if (age < OLD && rows.every(Boolean)) return rows;
  const fresh = workOut(cities, now, tick);
  if (!later || age > COVERS || !rows.every(Boolean)) return fresh;
  fresh.then(later).catch(() => { /* the older forecast stays */ });
  return rows;
}
