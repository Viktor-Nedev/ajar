// Line charts drawn as SVG: outside, your plan, always ajar. One measure per chart.
import { LIMITS } from '../engine/constants.js';
import { setHour, state } from '../store.js';
import { pad, STATE_NAMES, stopTour } from './facade.js';

const TABS = [
  { id: 'pm25', name: 'Dust', unit: 'µg/m³', title: 'Fine dust (PM2.5)', line: LIMITS.pm25, lineName: 'WHO, daily average 15', floor: 30, zero: true },
  { id: 'temp', name: 'Warmth', unit: '°C', title: 'Temperature', line: null, floor: 0 },
  { id: 'co2', name: 'Stale air', unit: 'ppm', title: 'Carbon dioxide (CO₂)', line: LIMITS.co2Stale, lineName: 'Sleep suffers above 1,150', floor: 1300, zero: true },
];
const SERIES = [
  { id: 'out', name: 'Outside', colour: 'var(--series-out)', dash: '' },
  { id: 'habit', name: 'Always ajar', colour: 'var(--series-habit)', dash: '7 5' },
  { id: 'plan', name: 'Your plan', colour: 'var(--series-plan)', dash: '' },
];
const format = new Intl.NumberFormat('en');
const NS = 'http://www.w3.org/2000/svg';
const make = (tag, attrs, text) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
};

/** Round steps for the axis: 1, 2 or 5 times a power of ten. */
export function ticks(min, max, count = 4) {
  const rough = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough);
  const list = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) list.push(Number(v.toFixed(6)));
  return list;
}

/** Push labels apart so that none overlap. */
export function spread(labels, gap, top, bottom) {
  const list = [...labels].sort((a, b) => a.y - b.y);
  list.forEach((l, i) => { l.y = Math.max(l.y, i ? list[i - 1].y + gap : top); });
  for (let i = list.length - 1; i >= 0; i--) list[i].y = Math.min(list[i].y, i === list.length - 1 ? bottom : list[i + 1].y - gap);
  return list;
}

