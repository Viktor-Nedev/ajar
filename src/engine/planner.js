import { STATES } from './constants.js';
import { simulateHour, startState } from './room.js';
import { PROFILES, hourBurden, weigh } from './health.js';
import { wallSun } from './solar.js';
import { eventsAt } from './events.js';

export const PLAN_HOURS = 24;
const HORIZON = 30; // look a little past the plan so that its last hours stay honest
const PER_BUCKET = 9;
const ACTION_COST = 0.35; // getting up has a price too
const AWAY_WEIGHT = 0.08;
const KWH_COST = 0.05;
const TOO_SMOKY = 75; // ug/m3 of PM2.5 outside. Above this nobody is told to open a window for its own sake

/** Every plan airs the room at least once: germs and smells are not in the model, but they are in the room. */
export const isAiring = (position, w) => position !== 'closed' && w.pm25 < TOO_SMOKY;
export const airsRoom = (day, positions) => positions.slice(0, PLAN_HOURS).some((p, i) => isAiring(p, day.hours[i]));

/** Fill in what the user did not say. Hours are local clock hours. */
export function makeHousehold(options = {}) {
  return {
    profile: options.profile ?? 'anyone',
    people: options.people ?? 2,
    bed: options.bed ?? 23,
    wake: options.wake ?? 7,
    out: options.out ?? null, // [from, to] when nobody is home
    groundFloor: options.groundFloor ?? false,
    maxActions: options.maxActions ?? 6,
    sleeps: options.sleeps ?? true, // false for a kitchen or a living room: at night it is empty
    events: options.events ?? [], // frying, candles, laundry: see events.js
  };
}

const between = (h, from, to) => (from <= to ? h >= from && h < to : h >= from || h < to);

/** What the household is doing in a given clock hour. */
export function whoAt(clock, household) {
  const bedtime = between(clock, household.bed, household.wake);
  const asleep = bedtime && household.sleeps;
  const home = bedtime ? asleep : !household.out || !between(clock, ...household.out);
  const extra = household.events?.length ? eventsAt(clock, household.events) : undefined;
  return { people: household.people, asleep, home, night: bedtime || clock >= 22 || clock < 6, extra };
}

/** Shutters or curtains go down when it is hot and the sun is on the glass. */
export function isShaded(w, room) {
  return w.temp >= 24 && wallSun(w, w.sun, room.facing) > 120;
}

const rest = (position) => (position === 'burst' ? 'closed' : position);

export function actionsFor(previous, next) {
  if (next === 'burst') return 1;
  return next === rest(previous) ? 0 : 1;
}

/** Can a real person, in real weather, put the window in this position now? */
export function isAllowed(previous, next, now, before, w, household) {
  const settled = (now.asleep && before.asleep) || (!now.home && !before.home);
  if (settled && next !== rest(previous)) return false;
  if (next === 'burst' && rest(previous) !== 'closed') return false;
  if ((next === 'open' || next === 'burst') && (w.gust > 17 || w.rain > 2.5)) return false;
  if (next === 'ajar' && (w.gust > 22 || w.rain > 7)) return false;
  if (!now.home && next === 'open') return false;
  if (household.groundFloor) {
    if (!now.home && next !== 'closed') return false;
    if (now.asleep && next === 'open') return false;
  }
  return true;
}

function hourCost(out, who, position, previous, profile) {
  const burden = hourBurden(out.mean, who.night);
  const cost = weigh(burden, profile) * (who.home ? 1 : AWAY_WEIGHT)
    + actionsFor(previous, position) * ACTION_COST + out.mean.heat * KWH_COST;
  return { burden, cost };
}

/** Everything about the coming day that does not depend on the window. */
export function makeDay(series, start, roomSpec, household, from = null) {
  const hours = series.slice(start, start + HORIZON);
  if (hours.length < PLAN_HOURS) throw new Error('Not enough forecast hours for a full day.');
  const who = hours.map((w) => whoAt(w.clock, household));
  const shaded = hours.map((w) => isShaded(w, roomSpec));
  // Whoever is asking is awake and at the window right now.
  const before = { asleep: false, home: true };

  // Live through the previous day with ordinary habits, so that nobody starts from a blank room.
  if (from) return { hours, who, shaded, before: from.before, state: from.state, position: from.position, room: roomSpec, household, profile: PROFILES[household.profile] };
  const past = series.slice(Math.max(0, start - 24), start);
  const warm = past.length >= 12 ? past : hours.slice(0, 24);
  let state = startState(warm[0], roomSpec);
  let position = 'closed';
  for (const w of warm) {
    position = routineAt(w, household, meanTemp(warm));
    state = simulateHour(state, position, roomSpec, w, whoAt(w.clock, household), isShaded(w, roomSpec)).state;
  }
  return { hours, who, shaded, before, state, position: rest(position), room: roomSpec, household, profile: PROFILES[household.profile] };
}

const meanTemp = (hours) => hours.reduce((a, w) => a + w.temp, 0) / hours.length;

/** The habit most of us have: air the room after waking up and again before bed. */
export function routineAt(w, household, dayMean) {
  const beforeBed = (household.bed + 23) % 24;
  if (w.clock !== household.wake && w.clock !== beforeBed) return 'closed';
  return dayMean < 14 ? 'burst' : 'open';
}

