// The boiler room: a machine that shows what a window does, and a bench where you build a filter out of a fan.
import { deg, unitName } from '../data/units.js';
import { BOXES, readMachine } from '../engine/machine.js';
import { makeDay, play, summarize } from '../engine/planner.js';
import { planFor, setWhatIf, specOf, state, subscribe } from '../store.js';
import { eager, pic, piece, tile } from './art.js';
import { goTo, onceVisible } from './motion.js';

export function initBoiler() {
  initPipes(); initRig();
  onceVisible(document.querySelector('.bench'), initBench, '700px 0px');
}

/* ---------- The machine: three valves, three gauges ---------- */

const VALVES = [
  { key: 'wind', name: 'Wind', min: 0, max: 14, step: 0.5, say: (v) => `${v} m/s` },
  { key: 'temp', name: 'Outside', min: -15, max: 40, step: 1, say: (v) => deg(v) },
  { key: 'open', name: 'Window', min: 0, max: 100, step: 5, say: (v) => (v ? `${v}% open` : 'shut') },
];
const GAUGES = [
  { key: 'ach', name: 'The air changes', unit: 'times an hour', at: (r) => Math.sqrt(r.ach / 40), say: (r) => (r.ach < 10 ? r.ach.toFixed(1) : Math.round(r.ach)) },
  { key: 'co2', name: 'CO₂ with two asleep', unit: 'ppm', at: (r) => (r.co2 - 400) / 1200, say: (r) => Math.round(r.co2 / 10) * 10 },
  { key: 'dust', name: 'Street dust let in', unit: 'of what is outside', at: (r) => r.dust, say: (r) => `${Math.round(r.dust * 100)}%` },
];
const MOMENTS = [
  ['Frosty evening, window shut', { wind: 1, temp: -5, open: 0 }], ['Frosty evening, ten minutes wide open', { wind: 1, temp: -5, open: 100 }],
  ['Still summer noon', { wind: 0.5, temp: 23, open: 100 }], ['Windy autumn day, a hand wide', { wind: 9, temp: 12, open: 10 }],
];
const TURN = 540; // the wheel makes one and a half turns from end to end

function lasts(minutes) {
  if (minutes < 90) return `${Math.max(1, Math.round(minutes))} minutes`;
  const h = Math.round(minutes / 30) / 2; return `${String(h).replace('.5', '½')} hours`;
}

