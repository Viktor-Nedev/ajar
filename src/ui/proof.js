// The noticeboard in the hall and the boiler room below it.
import { gsap } from 'gsap';
import results from '../data/backtest.json';
import { SOURCES } from '../data/sources.js';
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
  initPipes();
}

function gauge(x, y, r, angle, name) {
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#c9a24a"/><circle r="${r * 0.84}" fill="#f7f1e1"/><path d="M${-r * 0.55} ${r * 0.32}A${r * 0.64} ${r * 0.64} 0 1 1 ${r * 0.55} ${r * 0.32}" fill="none" stroke="#16213a" stroke-width="${r * 0.06}" stroke-dasharray="${r * 0.05} ${r * 0.16}"/><path d="M${r * 0.3} ${-r * 0.56}A${r * 0.64} ${r * 0.64} 0 0 1 ${r * 0.55} ${r * 0.32}" fill="none" stroke="#a8462c" stroke-width="${r * 0.12}"/><path class="needle" style="--a:${angle}deg" d="M0 ${r * 0.14}V${-r * 0.6}" stroke="#a8462c" stroke-width="${r * 0.08}" stroke-linecap="round"/><circle r="${r * 0.1}" fill="#16213a"/><text y="${r * 0.58}" text-anchor="middle" font-size="${r * 0.24}">${name}</text></g>`;
}

function initPipes() {
  const pipe = (d) => `<path d="${d}" fill="none" stroke="#5b2f16" stroke-width="44"/><path d="${d}" fill="none" stroke="#b56a35" stroke-width="36"/><path d="${d}" fill="none" stroke="#e6a26a" stroke-width="7" transform="translate(-7 -8)" opacity=".75"/><path class="flow" d="${d}" fill="none" stroke="#ffd9a8" stroke-width="5" stroke-dasharray="4 46" stroke-linecap="round"/>`;
  const joint = (x, y, turn = 0) => `<rect x="${x - 27}" y="${y - 13}" width="54" height="26" rx="4" fill="#8f4f24" stroke="#4a2410" stroke-width="3" transform="rotate(${turn} ${x} ${y})"/>`;
  document.querySelector('.pipes').innerHTML = `<svg viewBox="0 0 1600 1100" preserveAspectRatio="xMidYMin slice">
    ${pipe('M-40 96H1060Q1120 96 1120 156V286Q1120 346 1180 346H1660')}${pipe('M1390 -40V470Q1390 530 1450 530H1660')}${pipe('M64 -40V1150')}
    ${joint(400, 96, 90)}${joint(900, 96, 90)}${joint(1120, 220)}${joint(1390, 150)}${joint(1390, 420)}${joint(64, 330)}${joint(64, 800)}
    ${gauge(1250, 196, 78, 38, 'CO₂')}${gauge(1262, 474, 60, -34, '°C')}
    <g class="valve" transform="translate(64 560)"><circle r="50" fill="none" stroke="#a8462c" stroke-width="14"/><path d="M-44 0H44M0-44V44" stroke="#a8462c" stroke-width="11"/><circle r="13" fill="#c9a24a"/></g></svg>`;
}