/** Play a list of positions through the day. */
export function play(day, positions) {
  let { state } = day;
  let previous = day.position;
  let cost = 0;
  const hours = positions.map((position, i) => {
    const out = simulateHour(state, position, day.room, day.hours[i], day.who[i], day.shaded[i]);
    const h = hourCost(out, day.who[i], position, previous, day.profile);
    const actions = actionsFor(previous, position);
    state = out.state; previous = position; cost += h.cost;
    return { position, actions, ...out.mean, burden: h.burden, end: out.state };
  });
  return { positions, hours, cost };
}

/** Is a fixed list of positions something this household could really do? */
export function isFeasible(day, positions) {
  let previous = day.position;
  let actions = 0;
  for (let i = 0; i < positions.length; i++) {
    const before = i ? day.who[i - 1] : day.before;
    if (!isAllowed(previous, positions[i], day.who[i], before, day.hours[i], day.household)) return false;
    if (i < PLAN_HOURS) actions += actionsFor(previous, positions[i]);
    previous = positions[i];
  }
  return actions <= day.household.maxActions;
}

/** Beam search over closed / 10-minute airing / ajar / open, hour by hour. */
export function search(day) {
  const n = day.hours.length;
  let beam = [{ state: day.state, previous: day.position, actions: 0, cost: 0, aired: false, path: null }];
  for (let i = 0; i < n; i++) {
    const before = i ? day.who[i - 1] : day.before;
    const buckets = new Map();
    for (const node of beam) {
      for (const position of STATES) {
        if (!isAllowed(node.previous, position, day.who[i], before, day.hours[i], day.household)) continue;
        const actions = node.actions + (i < PLAN_HOURS ? actionsFor(node.previous, position) : 0);
        if (actions > day.household.maxActions) continue;
        const out = simulateHour(node.state, position, day.room, day.hours[i], day.who[i], day.shaded[i]);
        const cost = node.cost + hourCost(out, day.who[i], position, node.previous, day.profile).cost;
        const aired = node.aired || (i < PLAN_HOURS && isAiring(position, day.hours[i]));
        const key = `${rest(position)}|${actions}|${aired}`;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push({ state: out.state, previous: position, actions, cost, aired, path: { position, prev: node.path } });
      }
    }
    // If the weather forces a move that the rules forbid (a storm at 3 am), shutting it wins.
    if (!buckets.size) {
      buckets.set('forced', beam.map((node) => {
        const out = simulateHour(node.state, 'closed', day.room, day.hours[i], day.who[i], day.shaded[i]);
        const cost = node.cost + 5 + hourCost(out, day.who[i], 'closed', node.previous, day.profile).cost;
        return { state: out.state, previous: 'closed', actions: node.actions, cost, aired: node.aired, path: { position: 'closed', prev: node.path } };
      }));
    }
    beam = [...buckets.values()].flatMap((list) => list.sort((a, b) => a.cost - b.cost).slice(0, PER_BUCKET));
  }
  const fresh = beam.filter((node) => node.aired); // none on days that are smoky or stormy from morning to night
  const best = (fresh.length ? fresh : beam).reduce((a, b) => (b.cost < a.cost ? b : a));
  const positions = [];
  for (let p = best.path; p; p = p.prev) positions.unshift(p.position);
  return positions;
}

/** The three habits we compare with. */
export function habitPositions(day) {
  const dayMean = meanTemp(day.hours.slice(0, PLAN_HOURS));
  return {
    ajar: day.hours.map(() => 'ajar'),
    closed: day.hours.map(() => 'closed'),
    routine: day.hours.map((w) => routineAt(w, day.household, dayMean)),
  };
}

/** What people in the room actually lived through during the 24 hours. */
export function summarize(day, run) {
  const hours = run.hours.slice(0, PLAN_HOURS);
  const home = hours.filter((_, i) => day.who[i].home);
  const night = hours.filter((_, i) => day.who[i].asleep);
  const avg = (list, key) => (list.length ? list.reduce((a, h) => a + h[key], 0) / list.length : 0);
  const max = (list, key) => list.reduce((a, h) => Math.max(a, h[key]), -Infinity);
  return {
    pm25: avg(home, 'pm25'), pm25Peak: max(home, 'pm25'),
    no2: avg(home, 'no2'), o3: avg(home, 'o3'),
    co2Night: avg(night, 'co2'), co2Peak: max(home, 'co2'),
    tempMax: max(home, 'temp'), tempMin: -max(home.map((h) => ({ t: -h.temp })), 't'),
    nightMax: night.length ? max(night, 'temp') : NaN,
    staleHours: home.filter((h) => h.co2 > 1150).length,
    dampHours: hours.filter((h) => h.corner > 80).length, rh: avg(hours, 'rh'), pollen: avg(home, 'pollen'),
    heat: hours.reduce((a, h) => a + h.heat, 0),
    actions: hours.reduce((a, h) => a + h.actions, 0),
    cost: hours.reduce((a, h, i) => a + weigh(h.burden, day.profile) * (day.who[i].home ? 1 : AWAY_WEIGHT), 0),
  };
}

/** The whole answer: the plan, the habits, and what each does to the room. */
export function makePlan(series, start, roomSpec, household, from = null) {
  const day = makeDay(series, start, roomSpec, household, from);
  const habits = {};
  let positions = search(day);
  let run = play(day, positions);
  for (const [name, list] of Object.entries(habitPositions(day))) {
    const played = play(day, list);
    habits[name] = { ...played, summary: summarize(day, played) };
    if (played.cost < run.cost && isFeasible(day, list) && (airsRoom(day, list) || !airsRoom(day, positions))) { positions = list; run = played; }
  }
  return { day, positions: positions.slice(0, PLAN_HOURS), run, summary: summarize(day, run), habits };
}
