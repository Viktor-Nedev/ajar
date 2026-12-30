// The way to your own door on every page: your face in the lift and at the bottom of a phone, and the quiet work behind it.
import { drawFace, drawSitting } from '../avatar/draw.js';
import { pic } from '../ui/art.js';
import { connected } from './config.js';
import { me, onMe } from './me.js';
import { addAiring, justNow, onLog, ROOM_NAMES } from './log.js';
import { ALL_PINS, award, earned } from './pins.js';

const root = document.documentElement.dataset.root ?? './';
export const DOOR = `${root}door/`;
export const here = document.documentElement.dataset.here ?? 'building';
export const atDoor = here === 'door';
const ICON = '<svg class="glyph-place" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V3.500h12V21M3.500 21h17M14.500 12.500v.1M9 7h6v2.500H9z" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const mini = () => (me.face ? `<i class="mini">${drawFace(me.face)}</i>` : '');
/** What stands in a [data-me] of the page. Without a face of your own the cat of the town takes the place. */
const LOOKS = { '': () => mini() || ICON, face: mini, cat: () => mini() || pic('cat-sit', '', { eager: true }), seat: () => (me.face ? drawSitting(me.face) : pic('cat-sit', 'shelter6__cat')) };
export const myFace = () => LOOKS.cat();

/** "I did it" on the notification of the bell opens the page with the room in its address. */
function answerBell() {
  const room = new URLSearchParams(location.hash.slice(1)).get('did'); if (!room) return;
  history.replaceState(null, '', location.pathname + location.search); if (room in ROOM_NAMES && !justNow(room)) addAiring({ room, on: true });
}
/** Fills every [data-me] of the page, now and whenever something changes. */
export function initMine() {
  document.querySelector('.lift').insertAdjacentHTML('beforeend', `<a class="lift__town lift__me" href="${DOOR}"${atDoor ? ' aria-current="page"' : ''}><i data-me></i><span>My door</span></a>`);
  const paint = () => document.querySelectorAll('[data-me]').forEach((x) => { x.innerHTML = LOOKS[x.dataset.me](); x.classList.toggle('has-face', Boolean(me.face)); });
  onMe(paint); paint(); addEventListener('ajar-me', paint); initPins(); if (connected) watchStreet();
  answerBell(); addEventListener('hashchange', answerBell);
  // The quiet work begins when somebody has moved in, today or on an earlier visit.
  let busy = false; const work = () => { if (!connected || !me.user || busy) return; busy = true; import('./sync.js').then((m) => m.startSync()).then((on) => { busy = on; }, () => { busy = false; }); };
  onMe(work); (window.requestIdleCallback ?? setTimeout)(work, { timeout: 4000 });
}

/** The live town is only loaded when a map comes into sight, or for people who stepped out into the street before. */
function watchStreet() {
  const open = () => import('./street.js').then((m) => m.openStreet()).catch(() => { /* offline */ }); addEventListener('ajar-street', open);
  let out = false; try { out = localStorage.getItem('ajar:street:v1') === 'out'; } catch { /* private mode */ } if (out && me.user) setTimeout(open, 2500);
  const map = document.querySelector('.ending .townmap'); if (map) new IntersectionObserver((list, o) => { if (list.some((x) => x.isIntersecting)) { o.disconnect(); open(); } }, { rootMargin: '300px' }).observe(map);
}
const recall = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
export const canBeEarned = () => ALL_PINS.filter((p) => p.id !== 'home' || connected);
/** Looks what has been earned since the last time and says so in the corner of the page. */
function initPins() {
  const place = document.documentElement.dataset.here ?? 'building'; const seen = Array.isArray(recall('ajar:seen:v1')) ? recall('ajar:seen:v1') : [];
  if (!seen.includes(place)) { seen.push(place); try { localStorage.setItem('ajar:seen:v1', JSON.stringify(seen)); } catch { /* private mode */ } }
  const look = () => {
    const fresh = award(earned({ nursery: recall('ajar:nursery:v1'), game: recall('ajar:game:v1'), daily: recall('ajar:daily:v1'), seen, myths: recall('ajar:myths:v1') }));
    if (!fresh.length) return;
    const pin = ALL_PINS.find((p) => p.id === fresh.at(-1)); document.querySelector('.won8')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<a class="won8" role="status" href="${DOOR}#windows">${pic(`pin-${pin.id}`, 'pin8')}<span><b>A new pin: ${pin.name}</b>${fresh.length > 1 ? `And ${fresh.length - 1} more. ` : ''}It waits behind your door.</span></a>`);
    const card = document.querySelector('.won8'); setTimeout(() => card.classList.add('is-gone'), 7000); setTimeout(() => card.remove(), 7600);
  };
  onLog(look); addEventListener('ajar-pins', look); setTimeout(look, 3500);
}