function initRig() {
  const root = document.querySelector('.rig'); const now = { wind: 2, temp: 5, open: 0 };
  root.innerHTML = `<div class="rig__line"><i class="rig__flow" aria-hidden="true"></i>
      ${VALVES.map((v) => `<div class="rig__valve"><div class="rig__wheel" data-wheel="${v.key}">${pic('be-wheel')}</div><label for="rig-${v.key}">${v.name}</label><output for="rig-${v.key}"></output><input type="range" id="rig-${v.key}" min="${v.min}" max="${v.max}" step="${v.step}" /></div>`).join('')}
      <div class="rig__glass" aria-hidden="true">${pic('be-tube')}<span>${Array.from({ length: 18 }, (_, i) => `<i style="--y:${(8 + ((i * 0.7549) % 1) * 76).toFixed(1)}%;--w:${((i * 0.5698) % 1).toFixed(3)}"></i>`).join('')}</span><em>dust on its way in</em></div>
      ${GAUGES.map((g) => `<div class="rig__gauge" data-gauge="${g.key}"><div class="rig__dial">${pic('gauge')}${pic('needle', 'rig__needle')}</div><b></b><span>${g.unit}</span><em>${g.name}</em></div>`).join('')}</div>
    <p class="rig__say" role="status"></p>
    <div class="rig__chips" role="group" aria-label="Set the machine to">${MOMENTS.map(([text], i) => `<button type="button" class="chip" data-moment="${i}">${text}</button>`).join('')}<button type="button" class="chip" data-moment="now"></button></div>`;
  const input = (key) => root.querySelector(`#rig-${key}`);
  const draw = () => {
    const r = readMachine({ ...now, open: now.open / 100 });
    for (const v of VALVES) {
      const el = input(v.key); el.value = now[v.key]; el.setAttribute('aria-valuetext', v.say(now[v.key])); root.querySelector(`output[for="rig-${v.key}"]`).textContent = v.say(now[v.key]);
      root.querySelector(`[data-wheel="${v.key}"]`).style.setProperty('--turn', `${((now[v.key] - v.min) / (v.max - v.min)) * TURN}deg`);
    }
    for (const g of GAUGES) {
      const box = root.querySelector(`[data-gauge="${g.key}"]`); const share = Math.min(1, Math.max(0, g.at(r)));
      box.style.setProperty('--a', `${-135 + share * 270}deg`); box.querySelector('b').textContent = g.say(r);
    }
    root.querySelectorAll('.rig__glass i').forEach((dot, i) => dot.classList.toggle('is-in', i < Math.round(r.dust * 18)));
    root.style.setProperty('--flow', `${Math.max(0.25, 6 / Math.sqrt(r.ach)).toFixed(2)}s`);
    const verdict = r.co2 > 1150 ? 'Hardly any dust gets in, but two people use up the air.' : r.dust > 0.75 ? 'The air is fresh. On a smoggy day the smog comes in with it.' : 'A middle way: fresher air, and part of the dust stays out.';
    root.querySelector('.rig__say').innerHTML = `Nearly all the air in the room is new after <b>${lasts(r.minutes)}</b>. ${verdict}`;
  };
  root.addEventListener('input', ({ target }) => { const key = target.id?.slice(4); if (key in now) { now[key] = Number(target.value); draw(); } });
  root.addEventListener('click', ({ target }) => {
    const id = target.closest('[data-moment]')?.dataset.moment; if (!id) return;
    const w = state.plan?.day.hours[0]; Object.assign(now, id === 'now' ? { wind: Math.min(14, Math.round(w.wind * 2) / 2), temp: Math.min(40, Math.max(-15, Math.round(w.temp))), open: now.open || 100 } : MOMENTS[id][1]); draw();
  });
  // The wheels can be turned by hand.
  let held = null;
  const angle = (event) => Math.atan2(event.clientY - held.y, event.clientX - held.x) * (180 / Math.PI);
  root.addEventListener('pointerdown', (event) => {
    const wheel = event.target.closest('[data-wheel]'); if (!wheel) return;
    event.preventDefault(); const box = wheel.getBoundingClientRect(); const v = VALVES.find((x) => x.key === wheel.dataset.wheel);
    held = { wheel, v, x: box.left + box.width / 2, y: box.top + box.height / 2, value: now[v.key] }; held.last = angle(event); wheel.setPointerCapture(event.pointerId);
  });
  root.addEventListener('pointermove', (event) => {
    if (!held) return;
    const a = angle(event); const moved = ((a - held.last + 540) % 360) - 180; held.last = a;
    held.value = Math.min(held.v.max, Math.max(held.v.min, held.value + (moved / TURN) * (held.v.max - held.v.min)));
    now[held.v.key] = Math.round(held.value / held.v.step) * held.v.step; draw();
  });
  const drop = () => { held = null; }; root.addEventListener('pointerup', drop); root.addEventListener('pointercancel', drop);
  const name = () => { if (state.place) root.querySelector('[data-moment="now"]').textContent = state.live ? `${state.place.name} right now` : `${state.place.name}, that morning`; };
  subscribe((_, change) => { if (change === 'day') name(); });
  name(); draw();
}

/* ---------- The bench: a fan, filters and cardboard ---------- */

