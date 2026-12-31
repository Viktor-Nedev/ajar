// From one place to another: the page shrinks into its house on the map, a pigeon leads the way over the roofs,
// and the camera stops at the next door. The next page opens it. One click or key skips the flight.
import { gsap } from 'gsap';
import { art } from '../ui/art.js';
import { drawFace } from '../avatar/draw.js';
import { me } from '../account/me.js';
import { holdScroll, reduced } from '../ui/motion.js';
import { cover, openCover, rattle } from './covers.js';
import { MAP, SPOTS, START } from './map.js';
import { here, linkTo, PLACES } from './places.js';

const NOTE = 'ajar-trip';
const mix = (a, b, t) => a + (b - a) * t;
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const root = document.documentElement;

/** Shows `change` while the picture of the old page flies into a point of the screen. */
export async function shrinkInto([x, y], picture, change) {
  if (picture) await Promise.race([picture.decode().catch(() => {}), wait(350)]);
  if (reduced || !document.startViewTransition) { change(); return; }
  root.style.setProperty('--to-x', `${Math.round(x - innerWidth / 2)}px`); root.style.setProperty('--to-y', `${Math.round(y - innerHeight / 2)}px`);
  root.classList.add('is-shrinking');
  const shown = document.startViewTransition(change);
  shown.finished.finally(() => root.classList.remove('is-shrinking'));
  await shown.updateCallbackDone;
}

/** The place a link leads to, if it is another house of the town. */
function placeOf(link) {
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin) return null;
  const p = PLACES.find(({ id }) => { const to = new URL(linkTo(id), location.href).pathname; return url.pathname === to || url.pathname === `${to}index.html`; });
  return p && p.id !== here ? p.id : null;
}

/** A hand on a link is enough to fetch the next page and to get the map ready. */
const packed = new Set();
function pack(to, href) {
  if (packed.has(to)) return; packed.add(to);
  document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: href.split('#')[0] }));
  Object.assign(new Image(), { src: art('bg-town-map') }).decode().catch(() => {});
}

