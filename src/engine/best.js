// Short answers about a whole day: what kind of day it is, and the one best hour for fresh air.
import { LIMITS } from './constants.js';

/** What is worst about a day outside. The same lines are used on the poster, in the call list and on the board. */
export function kindOf(hours) {
  const max = (key) => Math.max(...hours.map((h) => h[key] ?? 0));
  if (max('pm25') > 35) return 'smog';
  if (max('temp') > 30) return 'heat';
  if (max('pollen') > 1) return 'pollen';
  if (Math.min(...hours.map((h) => h.temp)) < 0) return 'frost';
  return 'fine';
}

/** How unpleasant the air outside is for one hour. Only used to rank hours that the plan already opens. */
export function outdoorLoad(h) {
  return h.pm25 / LIMITS.pm25 + (0.5 * h.no2) / LIMITS.no2 + (0.5 * h.o3) / LIMITS.o3 + Math.max(0, h.temp - 24) / 4 + Math.max(0, 12 - h.temp) / 12 + (h.pollen ?? 0) * 0.5 + (h.rain > 0.5 ? 0.3 : 0);
}

/** The best hour to air while people are up, out of the hours in which the plan opens the window. Null when it never does. */
export function bestAiring(plan, from = 6, to = 22) {
  const list = plan.positions.map((position, i) => ({ i, position, ...plan.day.hours[i] })).filter((h) => h.position !== 'closed');
  const awake = list.filter((h) => h.clock >= from && h.clock <= to);
  const pool = awake.length ? awake : list;
  return pool.length ? pool.reduce((a, h) => (outdoorLoad(h) < outdoorLoad(a) ? h : a)) : null;
}

/** The longest time with the window shut around the worst hour outside: [first hour, hour after the last], as clock hours. */
export function shutAround(plan) {
  const { positions, day } = plan; let worst = -1;
  positions.forEach((p, i) => { if (p === 'closed' && (worst < 0 || outdoorLoad(day.hours[i]) > outdoorLoad(day.hours[worst]))) worst = i; });
  if (worst < 0) return null;
  let a = worst; let b = worst;
  while (a > 0 && positions[a - 1] === 'closed') a--;
  while (b < positions.length - 1 && positions[b + 1] === 'closed') b++;
  return { from: day.hours[a].clock, to: (day.hours[b].clock + 1) % 24, hours: b - a + 1 };
}

/** The next stretch of the plan in which the window is open: the one that runs now, or the first one after it. */
export const nextOpening = (steps) => steps.find((s) => s.position !== 'closed') ?? null;