const FAN = [138, 166, 196, 213]; // where the fan stands on the table: left, top, width, height
const SLOPE = [0.86, -0.46]; // everything deep goes up and to the right
/** The top and the right side of something as deep as `to - from`. */
function sides(from, to, [top, side], line) {
  const [x, y, w, h] = FAN; const [l, r, t, b] = [x + 9, x + w - 3, y + h * 0.1, y + h * 0.945]; const p = (px, py, d) => `${(px + d * SLOPE[0]).toFixed(1)} ${(py + d * SLOPE[1]).toFixed(1)}`;
  return `<path d="M${p(l, t, from)}L${p(r, t, from)}L${p(r, t, to)}L${p(l, t, to)}z" fill="${top}"/><path d="M${p(r, t, from)}L${p(r, b, from)}L${p(r, b, to)}L${p(r, t, to)}z" fill="${side}"/><path d="M${p(l, t, from)}L${p(l, t, to)}L${p(r, t, to)}L${p(r, b, to)}L${p(r, b, from)}M${p(r, t, from)}L${p(r, t, to)}" fill="none" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>`;
}
/** Strips of silver tape over the seam between the fan and the filter. */
function taped(from, to) {
  const [x, y, w, h] = FAN; const [l, r, t, b] = [x + 9, x + w - 3, y + h * 0.1, y + h * 0.945]; const at = (px, py, d) => `${(px + d * SLOPE[0]).toFixed(1)} ${(py + d * SLOPE[1]).toFixed(1)}`;
  const strip = (one, two) => `<path d="M${at(...one, from)}L${at(...two, from)}L${at(...two, to)}L${at(...one, to)}z" fill="#c3c8cd" stroke="#7b838c" stroke-width="1.300" stroke-linejoin="round"/>`;
  return [0.16, 0.72].map((k) => strip([l + (r - l) * k, t], [l + (r - l) * (k + 0.12), t]) + strip([r, t + (b - t) * k], [r, t + (b - t) * (k + 0.12)])).join('');
}
/** Dust that comes in dark and does not come out again. */
const dirt = (list) => list.map(([x, y, dx, dy, r], i) => `<circle class="bench__dirt" cx="${x}" cy="${y}" r="${r}" style="--x:${dx}px;--y:${dy}px;--d:${(i * -0.41).toFixed(2)}s"/>`).join('');
/** What stands on the table: the parts, a fan with one filter taped to its back, or the finished box. */
function drawBox({ filters, thick, ring }) {
  const [x, y, w, h] = FAN; const cx = x + w * 0.497; const cy = y + h * 0.532; const r = w * 0.395;
  const spin = `<g class="bench__blades"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none"/>${[0, 72, 144, 216, 288].map((a) => `<path d="M${cx} ${cy - r * 0.86}A${r * 0.86} ${r * 0.86} 0 0 1 ${cx + r * 0.7} ${cy - r * 0.5}" transform="rotate(${a} ${cx} ${cy})" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".34"/>`).join('')}</g>`;
  const loose = (all) => `${piece('be-tape', 404, 318, 68, 66)}${piece('be-scissors', 24, 352, 104, 56)}${piece('be-jar', 468, 286, 62, 94)}${all ? '' : piece('be-ring', 356, 374, 120, 70)}`;
  if (!filters) return `${piece('be-filter', 326, 208, 158, 164)}${piece('be-fan', 128, y - 4, w, h)}${piece('be-ring', 196, 366, 140, 82)}${piece('be-tape', 60, 306, 72, 72)}${piece('be-scissors', 366, 374, 110, 58)}${piece('be-jar', 474, 286, 62, 94)}`;
  if (filters > 1) return `${dirt([[24, 236, 104, 26, 5], [44, 300, 88, -8, 4], [10, 270, 122, 6, 6], [500, 228, -104, 30, 5], [522, 262, -126, 14, 6], [484, 300, -86, -10, 4], [60, 210, 76, 44, 4], [470, 196, -76, 52, 4]])}${piece('be-box', 142, 124, 252, 255)}${loose(true)}`;
  // Fan in front, filter behind it: 22 is the depth of the fan, a thick filter is as deep as four thin ones.
  const deep = 22; const back = deep + (thick > 1 ? 60 : 17); const [ox, oy] = [deep * SLOPE[0], deep * SLOPE[1]];
  const pleats = `<g>${sides(deep, back, ['#d9b27c', '#bd9058'], '#5a3a1c')}</g>${piece('be-filter', x + 6 + ox, y + h * 0.08 + oy, w - 10, h * 0.875, '', 'none')}`;
  const card = ring ? `<path d="M${x + 25} ${y + 27}h${w - 50}q9 0 9 9v${h - 62}q0 9 -9 9h-${w - 50}q-9 0 -9 -9v-${h - 62}q0 -9 9 -9zM${cx} ${cy - r * 0.8}a${r * 0.8} ${r * 0.8} 0 1 0 .1 0z" fill="url(#bench-card)" fill-rule="evenodd" stroke="#5a3a1c" stroke-width="2.500"/><path d="M${x + 24} ${y + 58}h${w * 0.2}M${x + w - 62} ${y + 44}h38M${x + 24} ${y + h - 44}h34M${x + w - 58} ${y + h - 56}h34" stroke="#a87a42" stroke-width="1.500" opacity=".7"/><circle cx="${cx}" cy="${cy}" r="${r * 0.8 - 2.5}" fill="none" stroke="#3b2208" stroke-width="5" opacity=".28"/>${[[x + 19, y + 32, -45], [x + w - 19, y + 32, 45], [x + 19, y + h - 24, 45], [x + w - 19, y + h - 24, -45]].map(([tx, ty, a]) => `<rect x="-17" y="-7" width="34" height="14" rx="1.500" transform="translate(${tx} ${ty}) rotate(${a})" fill="#c3c8cd" stroke="#7b838c" stroke-width="1.300"/>`).join('')}` : '';
  const far = x + w + back * SLOPE[0];
  return `${dirt([[far + 150, 176, -118, 52, 5], [far + 176, 236, -146, 12, 6], [far + 132, 268, -104, -16, 4], [far + 160, 206, -128, 34, 4], [far + 120, 150, -96, 76, 4], [far + 184, 290, -150, -34, 5]])}${pleats}<g>${sides(0, deep, ['#e8ebee', '#b4bcc6'], '#4a5564')}</g>${taped(deep * 0.35, deep + (back - deep) * (thick > 1 ? 0.42 : 0.9))}${piece('be-fan', x, y, w, h)}${spin}${card}${loose(ring)}`;
}

