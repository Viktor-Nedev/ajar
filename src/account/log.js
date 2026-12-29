// "I did it": every window somebody opened, kept in this browser. After "Move in" the database gets a copy (sync.js).
import { today } from './me.js';

const KEY = 'ajar:log:v1';
export const ROOM_NAMES = { bedroom: 'Bedroom', child: "Child's room", kitchen: 'Kitchen', living: 'Living room', study: 'Under the roof', class: 'Classroom' };
const WHAT = ['burst', 'ajar', 'open', 'shut'];
const HOLD = 25 * 60000; // for so long an airing counts as "just now" and can be taken back

/** Oldest first. `on` is true when the plan asked for it in that very hour, `sent` when the database knows it. */
export function cleanLog(raw, now = Date.now()) {
  return (Array.isArray(raw) ? raw : []).filter((x) => x && Number.isFinite(x.at) && x.at > 1.7e12 && x.at < now + 300000 && x.room in ROOM_NAMES)
    .map((x) => ({ at: Math.round(x.at), room: x.room, what: WHAT.includes(x.what) ? x.what : 'burst', co2: Number.isInteger(x.co2) && x.co2 >= 300 && x.co2 <= 10000 ? x.co2 : null, on: x.on === true, sent: x.sent === true }))
    .sort((a, b) => a.at - b.at).slice(-600);
}
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export let log = cleanLog(read());
const listeners = new Set();
export function onLog(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function setLog(list) { log = cleanLog(list); try { localStorage.setItem(KEY, JSON.stringify(log)); } catch { /* private mode */ } listeners.forEach((fn) => fn(log)); }
if (typeof addEventListener === 'function') addEventListener('storage', (event) => { if (event.key === KEY) { log = cleanLog(read()); listeners.forEach((fn) => fn(log)); } });

export const justNow = (room, list = log, now = Date.now()) => list.findLast((x) => x.room === room && now - x.at < HOLD) ?? null;
export function addAiring({ room = 'bedroom', what = 'burst', co2 = null, on = false } = {}) { const entry = { at: Date.now(), room, what, co2, on }; setLog([...log, entry]); return entry; }
const GONE = 'ajar:gone:v1'; // taken back, but the database still has to hear of it
export const gone = () => { try { return JSON.parse(localStorage.getItem(GONE)) ?? []; } catch { return []; } };
export function setGone(list) { try { localStorage.setItem(GONE, JSON.stringify(list.slice(-50))); } catch { /* private mode */ } }
export function takeBack(entry) { if (entry.sent) setGone([...gone(), { at: entry.at, room: entry.room }]); setLog(log.filter((x) => !(x.at === entry.at && x.room === entry.room))); }

const DAY = 86400000;
const noon = (day) => new Date(`${day}T12:00:00`).getTime();
const next = (day, n) => today(new Date(noon(day) + n * DAY));
export const byDay = (list = log) => Map.groupBy ? Map.groupBy(list, (x) => today(new Date(x.at))) : list.reduce((m, x) => { const d = today(new Date(x.at)); m.set(d, [...(m.get(d) ?? []), x]); return m; }, new Map());

/** Days in a row up to today. A day that is not over yet does not break the row. */
export function streak(list = log, day = today()) {
  const days = byDay(list); let n = 0; let d = days.has(day) ? day : next(day, -1);
  while (days.has(d)) { n += 1; d = next(d, -1); }
  return n;
}
/** The longest row there ever was. */
export function longest(list = log) { let best = 0; let run = 0; let last = null; for (const d of [...byDay(list).keys()].sort()) { run = last && next(last, 1) === d ? run + 1 : 1; best = Math.max(best, run); last = d; } return best; }

/** Whole weeks from Monday, the last one is this week: [{ day, list, future }]. */
export function calendar(list = log, weeks = 4, day = today()) {
  const days = byDay(list); const monday = next(day, -((new Date(noon(day)).getDay() + 6) % 7) - (weeks - 1) * 7);
  return Array.from({ length: weeks * 7 }, (_, i) => { const d = next(monday, i); return { day: d, list: days.get(d) ?? [], future: d > day }; });
}

/** Monday to Friday of this week in the classroom: how often, and what the meter said before. */
export function schoolWeek(list = log, day = today()) {
  return calendar(list.filter((x) => x.room === 'class'), 1, day).slice(0, 5).map((d) => { const read = d.list.map((x) => x.co2).filter(Boolean); return { ...d, count: d.list.length, co2: read.length ? Math.round(read.reduce((a, x) => a + x, 0) / read.length) : null }; });
}
