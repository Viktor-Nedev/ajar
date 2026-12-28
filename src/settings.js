// What the visitor told us about the room, and how it fits into a link.
import { PROFILES } from './engine/health.js';

export const DEFAULTS = {
  profile: 'asthma', people: 2, bed: 23, wake: 7, away: true, awayFrom: 8, awayTo: 16,
  level: 'middle', floor: 16, window: 'medium', facing: 'south', leakage: 'normal', leak: 0, cleaner: 0, fire: false, // leak: measured, in hundredths of an air change an hour
};
export const WINDOWS = {
  small: { width: 0.8, height: 1.1 }, medium: { width: 1.2, height: 1.4 }, large: { width: 1.8, height: 1.6 },
};

const choices = {
  profile: Object.keys(PROFILES), level: ['ground', 'middle', 'top'], window: Object.keys(WINDOWS),
  facing: ['north', 'east', 'south', 'west'], leakage: ['tight', 'normal', 'draughty'],
};
const ranges = { people: [1, 5], bed: [0, 23], wake: [0, 23], awayFrom: [0, 23], awayTo: [0, 23], floor: [6, 45], cleaner: [0, 600], leak: [0, 400] };

/** Settings may come from a link or from an old visit, so believe nothing. */
export function cleanSettings(raw = {}) {
  const out = { ...DEFAULTS };
  for (const [key, list] of Object.entries(choices)) if (list.includes(raw[key])) out[key] = raw[key];
  for (const [key, [min, max]] of Object.entries(ranges)) {
    const n = Math.round(Number(raw[key]));
    if (raw[key] !== undefined && raw[key] !== '' && Number.isFinite(n)) out[key] = Math.min(max, Math.max(min, n));
  }
  for (const key of ['away', 'fire']) if (raw[key] !== undefined) out[key] = raw[key] === true || raw[key] === '1' || raw[key] === 'true';
  if (out.wake === out.bed) out.wake = (out.bed + 8) % 24;
  return out;
}

const KEYS = Object.keys(DEFAULTS);

export function encodeLink({ settings, live, place, savedId, past }) {
  const p = new URLSearchParams();
  if ((live || past) && place) {
    p.set('at', `${place.lat.toFixed(2)},${place.lon.toFixed(2)}`);
    p.set('name', place.name);
    if (past) p.set('past', past);
  } else if (savedId) p.set('day', savedId);
  for (const key of KEYS) {
    const value = settings[key];
    if (value !== DEFAULTS[key]) p.set(key, typeof value === 'boolean' ? String(Number(value)) : value);
  }
  return p.toString();
}

/** Returns null when the link holds nothing we understand. */
export function decodeLink(hash, savedIds = []) {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const settings = {};
  for (const key of KEYS) if (p.has(key)) settings[key] = p.get(key);
  const [lat, lon] = (p.get('at') ?? '').split(',').map(Number);
  const place = p.has('at') && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
    ? { name: (p.get('name') || 'Your place').slice(0, 60), region: '', lat, lon } : null;
  const day = savedIds.includes(p.get('day')) ? p.get('day') : null;
  const past = place && /^20\d\d-\d\d-\d\d$/.test(p.get('past') ?? '') && Number.isFinite(Date.parse(p.get('past'))) ? p.get('past') : null;
  return place || day ? { settings: cleanSettings(settings), place, day, past } : null;
}
