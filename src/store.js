// The one place that knows what we are looking at. Everything on the page listens to it.
import { makeRoom } from './engine/room.js';
import { makeHousehold, makePlan, PLAN_HOURS } from './engine/planner.js';
import { makeSteps } from './engine/explain.js';
import { makeAlerts } from './engine/alerts.js';
import { planRooms } from './planner-desk.js';
import { cleanSettings, decodeLink, DEFAULTS, encodeLink, WINDOWS } from './settings.js';
import { hourIndex, loadForecast, loadPast, searchPlaces, toSeries } from './data/openmeteo.js';

const KEY = 'ajar:v1';
const FIRST = 'toronto'; // what everybody sees before the network answers
const saved = {
  toronto: () => import('./data/replay/toronto.json'), sofia: () => import('./data/replay/sofia.json'), athens: () => import('./data/replay/athens.json'),
  krakow: () => import('./data/replay/krakow.json'), delhi: () => import('./data/replay/delhi.json'),
};

export const SAVED_DAYS = [
  { id: 'toronto', name: 'Toronto', bg: 'Торонто', title: 'Smoky July day', date: '18 July 2026' },
  { id: 'athens', name: 'Athens', bg: 'Атина', title: 'August heatwave', date: '23 August 2026' },
  { id: 'krakow', name: 'Kraków', bg: 'Краков', title: 'Frost and coal smoke', date: '19 January 2026' },
  { id: 'delhi', name: 'Delhi', bg: 'Делхи', title: 'Heavy winter smog', date: '17 January 2026' },
  { id: 'sofia', name: 'Sofia', bg: 'София', title: 'Winter evening smog', date: '30 January 2026' },
];

export const state = {
  settings: { ...DEFAULTS }, place: null, live: false, series: null, zone: 'UTC', start: 0,
  plan: null, steps: [], alerts: [], hour: 0, savedId: null, past: null, // past: a date from the archive, 2026-01-19
  kept: null, // when the forecast came, if it is an old one because there is no connection
  whatIf: { events: [], cleaner: 0 }, before: null, // things tried out on the second floor; `before` is the plan without them
};

const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const tell = (change) => listeners.forEach((fn) => fn(state, change));

/** What the engine needs to know about a room with these answers. */
export function specOf(s) {
  const room = makeRoom({
    floor: s.floor, window: WINDOWS[s.window], leakage: s.leakage, ach: s.leak / 100, facing: s.facing,
    topFloor: s.level === 'top', cleaner: s.cleaner,
  });
  const household = makeHousehold({
    profile: s.profile, people: s.people, bed: s.bed, wake: s.wake,
    out: s.away && s.awayFrom !== s.awayTo ? [s.awayFrom, s.awayTo] : null, groundFloor: s.level === 'ground',
    events: s.events, sleeps: s.sleeps,
  });
  return { room, household };
}

// One plan is thousands of little simulations. The neighbours, the bench and the buttons often ask for the same one.
const made = new WeakMap(); // series -> plans by start and settings

/** A plan for the current weather and any settings, without touching the page. Nobody may change what it returns. */
const shelf = (series) => { if (!made.has(series)) made.set(series, new Map()); return made.get(series); };
const nameOf = (s, start) => `${start} ${JSON.stringify(Object.entries(s).sort(([a], [b]) => (a < b ? -1 : 1)))}`;
export function planFor(s, { series, start } = state) {
  const plans = shelf(series); const key = nameOf(s, start);
  if (!plans.has(key)) {
    if (plans.size > 60) plans.clear();
    const { room, household } = specOf(s); plans.set(key, makePlan(series, start, room, household));
  }
  return plans.get(key);
}
/** The same plans, worked out next to the page: whoever scrolls past feels nothing of it. Afterwards planFor has them at once. */
export async function planAhead(list) {
  const { series, start } = state; const plans = shelf(series); const jobs = list.map((s) => ({ key: nameOf(s, start), days: 1, ...specOf(s) })).filter((job) => !plans.has(job.key));
  const late = new Promise((done) => { setTimeout(done, 8000); }); // a browser without workers works it out itself
  try { if (jobs.length) await Promise.race([planRooms('ahead', { series, start }, jobs, (key, [plan]) => { plans.set(key, plan); }), late]); } catch { /* planFor does it */ }
}

function compute() {
  const { events, cleaner } = state.whatIf; const trying = events.length > 0 || cleaner > 0;
  state.plan = planFor(state.settings); state.before = trying ? state.plan : null;
  if (trying) state.plan = planFor({ ...state.settings, events, cleaner: Math.max(cleaner, state.settings.cleaner) });
  state.steps = makeSteps(state.plan);
  state.alerts = makeAlerts(state.plan, { fire: state.settings.fire });
  state.hour = Math.min(state.hour, PLAN_HOURS - 1);
}

let home = null; // the visitor's own city, kept while they look at days from the archive
let borrowed = false; // looking at somebody else's link must not overwrite the visitor's own answers
const remember = () => {
  if (borrowed) return;
  try { localStorage.setItem(KEY, JSON.stringify({ settings: state.settings, place: home })); } catch { /* private mode */ }
};

