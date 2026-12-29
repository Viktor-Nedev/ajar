// The visitor's home: five rooms, a second address and a diary. It never leaves the browser.
// The bedroom is the same room as in the building, so its answers live in store.js and stay in step.
import { setSettings, state } from './store.js';
import { cleanSettings } from './settings.js';

const KEY = 'ajar:home:v1';

export const ROOMS = [
  { id: 'study', name: 'Under the roof', sleeps: false, base: { people: 1, floor: 12, level: 'top', window: 'small', facing: 'south', away: false } },
  { id: 'child', name: "Child's room", sleeps: true, base: { profile: 'asthma', people: 1, floor: 12, window: 'medium', facing: 'east', bed: 21, wake: 7 } },
  { id: 'bedroom', name: 'Bedroom', sleeps: true, base: {} },
  { id: 'kitchen', name: 'Kitchen', sleeps: false, base: { people: 2, floor: 10, window: 'small', facing: 'north' } },
  { id: 'living', name: 'Living room', sleeps: false, base: { people: 3, floor: 24, window: 'large', facing: 'south' } },
];
/** In which room each event happens. */
export const WHERE = { frying: 'kitchen', candles: 'living', laundry: 'living', shower: 'bedroom', guests: 'living' };

const fresh = () => ({ rooms: Object.fromEntries(ROOMS.map((r) => [r.id, { on: r.id !== 'study', patch: {} }])), events: [], second: null, diary: {} });
export const home = fresh();

const isDay = (key) => /^\d{4}-\d\d-\d\d$/.test(key);
const level = (x) => ([0, 1, 2].includes(x) ? x : null);

/** Whatever is in the storage may be old, broken or edited by hand. */
export function cleanHome(raw) {
  const out = fresh();
  for (const { id } of ROOMS) {
    const room = raw?.rooms?.[id];
    if (room && typeof room === 'object') out.rooms[id] = { on: id === 'bedroom' || room.on !== false, patch: room.patch && typeof room.patch === 'object' ? { ...room.patch } : {} };
  }
  if (Array.isArray(raw?.events)) out.events = raw.events.filter((e) => e in WHERE);
  const s = raw?.second;
  if (s && Number.isFinite(s.place?.lat) && Number.isFinite(s.place?.lon)) out.second = { who: String(s.who ?? 'Grandma').slice(0, 30), place: { name: String(s.place.name ?? '').slice(0, 60), region: String(s.place.region ?? ''), lat: s.place.lat, lon: s.place.lon }, settings: cleanSettings(s.settings) };
  for (const [day, entry] of Object.entries(raw?.diary ?? {})) {
    if (isDay(day) && entry) out.diary[day] = { sleep: level(entry.sleep), cough: level(entry.cough), note: String(entry.note ?? '').slice(0, 120), dust: Number.isFinite(entry.dust) ? entry.dust : null };
  }
  return out;
}

export function loadHome() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing remembered */ }
  Object.assign(home, cleanHome(raw));
}
export function saveHome() { try { localStorage.setItem(KEY, JSON.stringify(home)); } catch { /* private mode */ } if (typeof dispatchEvent === 'function') dispatchEvent(new Event('ajar-home')); }

/** Answers for one room: the household from the building, what is usual for such a room, what the visitor changed. */
export function settingsOf(id) {
  const room = ROOMS.find((r) => r.id === id);
  const events = home.events.filter((e) => WHERE[e] === id);
  if (id === 'bedroom') return { ...state.settings, events, sleeps: true };
  const { fire, cleaner, leak, ...shared } = state.settings;
  return { ...cleanSettings({ ...shared, ...room.base, ...home.rooms[id].patch }), events, sleeps: room.sleeps };
}

export function changeRoom(id, patch) {
  if (id === 'bedroom') { setSettings(patch); return; }
  home.rooms[id].patch = { ...home.rooms[id].patch, ...patch };
  saveHome();
}
