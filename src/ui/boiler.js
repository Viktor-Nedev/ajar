// The boiler room: a machine that shows what a window does, and a bench where you build a filter out of a fan.
import { BOXES, readMachine } from '../engine/machine.js';
import { makeDay, play, summarize } from '../engine/planner.js';
import { planFor, setWhatIf, specOf, state, subscribe } from '../store.js';
import { pic, piece, tile } from './art.js';
import { goTo, onceVisible } from './motion.js';

export function initBoiler() {
  initPipes(); initRig();
  onceVisible(document.querySelector('.bench'), initBench, '700px 0px');
}

/* ---------- The machine: three valves, three gauges ---------- */

const VALVES = [
  { key: 'wind', name: 'Wind', min: 0, max: 14, step: 0.5, say: (v) => `${v} m/s` },
  { key: 'temp', name: 'Outside', min: -15, max: 40, step: 1, say: (v) => `${v}°` },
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
      ${VALVES.map((v) => `<div class="rig__valve"><div class="rig__wheel" data-wheel="${v.key}">${pic('valve')}</div><label for="rig-${v.key}">${v.name}</label><output for="rig-${v.key}"></output><input type="range" id="rig-${v.key}" min="${v.min}" max="${v.max}" step="${v.step}" /></div>`).join('')}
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

const SIDE = 176; const TOP = 52;
/** A box seen from a corner. Every face is an upright square that a matrix leans into place. */
function drawBox({ filters, thick, ring }) {
  if (!filters) return `<g opacity=".9"><path d="M130 262l130-75 130 75-130 75z" fill="none" stroke="#f3e3c2" stroke-width="3" stroke-dasharray="10 9"/><text x="260" y="270" text-anchor="middle" font-size="25">Room for a box</text></g>`;
  const fan = 40; const deep = filters > 1 ? SIDE : 22 * (thick > 1 ? 3.4 : 1); const half = SIDE * 0.866; const lift = filters > 1 ? 0 : 100 - deep / 2;
  const y = TOP + lift; const face = (dx, dy, down, inside) => `<g transform="matrix(.866 ${down ? 0.5 : -0.5} 0 1 ${260 + dx} ${y + dy})">${inside}</g>`;
  const pleats = (h) => `<rect width="${SIDE}" height="${h}" fill="url(#pleats)"/><rect x="4" y="4" width="${SIDE - 8}" height="${h - 8}" fill="none" stroke="#b58a54" stroke-width="8"/>`;
  const metal = `<rect width="${SIDE}" height="${fan}" fill="#cfd8e6"/><path d="M12 ${fan / 2}h${SIDE - 24}" stroke="#8d9ab3" stroke-width="3" stroke-dasharray="3 9"/>`;
  const edge = (h) => `<rect width="${SIDE}" height="${h}" fill="none" stroke="#16213a" stroke-width="3"/>`;
  const shade = (h) => `<rect width="${SIDE}" height="${h}" fill="#16213a" opacity=".17"/>`;
  const c = SIDE / 2; const blade = (a) => `<path d="M0 -10C22 -34 44 -58 26 -72C4 -80 -14 -52 -8 -10z" fill="#5f7fb4" stroke="#16213a" stroke-width="2.500" transform="rotate(${a})"/>`;
  return `<ellipse cx="260" cy="${y + SIDE + fan + deep - 2}" rx="${half * 1.12}" ry="34" fill="#2b1406" opacity=".38"/>
    ${face(-half, SIDE / 2, true, metal + edge(fan))}${face(0, SIDE, false, metal + shade(fan) + edge(fan))}
    ${face(-half, SIDE / 2 + fan, true, pleats(deep) + edge(deep))}${face(0, SIDE + fan, false, pleats(deep) + shade(deep) + edge(deep))}
    <g transform="matrix(.866 .5 -.866 .5 260 ${y})"><rect width="${SIDE}" height="${SIDE}" fill="#dfe6f1" stroke="#16213a" stroke-width="3"/><circle cx="${c}" cy="${c}" r="81" fill="#26324f"/>
      <g transform="translate(${c} ${c})"><g class="bench__blades"><circle r="81" fill="none"/>${[0, 72, 144, 216, 288].map(blade).join('')}<circle r="13" fill="#ffc45c" stroke="#16213a" stroke-width="2.500"/></g>${[30, 50, 70].map((r) => `<circle r="${r}" fill="none" stroke="#e9eef7" stroke-width="2.200" opacity=".7"/>`).join('')}${[0, 45, 90, 135].map((a) => `<path d="M-81 0H81" stroke="#e9eef7" stroke-width="2.200" opacity=".7" transform="rotate(${a})"/>`).join('')}</g>
      ${ring ? `<path fill-rule="evenodd" d="M0 0h${SIDE}v${SIDE}h-${SIDE}zM${c} ${c - 66}a66 66 0 1 0 .1 0z" fill="#c79a5f" stroke="#16213a" stroke-width="3"/>` : ''}</g>
    ${[-46, 0, 46].map((x, i) => `<path class="bench__air" style="--d:${i * -0.7}s" d="M${260 + x} ${y + 64 + Math.abs(x) * 0.1}c-18 -36 18 -66 0 -112" fill="none" stroke="#fff6df" stroke-width="5" stroke-linecap="round" pathLength="100"/>`).join('')}`;
}

function initBench() {
  const root = document.querySelector('.bench'); let chosen = 4; let results = []; let plan = null;
  root.innerHTML = `<div class="bench__top"><svg viewBox="60 0 400 460" role="img" aria-label=""><defs><pattern id="pleats" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="6" height="12" fill="#fffaf0"/><rect x="6" width="6" height="12" fill="#d8cfba"/></pattern></defs><g class="bench__box"></g></svg></div>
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
    const b = BOXES[chosen]; root.querySelector('.bench__box').innerHTML = drawBox(b); root.querySelector('svg').setAttribute('aria-label', b.name);
    root.querySelectorAll('[data-box]').forEach((el, i) => el.setAttribute('aria-pressed', String(i === chosen)));
    const [none, here] = [results[0], results[chosen]]; const say = root.querySelector('.bench__say'); const use = root.querySelector('[data-use]'); use.disabled = !b.clean;
    if (!b.clean) { say.textContent = `With the window plan alone the room averages ${Math.round(none)} µg/m³ of fine dust ${state.live ? 'today' : 'on this day'}.`; return; }
    say.textContent = `It cleans ${b.clean} m³ of air an hour. In your room the dust ${state.live ? 'today' : 'on this day'} goes from ${Math.round(none)} to ${Math.round(here)} µg/m³ with the window used the same way.${fresher(b)}`;
  };
  const work = () => {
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
    ${run(-60, 96, 1085)}${run(1120, 190, 62, 90)}${run(1215, 346, 460)}${run(64, -60, 3140, 90)}
    ${elbow(1120, 96, 1, -1)}${elbow(1120, 346, -1, 1)}${tee(64, 96, 90)}${flange(420, 96)}${flange(900, 96)}${[800, 1380, 1960, 2540].map((y) => flange(64, y, 90)).join('')}
    ${flow('M100 96H1080Q1120 96 1120 136V306Q1120 346 1160 346H1660')}${flow('M1390 -40V490Q1390 530 1430 530H1660')}${flow('M64 -40V3050')}
    ${gauge(1258, 346, 80, 38, 'CO₂')}${gauge(1390, 176, 64, -34, '°C')}${at(64, 560, '', centred('valve', 132, 132, 0.5, 0.5, 'valve'))}${at(64, 1670, '', centred('valve', 132, 132, 0.5, 0.5, 'valve'))}</svg>`;
}
