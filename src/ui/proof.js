// The noticeboard in the hall and the boiler room below it.
import { gsap } from 'gsap';
import results from '../data/backtest.json';
import { SOURCES } from '../data/sources.js';
import { initAlmanac } from './almanac.js';
import { piece, tile } from './art.js';
import { onceVisible, reduced } from './motion.js';

const format = new Intl.NumberFormat('en');

function bars(box, { title, note, unit, rows }) {
  const max = Math.max(...rows.map((r) => r.value));
  box.innerHTML = `<h3>${title}</h3><p>${note}</p><dl class="bars">${rows.map((r) => `<div class="bars__row${r.main ? ' is-main' : ''}"><dt>${r.name}</dt><dd><i style="--w:${(r.value / max) * 100}%"></i><b>${r.value.toFixed(1)}</b><small>${r.extra ?? unit}</small></dd></div>`).join('')}</dl>`;
  if (reduced) return;
  gsap.set(box.querySelectorAll('i'), { scaleX: 0 });
  onceVisible(box, () => gsap.to(box.querySelectorAll('i'), { scaleX: 1, duration: 1.1, ease: 'expo.out', stagger: 0.09 }));
}

export function initProof() {
  const { dusty, hot } = results;
  const put = { rows: format.format(results.rows), cities: results.cities, stillHot: `${hot.stillHot}%`, spoiled: `${results.spoiledWorseThanBestHabit}%` };
  document.querySelectorAll('[data-bt]').forEach((el) => { el.textContent = put[el.dataset.bt]; });
  const above = (t) => Math.round((t - 24) * 10) / 10;
  bars(document.querySelector('[data-bars="dust"]'), {
    title: `${dusty.vsAjar}% less dust than a window left ajar`, unit: 'µg/m³',
    note: `Average fine dust breathed at home on ${dusty.n} dusty room-days, µg/m³. A shut window lets in a little less, but leaves people in stale air for ${dusty.staleClosed} hours a day instead of ${dusty.stalePlan}.`,
    rows: [{ name: 'Always ajar', value: dusty.ajar }, { name: 'Aired morning and evening', value: dusty.routine }, { name: 'Ajar plan', value: dusty.plan, main: true }, { name: 'Always shut', value: dusty.closed }],
  });
  bars(document.querySelector('[data-bars="heat"]'), {
    title: `Hot nights ${(hot.closed - hot.plan).toFixed(1)}° cooler than with the window shut`, unit: '° over',
    note: `How far the hottest hour of the night was above WHO's 24°, average of ${hot.n} hot room-days. Better, but still hot.`,
    rows: [{ name: 'Always shut', value: above(hot.closed) }, { name: 'Aired morning and evening', value: above(hot.routine) }, { name: 'Always ajar', value: above(hot.ajar) }, { name: 'Ajar plan', value: above(hot.plan), main: true }],
  });
  document.querySelector('[data-cities]').innerHTML = `<h3>City by city</h3><div class="versus__scroll" tabindex="0" role="region" aria-label="Results by city"><table><thead><tr><th scope="col">City</th><th scope="col">Less dust than always ajar</th><th scope="col">Cooler nights than always shut</th></tr></thead><tbody>${results.byCity.map((c) => `<tr><th scope="row">${c.city}</th><td>${c.dustSaved === null ? '<small>too few dusty days</small>' : `${c.dustSaved}%`}</td><td>${c.cooler === null ? '<small>too few hot days</small>' : `${c.cooler.toFixed(1)}°`}</td></tr>`).join('')}</tbody></table></div>`;
  document.querySelector('.sources__list').innerHTML = `<ul>${SOURCES.map((s) => `<li><b>${s.fact}</b><a href="${s.url}">${s.source}</a></li>`).join('')}</ul>`;
  onceVisible(document.querySelector('.alma'), initAlmanac, '900px 0px');
  initPipes();
}

// The boiler room. Sizes follow the thickness of a pipe, so that every part fits the next one.
const THICK = 58;
const at = (x, y, change, inside) => `<g transform="translate(${x} ${y})${change ? ` ${change}` : ''}">${inside}</g>`;
const centred = (name, width, height, px = 0.5, py = 0.5, className = '') => piece(name, -width * px, -height * py, width, height, className, 'none');
const run = (x, y, length, turn = 0) => at(x, y, `rotate(${turn}) translate(0 ${-THICK / 2})`, `<rect width="${length}" height="${THICK}" fill="url(#pipe-run)"/>`);
const elbow = (x, y, sx, sy) => { const size = THICK / 0.398; return at(x, y, `scale(${sx} ${sy})`, centred('elbow', size, size, 0.752, 0.748)); };
const tee = (x, y, turn) => at(x, y, `rotate(${turn})`, centred('tee', THICK * 3.19, THICK * 2.2, 0.5, 0.715));
const flange = (x, y, turn = 0) => at(x, y, `rotate(${turn})`, centred('pipe', THICK * 3.17, THICK * 1.72));
const gauge = (x, y, r, angle, name) => at(x, y, '', `${centred('clamp', r * 3.35, r * 2.28)}${centred('gauge', r * 2, r * 2)}<text y="${r * 0.52}" text-anchor="middle" font-size="${r * 0.27}">${name}</text><g class="needle" style="--a:${angle}deg">${centred('needle', r * 0.155, r * 0.757, 0.5, 0.898)}</g>`);

function initPipes() {
  const flow = (d) => `<path class="flow" d="${d}" fill="none" stroke="#ffe6bd" stroke-width="5" stroke-dasharray="4 46" stroke-linecap="round" opacity=".7"/>`;
  document.querySelector('.pipes').innerHTML = `<svg viewBox="0 0 1600 1100" preserveAspectRatio="xMidYMin slice">
    <defs>${tile('pipe-run', 'pipe-run', THICK * 2.525, THICK)}</defs>
    ${run(1390, -60, 495, 90)}${run(1485, 530, 200)}${elbow(1390, 530, -1, 1)}
    ${run(-60, 96, 1085)}${run(1120, 190, 62, 90)}${run(1215, 346, 460)}${run(64, -60, 1240, 90)}
    ${elbow(1120, 96, 1, -1)}${elbow(1120, 346, -1, 1)}${tee(64, 96, 90)}${flange(420, 96)}${flange(900, 96)}${flange(64, 800, 90)}
    ${flow('M100 96H1080Q1120 96 1120 136V306Q1120 346 1160 346H1660')}${flow('M1390 -40V490Q1390 530 1430 530H1660')}${flow('M64 -40V1150')}
    ${gauge(1258, 346, 80, 38, 'CO₂')}${gauge(1390, 176, 64, -34, '°C')}${at(64, 560, '', centred('valve', 132, 132, 0.5, 0.5, 'valve'))}</svg>`;
}