export function initCharts() {
  const bar = document.querySelector('.tabs'); const panel = document.querySelector('#chart-panel');
  let tab = TABS[0]; let geometry = null; let parts = null;
  bar.append(...TABS.map((t) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'chip', id: `tab-${t.id}`, textContent: t.name });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'chart-panel');
    b.addEventListener('click', () => { tab = t; draw(); });
    return b;
  }));
  bar.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    tab = TABS[(TABS.indexOf(tab) + move + TABS.length) % TABS.length]; draw(); bar.children[TABS.indexOf(tab)].focus();
  });

  const values = () => {
    const { day, run, habits } = state.plan;
    const pick = (list) => list.slice(0, 24).map((h) => h[tab.id]);
    return { ...(tab.id === 'co2' ? {} : { out: pick(day.hours) }), habit: pick(habits.ajar.hours), plan: pick(run.hours) };
  };

  function draw() {
    [...bar.children].forEach((b, i) => { const on = TABS[i] === tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    panel.setAttribute('aria-labelledby', `tab-${tab.id}`);
    const data = values(); const shown = SERIES.filter((s) => data[s.id]);
    const all = Object.values(data).flat();
    const W = Math.max(300, panel.clientWidth); const H = W < 520 ? 290 : 340;
    const m = { l: 46, r: W < 520 ? 14 : 104, t: 18, b: 64 };
    const lo = tab.zero ? 0 : Math.floor(Math.min(...all) - 1);
    const hi = Math.max(tab.floor, ...all) * (tab.zero ? 1.06 : 1) + (tab.zero ? 0 : 1);
    const x = (i) => m.l + (i / 23) * (W - m.l - m.r); const y = (v) => H - m.b - ((v - lo) / (hi - lo)) * (H - m.t - m.b);
    geometry = { W, H, m, x, y, data, shown };

    const svg = make('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart__svg', role: 'img', tabindex: '0', 'aria-label': `${tab.title}, hour by hour. Use the arrow keys to read the values, or open the table below.` });
    for (const v of ticks(lo, hi)) {
      svg.append(make('path', { d: `M${m.l} ${y(v)}H${W - m.r}`, class: 'chart__grid' }), make('text', { x: m.l - 9, y: y(v) + 5, 'text-anchor': 'end' }, format.format(v)));
    }
    if (tab.line) {
      svg.append(make('path', { d: `M${m.l} ${y(tab.line)}H${W - m.r}`, class: 'chart__limit' }), make('text', { ...quiet(data, W, H, m, x, y), class: 'chart__limit-name' }, tab.lineName));
    }
    // The window itself, as a band under the lines.
    const cell = (W - m.l - m.r) / 23;
    state.plan.positions.forEach((p, i) => {
      const high = { closed: 5, ajar: 11, open: 18, burst: 18 }[p]; const wide = (p === 'burst' ? 0.32 : 1) * (cell - 2);
      const left = Math.max(m.l, x(i) - cell / 2); const right = Math.min(W - m.r, left + wide);
      svg.append(make('rect', { x: left, y: H - m.b + 32 - high, width: Math.max(2, right - left), height: high, rx: 1.5, class: `chart__pos chart__pos--${p}` }));
    });
    state.plan.day.hours.slice(0, 24).forEach((h, i) => { if (i % (W < 520 ? 6 : 3) === 0) svg.append(make('text', { x: x(i), y: H - 12, 'text-anchor': i ? 'middle' : 'start' }, `${pad(h.clock)}:00`)); });
    for (const s of shown) {
      svg.append(make('path', { d: `M${data[s.id].map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}`, fill: 'none', stroke: s.colour, 'stroke-width': s.id === 'plan' ? 3.5 : 2.25, 'stroke-dasharray': s.dash, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    }
    if (W >= 520) spread(shown.map((s) => ({ s, y: y(data[s.id][23]) })), 18, m.t + 8, H - m.b).forEach((l) => {
      svg.append(make('rect', { x: W - m.r + 8, y: l.y - 4, width: 9, height: 9, rx: 2, fill: l.s.colour }), make('text', { x: W - m.r + 22, y: l.y + 5, class: 'chart__name' }, l.s.name));
    });
    const cross = make('path', { class: 'chart__cross' }); svg.append(cross);
    const dots = shown.map((s) => { const c = make('circle', { r: 5, fill: s.colour, class: 'chart__dot' }); svg.append(c); return c; });

    const tip = Object.assign(document.createElement('div'), { className: 'chart__tip' });
    const head = document.createElement('figcaption');
    head.innerHTML = `<b></b><span class="chart__legend">${shown.map((s) => `<span><svg width="24" height="8" aria-hidden="true"><path d="M1 4h22" stroke="${s.colour}" stroke-width="3.500" stroke-dasharray="${s.dash}"/></svg>${s.name}</span>`).join('')}</span>`;
    head.firstChild.textContent = `${tab.title}, ${tab.unit}`;
    panel.replaceChildren(head, svg, tip, table(data, shown));
    parts = { svg, cross, dots, tip };

    const follow = (event) => {
      const box = svg.getBoundingClientRect();
      const i = Math.round((((event.clientX - box.left) / box.width) * W - m.l) / (W - m.l - m.r) * 23);
      stopTour(); setHour(Math.min(23, Math.max(0, i)));
    };
    svg.addEventListener('pointermove', follow); svg.addEventListener('pointerdown', follow);
    svg.addEventListener('keydown', (event) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!move) return;
      event.preventDefault(); stopTour(); setHour(Math.min(23, Math.max(0, state.hour + move)));
    });
    point();
  }

  /** Somewhere along the limit line where its name does not sit on the curves. */
  function quiet(data, W, H, m, x, y) {
    const wide = tab.lineName.length * 7.2; const at = y(tab.line); let best = null;
    for (const below of [false, true]) {
      const [top, bottom] = below ? [at + 4, at + 24] : [at - 24, at - 2];
      if (bottom > H - m.b || top < m.t) continue;
      for (let left = m.l + 6; left + wide <= W - m.r; left += 12) {
        let room = Infinity;
        for (const list of Object.values(data)) for (let i = 0; i < 24; i++) {
          if (x(i) < left - 34 || x(i) > left + wide + 34) continue;
          const v = y(list[i]); room = Math.min(room, v < top ? top - v : v > bottom ? v - bottom : -1);
        }
        if (!best || room > best.room) best = { room, x: left, y: below ? at + 18 : at - 7 };
      }
    }
    return best ? { x: best.x, y: best.y } : { x: m.l + 6, y: at - 7 };
  }

  function table(data, shown) {
    const box = document.createElement('details'); box.className = 'chart__table';
    box.innerHTML = `<summary>Show as a table</summary><div class="versus__scroll" tabindex="0" role="region" aria-label="Values hour by hour"><table><thead><tr><th scope="col">Hour</th><th scope="col">Window</th>${shown.map((s) => `<th scope="col">${s.name}</th>`).join('')}</tr></thead><tbody>${state.plan.positions.map((p, i) => `<tr><th scope="row">${pad(state.plan.day.hours[i].clock)}:00</th><td>${STATE_NAMES[p]}</td>${shown.map((s) => `<td>${format.format(Math.round(data[s.id][i]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return box;
  }

  function point() {
    const { W, H, m, x, y, data, shown } = geometry; const i = state.hour;
    parts.cross.setAttribute('d', `M${x(i)} ${m.t}V${H - m.b + 34}`);
    shown.forEach((s, k) => { parts.dots[k].setAttribute('cx', x(i)); parts.dots[k].setAttribute('cy', y(data[s.id][i])); });
    const rows = shown.map((s) => { const row = document.createElement('span'); row.innerHTML = `<i style="background:${s.colour}"></i><span></span><b></b>`; row.children[1].textContent = s.name; row.children[2].textContent = format.format(Math.round(data[s.id][i])); return row; });
    const head = Object.assign(document.createElement('strong'), { textContent: `${pad(state.plan.day.hours[i].clock)}:00, ${STATE_NAMES[state.plan.positions[i]].toLowerCase()}` });
    parts.tip.replaceChildren(head, ...rows);
    const scale = parts.svg.clientWidth / W || 1;
    parts.tip.style.left = `${x(i) * scale}px`;
    parts.tip.classList.toggle('is-left', i > 11);
  }

  let width = 0;
  new ResizeObserver(() => { if (state.plan && Math.abs(panel.clientWidth - width) > 2) { width = panel.clientWidth; draw(); } }).observe(panel);
  return (change) => { if (change === 'hour' && geometry) point(); else draw(); };
}