function initBench() {
  const root = document.querySelector('.bench'); let chosen = 4; let results = []; let plan = null;
  root.innerHTML = `<div class="bench__top"><svg viewBox="0 0 560 640" role="img" aria-label="">${eager(piece('be-tools', 24, 8, 250, 198) + piece('be-funnel', 420, 22, 84, 96) + piece('be-table', 8, 340, 544, 283))}<defs><linearGradient id="bench-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8ab70"/><stop offset=".5" stop-color="#c99a5c"/><stop offset="1" stop-color="#b98848"/></linearGradient></defs><ellipse cx="268" cy="380" rx="170" ry="17" fill="#3b1f08" opacity=".3"/><g class="bench__box"></g></svg></div>
    <div class="bench__paper"><h3>Build a filter for smoky days</h3><p>On the worst days no window helps, and a good air cleaner costs a lot. A box fan and furnace filters do the same job. These four were measured by the US EPA with wildfire smoke.</p>
      <div class="bench__list" role="group" aria-label="What to build">${BOXES.map((b, i) => `<button type="button" data-box="${i}"><span>${b.name}</span><i><u></u></i><b></b></button>`).join('')}</div>
      <p class="bench__say" role="status"></p>
      <button type="button" class="btn" data-use>Try it in my room</button>
      <details><summary>Before you plug it in</summary><ul><li>Take a box fan from 2012 or newer with a UL or ETL mark. Older ones can catch fire.</li><li>Plug it straight into the wall, never into an extension cord, and do not leave children alone with it.</li><li>The arrow on the filter shows which way the air goes. MERV 13 is the kind that catches fine dust.</li><li>Change the filters when they are dark grey. A dirty one does almost nothing.</li></ul><p>The parts for a box with thicker filters came to about 60 dollars in a <a href="https://doi.org/10.1080/02786826.2022.2054674">2022 study</a>. Designs and numbers: <a href="https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors">US EPA</a>.</p></details></div>`;
  /** Clean air makes the planner braver: it can let in more fresh air. */
  const fresher = (b) => {
    const [was, now] = [plan.summary, planFor({ ...state.settings, cleaner: b.clean }).summary].map((s) => Math.round(s.staleHours));
    return was - now >= 2 ? ` And the plan can open more often: ${now} ${now === 1 ? 'hour' : 'hours'} in stale air instead of ${was}.` : '';
  };
  const show = () => {
    const b = BOXES[chosen]; root.querySelector('.bench__box').innerHTML = eager(drawBox(b)); root.querySelector('svg').setAttribute('aria-label', b.name);
    root.querySelectorAll('[data-box]').forEach((el, i) => el.setAttribute('aria-pressed', String(i === chosen)));
    const [none, here] = [results[0], results[chosen]]; const say = root.querySelector('.bench__say'); const use = root.querySelector('[data-use]'); use.disabled = !b.clean;
    if (!b.clean) { say.textContent = `With the window plan alone the room averages ${Math.round(none)} µg/m³ of fine dust ${state.live ? 'today' : 'on this day'}.`; return; }
    say.textContent = `It cleans ${b.clean} m³ of air an hour. In your room the dust ${state.live ? 'today' : 'on this day'} goes from ${Math.round(none)} to ${Math.round(here)} µg/m³ with the window used the same way.${fresher(b)}`;
  };
  const work = () => {
    if (!state.series) return; // the air is still on its way, "day" draws it
    // The window stays as in the plan without a box, so that only the box makes the difference.
    plan = planFor({ ...state.settings, cleaner: 0 });
    results = BOXES.map((b) => { const { room, household } = specOf({ ...state.settings, cleaner: b.clean }); const day = makeDay(state.series, state.start, room, household); return summarize(day, play(day, plan.positions)).pm25; }); const most = Math.max(...results, 1);
    root.querySelectorAll('[data-box]').forEach((el, i) => { el.style.setProperty('--w', `${(results[i] / most) * 100}%`); el.querySelector('b').innerHTML = `${Math.round(results[i])} <small>µg/m³</small>`; });
    show();
  };
  root.addEventListener('click', ({ target }) => {
    const b = target.closest('[data-box]'); if (b) { chosen = Number(b.dataset.box); show(); return; }
    if (target.closest('[data-use]')) { setWhatIf({ cleaner: BOXES[chosen].clean }); goTo(document.querySelector('#flat')); }
  });
  let shown = state.settings; work();
  subscribe((_, change) => { if (change === 'day' || (change === 'plan' && shown !== state.settings)) { shown = state.settings; work(); } });
}