export function setSettings(patch) {
  borrowed = false;
  if (patch.leakage && patch.leakage !== state.settings.leakage) patch = { leak: 0, ...patch }; // a guess replaces the measurement
  state.settings = cleanSettings({ ...state.settings, ...patch });
  if (state.series) compute();
  remember();
  tell('plan');
}

/** What if we fry dinner? Worked into today's plan, but never saved and never put in a link. */
export function setWhatIf(patch) {
  state.whatIf = { ...state.whatIf, ...patch };
  if (state.series) compute();
  tell('plan');
}

export function setHour(hour) {
  if (!state.plan) return;
  const next = ((Math.round(hour) % PLAN_HOURS) + PLAN_HOURS) % PLAN_HOURS;
  if (next === state.hour) return;
  state.hour = next;
  tell('hour');
}

let request = 0;

export async function showPlace(place) {
  const mine = ++request;
  tell('loading');
  try {
    const { series, zone, kept } = await loadForecast(place);
    const start = hourIndex(series, Date.now() / 1000);
    if (series.length - start < PLAN_HOURS) throw new Error('The forecast for this place is too short today.');
    if (mine !== request) return false;
    Object.assign(state, { place, live: true, kept, savedId: null, past: null, series, zone, start, hour: 0 });
    if (!borrowed) home = place;
    compute(); remember(); tell('day');
    return true;
  } catch (error) {
    if (mine === request) tell('ready');
    throw error;
  }
}

export async function loadSaved(id) {
  const file = (await saved[id]()).default;
  const { series, zone } = toSeries(file.air, file.weather, file);
  return { file, series, zone, start: series.findIndex((h, i) => i >= 24 && h.clock === 7) };
}

export async function showSaved(id) {
  const mine = ++request;
  const { file, series, zone, start } = await loadSaved(id);
  if (mine !== request) return false;
  const place = { name: file.name, region: file.region, lat: file.lat, lon: file.lon };
  Object.assign(state, { place, live: false, kept: null, savedId: id, past: null, series, zone, start, hour: 0 });
  compute(); tell('day');
  return true;
}

/** Any past day from the archive, from 07:00 to 07:00. The day before it only warms the room up. */
export async function showPast(place, date) {
  const mine = ++request;
  tell('loading');
  try {
    const on = (days) => new Date(Date.parse(`${date}T12:00Z`) + days * 864e5).toISOString().slice(0, 10);
    const { series, zone } = await loadPast(place, on(-1), on(2));
    const start = series.findIndex((h, i) => i >= 24 && h.clock === 7);
    if (start < 0 || series.length - start < PLAN_HOURS) throw new Error('The archive has no full day here.');
    if (mine !== request) return false;
    Object.assign(state, { place, live: false, kept: null, savedId: null, past: date, series, zone, start, hour: 0 });
    compute(); tell('day');
    return true;
  } catch (error) {
    if (mine === request) tell('ready');
    throw error;
  }
}
/** The date of a day from the archive, in words. */
export const pastDate = () => SAVED_DAYS.find((d) => d.id === state.savedId)?.date
  ?? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${state.past}T12:00Z`));

/** When an old forecast came, in the visitor's own time: "Monday 14:05". */
export const keptAt = () => new Intl.DateTimeFormat('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(state.kept).replace(',', '');

/** The visitor picked something here, so a link they came with no longer counts. */
export function forgetLink() {
  borrowed = false;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

/** A page left open overnight would show yesterday's plan as today's. */
export function freshen() {
  const first = state.live && state.series[state.start].t;
  if (first && (state.kept || Date.now() / 1000 >= first + 3600)) showPlace(state.place).catch(() => { /* the old plan is better than none */ });
}

/** Settings travel after the #, which browsers never send to a server. */
export const makeLink = () => `${location.origin}${location.pathname}#${encodeLink(state)}`;

/** First visit: guess the city from the clock's time zone. No location prompt, no IP lookup. */
async function guessPlace() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  const city = zone.includes('/') && !zone.startsWith('Etc/') ? zone.split('/').pop().replace(/_/g, ' ') : null;
  return city ? (await searchPlaces(city, { count: 1 }))[0] ?? null : null;
}

export async function begin() {
  const link = decodeLink(location.hash, SAVED_DAYS.map((d) => d.id));
  let memory = {};
  try { memory = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* nothing remembered */ }
  state.settings = cleanSettings(link ? link.settings : memory.settings);
  borrowed = Boolean(link);
  await showSaved(link?.day ?? FIRST); // something real on the walls before the network answers
  if (link?.day) return { guessed: false };
  if (link?.past) { try { await showPast(link.place, link.past); return { guessed: false }; } catch { return { offline: !state.live && state.savedId === FIRST }; } }
  const mine = request;
  try {
    home = memory.place && Number.isFinite(memory.place.lat) && Number.isFinite(memory.place.lon) ? memory.place : null;
    const known = link?.place ?? home;
    const place = known ?? await guessPlace();
    if (!place || mine !== request) return { guessed: false }; // the visitor was faster than our guess
    const shown = await showPlace(place);
    return { guessed: shown && !known };
  } catch { return { offline: request - mine < 2 && !state.live && state.savedId === FIRST }; }
}

export { DEFAULTS, searchPlaces };
