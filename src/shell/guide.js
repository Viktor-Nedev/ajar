// Mr Petrov knows every corner of this town. On the first visit he asks once whether he may show it, afterwards his
// face waits in the lift and at the bottom of a phone. The walk itself (tour.js) is only loaded when somebody comes along.
import { TOUR } from '../data/tour.js';
import { art } from '../ui/art.js';
import { here } from './places.js';
import { place } from './spots.js';

const KEY = 'ajar:guide:v1'; const ON = 'ajar-tour';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
/** What he remembers in this browser: `said` no or yes, `been` the places he has shown, `voice` whether he reads aloud. */
export const remember = (more) => { const now = { ...read(), ...more }; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* private mode */ } return now; };
export const memory = read;
/** On the way to another house he comes along: the next page starts with him. */
export const comeAlong = (to) => { try { sessionStorage.setItem(ON, to); } catch { /* he stays behind */ } };
const coming = () => { try { const to = sessionStorage.getItem(ON); sessionStorage.removeItem(ON); return to === here; } catch { return false; } };

export const PORTRAIT = (hat = false) => `<span class="guide__him" aria-hidden="true"><img src="${art(hat ? 'petrov-2' : 'petrov')}" alt="" draggable="false" /></span>`;
const FACE = `<i class="mini guide__face"><img src="${art('petrov')}" alt="" draggable="false" loading="lazy" /></i>`;
/** The button at the bottom of a phone. */
export const guideTab = `<button type="button" class="tabs5__guide" data-guide>${FACE}<span>Guide</span></button>`;

const shown = (e) => e.checkVisibility() && e.getBoundingClientRect().width > 0;
export const boxOf = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
/** The free part of the window: beside the lift, above the bar of a phone. */
export function freeView(gap = 20) {
  const [lift, bar] = ['.lift', '.tabs5'].map((s) => { const e = document.querySelector(s); return e && shown(e) ? boxOf(e) : null; });
  return bar ? [10, 0, innerWidth - 10, bar[1] - 10] : [gap, 0, (lift ? lift[0] : innerWidth) - gap, innerHeight - gap];
}

let busy = false;
export async function startTour(from) {
  hush(); if (busy) return; busy = true;
  try { (await import('./tour.js')).openTour({ from, opener: document.activeElement, onClose: () => { busy = false; } }); remember({ said: 'yes' }); } catch { busy = false; /* offline */ }
}
/** Shows for a moment where he can be found from now on. */
export function hint() { const b = document.querySelector('.lift__guide'); const tab = document.querySelector('.tabs5__guide'); [b, tab].forEach((x) => { if (!x) return; x.classList.add('is-told'); setTimeout(() => x.classList.remove('is-told'), 5200); }); }

let card = null;
function hush(told = false) {
  if (!card) return; const old = card; card = null; removeEventListener('scroll', drift); removeEventListener('resize', settleDown);
  old.classList.add('is-gone'); old.inert = true; setTimeout(() => old.remove(), 420); if (told) hint();
}
const drift = () => { if (scrollY > innerHeight * 0.9) hush(true); }; // whoever is reading already does not need the question
function settleDown() {
  if (!card) return; const view = freeView(24); if (view[3] < innerHeight - 40) { card.style.left = ''; card.style.top = ''; return; }
  const off = TOUR[here].off.flatMap((s) => [...document.querySelectorAll(s)]).filter(shown).map(boxOf);
  const size = [card.offsetWidth, card.offsetHeight]; const at = place(size, [view[0], 42, view[2], view[3]], off, [view[0], view[3] - size[1]], 5); card.style.left = `${Math.round(at.x)}px`; card.style.top = `${Math.round(at.y)}px`;
}
function hail() {
  const { hello, shall } = TOUR[here]; document.querySelector('.hail')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<aside class="guide__card hail" aria-labelledby="hail-h">${PORTRAIT(true)}<div class="guide__words"><h2 id="hail-h">${hello}</h2><p class="guide__say">${shall}</p></div>
    <div class="guide__do"><button type="button" class="btn btn--lamp" data-yes>Show me around</button><button type="button" class="btn btn--line" data-no>No, thanks</button></div></aside>`);
  card = document.querySelector('.hail'); settleDown();
  card.addEventListener('click', (event) => { if (event.target.closest('[data-yes]')) startTour(0); else if (event.target.closest('[data-no]')) { remember({ said: 'no' }); hush(true); } });
  addEventListener('scroll', drift, { passive: true }); addEventListener('resize', settleDown);
}

/** Puts his face into the lift and listens to every button that calls him. */
export function initGuide() {
  document.querySelector('.lift').insertAdjacentHTML('beforeend', `<button type="button" class="lift__town lift__guide" data-guide>${FACE}<span>Show me around</span></button>`);
  document.addEventListener('click', (event) => { if (event.target.closest('[data-guide]')) startTour(); });
}
/** When the page stands: go on with the walk, or ask once. */
export function greet(wait = 1400) {
  if (coming()) { setTimeout(startTour, 500, 0); return; }
  const { said, been = [] } = read(); if (said === 'no' || been.includes(here)) return;
  setTimeout(() => { if (!busy && scrollY < innerHeight * 0.5 && !document.querySelector('dialog[open], .trip')) hail(); }, wait);
}