/* ---------- The pipes on the wall ---------- */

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
  document.querySelector('.pipes').innerHTML = `<svg viewBox="0 0 1600 3000" preserveAspectRatio="xMidYMin slice">
    <defs>${tile('pipe-run', 'pipe-run', THICK * 2.525, THICK)}</defs>
    ${run(1390, -60, 495, 90)}${run(1485, 530, 200)}${elbow(1390, 530, -1, 1)}
    ${run(-60, 96, 1085)}${run(1215, 282, 460)}${run(64, -60, 3140, 90)}
    ${elbow(1120, 96, 1, -1)}${elbow(1120, 282, -1, 1)}${tee(64, 96, 90)}${flange(420, 96)}${flange(900, 96)}${[800, 1380, 1960, 2540].map((y) => flange(64, y, 90)).join('')}
    ${flow('M100 96H1080Q1120 96 1120 136V242Q1120 282 1160 282H1660')}${flow('M1390 -40V490Q1390 530 1430 530H1660')}${flow('M64 -40V3050')}
    ${gauge(1262, 282, 66, 38, 'CO₂')}${gauge(1390, 402, 58, -34, unitName())}${at(64, 560, '', centred('valve', 132, 132, 0.5, 0.5, 'valve'))}${at(64, 1670, '', centred('valve', 132, 132, 0.5, 0.5, 'valve'))}</svg>`;
}
