import { AIR, art, pic } from './art.js';
import { seeded } from './color.js';

const now = { eager: true };
const r1 = (x) => Math.round(x * 10) / 10;

// Chimneys of the nearest row, in percent of the picture.
const CHIMNEYS = [[3.2, 0.8], [18.7, 10.8], [33.9, 15.4], [47.9, 7], [65.1, 19.4], [82.9, 10.8]];
export const puffs = (spots) => spots.map(([x, y], i) => [0, 1, 2].map((k) => `<i class="puff${(i + k) % 2 ? ' puff--big' : ''}" style="--l:${x}%;--y:${y}%;--w:-${(k * 2.33 + i * 0.7).toFixed(1)}s"></i>`).join('')).join('');

/** One row of the town. Behind some of its windows somebody turns on the light at night. */
export function layer(name, { depth = '', sizes = '(max-width: 860px) 1000px, 108vw', eager = false, twice = false } = {}) {
  const wide = art(name); const small = art(`${name}-s`); const lit = art(`${name}-lit`);
  const row = `<img class="layer__day" src="${small}" srcset="${small} 1200w, ${wide} 2200w" sizes="${sizes}" alt=""${eager ? '' : ' loading="lazy"'} decoding="async" />${lit ? `<img class="layer__lit" src="${lit}" alt="" loading="lazy" decoding="async" />` : ''}${name === 'city-near' ? puffs(CHIMNEYS) : ''}`;
  return `<div class="layer layer--${name.slice(5)}"${depth ? ` data-depth="${depth}"` : ''}>${twice ? `<span>${row}</span><span>${row}</span>` : row}</div>`;
}

export function buildCity(box) {
  box.innerHTML = layer('city-far', { depth: '0.12', eager: true }) + layer('city-mid', { depth: '0.22', eager: true }) + layer('city-near', { depth: '0.3', eager: true, twice: true, sizes: '(max-width: 860px) 560px, 70vw' });
}

export function buildSky(box) {
  box.insertAdjacentHTML('afterbegin', AIR);
  box.querySelector('.sky__clouds').innerHTML = ['cloud-2', 'cloud-1', 'cloud-3', 'cloud-rain', 'cloud-1', 'cloud-rain'].map((name) => pic(name, name === 'cloud-rain' ? 'is-rain' : '', { eager: true })).join('');
  box.insertAdjacentHTML('beforeend', `<div class="sky__birds">${[0, 1, 2].map(() => `<span class="bird">${pic('fly-up', '', { eager: true })}${pic('fly-down', '', { eager: true })}</span>`).join('')}</div>`);
}

export function buildStars(box, count = 60) {
  const random = seeded(7);
  box.innerHTML = Array.from({ length: count }, () => `<i style="left:${r1(random() * 100)}%;top:${r1(random() * 72)}%;--s:${r1(1 + random() * 2.2)}px;--d:${r1(2.5 + random() * 4)}s;--w:-${r1(random() * 6)}s"></i>`).join('');
}

const ride = (name) => `<span class="ride ride--${name}">${pic(name, '', now)}</span>`;
export function buildStreet(box) {
  box.innerHTML = `${pic('tree', 'street__tree', now)}<i class="street__pool street__pool--lamp"></i><i class="street__pool street__pool--shop"></i><i class="street__pool street__pool--shop2"></i><span class="street__lamp">${pic('lamp', '', now)}${pic('lamp-lit', 'is-lit', now)}</span>${ride('car')}${ride('tram')}${ride('van')}${ride('bike')}`;
}
