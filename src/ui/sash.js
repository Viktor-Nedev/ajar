// The toy on the fourth floor: hold the window yourself through one real evening in Sofia.
import { gsap } from 'gsap';
import { DEFAULTS, loadSaved, planFor } from '../store.js';
import { openingSpeed } from '../engine/airflow.js';
import { relax } from '../engine/room.js';
import { AJAR_GAP, CO2_ASLEEP_LPH, CO2_AWAKE_LPH, CO2_OUT, LEAKAGE, POLLUTANTS } from '../engine/constants.js';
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

const chimney = (x, y, i) => `<g class="toy__smoke" style="--w:-${i * 0.9}s" transform="translate(${x} ${y})"><circle r="9"/><circle r="9"/><circle r="9"/></g>`;
const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="toy-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky-1)"/><stop offset=".55" stop-color="var(--sky-2)"/><stop offset="1" stop-color="var(--sky-3)"/></linearGradient>
    <pattern id="toy-paper" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#f2dcb8"/><path d="M22 10c4 5 4 9 0 13-4-4-4-8 0-13zM22 23v9" fill="#dfb985" stroke="#dfb985" stroke-width="1.500"/><circle cx="0" cy="0" r="2.500" fill="#dfb985"/><circle cx="44" cy="0" r="2.500" fill="#dfb985"/><circle cx="0" cy="44" r="2.500" fill="#dfb985"/><circle cx="44" cy="44" r="2.500" fill="#dfb985"/></pattern>
    <pattern id="toy-brick" width="56" height="32" patternUnits="userSpaceOnUse"><rect width="56" height="32" fill="#8e3a23"/><path d="M2 2h52v12H2zM-26 18h52v12h-52zM30 18h52v12H30z" fill="#b4543a"/></pattern>
    <radialGradient id="toy-lamp"><stop offset="0" stop-color="#ffdf94" stop-opacity=".95"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="664" height="560" fill="url(#toy-sky)"/>
  <path d="M0 330l60-26 60 26v-40l80-32 78 32v24l60-30 70 30v-46l74-28 72 28v300H0z" style="fill:var(--city-far)"/>
  <path d="M0 400h70v-54l46-30 46 30v36h84v-70l54-34 54 34v64h70v-46l50-30 50 30v240H0z" style="fill:var(--city-mid)"/>
  <g style="fill:var(--city-near)"><path d="M-10 560V414h118v-26h26v26h30v146zM230 560V386l74-42 74 42v174zM440 560V424h130v136z"/><path d="M96 380h22v34H96zM330 340h20v44h-20z"/></g>
  <g fill="#ffd27a" style="opacity:var(--dark)"><path d="M24 440h18v22H24zM60 440h18v22H60zM24 490h18v22H24zM262 420h20v24h-20zM318 420h20v24h-20zM262 474h20v24h-20zM462 450h20v22h-20zM520 450h20v22h-20zM520 498h20v22h-20zM130 372h12v14h-12zM274 344h10v12h-10zM420 330h10v12h-10z"/></g>
  ${chimney(107, 374, 0)}${chimney(340, 332, 1)}${chimney(107, 374, 2.300)}${chimney(340, 332, 3.400)}
  <rect y="532" width="640" height="28" fill="#4a4d5c"/><path d="M0 532h640v5H0z" fill="#b9ae98"/>
  <g class="toy__car"><path d="M0 40c0-14 10-16 20-17l14-19h50l20 19c14 0 20 6 20 17v8H0z" fill="#2f6b57"/><path d="M40 9h17v14H30zM62 9h19l14 14H62z" fill="#cfe6ec"/><circle cx="28" cy="48" r="10" fill="#1c2236"/><circle cx="96" cy="48" r="10" fill="#1c2236"/><circle cx="28" cy="48" r="4" fill="#9aa0ad"/><circle cx="96" cy="48" r="4" fill="#9aa0ad"/></g>
  <!-- the room -->
  <rect x="664" y="52" width="576" height="450" fill="url(#toy-paper)"/><rect x="664" y="428" width="576" height="74" fill="#f8efdc"/><path d="M664 424h576v7H664z" fill="#d9c49c"/>
  <rect x="664" y="502" width="576" height="58" fill="#9a6136"/><path d="M664 502h576v8H664z" fill="#b87a49"/><path d="M664 530h576M760 510v20M900 510v20M1040 510v20M1180 510v20M830 530v30M970 530v30M1110 530v30" stroke="#7f4d28" stroke-width="2.500"/>
  <rect x="664" y="0" width="576" height="52" fill="#d8ccb2"/><path d="M664 44h576v8H664z" fill="#b9ab8c"/>
  <path d="M1176 52v34" stroke="#22304d" stroke-width="3"/><path d="M1144 116c0-22 14-32 32-32s32 10 32 32z" fill="#c33d2e"/><circle cx="1176" cy="118" r="9" fill="#fff2c4"/><circle cx="1176" cy="126" r="180" fill="url(#toy-lamp)" style="opacity:calc(.12 + var(--dark)*.6)"/>
  <g transform="translate(770 112)"><rect width="104" height="128" rx="3" fill="#fbf7ec"/><rect x="8" y="8" width="88" height="112" fill="#20396e"/><circle cx="52" cy="60" r="25" fill="#e3b04f"/><ellipse cx="52" cy="62" rx="42" ry="9" fill="none" stroke="#f7ecd2" stroke-width="4" transform="rotate(-18 52 62)"/><g fill="#fff"><circle cx="22" cy="26" r="2"/><circle cx="82" cy="30" r="2.500"/><circle cx="26" cy="98" r="2.500"/><circle cx="84" cy="100" r="2"/></g></g>
  <g transform="translate(916 176)"><path d="M0 58h176v9H0z" fill="#8a5630"/><path d="M14 67v14h8zM162 67v14h-8z" fill="#6f4322"/><rect x="16" y="14" width="15" height="44" fill="#1e4fa3"/><rect x="33" y="22" width="12" height="36" fill="#c33d2e"/><rect x="47" y="8" width="17" height="50" fill="#2f6b57"/><g transform="translate(92 14)"><circle cx="16" cy="28" r="17" fill="#a8703f"/><circle cx="16" cy="8" r="12" fill="#a8703f"/><circle cx="6" cy="-1" r="5" fill="#a8703f"/><circle cx="26" cy="-1" r="5" fill="#a8703f"/><ellipse cx="16" cy="12" rx="6" ry="4.500" fill="#e8cba0"/><circle cx="12" cy="6" r="1.600" fill="#1c1a24"/><circle cx="20" cy="6" r="1.600" fill="#1c1a24"/></g><path d="M140 58V34l14-12 14 12v24z" fill="#e8823c"/><path d="M137 36l17-16 17 16z" fill="#c33d2e"/></g>
  <g transform="translate(846 372)"><rect x="-8" y="-34" width="16" height="166" rx="5" fill="#8a5630"/><rect x="322" y="14" width="14" height="118" rx="5" fill="#8a5630"/><rect x="0" y="66" width="330" height="40" fill="#a86a3c"/><rect x="0" y="40" width="330" height="34" rx="10" fill="#fff"/><ellipse cx="54" cy="36" rx="46" ry="18" fill="#fff" stroke="#e2d8c2" stroke-width="2"/>
    <g class="toy__child"><circle cx="66" cy="22" r="23" fill="#eebd95"/><path d="M42 20c-2-26 20-30 34-26 14 2 18 14 16 22-10-2-16-10-24-10-10 0-16 6-26 14z" fill="#5a3420"/><path class="toy__eye" d="M72 24q5 4 10 0" stroke="#5a3420" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M80 33q4 2 6-1" stroke="#a8553a" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle cx="74" cy="31" r="4" fill="#e79a86" opacity=".7"/></g>
    <path class="toy__quilt" d="M88 40c10-16 60-24 120-20 60 2 108 4 122 20v52H88z" fill="#1e4fa3"/><g fill="#f0c874"><circle cx="140" cy="48" r="6"/><circle cx="190" cy="68" r="6"/><circle cx="238" cy="44" r="6"/><circle cx="288" cy="66" r="6"/><circle cx="130" cy="78" r="5"/></g></g>
  <g transform="translate(760 432)"><rect width="66" height="72" rx="3" fill="#b0713f"/><path d="M6 10h54v24H6zM6 40h54v24H6z" fill="#c98a52"/><circle cx="33" cy="22" r="3" fill="#5f3a1c"/><circle cx="33" cy="52" r="3" fill="#5f3a1c"/><path d="M14-26h13v18h11V0H14z" fill="#3f8fc9"/><path d="M12-34h17v9H12z" fill="#e8eef4"/><path d="M46-14h12l-2 14h-8z" fill="#cfe6ec"/></g>
  <!-- the wall in section and the frame -->
  <path d="M606 0h58v112h-58zM606 388h58v172h-58z" fill="url(#toy-brick)"/><path d="M598 0h10v112h-10zM598 388h10v172h-10z" fill="#e3b04f"/><path d="M660 52h8v60h-8zM660 388h8v114h-8z" fill="#efe2c4"/>
  <path d="M584 382h54v10h-54z" fill="#efe6d0"/><path d="M636 382h52v10h-52z" fill="#fff"/><path d="M620 104h32v28h-32zM620 370h32v14h-32z" fill="#fff" stroke="#22304d" stroke-width="2"/>
  <g class="toy__sash"><rect x="${HINGE[0] - 9}" y="${HINGE[1] - SASH}" width="18" height="${SASH}" rx="4" fill="#fff" stroke="#22304d" stroke-width="2.500"/><rect x="${HINGE[0] - 3}" y="${HINGE[1] - SASH + 20}" width="6" height="${SASH - 40}" fill="#a9d8e6"/><circle cx="${HINGE[0]}" cy="${HINGE[1] - 2}" r="5" fill="#c9a24a" stroke="#22304d" stroke-width="2"/></g>
  <rect class="toy__murk" x="664" y="52" width="576" height="450" fill="#7d5e50"/>
</svg>`;

const mixHour = (a, b, t) => ({
  ...a, pm25: lerp(a.pm25, b.pm25, t), wind: lerp(a.wind, b.wind, t), temp: lerp(a.temp, b.temp, t), cloud: lerp(a.cloud, b.cloud, t),
  sun: { altitude: lerp(a.sun.altitude, b.sun.altitude, t) },
});

export async function initSash() {
  const root = document.querySelector('[data-toy]');
  const get = (name) => root.querySelector(`[data-toy="${name}"]`);
  const stage = root.querySelector('.toy__stage');
  root.querySelector('.toy__scene').innerHTML = SCENE;
  const svg = root.querySelector('svg');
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
  let sums = [0, 0, 0]; let last = null; let score = '';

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
    paintSky([stage], skyFor(w));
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
