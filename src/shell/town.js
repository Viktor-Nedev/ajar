// The map of the town, opened from the lift on every page. The page shrinks into its own house and the map lies there.
// It can be dragged and zoomed, it gets dark when it is dark outside, and whoever steps out walks through it.
import { holdScroll } from '../ui/motion.js';
import { art } from '../ui/art.js';
import { state } from '../store.js';
import { isOut, setOut } from '../account/out.js';
import { makeCamera } from './camera.js';
import { START, MAP, SPOTS, streetBox, townMap } from './map.js';
import { shrinkInto } from './trip.js';

const ICONS = { in: 'M12 5v14M5 12h14', out: 'M5 12h14', sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1.500v2M12 20.500v2M1.500 12h2M20.500 12h2M4.600 4.600L6 6M18 18l1.400 1.400M19.400 4.600L18 6M6 18l-1.400 1.400', moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z' };
const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
let dialog = null; let eye = null; let dark = null;

/** Night on the map: when the sun is down where the visitor lives, or when they want it. */
function light(night) {
  dark = night; dialog.classList.toggle('is-night', night); const b = dialog.querySelector('[data-sky]'); b.innerHTML = icon(night ? 'sun' : 'moon'); b.setAttribute('aria-label', night ? 'Show the town by day' : 'Show the town at night');
  const lit = dialog.querySelector('.townmap__lit'); if (night && !lit.src) lit.src = art('bg-town-lit');
}
function build() {
  dialog = document.createElement('dialog');
  dialog.className = 'town'; dialog.setAttribute('aria-labelledby', 'town-h');
  dialog.innerHTML = `<header class="town__head"><div class="town__look"><h2 id="town-h">The town</h2><p>Every house here answers one question about air. Pick one and fly there, or drag the map and look around.</p></div>
      <div class="town__walk"><h2>Out for a walk</h2><p>Tap where you want to go, or use the arrow keys. Every yellow sign knows something about the air.</p></div>${streetBox()}</header>${townMap()}
    <div class="town__tools" role="group" aria-label="The map"><button type="button" data-zoom="1.35" aria-label="Closer">${icon('in')}</button><button type="button" data-zoom="0.74" aria-label="Further away">${icon('out')}</button><button type="button" data-sky></button></div><button type="button" class="btn town__close">Close the map</button>`;
  document.body.append(dialog); dispatchEvent(new Event('ajar-me')); dispatchEvent(new Event('ajar-street'));
  dialog.querySelector('.townmap__map').insertAdjacentHTML('afterend', '<i class="townmap__dark"></i><img class="townmap__lit" alt="" draggable="false" />');
  dialog.querySelector('.town__close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.town__tools').addEventListener('click', (event) => { const b = event.target.closest('button'); if (b.dataset.zoom) eye.fly(eye.eye.x, eye.eye.y, eye.eye.z * b.dataset.zoom, 0.35); else light(!dark); });
  dialog.addEventListener('click', (event) => { if (event.target.closest('a[aria-current]')) { event.preventDefault(); dialog.close(); } });
  dialog.addEventListener('close', () => holdScroll(false));
}
export async function openTown({ walk = isOut() } = {}) {
  if (!dialog) build();
  const map = dialog.querySelector('.townmap__map'); map.loading = 'eager'; map.sizes = '2000px'; light((state.series?.[state.start]?.sun?.altitude ?? 9) < -2);
  const { door } = SPOTS[START]; const scale = Math.max(innerWidth / MAP.w, innerHeight / MAP.h);
  const at = innerWidth > 860 ? [innerWidth / 2 + (door[0] - MAP.w / 2) * scale, innerHeight / 2 + (door[1] - MAP.h / 2) * scale] : [innerWidth / 2, innerHeight * 0.4];
  const life = import('./stroll.js'); life.catch(() => {});
  if (!dialog.open) {
    holdScroll(true);
    await shrinkInto(at, map, () => {
      dialog.showModal(); eye ??= makeCamera(dialog.querySelector('.townmap'), dialog.querySelector('.townmap__sheet')); eye.measure(); dialog.view = eye.eye;
      const { house: [x, y, w, h] } = SPOTS[START]; if (innerWidth > 860 && innerWidth / innerHeight > 1.5) eye.look(MAP.w / 2, MAP.h, 1.12); else eye.look(x + w / 2, y + h * 0.75, 1.1); // all the names are on the first view
    });
  }
  try { const town = (await life).openStroll(dialog, eye); if (walk) town.start(); } catch { /* offline: the map alone is enough */ }
}
/** Every button of the page that opens the map, and the two that lead out and in. */
export function initTown() {
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-town]')) { openTown(); return; }
    const b = event.target.closest('[data-street]'); if (!b) return;
    if (b.dataset.street === 'out') openTown({ walk: true }); else { setOut(false); import('./stroll.js').then((m) => m.goInside()).catch(() => {}); }
  });
}