let flying = false;
async function fly(to, href, fromMap, walked) { // `walked`: the visitor stands in front of the door already
  flying = true; holdScroll(true); pack(to, href);
  const [bx, by] = SPOTS[to].door; const [ax, ay] = walked ? [bx, by] : SPOTS[START].door; const view = fromMap && document.querySelector('dialog.town').view; const far = Math.hypot(bx - ax, by - ay);
  const box = Object.assign(document.createElement('div'), { className: 'trip' }); box.setAttribute('aria-hidden', 'true');
  const [cx, cy] = [(ax + bx) / 2, Math.min(ay, by) - 90 - far * 0.16]; // the pigeon flies in a bow
  const on = (t) => [(1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * bx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * cy + t * t * by];
  const steps = Math.round(far / 34); const dots = Array.from({ length: steps }, (_, i) => (i + 1) / (steps + 1));
  box.innerHTML = `<div class="trip__map"><img src="${art('bg-town-map')}" alt="" decoding="sync" />
      <svg viewBox="0 0 ${MAP.w} ${MAP.h}">${dots.map((t) => { const [x, y] = on(t); return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="4.500" opacity="0"/>`; }).join('')}<ellipse class="trip__shade" rx="15" ry="6"/></svg>
      <div class="trip__bird"><img src="${art('fly-up')}" alt="" /><img src="${art('fly-down')}" alt="" />${me.face ? `<i class="mini">${drawFace(me.face)}</i>` : ''}</div></div>
    ${(walked ? [] : ['cloud-3', 'cloud-2', 'cloud-1']).map((n, i) => `<img class="trip__cloud trip__cloud--${i}" src="${art(n)}" alt="" />`).join('')}${cover(to)}`;
  const map = box.querySelector('.trip__map'); const bird = box.querySelector('.trip__bird'); const shade = box.querySelector('.trip__shade');
  const circles = [...box.querySelectorAll('circle')]; const [up, down] = bird.children; const front = box.querySelector('.cover');
  const fit = Math.max(innerWidth / MAP.w, innerHeight / MAP.h); const close = Math.max(1.9, 1.5 / fit);
  let eye = [1, 0, 0]; const seen = (x, y) => [eye[1] + x * eye[0], eye[2] + y * eye[0]]; // from the map to the screen
  const look = (x, y, z) => { // the camera, kept inside the picture
    const s = fit * z; eye = [s, Math.min(0, Math.max(innerWidth - MAP.w * s, innerWidth / 2 - x * s)), Math.min(0, Math.max(innerHeight - MAP.h * s, innerHeight / 2 - y * s))];
    map.style.transform = `translate(${eye[1]}px, ${eye[2]}px) scale(${s})`;
  };
  const now = { u: 0, zoom: 0 };
  const draw = () => {
    const { u, zoom } = now; const t = Math.min(1, u * 1.12);
    const start = view ? view.z : close; const dip = Math.sin(Math.PI * u) * Math.min(0.55, far / 1500);
    const z = Math.max(1, Math.exp(mix(Math.log(start), Math.log(close), u)) * (1 - dip)) * 14 ** (zoom * 0.62);
    const from = view ? [view.x, view.y] : [ax, ay];
    look(mix(from[0], bx, u), mix(from[1], by, u), z); const [dx, dy] = seen(bx, by);
    const [x, y] = on(t); const flap = Math.floor(u * 15) % 2;
    bird.style.transform = `translate(${x - 38}px, ${y - 40}px) scaleX(${bx > ax ? -1 : 1}) rotate(${mix(9, -9, t)}deg)`; bird.style.opacity = walked || u > 0.97 ? 0 : 1;
    up.style.opacity = flap; down.style.opacity = 1 - flap;
    shade.style.opacity = walked ? 0 : ''; shade.setAttribute('cx', mix(ax, bx, t)); shade.setAttribute('cy', mix(ay, by, t));
    circles.forEach((c, i) => c.setAttribute('opacity', dots[i] < t - 0.02 ? 0.95 : 0));
    // The front grows out of its own little door on the map.
    const size = Math.exp(mix(Math.log(0.075), 0, zoom)); const cut = (1 - zoom) ** 1.5;
    front.style.visibility = zoom > 0 ? 'visible' : 'hidden'; front.style.opacity = Math.min(1, zoom * 3.5);
    front.style.transform = `translate(${mix(dx - innerWidth / 2, 0, zoom)}px, ${mix(dy - innerHeight / 2, 0, zoom)}px) scale(${size})`;
    front.style.clipPath = `inset(${cut * 20}% ${cut * 36}% ${cut * 9}% ${cut * 36}% round ${cut * 60}px)`;
  };
  draw();
  if (fromMap) { // the same map lies there already, only the signs go
    await map.firstElementChild.decode().catch(() => {});
    document.querySelector('dialog.town').append(box); gsap.from(box, { opacity: 0, duration: 0.16, ease: 'none' });
  } else await shrinkInto(seen(ax, ay), map.firstElementChild, () => { document.querySelector('dialog[open]')?.close(); document.body.append(box); holdScroll(true); });
  let gone = false;
  const go = () => {
    if (gone) return; gone = true;
    now.u = 1; now.zoom = 1; draw(); front.removeAttribute('style');
    try { sessionStorage.setItem(NOTE, JSON.stringify({ to, at: Date.now(), html: to === 'building' ? '' : front.outerHTML, fonts: performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /-latin-wght.*woff2$/.test(n)) })); } catch { /* the door is simply not there */ }
    location.href = href;
  };
  const long = walked ? 0.6 : mix(0.85, 1.2, Math.min(1, far / 1200)); let trips = 1; try { trips = Number(sessionStorage.getItem(`${NOTE}s`)) + 1; sessionStorage.setItem(`${NOTE}s`, trips); } catch { /* every flight is the first one */ }
  const flight = gsap.timeline({ onUpdate: draw, onComplete: go })
    .to(now, { u: 1, duration: long, ease: 'power2.inOut' }, fromMap ? 0.05 : 0.16)
    .to(now, { zoom: 1, duration: 0.55, ease: 'power2.inOut' }, '-=0.24')
    .fromTo(box.querySelectorAll('.trip__cloud'), { xPercent: (i) => (bx > ax ? 1 : -1) * [130, 210, 170][i], autoAlpha: 1 }, { xPercent: (i) => (bx > ax ? -1 : 1) * [190, 130, 230][i], duration: long * 1.15, ease: 'sine.inOut', stagger: 0.07 }, 0.1);
  if (to === 'square') flight.add(rattle(front, 0.55), '-=0.55');
  if (trips > 3) flight.timeScale(1.4); // whoever flies a lot knows the way
  const skip = (event) => { if (event.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(event.key)) return; event.preventDefault(); flight.kill(); go(); };
  setTimeout(() => { addEventListener('pointerdown', skip, { once: true }); addEventListener('keydown', skip, { once: true }); }, 350);
}

/** Every link to another house takes the way over the map. New tabs, held keys and calm visitors go straight there. */
export function initTrips() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    const to = placeOf(link);
    if (!to || reduced || navigator.connection?.saveData) return;
    event.preventDefault();
    if (!flying) fly(to, link.href, Boolean(link.closest('dialog.town')), Boolean(link.dataset.walked));
  });
  const near = (event) => { const link = event.target.closest?.('a[href]'); const to = link && !reduced && placeOf(link); if (to) pack(to, link.href); };
  ['pointerover', 'focusin', 'touchstart'].forEach((kind) => document.addEventListener(kind, near, { passive: true }));
  // The back button brings the old page as it was left, in the middle of the flight.
  addEventListener('pageshow', (event) => { if (event.persisted) { document.querySelectorAll('.trip, body > .cover').forEach((x) => x.remove()); root.classList.remove('is-arriving'); flying = false; holdScroll(false); } });
  if (!reduced && !navigator.connection?.saveData) addEventListener('load', () => setTimeout(() => { new Image().src = art('bg-town-map'); }, 4000));
}

/** Did somebody just fly here? Then the door is already drawn (see the small script in every page). */
export const arriving = () => root.classList.contains('is-arriving');
export async function arrive(ready) {
  if (!arriving()) return;
  const box = document.querySelector('body > .cover');
  const pictures = box ? [...box.querySelectorAll('img')] : [Object.assign(new Image(), { src: art('shutters') })];
  await Promise.race([Promise.all([document.fonts.ready, Promise.race([ready, wait(700)]), ...pictures.map((i) => i.decode().catch(() => {}))]), wait(1600)]);
  window.ajarSeam?.skipTransition(); root.classList.remove('is-arriving');
  if (box) await openCover(box);
}
