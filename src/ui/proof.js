// The noticeboard in the hall.
import { deg, gap, isFahrenheit } from '../data/units.js';
import { gsap } from 'gsap';
import results from '../data/backtest.json';
import { SOURCES } from '../data/sources.js';
import { initAlmanac } from './almanac.js';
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
  const above = (t) => Math.round((t - 24) * (isFahrenheit() ? 1.8 : 1) * 10) / 10; // degrees above, not a temperature
  bars(document.querySelector('[data-bars="dust"]'), {
    title: `${dusty.vsAjar}% less dust than a window left ajar`, unit: 'µg/m³',
    note: `Average fine dust breathed at home on ${dusty.n} dusty room-days, µg/m³. A shut window lets in a little less, but leaves people in stale air for ${dusty.staleClosed} hours a day instead of ${dusty.stalePlan}.`,
    rows: [{ name: 'Always ajar', value: dusty.ajar }, { name: 'Aired morning and evening', value: dusty.routine }, { name: 'Ajar plan', value: dusty.plan, main: true }, { name: 'Always shut', value: dusty.closed }],
  });
  bars(document.querySelector('[data-bars="heat"]'), {
    title: `Hot nights ${gap(hot.closed - hot.plan)} cooler than with the window shut`, unit: '° over',
    note: `How far the hottest hour of the night was above WHO's ${deg(24)}, average of ${hot.n} hot room-days. Better, but still hot.`,
    rows: [{ name: 'Always shut', value: above(hot.closed) }, { name: 'Aired morning and evening', value: above(hot.routine) }, { name: 'Always ajar', value: above(hot.ajar) }, { name: 'Ajar plan', value: above(hot.plan), main: true }],
  });
  document.querySelector('[data-cities]').innerHTML = `<h3>City by city</h3><div class="versus__scroll" tabindex="0" role="region" aria-label="Results by city"><table><thead><tr><th scope="col">City</th><th scope="col">Less dust than always ajar</th><th scope="col">Cooler nights than always shut</th></tr></thead><tbody>${[...results.byCity].sort((a, b) => a.name.localeCompare(b.name, 'en')).map((c) => `<tr><th scope="row">${c.city}</th><td>${c.dustSaved === null ? '<small>too few dusty days</small>' : `${c.dustSaved}%`}</td><td>${c.cooler === null ? '<small>too few hot days</small>' : gap(c.cooler)}</td></tr>`).join('')}</tbody></table></div>`;
  document.querySelector('.sources__list').innerHTML = `<ul>${SOURCES.map((s) => `<li><b>${s.fact}</b><a href="${s.url}">${s.source}</a></li>`).join('')}</ul>`;
  onceVisible(document.querySelector('.alma'), initAlmanac, '900px 0px');
}
