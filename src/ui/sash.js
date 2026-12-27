// The toy on the fourth floor: hold the window yourself through one real evening in Sofia.
import { gsap } from 'gsap';
import { DEFAULTS, loadSaved, planFor } from '../store.js';
import { openingSpeed } from '../engine/airflow.js';
import { relax } from '../engine/room.js';
import { AJAR_GAP, CO2_ASLEEP_LPH, CO2_AWAKE_LPH, CO2_OUT, LEAKAGE, POLLUTANTS } from '../engine/constants.js';
import { AIR, pic, piece, quilt, QUILTS, tile } from './art.js';
import { layer } from './city.js';
import { clamp, lerp } from './color.js';
import { paintSky, skyFor } from './sky.js';
import { reduced } from './motion.js';

const VIEW = { wide: [0, 0, 1240, 560], tall: [372, 0, 560, 560] };
const HINGE = [636, 372]; // bottom of the sash
const SASH = 236; // its length on screen
const WINDOW = { width: 1.2, height: 1.4 };
const VOLUME = 16 * 2.6;
const MAX_ANGLE = 62;
const HOUR_MS = 1500;
const FIRST = 7; // the saved day starts at 07:00, the toy at 14:00

const angleOf = (pull) => MAX_ANGLE * (pull / 100) ** 1.5;
const pullOf = (angle) => 100 * (clamp(angle, 0, MAX_ANGLE) / MAX_ANGLE) ** (1 / 1.5);
/** Opening between the frame and a sash tilted by this angle, m2. */
export function tiltArea(angle) {
  const gap = 2 * WINDOW.height * Math.sin((angle * Math.PI) / 360);
  return Math.min(gap * (WINDOW.width + WINDOW.height), WINDOW.width * WINDOW.height);
}
const AJAR_PULL = pullOf((Math.asin(AJAR_GAP / (2 * WINDOW.height)) * 360) / Math.PI);

/** One small step of the toy's room. Same physics as the planner. */
export function breathe(room, w, area, people, hours) {
  const q = area ? (0.5 * area * openingSpeed(w.wind, 20, w.temp, WINDOW.height) * 3600) / VOLUME : 0;
  const cracks = LEAKAGE.normal;
  const { p, k } = POLLUTANTS.pm25;
  return {
    pm25: relax(room.pm25, (cracks * p + q) * w.pm25, cracks + q + k, hours),
    co2: relax(room.co2, (cracks + q) * CO2_OUT + (people.litres * 1000) / VOLUME, cracks + q, hours),
  };
}

