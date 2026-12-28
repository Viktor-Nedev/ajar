// One small file with the next three days of every city, and one calendar for each. Made by tools/feeds.mjs on every publish,
// and in the browser when that file is missing.
import { makeHousehold } from '../engine/planner.js';
import { makeRoom } from '../engine/room.js';
import { planDays } from '../engine/week.js';
import { kindOf, outdoorLoad } from '../engine/best.js';
import { WINDOWS, DEFAULTS } from '../settings.js';
import { hourIndex } from './openmeteo.js';

export const DAYS = 3;
const LETTER = { closed: 'c', ajar: 'a', open: 'o', burst: 'b' };
export const POSITION = { c: 'closed', a: 'ajar', o: 'open', b: 'burst' };

/** An ordinary bedroom for two on a middle floor, empty while people are at work: the same room as on the poster of the pharmacy. */
export const plainRoom = () => makeRoom({ floor: DEFAULTS.floor, window: WINDOWS.medium, leakage: 'normal', facing: DEFAULTS.facing, topFloor: false });
export const plainHome = () => makeHousehold({ profile: 'anyone', people: 2, bed: 23, wake: 7, out: [DEFAULTS.awayFrom, DEFAULTS.awayTo] });

export function planCity({ series, zone }, now, days = DAYS) {
  const start = hourIndex(series, now);
  return { zone, plans: planDays(series, start, plainRoom(), plainHome(), days) };
}

const round = (list, k = 1) => list.map((x) => Math.round(x * k) / k);

/** For each date in the city itself: what kind of day it is, and the best hour to air while people are up (null: keep it shut). */
export function byDate(hours, positions) {
  const dates = [];
  hours.forEach((h, i) => { if (!i || h.clock < hours[i - 1].clock) dates.push([]); dates.at(-1).push(i); });
  return dates.map((list) => {
    const open = list.filter((i) => positions[i] !== 'closed' && hours[i].clock >= 6 && hours[i].clock <= 22);
    return { kind: kindOf(list.map((i) => hours[i])), best: open.length ? open.reduce((a, i) => (outdoorLoad(hours[i]) < outdoorLoad(hours[a]) ? i : a)) : null };
  });
}
/** The position in a row where the date number `d` begins. */
export const dateStart = (clock, d) => (d ? 24 - clock + 24 * (d - 1) : 0);

/** What the board needs, as short as it can be. */
export function packCity(city, { zone, plans }) {
  const hours = plans.flatMap((p) => p.day.hours.slice(0, 24));
  const positions = plans.flatMap((p) => p.positions); const dates = byDate(hours, positions);
  const row = {
    id: city.id, zone, t: hours[0].t, clock: hours[0].clock, dust: round(hours.map((h) => h.pm25)), temp: round(hours.map((h) => h.temp)),
    plan: positions.map((x) => LETTER[x]).join(''), best: dates.map((d) => d.best), kind: dates.map((d) => d.kind),
  };
  if (hours.some((h) => h.pollen > 0)) row.pollen = round(hours.map((h) => h.pollen ?? 0), 10);
  return row;
}
