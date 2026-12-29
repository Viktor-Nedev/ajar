// The bell on this phone: asks the browser, tells the database where to ring, and keeps the next four days up to date.
import { nextMoves } from '../engine/week.js';
import { home, loadHome, ROOMS, settingsOf } from '../home.js';
import { planRooms } from '../planner-desk.js';
import { specOf, state, subscribe } from '../store.js';
import { bellsFrom, cleanBell, forBase } from './bells.js';
import { ask, base, moveIn, session } from './cloud.js';
import { connected, PUSH_KEY } from './config.js';
import { me } from './me.js';

const KEY = 'ajar:bell:v1'; const LIST = 'ajar:bells:v1';
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
export const bell = cleanBell(read(KEY));
export function saveBell(patch) { Object.assign(bell, cleanBell({ ...bell, ...patch })); try { localStorage.setItem(KEY, JSON.stringify(bell)); } catch { /* private mode */ } dispatchEvent(new Event('ajar-bell')); }
/** What the database was told last time: { mark, bells }. */
export const told = () => read(LIST);

const iOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const onHomeScreen = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
/** 'none' without a server, 'home' for an iPhone that has to be put on the home screen first, 'no' if the browser cannot, 'shut' if somebody said no. */
export function bellCan() {
  if (!connected || !PUSH_KEY) return 'none';
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return iOS() && !onHomeScreen() ? 'home' : 'no';
  return Notification.permission === 'denied' ? 'shut' : 'yes';
}

const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function phone(fresh = false) {
  const worker = await navigator.serviceWorker.ready; let line = await worker.pushManager.getSubscription();
  const old = line?.options.applicationServerKey; const same = old && btoa(String.fromCharCode(...new Uint8Array(old))) === btoa(String.fromCharCode(...bytes(PUSH_KEY)));
  if (line && (fresh || !same)) { await line.unsubscribe(); line = null; }
  return line ?? worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(PUSH_KEY) });
}
async function tellWhere(line) {
  const { endpoint, keys } = line.toJSON(); await ask((await base()).from('pushes').upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth, seen_at: new Date().toISOString() }));
}
export async function switchOn() {
  if (await Notification.requestPermission() !== 'granted') return false;
  if (!await session()) await moveIn();
  try { await tellWhere(await phone()); } catch (error) { if (error?.code !== '42501') throw error; await tellWhere(await phone(true)); } // this phone belonged to another door before
  saveBell({ on: true }); await ringPlan(true); return true;
}
export async function switchOff() {
  saveBell({ on: false }); try { localStorage.removeItem(LIST); } catch { /* private mode */ }
  const line = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription(); const db = await base();
  if (line) { await ask(db.from('pushes').delete().eq('endpoint', line.endpoint)); await line.unsubscribe(); }
  await ask(db.rpc('set_bells', { list: [] }));
}
export const tryBell = async () => ask((await base()).rpc('ring_me'));

let working = null;
/** Works out the bells of the next four days and hands them over, if anything has changed or three hours have gone by. */
export function ringPlan(force = false) {
  if (!bell.on || !me.user || !state.live || !state.series) return Promise.resolve(null);
  loadHome(); const rooms = ROOMS.filter((r) => home.rooms[r.id].on); const { on, ...rules } = bell;
  const mark = JSON.stringify([state.place.lat, state.place.lon, rules, home.rooms, home.events, state.settings, Math.floor(Date.now() / 108e5)]); if (!force && told()?.mark === mark) return Promise.resolve(null);
  working ??= (async () => {
    const plans = {}; const done = await planRooms('bell', { series: state.series, start: state.start }, rooms.map((r) => ({ key: r.id, ...specOf(settingsOf(r.id)), days: 4 })), (key, list) => { plans[key] = list; }); if (!done) return null;
    const bells = bellsFrom(nextMoves(rooms.filter((r) => plans[r.id]).map((r) => ({ room: r.id, plans: plans[r.id] })), Date.now() / 1000), bell);
    await ask((await base()).rpc('set_bells', { list: forBase(bells) })); try { localStorage.setItem(LIST, JSON.stringify({ mark, bells })); } catch { /* private mode */ } dispatchEvent(new Event('ajar-bell')); return bells;
  })().finally(() => { working = null; });
  return working;
}
/** On every page: a new forecast or a changed room moves the bells. */
export function keepBells() {
  let wait = 0; const soon = () => { clearTimeout(wait); wait = setTimeout(() => ringPlan().catch(() => { /* the next page tries again */ }), 2500); };
  soon(); subscribe((_, change) => { if (change === 'day' || change === 'plan') soon(); }); addEventListener('ajar-home', soon);
}
