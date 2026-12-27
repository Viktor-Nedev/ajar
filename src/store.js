// The one place that knows what we are looking at. Everything on the page listens to it.
import { makeRoom } from './engine/room.js';
import { makeHousehold, makePlan, PLAN_HOURS } from './engine/planner.js';
import { makeSteps } from './engine/explain.js';
import { makeAlerts } from './engine/alerts.js';
import { cleanSettings, decodeLink, DEFAULTS, encodeLink, WINDOWS } from './settings.js';
import { hourIndex, loadForecast, searchPlaces, toSeries } from './data/openmeteo.js';

const KEY = 'ajar:v1';
const saved = import.meta.glob('./data/replay/*.json');

export const SAVED_DAYS = [
  { id: 'toronto', name: 'Toronto', bg: 'Торонто', title: 'Smoky July day', date: '18 July 2026' },
  { id: 'sofia', name: 'Sofia', bg: 'София', title: 'Winter evening smog', date: '30 January 2026' },
  { id: 'athens', name: 'Athens', bg: 'Атина', title: 'August heatwave', date: '23 August 2026' },
  { id: 'krakow', name: 'Kraków', bg: 'Краков', title: 'Frost and coal smoke', date: '19 January 2026' },
  { id: 'delhi', name: 'Delhi', bg: 'Делхи', title: 'Heavy winter smog', date: '17 January 2026' },
];

export const state = {
  settings: { ...DEFAULTS }, place: null, live: false, series: null, zone: 'UTC', start: 0,
  plan: null, steps: [], alerts: [], hour: 0, savedId: null,
};

const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const tell = (change) => listeners.forEach((fn) => fn(state, change));

/** A plan for the current weather and any settings, without touching the page. */
export function planFor(s, { series, start } = state) {
  const room = makeRoom({
    floor: s.floor, window: WINDOWS[s.window], leakage: s.leakage, facing: s.facing,
    topFloor: s.level === 'top', cleaner: s.cleaner,
  });
  const household = makeHousehold({
    profile: s.profile, people: s.people, bed: s.bed, wake: s.wake,
    out: s.away && s.awayFrom !== s.awayTo ? [s.awayFrom, s.awayTo] : null, groundFloor: s.level === 'ground',
  });
  return makePlan(series, start, room, household);
}

function compute() {
  state.plan = planFor(state.settings);
  state.steps = makeSteps(state.plan);
  state.alerts = makeAlerts(state.plan, { fire: state.settings.fire });
  state.hour = Math.min(state.hour, PLAN_HOURS - 1);
}

const remember = () => {
  try { localStorage.setItem(KEY, JSON.stringify({ settings: state.settings, place: state.live ? state.place : null })); } catch { /* private mode */ }
};

export function setSettings(patch) {
  state.settings = cleanSettings({ ...state.settings, ...patch });
  if (state.series) compute();
  remember();
  tell('plan');
}

export function setHour(hour) {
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
    const { series, zone } = await loadForecast(place);
    const start = hourIndex(series, Date.now() / 1000);
    if (series.length - start < PLAN_HOURS) throw new Error('The forecast for this place is too short today.');
    if (mine !== request) return false;
    Object.assign(state, { place, live: true, savedId: null, series, zone, start, hour: 0 });
    compute(); remember(); tell('day');
    return true;
  } catch (error) {
    if (mine === request) tell('ready');
    throw error;
  }
}

export async function loadSaved(id) {
  const file = (await saved[`./data/replay/${id}.json`]()).default;
  const { series, zone } = toSeries(file.air, file.weather, file);
  return { file, series, zone, start: series.findIndex((h, i) => i >= 24 && h.clock === 7) };
}

export async function showSaved(id) {
  const mine = ++request;
  const { file, series, zone, start } = await loadSaved(id);
  if (mine !== request) return false;
  const place = { name: file.name, region: file.region, lat: file.lat, lon: file.lon };
  Object.assign(state, { place, live: false, savedId: id, series, zone, start, hour: 0 });
  compute(); tell('day');
  return true;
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
  await showSaved(link?.day ?? 'sofia'); // something real on the walls before the network answers
  if (link?.day) return { guessed: false };
  const mine = request;
  try {
    const known = link?.place ?? (memory.place && Number.isFinite(memory.place.lat) && Number.isFinite(memory.place.lon) ? memory.place : null);
    const place = known ?? await guessPlace();
    if (!place || mine !== request) return { guessed: false }; // the visitor was faster than our guess
    const shown = await showPlace(place);
    return { guessed: shown && !known };
  } catch { return { offline: request - mine < 2 && !state.live && state.savedId === 'sofia' }; }
}

export { DEFAULTS, searchPlaces };