// The street side, one box that follows the scale of the scene.
const OUTSIDE = `<div class="toy__out">${AIR}${layer('city-far', { sizes: '900px' })}${layer('city-mid', { sizes: '900px' })}${layer('city-near', { sizes: '900px' })}<div class="toy__street"></div>${pic('car', 'toy__car')}</div>`;
const BED = [775, 336, 366, 197];
const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>${tile('toy-paper', 'wall-child', 300)}${tile('toy-brick', 'tex-brick', 170)}${tile('toy-floor', 't-oak', 380, 137)}${tile('toy-cornice', 'cornice', 370, 52)}
    <radialGradient id="toy-lamp"><stop offset="0" stop-color="#ffdf94" stop-opacity=".95"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient>
    <linearGradient id="toy-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a2c10" stop-opacity=".34"/><stop offset=".14" stop-color="#4a2c10" stop-opacity="0"/><stop offset=".8" stop-color="#4a2c10" stop-opacity="0"/><stop offset="1" stop-color="#4a2c10" stop-opacity=".22"/></linearGradient>
  </defs>
  <!-- the room -->
  <rect x="664" y="40" width="576" height="470" fill="url(#toy-paper)"/><rect x="664" y="428" width="576" height="76" fill="#f3e8cf"/><path d="M664 422h576v8H664z" fill="#d9c49c"/><path d="M664 430h576" stroke="#a98a55" stroke-width="1.500"/><path d="M664 494h576v10H664z" fill="#e3d2ab"/>
  <rect x="664" y="40" width="576" height="464" fill="url(#toy-shade)"/>
  <rect x="664" y="504" width="576" height="56" fill="url(#toy-floor)"/><path d="M664 504h576v7H664z" fill="#3b2208" opacity=".3"/>
  <rect x="664" y="0" width="576" height="52" fill="url(#toy-cornice)"/><path d="M664 52h576v9H664z" fill="#3b2208" opacity=".14"/>
  ${piece('poster', 746, 92, 116, 178)}${piece('shelf', 948, 196, 196, 104)}${piece('pendant', 868, 50, 76, 144)}
  <circle cx="906" cy="188" r="190" fill="url(#toy-lamp)" style="opacity:calc(.1 + var(--dark)*.6)"/>
  ${piece('plant', 1132, 340, 112, 175)}${piece('bed-child', ...BED)}${quilt('quilt-child', BED, QUILTS.child)}${piece('nightstand', 690, 392, 80, 143)}
  <circle cx="730" cy="414" r="110" fill="url(#toy-lamp)" style="opacity:calc(var(--dark)*.8)"/>
  <!-- the wall in section and the frame -->
  <path d="M606 0h58v112h-58zM606 388h58v172h-58z" fill="url(#toy-brick)"/><path d="M596 0h12v112h-12zM596 388h12v172h-12z" fill="#dbad5e"/><path d="M658 52h9v60h-9zM658 388h9v116h-9z" fill="#efe2c4"/>
  <path d="M596 0v112h12M596 560V388h12M608 0v112M608 388v172M658 52v60M658 388v116" fill="none" stroke="#3b2a20" stroke-width="1.500" opacity=".55"/>
  <g fill="#efe4c8" stroke="#6d5a3a" stroke-width="1.500"><path d="M578 380h62v12h-62z"/><path d="M634 382h58v10h-58z"/><path d="M618 100h36v32h-36zM618 370h36v14h-36z"/></g>
  <g class="toy__sash">${piece('w-edge', HINGE[0] - 13, HINGE[1] - SASH, 26, SASH, '', 'none')}<circle cx="${HINGE[0]}" cy="${HINGE[1] - 2}" r="5" fill="#c9a24a" stroke="#22304d" stroke-width="2"/></g>
  <rect class="toy__murk" x="664" y="0" width="576" height="560" fill="#7d5e50"/>
