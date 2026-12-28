// "Beat Ajar": a person holds the window through a real day, in the same room and with the same physics as the plan.
import { STEPS_PER_HOUR } from './constants.js';
import { cornerHumidity } from './damp.js';
import { hourBurden, weigh } from './health.js';
import { PLAN_HOURS } from './planner.js';
import { stepper } from './room.js';

/** A child with asthma and a parent, home all day: otherwise half of the game would not count. */
export const GAME_ROOM = { profile: 'asthma', people: 2, away: false };
export const GAME_STEPS = PLAN_HOURS * STEPS_PER_HOUR;
const KEYS = ['pm25', 'no2', 'o3', 'co2', 'temp', 'corner', 'pollen'];

/** What the hours of a run weigh on the people in the room, added up hour by hour. */
export function weighRun(day, hours) {
  let sum = 0;
  return hours.slice(0, PLAN_HOURS).map((h, i) => { sum += weigh(h.burden ?? hourBurden(h, day.who[i].night), day.profile); return sum; });
}

/** One try at one day. Call `step` with the opening in m2 for every five minutes. */
export function newGame({ day }) {
  const game = { state: { ...day.state }, steps: 0, hours: [], burden: 0, done: false, step };
  let mean = null; let move = null;
  function step(area) {
    if (game.done) return;
    const i = Math.floor(game.steps / STEPS_PER_HOUR); const w = day.hours[i];
    if (game.steps % STEPS_PER_HOUR === 0) { move = stepper(day.room, w, day.who[i], day.shaded[i]); mean = Object.fromEntries(KEYS.map((k) => [k, 0])); mean.area = 0; }
    move(game.state, area);
    const s = game.state; const now = { ...s, temp: s.tAir, corner: cornerHumidity(s.water, s.tAir, w.temp) };
    for (const k of KEYS) mean[k] += now[k] / STEPS_PER_HOUR;
    mean.area += area / STEPS_PER_HOUR;
    game.steps += 1;
    if (game.steps % STEPS_PER_HOUR === 0) {
      const cost = weigh(hourBurden(mean, day.who[i].night), day.profile);
      game.hours.push({ ...mean, cost }); game.burden += cost;
    }
    game.done = game.steps >= GAME_STEPS;
  }
  return game;
}

/** As good as Ajar is 100, as bad as the worst of three habits is 0. Whoever does better than Ajar gets more than 100. */
export function points(plan, burden) {
  const total = (run) => weighRun(plan.day, run.hours).at(-1);
  const ajar = total(plan.run); const worst = Math.max(...Object.values(plan.habits).map(total));
  return Math.round(Math.min(130, Math.max(0, (100 * (worst - burden)) / Math.max(1e-6, worst - ajar))));
}

/** The hour in which the player lost most against Ajar, and why. Null when there is no such hour. */
export function costliestHour(plan, hours) {
  const { day, run } = plan;
  const lost = hours.map((h, i) => h.cost - weigh(run.hours[i].burden, day.profile));
  const i = lost.reduce((best, x, k) => (x > lost[best] ? k : best), 0);
  if (!(lost[i] > 0.15)) return null;
  const [mine, ajar] = [hours[i], run.hours[i]]; const night = day.who[i].night;
  const parts = (h) => weighParts(h, night, day.profile);
  const a = parts(mine); const b = parts(ajar);
  const why = Object.keys(a).reduce((best, k) => (a[k] - b[k] > a[best] - b[best] ? k : best));
  return { i, clock: day.hours[i].clock, why, mine, ajar, outside: day.hours[i] };
}
function weighParts(h, night, profile) {
  const burden = hourBurden(h, night);
  return Object.fromEntries(Object.keys(burden).map((k) => [k, weigh(Object.fromEntries(Object.keys(burden).map((o) => [o, o === k ? burden[k] : 0])), profile)]));
}
