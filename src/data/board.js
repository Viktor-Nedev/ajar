// The next three days of every city: from the ready file if it is fresh, or worked out here.
import { packCity, planCity } from './feed.js';
import { loadMany } from './openmeteo.js';

const OLD = 18 * 3600; // the file is made four times a day
let file = null;

const ready = () => (file ??= fetch(new URL('../feeds/cities.json', document.baseURI)).then((r) => (r.ok ? r.json() : null)).then((d) => (Array.isArray(d?.cities) ? d : null)).catch(() => null));

/** Rows as packCity makes them, in the order of `cities`. */
export async function cityRows(cities, { now = Date.now() / 1000 } = {}) {
  const saved = await ready();
  if (saved && now - saved.made < OLD) {
    const byId = new Map(saved.cities.map((c) => [c.id, c])); const rows = cities.map((c) => byId.get(c.id));
    if (rows.every(Boolean)) return rows;
  }
  const answers = await loadMany(cities);
  return answers.map((a, i) => packCity(cities[i], planCity(a, now)));
}
