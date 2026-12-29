// Who you are in the town. It lives in this browser first. The database only gets a copy, and only after "Move in".
import { cleanFace } from '../avatar/face.js';
import { cleanNick, freshNick, nickName } from './nick.js';

const KEY = 'ajar:me:v1';
export const PINS = ['window', 'bell', 'cot', 'book', 'pigeon', 'cup', 'home', 'day'];
/** Everything the site keeps in a browser. `CARRY` is what can move to another device, if somebody asks for it. */
export const CARRY = ['ajar:v1', 'ajar:home:v1', 'ajar:nursery:v1', 'ajar:school:v1', 'ajar:pharmacy:v1', 'ajar:unit', 'ajar:log:v1'];

const isDay = (x) => (typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) ? x : null);
export const cleanName = (text) => String(text ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24).trim();

/** `face` is empty until somebody has looked into the mirror, `since` until they moved in, `user` while the database does not know them. */
export function cleanMe(raw) {
  return {
    name: cleanName(raw?.name), nick: Array.isArray(raw?.nick) ? cleanNick(raw.nick) : freshNick(), face: Array.isArray(raw?.face) && raw.face.length ? cleanFace(raw.face) : null,
    pins: PINS.filter((p) => Array.isArray(raw?.pins) && raw.pins.includes(p)), since: isDay(raw?.since),
    user: typeof raw?.user === 'string' && raw.user ? raw.user : null, email: typeof raw?.email === 'string' ? raw.email.slice(0, 120) : '', carry: raw?.carry === true,
  };
}

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const me = cleanMe(read());
const listeners = new Set();
export function onMe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function saveMe(patch) {
  Object.assign(me, cleanMe({ ...me, ...patch }));
  try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* private mode: it lasts as long as the page */ }
  listeners.forEach((fn) => fn(me));
}
if (typeof addEventListener === 'function') addEventListener('storage', (event) => { if (event.key === KEY) { Object.assign(me, cleanMe(read())); listeners.forEach((fn) => fn(me)); } });

export const callMe = (who = me) => who.name || nickName(who.nick);
export const today = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** All that Ajar remembers in this browser, without the key to the database. */
export function allKept(store = localStorage) {
  const out = {};
  for (let i = 0; i < store.length; i += 1) { const k = store.key(i); if (k.startsWith('ajar:') && k !== 'ajar:key') { try { out[k] = JSON.parse(store.getItem(k)); } catch { out[k] = store.getItem(k); } } }
  return out;
}
export function forgetAll(store = localStorage) { for (const k of Array.from({ length: store.length }, (_, i) => store.key(i))) if (k.startsWith('ajar:')) store.removeItem(k); }
