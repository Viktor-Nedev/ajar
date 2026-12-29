// The replayed days behind the calendar in the hall, and what can honestly be said about each.
import { deg } from '../data/units.js';
import { CITIES } from './cities.js';

/** Pernik was replayed, but it is not on the station board. */
export const placeOf = (name) => CITIES.find((c) => c.name === name) ?? { Pernik: { name: 'Pernik', lat: 42.6, lon: 23.03 } }[name];
export const WAYS = [['plan', 'Ajar plan'], ['routine', 'Morning and evening'], ['ajar', 'Always ajar'], ['closed', 'Always shut']];
export const CLASSES = [[-5, 'The habit did better'], [5, 'About the same'], [15, '5 to 15% less'], [25, '15 to 25% less'], [35, '25 to 35% less'], [Infinity, 'Over 35% less']];

/** A row of the file is [t, then load, dust and the hottest hour of the night for each of the four ways]. */
export function readDay([t, ...n]) {
  return { t, ...Object.fromEntries(WAYS.map(([id], i) => [id, { load: n[i * 3], dust: n[i * 3 + 1], night: n[i * 3 + 2] }])) };
}
export const savedBy = (day, habit) => (day[habit].load ? Math.round((1 - day.plan.load / day[habit].load) * 100) : 0);
export const classOf = (percent) => CLASSES.findIndex(([top]) => percent < top);
/** 07:00 in the city is still the same date in UTC for every city we replayed. */
export const isoDay = (t) => new Date(t * 1000).toISOString().slice(0, 10);

/** What made the difference: the dust, the heat, or neither one alone. */
export function because(day, habit) {
  const [p, h] = [day.plan, day[habit]]; const facts = [];
  if (h.dust - p.dust >= 2) facts.push(`fine dust stayed at ${p.dust} instead of ${h.dust} µg/m³`);
  if (h.night > 24 && h.night - p.night >= 0.5) facts.push(`the hottest hour of the night was ${deg(p.night, 1)} instead of ${deg(h.night, 1)}`);
  if (facts.length) return `${facts.join(', and ')}.`.replace(/^./, (c) => c.toUpperCase());
  return p.dust - h.dust >= 2 ? `The plan let in a little more dust, ${p.dust} against ${h.dust} µg/m³, so that nobody sleeps in stale air.` : 'Dust and warmth were almost the same. The rest is fresher air at night.';
}
