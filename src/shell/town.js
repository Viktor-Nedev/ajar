// The map of the town, opened from the lift on every page. The page shrinks into its own house and the map lies there.
import { holdScroll } from '../ui/motion.js';
import { START, MAP, SPOTS, centreMap, townMap } from './map.js';
import { shrinkInto } from './trip.js';
import { here } from './places.js';

let dialog = null;
export async function openTown() {
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'town'; dialog.setAttribute('aria-labelledby', 'town-h');
    dialog.innerHTML = `<header class="town__head"><h2 id="town-h">The town</h2><p>Every house here answers one question about air. Pick one and fly there.</p></header>${townMap()}<button type="button" class="btn town__close">Close the map</button>`;
    document.body.append(dialog); dispatchEvent(new Event('ajar-me')); dispatchEvent(new Event('ajar-street'));
    dialog.querySelector('.town__close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target.closest('a[aria-current]')) { event.preventDefault(); dialog.close(); } });
    dialog.addEventListener('close', () => holdScroll(false));
  }
  const map = dialog.querySelector('.townmap__map'); map.loading = 'eager';
  const { door } = SPOTS[START]; const scale = Math.max(innerWidth / MAP.w, innerHeight / MAP.h);
  const at = innerWidth > 860 ? [innerWidth / 2 + (door[0] - MAP.w / 2) * scale, innerHeight / 2 + (door[1] - MAP.h / 2) * scale] : [innerWidth / 2, innerHeight * 0.4];
  holdScroll(true);
  await shrinkInto(at, map, () => { dialog.showModal(); centreMap(dialog); });
}
