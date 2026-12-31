// Who is out in the town, cleaned. Everything here was sent by strangers, so only numbers and known words get through.
import { cleanFace } from '../avatar/face.js';
import { cleanSpot } from '../shell/walk.js';
import { cleanNick } from './nick.js';

/** The only things people can say to each other. Never add a free text here. */
export const HELLOS = ['Hello!', 'Fresh air!', 'Time for tea', 'Nice face!', 'Good luck today', 'Good night'];
export const HOUSES = ['building', 'school', 'square', 'nursery', 'home', 'pharmacy'];
const MOST = 60;

/** `state` as the server keeps it: { key: [{ nick, face, place, at }] }. */
export function cleanCrowd(state, mine = null) {
  return Object.entries(state && typeof state === 'object' ? state : {}).slice(0, MOST * 3)
    .filter(([key, list]) => key !== mine && /^[\w-]{8,40}$/.test(key) && Array.isArray(list) && Array.isArray(list[0]?.face) && list[0].face.length > 0).slice(0, MOST)
    .map(([key, list]) => { const x = list.at(-1); return { key, nick: cleanNick(x.nick), face: cleanFace(x.face), place: HOUSES.includes(x.place) ? x.place : 'home', at: cleanSpot(x.at) }; });
}
/** The last greeting of everybody counts, and one in three seconds is enough. */
export function hears(gap = 3000) {
  const last = new Map();
  return (x, now = Date.now()) => {
    if (!x || typeof x.key !== 'string' || !Number.isInteger(x.n) || !HELLOS[x.n] || now - (last.get(x.key) ?? -gap) < gap) return null;
    last.set(x.key, now); if (last.size > 200) last.delete(last.keys().next().value); return { key: x.key, text: HELLOS[x.n] };
  };
}
/** Where somebody walks to. Only spots of the street count, and a few steps a second are enough. */
export function strides(gap = 200) {
  const last = new Map();
  return (x, now = Date.now()) => {
    const at = cleanSpot(x?.at); if (!at || typeof x.key !== 'string' || now - (last.get(x.key) ?? -gap) < gap) return null;
    last.set(x.key, now); if (last.size > 200) last.delete(last.keys().next().value); return { key: x.key, at };
  };
}
/** Points as the list of the day sends them. */
export const cleanBoard = (rows) => (Array.isArray(rows) ? rows : []).filter((r) => Number.isFinite(Number(r?.place)) && Number.isFinite(r.points)).slice(0, 21)
  .map((r) => ({ place: Number(r.place), nick: cleanNick(r.nick), face: Array.isArray(r.avatar) && r.avatar.length ? cleanFace(r.avatar) : null, points: Math.max(0, Math.min(130, Math.round(r.points))), me: r.me === true, players: Number(r.players) || 0 }));
