// Every painted piece of the building, by file name.
const files = import.meta.glob('../art/*.webp', { eager: true, query: '?url', import: 'default' });

export const art = (name) => files[`../art/${name}.webp`];

/** A picture that is only decoration. `eager` for what is on the first screen. */
export const pic = (name, className = '', { style = '', eager = false } = {}) =>
  `<img src="${art(name)}" alt=""${className ? ` class="${className}"` : ''}${style ? ` style="${style}"` : ''}${eager ? '' : ' loading="lazy"'} decoding="async" draggable="false" />`;

/** Four painted skies on top of each other. sky.js decides how much of each one shows. */
export const AIR = '<i class="air air--day"></i><i class="air air--dusk"></i><i class="air air--night"></i><i class="air air--grey"></i><i class="air air--smog"></i>';

/** The same picture inside an SVG scene, in the units of the scene. It loads when `unpack` reaches its floor. */
export const piece = (name, x, y, width, height, className = '', fit = 'xMidYMid meet') =>
  `<image data-href="${art(name)}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${fit}"${className ? ` class="${className}"` : ''}/>`;
export const tile = (id, name, width, height = width) => `<pattern id="${id}" width="${width}" height="${height}" patternUnits="userSpaceOnUse"><image data-href="${art(name)}" width="${width}" height="${height}" preserveAspectRatio="none"/></pattern>`;
/** A quilt that lies on its bed picture and breathes. Its place is measured in parts of the bed. */
export const quilt = (name, [x, y, w, h], [x0, y0, x1, y1]) => piece(name, x + w * x0, y + h * y0, w * (x1 - x0), h * (y1 - y0), 'toy__quilt', 'none');
export const QUILTS = { child: [0.2422, 0.2594, 0.8413, 0.7871], asleep: [0.2453, 0.2839, 0.9533, 0.8029] };

/** Pieces that have to be there at once instead of when somebody comes near. */
export const eager = (html) => html.replaceAll('data-href=', 'href=');

/** Pictures of a floor are fetched shortly before somebody gets there. The first screen does not wait for the cellar. */
export function unpack() {
  const open = (floor) => {
    if (floor.classList.contains('is-near')) return;
    floor.classList.add('is-near');
    floor.querySelectorAll('[data-href]').forEach((el) => { el.setAttribute('href', el.dataset.href); el.removeAttribute('data-href'); });
  };
  const floors = document.querySelectorAll('.floor, .night');
  const watch = new IntersectionObserver((entries) => entries.filter((e) => e.isIntersecting).forEach((e) => { watch.unobserve(e.target); open(e.target); }), { rootMargin: '1300px 0px' });
  floors.forEach((floor) => watch.observe(floor));
  // Then the rest, one floor at a time, so that a ride with the lift finds the rooms furnished.
  if (!navigator.connection?.saveData) floors.forEach((floor, i) => setTimeout(open, 5000 + i * 900, floor));
}