</svg>`;

const mixHour = (a, b, t) => ({
  ...a, pm25: lerp(a.pm25, b.pm25, t), wind: lerp(a.wind, b.wind, t), temp: lerp(a.temp, b.temp, t), cloud: lerp(a.cloud, b.cloud, t),
  sun: { altitude: lerp(a.sun.altitude, b.sun.altitude, t) },
});

export async function initSash() {
  const root = document.querySelector('[data-toy]');
  const get = (name) => root.querySelector(`[data-toy="${name}"]`);
  const stage = root.querySelector('.toy__stage');
  root.querySelector('.toy__scene').innerHTML = OUTSIDE + SCENE;
  const svg = root.querySelector('.toy__scene > svg');
  const outside = root.querySelector('.toy__out');
  const sash = svg.querySelector('.toy__sash');
  const murk = svg.querySelector('.toy__murk');
  const grab = root.querySelector('.toy__grab');
  const canvas = root.querySelector('.toy__dust');
  const ctx = canvas.getContext('2d');
  const range = get('angle');

  const { series, start } = await loadSaved('sofia');
  const plan = planFor(DEFAULTS, { series, start });
  const pm = plan.day.hours.slice(0, 24).map((h) => Math.round(h.pm25));
  document.querySelector('[data-fact="low"]').textContent = Math.min(...pm);
  document.querySelector('[data-fact="high"]').textContent = Math.max(...pm);
  const hourAt = (h) => plan.day.hours[(h + 14 - FIRST) % 24];
  const people = (clock) => ({ litres: 2 * (clock >= 23 || clock < 7 ? CO2_ASLEEP_LPH : CO2_AWAKE_LPH) });

  // The same night with Ajar at the window, to compare with.
  const heldBy = (h, part) => {
    const position = plan.positions[(h + 14 - FIRST) % 24];
    if (position === 'burst') return part < 1 / 6 ? 100 : 0;
    return { closed: 0, ajar: AJAR_PULL, open: 100 }[position];
  };
  const fresh = () => ({ pm25: 5, co2: 700 });
  let room = fresh(); let shadow = fresh();
  let time = 0; let pull = 30; let angle = angleOf(30); let hold = 'you'; let paused = reduced; let visible = false;
  let sums = [0, 0, 0]; let last = null; let score = ''; let painted = -1000;

  // Specks of dust, in scene coordinates.
  const N = 300;
  const specks = Array.from({ length: N }, () => ({ tx: 690 + Math.random() * 535, ty: 74 + Math.random() * 410, x: 0, y: 0, vx: 0, vy: 0, r: 1.5 + Math.random() * 2.6, in: false, on: false, a: 0, p: Math.random() * 7 }));
  let view = VIEW.wide; let scale = 1;
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = stage;
    view = w / h < 1.5 ? VIEW.tall : VIEW.wide;
    svg.setAttribute('viewBox', view.join(' '));
    scale = Math.max(w / view[2], h / view[3]);
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = w * ratio; canvas.height = h * ratio;
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * (w / 2 - (view[0] + view[2] / 2) * scale), ratio * (h / 2 - (view[1] + view[3] / 2) * scale));
    const [left, top] = toScreen(0, 0);
    outside.style.cssText = `left:${left}px;top:${top}px;width:${664 * scale}px;height:${560 * scale}px`;
    placeGrab();
  };
  const toScreen = (x, y) => [stage.clientWidth / 2 + (x - view[0] - view[2] / 2) * scale, stage.clientHeight / 2 + (y - view[1] - view[3] / 2) * scale];
  function placeGrab() {
    const a = (angle * Math.PI) / 180;
    const [x, y] = toScreen(HINGE[0] + Math.sin(a) * SASH, HINGE[1] - Math.cos(a) * SASH);
    grab.style.transform = `translate(${x}px, ${y}px)`;
    sash.setAttribute('transform', `rotate(${angle.toFixed(2)} ${HINGE.join(' ')})`);
  }

  function dust(delta, w) {
    const want = { out: Math.round(clamp(w.pm25 / 110) * 170) + 4, in: Math.round(clamp(room.pm25 / 90) * 130) };
    const count = { out: 0, in: 0 };
    const dt = delta / 1000;
    const open = Math.sin((angle * Math.PI) / 180) * SASH;
    ctx.clearRect(view[0] - 400, -50, view[2] + 800, 700);
    ctx.fillStyle = '#4b332b';
    for (const d of specks) {
      if (!d.on) {
        const outside = count.out < want.out && Math.random() < 0.5;
        if (outside || (count.in < want.in && !d.on)) {
          d.on = true; d.in = !outside; d.a = 0;
          if (outside) { d.x = Math.random() * 590; d.y = Math.random() * 520; } else { d.x = 676 + Math.random() * 40; d.y = 130 + Math.random() * 120; }
          d.vx = outside ? 14 + Math.random() * 26 : 50 + Math.random() * 70; d.vy = (Math.random() - 0.5) * 16;
          if (!outside && open < 6) { d.x = 670 + Math.random() * 560; d.y = 60 + Math.random() * 430; d.vx = (Math.random() - 0.5) * 20; }
        }
      }
      if (!d.on) continue;
      const kind = d.in ? 'in' : 'out';
      count[kind] += 1;
      const extra = count[kind] > want[kind];
      d.a += ((extra ? 0 : 0.5) - d.a) * Math.min(1, dt * 3);
      if (extra && d.a < 0.02) { d.on = false; continue; }
      if (d.in) { // every speck drifts to its own corner of the room
        d.vx += ((d.tx - d.x) * 0.45 + Math.sin(d.p + time * 3) * 12 - d.vx) * dt * 1.3;
        d.vy += ((d.ty - d.y) * 0.45 + Math.cos(d.p * 2 + time * 2) * 10 - d.vy) * dt * 1.3;
      }
      d.x += d.vx * dt; d.y += (d.vy + Math.sin(d.p + time * 5) * 6) * dt;
      if (d.in) { d.x = clamp(d.x, 672, 1236); d.y = clamp(d.y, 58, 496); }
      else if (d.x > 592) { // at the wall: in through the gap, or along it
        if (open > 6 && d.y > 118 && d.y < 372 && Math.random() < 0.5) { d.in = true; d.x = 672; d.vx = 60 + Math.random() * 60; } else { d.x = -8; d.y = Math.random() * 520; }
      }
      ctx.globalAlpha = d.a; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(_, delta) {
    if (!visible) return;
    const dt = Math.min(delta, 130);
    if (!paused) time += dt / HOUR_MS;
    if (time >= 24) finish();
    const h = Math.floor(time) % 24; const part = time - Math.floor(time);
    const w = mixHour(hourAt(h), hourAt(h + 1), part);
    if (hold === 'ajar') pull += (heldBy(h, part) - pull) * Math.min(1, dt / 90);
    angle += (angleOf(pull) - angle) * Math.min(1, dt / 70);
    if (!paused) {
      const step = dt / HOUR_MS;
      const breath = people(w.clock);
      room = breathe(room, w, tiltArea(angle), breath, step);
      shadow = breathe(shadow, w, tiltArea(angleOf(heldBy(h, part))), breath, step);
      sums = [sums[0] + room.pm25 * step, sums[1] + shadow.pm25 * step, sums[2] + step];
    }
    show(w);
    dust(dt, w);
  }

  function show(w) {
    placeGrab();
    if (performance.now() - painted > 110) { painted = performance.now(); paintSky([stage], skyFor(w)); }
    murk.style.opacity = (clamp(room.pm25 / 110) * 0.5).toFixed(3);
    stage.classList.toggle('is-bad', room.pm25 > 35);
    get('out').textContent = Math.round(w.pm25);
    get('in').textContent = Math.round(room.pm25);
    get('air').textContent = new Intl.NumberFormat('en').format(Math.round(room.co2 / 10) * 10);
    const clock = `${String(w.clock).padStart(2, '0')}:00`;
    if (clock !== last) {
      last = clock; get('clock').textContent = clock;
      if (hold === 'ajar') range.value = Math.round(pull);
      range.style.setProperty('--fill', `${range.value}%`);
      if (!score && sums[2] > 2) tell('So far');
    }
  }
  const tell = (when) => {
    const [mine, ajar] = [sums[0] / sums[2], sums[1] / sums[2]].map(Math.round);
    const who = hold === 'ajar' ? 'the room averages' : 'your room averages';
    get('score').textContent = `${when}, ${who} ${mine} µg/m³ of dust.${hold === 'ajar' ? '' : ` With Ajar at the window: ${ajar}.`}`;
  };
  function finish() {
    tell('A full day done');
    const [mine, ajar] = [sums[0] / sums[2], sums[1] / sums[2]];
    if (hold === 'you') get('score').textContent += mine > ajar * 1.15 ? ' Try again, or let Ajar hold it.' : room.co2 > 1900 ? ' Little dust, but the air got very stale.' : ' You are good at this.';
    score = 'done'; setTimeout(() => { score = ''; }, 9000);
    time = 0; sums = [0, 0, 0]; room = fresh(); shadow = fresh();
  }

  // Whoever takes the window starts with a fresh day, so that the two scores can be compared.
  const give = (who) => {
    if (hold === who) return;
    hold = who; press();
    time = 0; sums = [0, 0, 0]; room = fresh(); shadow = fresh(); score = ''; get('score').textContent = '';
  };
  const take = () => give('you');
  const press = () => root.querySelectorAll('[data-hold]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hold === hold)));
  range.addEventListener('input', () => { take(); pull = Number(range.value); range.style.setProperty('--fill', `${pull}%`); });
  range.style.setProperty('--fill', `${pull}%`);
  root.querySelectorAll('[data-hold]').forEach((b) => b.addEventListener('click', () => { give(b.dataset.hold); if (paused) pause(false); }));
  const pause = (value) => { paused = value; get('pause').setAttribute('aria-pressed', String(paused)); get('pause').textContent = paused ? 'Play' : 'Pause'; };
  get('pause').addEventListener('click', () => pause(!paused));
  pause(paused);

  const drag = (event) => {
    const box = stage.getBoundingClientRect();
    const [hx, hy] = toScreen(...HINGE);
    const a = (Math.atan2(event.clientX - box.left - hx, hy - (event.clientY - box.top)) * 180) / Math.PI;
    take(); pull = pullOf(a); range.value = Math.round(pull); range.style.setProperty('--fill', `${pull}%`);
  };
  grab.addEventListener('pointerdown', (e) => { grab.setPointerCapture(e.pointerId); root.classList.add('is-touched'); drag(e); });
  grab.addEventListener('pointermove', (e) => { if (grab.hasPointerCapture(e.pointerId)) drag(e); });

  new ResizeObserver(fit).observe(stage);
  fit();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '60px' }).observe(stage);
  show(mixHour(hourAt(0), hourAt(1), 0));
  gsap.ticker.add(frame);
}
