// The game of the day: one real day in one real city, the same for everybody. It is picked by the calendar and packed
// ahead by tools/feeds.mjs, so nobody has to ask the archive for it. Days are counted in UTC, or it would not be the same day.
import { CITIES } from './cities.js';

export const utcDay = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
export const dayAfter = (day, n = 1) => utcDay(Date.parse(`${day}T12:00Z`) + n * 864e5);
/** When the next one comes, on the clock of the visitor. */
export const nextAt = (now = Date.now()) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(Date.parse(`${dayAfter(utcDay(now))}T00:00Z`));

function seed(text) { let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }

/** The n-th suggestion for a day: a city and a date from the last two years. */
export function suggest(day, n = 0) {
  const city = CITIES[seed(`city ${day} ${n}`) % CITIES.length]; const back = 14 + (seed(`date ${day} ${n}`) % 700);
  return { city, date: dayAfter(day, -back) };
}

/** Every three hours one square: as good as Ajar, nearly, or not. It tells how it went and not what to do. */
export function squares(mine, ajar) {
  let out = ''; const scale = Math.max(0.6, ajar.reduce((a, x) => a + x, 0) / 8);
  for (let i = 0; i < 24; i += 3) { const lost = mine.slice(i, i + 3).reduce((a, x) => a + x, 0) - ajar.slice(i, i + 3).reduce((a, x) => a + x, 0); out += lost < scale * 0.25 ? '🟩' : lost < scale ? '🟨' : '🟥'; }
  return out;
}

const isDay = (x) => /^\d{4}-\d\d-\d\d$/.test(x);
export function cleanPlayed(raw) {
  return Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([d, x]) => isDay(d) && Number.isFinite(x?.points)).sort().slice(-400)
    .map(([d, x]) => [d, { points: Math.min(130, Math.max(0, Math.round(x.points))), squares: /^(?:🟩|🟨|🟥){8}$/u.test(x.squares) ? x.squares : '', city: String(x.city ?? '').slice(0, 40) }]));
}
/** Days in a row with a try, up to today. Today may still be open. */
export function playedRow(played, day = utcDay()) { let n = 0; let d = played[day] ? day : dayAfter(day, -1); while (played[d]) { n += 1; d = dayAfter(d, -1); } return n; }
