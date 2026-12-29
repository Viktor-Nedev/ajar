// Small things that every place needs.
import { deg } from '../data/units.js';
import { AIR, art, pic } from '../ui/art.js';
import { layer } from '../ui/city.js';
import { clamp, css, hex, mix } from '../ui/color.js';
import { paintSky, skyFor } from '../ui/sky.js';
import { pad } from '../ui/facade.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const el = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };
export { eager } from '../ui/art.js';
export const select = (name, label, options) => `<label class="field"><span>${label}</span><select name="${name}">${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
export const seg = (name, label, options, chosen) => `<fieldset class="field"><legend>${label}</legend><div class="seg">${options.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === chosen ? ' checked' : ''} /><span>${t}</span></label>`).join('')}</div></fieldset>`;
export const HOURS = Array.from({ length: 24 }, (_, h) => [h, `${pad(h)}:00`]);
export const DO = { closed: 'Shut the window', ajar: 'Leave it ajar', open: 'Open it wide', burst: 'Air for 10 minutes' };
export const NOW = { closed: 'shut', ajar: 'ajar', open: 'wide open', burst: 'airing' };

/** The painted sky behind a scene, with the town at the bottom. */
const sky = (hills) => `<div class="scene__sky" aria-hidden="true">${AIR}${pic('sun', 'scene__sun', { eager: true })}${pic('moon', 'scene__moon', { eager: true })}${['cloud-2', 'cloud-1', 'cloud-3'].map((n, i) => pic(n, `scene__cloud scene__cloud--${i}`, { eager: true })).join('')}${hills}</div>`;
export const SKY = sky(layer('city-far', { eager: true }) + layer('city-mid', { eager: true }));
export const OPEN_SKY = sky(''); // where the houses of the place itself stand in front

/** Colours a scene for one hour of weather. Everything inside may use --glass, the colour of the sky in a small window. */
export function paintScene(root, w) {
  const sky = skyFor(w);
  paintSky([root], sky);
  let glass = mix(mix(hex('#a9cfe4'), hex('#e9a56c'), sky.dusk * 0.7), hex('#1b2748'), sky.deep);
  glass = mix(mix(glass, hex('#9aa5b0').map((x) => x * (1 - sky.deep * 0.75)), sky.grey), hex('#a08d6c').map((x) => x * (1 - sky.deep * 0.7)), sky.smoke * 0.85);
  root.style.setProperty('--glass', css(glass));
  root.style.setProperty('--sun-y', `${clamp(1 - w.sun.altitude / 60).toFixed(3)}`);
  root.classList.toggle('is-night', w.sun.altitude < -2);
  return sky;
}

export function showRoad() { $$('.scene__road').forEach((r) => { r.style.backgroundImage = `url(${art('street')})`; }); }

/** One line about a day, from the weather alone. */
export function headline(list) {
  const top = (key) => list.reduce((a, h) => ((h[key] ?? 0) > (a[key] ?? 0) ? h : a));
  const dust = top('pm25'); const hot = top('temp'); const low = Math.min(...list.map((h) => h.temp)); const pollen = top('pollen');
  const rain = list.reduce((a, h) => a + h.rain, 0);
  if (dust.pm25 > 35) return { icon: 'smoke-1', text: `Smog, worst at ${pad(dust.clock)}:00` };
  if (hot.temp > 30) return { icon: 'sun', text: `Hot, ${deg(hot.temp)} at ${pad(hot.clock)}:00` };
  if (pollen.pollen > 1) return { icon: 'flowers', text: `Pollen, most at ${pad(pollen.clock)}:00` };
  if (dust.pm25 > 15) return { icon: 'smoke-2', text: `Some dust at ${pad(dust.clock)}:00` };
  if (rain > 6) return { icon: 'cloud-rain', text: 'A rainy day' };
  if (low < 0) return { icon: 'moon', text: `Frost, down to ${deg(low)}` };
  return { icon: 'cloud-3', text: 'A quiet day for air' };
}

/** 24 little bars: how a window stands hour by hour. */
export function strip(plan) {
  const box = el('span', 'row5__strip'); box.setAttribute('aria-hidden', 'true');
  plan.positions.forEach((p, i) => { const c = el('i'); c.dataset.state = p; if (i % 3 === 0) c.dataset.h = pad(plan.day.hours[i].clock); box.append(c); });
  return box;
}

export const note = (a) => { const p = el('p', `note5 note5--${a.level}`); p.append(el('b', '', a.title), ` ${a.text}`); return p; };

/** Puts one sheet on paper and leaves the page alone. */
export function printSheet(sheet) {
  let box = $('.printout'); if (!box) { box = el('div', 'printout'); document.body.append(box); }
  box.replaceChildren(...[sheet].flat());
  document.body.classList.add('is-printing');
  window.print();
  document.body.classList.remove('is-printing');
}

export function keep(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } }
export function recall(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
