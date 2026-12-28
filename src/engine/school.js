// A classroom fills with stale air in twenty minutes, so here the plan is made in steps of five minutes.
import { makeRoom, startState, stepper } from './room.js';
import { STEP_H } from './constants.js';

/** Litres of CO2 an hour for one person, the averages of two example classes in NIST Technical Note 2213, table 1. */
export const PUPILS = {
  young: { label: 'Up to 9 years', co2: 17 }, // 0.0047 l/s
  older: { label: '10 years and older', co2: 22.7 }, // 0.0063 l/s
};

/** Lines for a class from the German Environment Agency: up to 1000 ppm is fine, above 2000 it is not acceptable. */
export const CLASS_LINES = { good: 1000, bad: 2000 };
const STEP = 5;
const LEAVE = 0.25; // a quarter of the class stays in during a break

export function makeClass(options = {}) {
  const age = PUPILS[options.age] ? options.age : 'young';
  return {
    pupils: options.pupils ?? 26,
    age,
    start: options.start ?? 8 * 60, // minutes after midnight
    lesson: options.lesson ?? 45,
    breaks: options.breaks ?? [10, 10, 20, 10, 10],
    room: {
      ...makeRoom({ floor: options.floor ?? 60, ceiling: 3, facing: options.facing ?? 'south', leakage: options.leakage ?? 'normal', window: { width: 1, height: 1.4 } }),
      windows: options.windows ?? 3, co2Each: PUPILS[age].co2,
    },
  };
}

/** The school day as blocks: a chance to air before the bell, then lessons and breaks in turn. */
export function blocksOf(group) {
  const blocks = [{ kind: 'before', from: group.start - 15, minutes: 15 }];
  let at = group.start;
  for (let i = 0; i <= group.breaks.length; i++) {
    blocks.push({ kind: 'lesson', n: i + 1, from: at, minutes: group.lesson });
    at += group.lesson;
    if (i < group.breaks.length) { blocks.push({ kind: 'break', n: i + 1, from: at, minutes: group.breaks[i] }); at += group.breaks[i]; }
  }
  return blocks;
}

/** What can be done with the windows in one block: a list of steps, each shut, ajar or wide open. */
function choices(block, w) {
  const steps = block.minutes / STEP;
  const fill = (position) => Array(steps).fill(position);
  const storm = w.gust > 17 || w.rain > 2.5;
  const list = [{ id: 'shut', steps: fill('closed'), fuss: 0 }];
  if (block.kind === 'lesson') {
    if (!(w.gust > 22 || w.rain > 7)) list.push({ id: 'ajar', steps: fill('ajar'), fuss: 0.02 });
    if (storm) return list;
    for (let times = 1; times <= Math.floor((block.minutes - STEP) / 20); times++) {
      const airing = fill('closed');
      const at = [];
      for (let k = 1; k <= times; k++) { const i = Math.round((k * steps) / (times + 1)); airing[i] = 'open'; at.push(i * STEP); }
      list.push({ id: 'pause', steps: airing, at, fuss: 0.05 * times });
    }
    return list;
  }
  if (storm) return list;
  for (let open = 1; open <= steps; open++) list.push({ id: 'break', minutes: open * STEP, steps: fill('closed').map((p, i) => (i < open ? 'open' : p)), fuss: 0.02 });
  return list;
}

const over = (value, line, scale) => Math.max(0, value - line) / scale;
/** How bad five minutes are for the class. The weights are ours: they set priorities, they are not a medical risk. */
const bother = (s) => (over(s.co2, 800, 500) + s.pm25 / 20 + over(18, s.tAir, 3) + over(s.tAir, 26, 3)) * STEP_H;

function live(group, series, first, state, block, steps) {
  const s = { ...state };
  const share = block.kind === 'lesson' ? 1 : block.kind === 'break' ? LEAVE : 0;
  const trace = [];
  let cost = 0;
  let hour = -1; let step;
  steps.forEach((position, i) => {
    const minute = block.from + i * STEP;
    const now = first + Math.floor(minute / 60);
    if (now !== hour) { hour = now; step = stepper(group.room, series[now], { people: (group.pupils + 1) * share, home: true, asleep: false }, series[now].temp >= 24); }
    step(s, position);
    if (share) cost += bother(s) * (share === 1 ? 1 : 0.3);
    trace.push({ minute, position, co2: s.co2, pm25: s.pm25, temp: s.tAir, lesson: share === 1, block: block.kind });
  });
  return { state: s, cost, trace };
}

function sumUp(trace) {
  const lessons = trace.filter((x) => x.lesson);
  const mean = (key) => lessons.reduce((a, x) => a + x[key], 0) / lessons.length;
  return {
    co2: mean('co2'), peak: Math.max(...lessons.map((x) => x.co2)), pm25: mean('pm25'), coldest: Math.min(...lessons.map((x) => x.temp)),
    good: lessons.filter((x) => x.co2 <= CLASS_LINES.good).length / lessons.length, bad: lessons.filter((x) => x.co2 > CLASS_LINES.bad).length * STEP,
  };
}

/** `midnight` is the index in `series` of the hour that starts at 00:00 of the school day. */
export function planSchool(series, midnight, group) {
  const blocks = blocksOf(group);
  const last = blocks.at(-1);
  if (series.length <= midnight + Math.ceil((last.from + last.minutes) / 60)) throw new Error('Not enough forecast hours for this school day.');
  const weather = (block) => series[midnight + Math.floor(block.from / 60)];
  const start = startState(weather(blocks[0]), group.room);
  start.co2 = 500; // nobody was in overnight

  const run = (pick) => {
    let state = start; const trace = []; const chosen = [];
    for (const block of blocks) {
      const choice = pick(block, choices(block, weather(block)));
      const out = live(group, series, midnight, state, block, choice.steps);
      state = out.state; trace.push(...out.trace); chosen.push({ ...block, choice });
    }
    return { trace, blocks: chosen, summary: sumUp(trace) };
  };

  let beam = [{ state: start, cost: 0, picks: [] }];
  for (const block of blocks) {
    const list = choices(block, weather(block));
    beam = beam.flatMap((node) => list.map((choice) => {
      const out = live(group, series, midnight, node.state, block, choice.steps);
      return { state: out.state, cost: node.cost + out.cost + choice.fuss, picks: [...node.picks, choice] };
    })).sort((a, b) => a.cost - b.cost).slice(0, 60);
  }
  const { picks } = beam[0];
  let i = 0;
  return { group, plan: run(() => picks[i++]), shut: run((block, list) => list[0]) };
}

export const clockOf = (minute) => `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(Math.round(minute % 60)).padStart(2, '0')}`;
