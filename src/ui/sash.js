// The game on the fourth floor: hold the window yourself through five real days and try to beat Ajar.
import { gsap } from 'gsap';
import { deg } from '../data/units.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { bestOf, sendScore } from '../account/board.js';
import { connected } from '../account/config.js';
import { DOOR } from '../account/mine.js';
import { me } from '../account/me.js';
import { nickName } from '../account/nick.js';
import { drawFace } from '../avatar/draw.js';
import { cleanPlayed, nextAt, playedRow, squares, utcDay } from '../data/daily.js';
import { toSeries } from '../data/openmeteo.js';
import { DEFAULTS, loadSaved, planFor, SAVED_DAYS } from '../store.js';
import { AJAR_GAP, STEPS_PER_HOUR } from '../engine/constants.js';
import { costliestHour, GAME_ROOM, newGame, points, weighRun } from '../engine/game.js';
import { AIR, pic, piece, quilt, QUILTS, tile } from './art.js';
import { layer } from './city.js';
import { clamp, lerp } from './color.js';
import { paintSky, skyFor } from './sky.js';
import { reduced } from './motion.js';

const VIEW = { wide: [0, 0, 1240, 560], tall: [372, 0, 560, 560] };
const HINGE = [636, 372]; // bottom of the sash
const SASH = 236; // its length on screen
const WINDOW = { width: 1.2, height: 1.4 };
const MAX_ANGLE = 62;
const HOUR_MS = 1250;
const DAYS = [['toronto', 'sky-smog-s'], ['athens', 'sky-day-s'], ['krakow', 'sky-dusk-s'], ['delhi', 'sky-smog-s'], ['sofia', 'sky-night-s']];
const KEY = 'ajar:game:v1';
const DAILY = 'ajar:daily:v1';

const angleOf = (pull) => MAX_ANGLE * (pull / 100) ** 1.5;
const pullOf = (angle) => 100 * (clamp(angle, 0, MAX_ANGLE) / MAX_ANGLE) ** (1 / 1.5);
/** Opening between the frame and a sash tilted by this angle, m2. */
export function tiltArea(angle) {
  const gap = 2 * WINDOW.height * Math.sin((angle * Math.PI) / 360);
  return Math.min(gap * (WINDOW.width + WINDOW.height), WINDOW.width * WINDOW.height);
}
const AJAR_PULL = pullOf((Math.asin(AJAR_GAP / (2 * WINDOW.height)) * 360) / Math.PI);

// The street side, one box that follows the scale of the scene.
const OUTSIDE = `<div class="toy__out">${AIR}${layer('city-far', { sizes: '900px' })}${layer('city-mid', { sizes: '900px' })}${layer('city-near', { sizes: '900px' })}<div class="toy__street"></div>${pic('car', 'toy__car')}</div>`;
const BED = [775, 336, 366, 197];
const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
  <defs>${tile('toy-paper', 'wall-child', 300)}${tile('toy-brick', 'tex-brick', 170)}${tile('toy-floor', 't-oak', 380, 137)}${tile('toy-cornice', 'cornice', 370, 52)}
    <radialGradient id="toy-lamp"><stop offset="0" stop-color="#ffdf94" stop-opacity=".95"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient>
    <linearGradient id="toy-reveal" x1="0" y1="0" x2="1" y2="0"><stop offset=".55" stop-color="#cdb98f"/><stop offset="1" stop-color="#f1e5c8"/></linearGradient>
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
  <!-- behind the cut: the far side of the opening, so that a shut window leaves no hole in the wall -->
  <path d="M606 110h58v280h-58z" fill="url(#toy-reveal)"/><path d="M606 110h16v280h-16z" fill="url(#toy-brick)"/><path d="M606 110h16v280h-16z" fill="#fff0d0" opacity=".34"/><path d="M620 110h32v280h-32z" fill="#efe4c8"/><path d="M626 126h20v254h-20z" fill="#d9cba8"/><path d="M620 110v280M652 110v280M626 126h20v254h-20zM626 253h20" fill="none" stroke="#6d5a3a" stroke-width="1.500" opacity=".75"/>
  <path d="M606 110h58v26h-58z" fill="#3b2208" opacity=".2"/>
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

const RACE = [['you', 'You'], ['ajar', 'Ajar'], ['closed', 'Always shut'], ['tilt', 'Always ajar']];
const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const number = new Intl.NumberFormat('en');

/** What went wrong, in one sentence. */
function lesson(plan, hours) {
  const h = costliestHour(plan, hours);
  if (!h) return 'There was no hour in which Ajar did much better.';
  const [pm, co2, t] = [Math.round(h.mine.pm25), number.format(Math.round(h.mine.co2 / 10) * 10), deg(h.mine.temp)]; const at = `Your hardest hour was ${pad(h.clock)}:`;
  const open = h.mine.area > 0.05;
  if (h.why === 'pm25') return `${at} ${pm} µg/m³ of dust in the room${open && h.outside.pm25 > h.mine.pm25 * 0.8 ? ', and the window stood open' : ', still there from the hours before'}.`;
  if (h.why === 'stale') return `${at} the air was used up, ${co2} ppm of CO₂. A narrow gap would have been enough.`;
  if (h.why === 'heat') return `${at} ${t} in the room and ${deg(h.outside.temp)} outside.${h.outside.temp < h.mine.temp - 1 ? ' That was the time to open wide.' : ' Shut out the heat before it comes in.'}`;
  if (h.why === 'cold') return `${at} the room was down to ${t}.`;
  if (h.why === 'damp') return `${at} the cold corner of the wall was wet. That is how mould starts.`;
  return `${at} too much ${h.why === 'o3' ? 'ozone' : 'exhaust gas'} came in from outside.`;
}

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
  const end = root.querySelector('.toy__end');
  const cards = root.querySelector('.toy__days');
  const about = Object.fromEntries(SAVED_DAYS.map((d) => [d.id, d]));
  cards.innerHTML = DAYS.map(([id, sky]) => `<button type="button" class="dayc" data-day="${id}" aria-pressed="false">${pic(sky)}<span><b>${about[id].name}</b><small>${about[id].title}</small></span><em></em></button>`).join('');
  root.querySelector('.race').insertAdjacentHTML('beforeend', RACE.map(([id, name]) => `<div class="race__row race__row--${id}"><dt>${name}</dt><dd><i data-race="${id}"></i></dd></div>`).join(''));

  let scores = {}; try { scores = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode */ }
  /* The game of the day. If the packed days cannot be fetched, one of the saved ones takes its place. */
  let tries = {}; try { tries = cleanPlayed(JSON.parse(localStorage.getItem(DAILY))); } catch { /* private mode */ }
  const dayNow = utcDay(); const banner = root.querySelector('.day9'); let daily = null;
  const askDaily = fetch('./feeds/daily.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((all) => {
    const x = all[dayNow]; if (x) return { ...x, title: 'The same for everybody' };
    const spare = SAVED_DAYS[Math.floor(Date.parse(dayNow) / 864e5) % SAVED_DAYS.length]; return { ...spare, spare: spare.id };
  });
  async function loadDaily() {
    const x = await askDaily; if (x.spare) return loadSaved(x.spare);
    const { series } = toSeries(x.air, x.weather, x); return { series, start: series.findIndex((h, i) => i >= 24 && h.clock === 7) };
  }
  const inWords = (d, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(new Date(`${d}T12:00Z`));
  const sayDate = (x) => (x.spare ? x.date : inWords(x.date, { day: 'numeric', month: 'long', year: 'numeric' }));
  function drawDaily() {
    if (!daily) return; const mine = tries[dayNow]; const row = playedRow(tries, dayNow); const on = day === 'daily';
    banner.innerHTML = `<p class="day9__leaf" aria-hidden="true"><span>${inWords(dayNow, { month: 'short' })}</span><b>${Number(dayNow.slice(8))}</b></p><div class="day9__say"><h3>Today's window: ${daily.name}</h3><p>${mine ? `${mine.points} points${row > 1 ? `, ${row} days in a row` : ''}. The next one comes at ${nextAt()}.` : `${sayDate(daily)}, the same day for everybody. Only the first try counts.`}</p></div>${mine ? `<p class="day9__squares" role="img" aria-label="How the day went, in steps of three hours">${mine.squares}</p><button type="button" class="btn" data-share>Share it</button>` : `<button type="button" class="btn btn--lamp" data-go="daily">${on ? 'Start over' : 'Play today'}</button>`}`;
    banner.classList.toggle('is-on', on);
  }
  /* The list of the day, only when there is a database behind the page. */
  async function drawBest() {
    const box = root.querySelector('.best9'); let list; try { list = await bestOf(dayNow); } catch { return; } if (!list) return;
    const top = list.filter((r, i) => i < 5 || r.me); const total = list[0]?.players ?? 0; box.hidden = false;
    box.innerHTML = `<b>${total ? `Today's list, ${total} ${total === 1 ? 'player' : 'players'}` : 'Nobody has played today yet. The first place is free.'}</b><ol></ol>${tries[dayNow] && !me.user ? `<a href="${DOOR}">Move in to be on it</a>` : ''}`;
    box.querySelector('ol').replaceChildren(...top.map((r) => { const li = document.createElement('li'); li.className = r.me ? 'is-me' : ''; li.innerHTML = `<span>${r.place}</span><i class="mini">${r.face ? drawFace(r.face) : ''}</i><em></em><strong>${r.points}</strong>`; li.querySelector('em').textContent = r.me ? 'You' : nickName(r.nick); return li; }));
  }
  if (connected) new IntersectionObserver((seen, o) => { if (seen.some((x) => x.isIntersecting)) { o.disconnect(); drawBest(); } }, { rootMargin: '400px' }).observe(root);
  const shareText = () => { const t = tries[dayNow]; return `Ajar, ${inWords(dayNow, { day: 'numeric', month: 'long' })}: ${t.points} points\n${t.squares}\nHold the window through a day in ${t.city}: https://viktor-nedev.github.io/ajar/#window`; };
  const share = async (button) => {
    const text = shareText(); const was = button.textContent;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return; } catch (error) { if (error.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; } catch { button.textContent = 'No clipboard here'; } setTimeout(() => { button.textContent = was; }, 2200);
  };

  const plans = {}; // worked out when somebody picks the day
  async function planOf(id) {
    if (!plans[id]) {
      const { series, start } = id === 'daily' ? await loadDaily() : await loadSaved(id);
      const plan = planFor({ ...DEFAULTS, ...GAME_ROOM }, { series, start });
      const totals = { ajar: weighRun(plan.day, plan.run.hours), closed: weighRun(plan.day, plan.habits.closed.hours), tilt: weighRun(plan.day, plan.habits.ajar.hours) };
      plans[id] = { plan, totals, max: Math.max(...Object.values(totals).map((l) => l.at(-1))) * 1.04 };
    }
    return plans[id];
  }

  let day = DAYS[0][0]; let now = await planOf(day); let { plan } = now;
  const pm = plan.day.hours.slice(0, 24).map((h) => Math.round(h.pm25));
  document.querySelector('[data-fact="low"]').textContent = Math.min(...pm);
  document.querySelector('[data-fact="high"]').textContent = Math.max(...pm);
  const hourAt = (h) => plan.day.hours[Math.min(h, plan.day.hours.length - 1)];
  const heldBy = (h, part) => {
    const position = plan.positions[Math.min(23, h)];
    if (position === 'burst') return part < 1 / 6 ? 100 : 0;
    return { closed: 0, ajar: AJAR_PULL, open: 100 }[position];
  };
  let game = newGame(plan);
  let time = 0; let pull = 0; let angle = 0; let hold = 'ajar'; let paused = reduced; let visible = false; let over = false;
  let last = null; let painted = -1000;

  // Specks of dust, in scene coordinates.
  const N = 300;
  const specks = Array.from({ length: N }, () => ({ tx: 690 + Math.random() * 535, ty: 74 + Math.random() * 410, x: 0, y: 0, vx: 0, vy: 0, r: 1.5 + Math.random() * 2.6, in: false, on: false, a: 0, p: Math.random() * 7 }));
  let view = VIEW.wide; let scale = 1; let size = [1, 1]; // measured once: asking the page on every frame makes it stop and count
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = stage; size = [w, h];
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
  const toScreen = (x, y) => [size[0] / 2 + (x - view[0] - view[2] / 2) * scale, size[1] / 2 + (y - view[1] - view[3] / 2) * scale];
  function placeGrab() {
    const a = (angle * Math.PI) / 180;
    const [x, y] = toScreen(HINGE[0] + Math.sin(a) * SASH, HINGE[1] - Math.cos(a) * SASH);
    grab.style.transform = `translate(${x}px, ${y}px)`;
    sash.setAttribute('transform', `rotate(${angle.toFixed(2)} ${HINGE.join(' ')})`);
  }

  function dust(delta, w) {
    const want = { out: Math.round(clamp(w.pm25 / 110) * 170) + 4, in: Math.round(clamp(game.state.pm25 / 90) * 130) };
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

  let was = scrollY;
  function frame(_, delta) {
    if (!visible) return;
    const rush = Math.abs(scrollY - was); was = scrollY; if (rush > 24) return; // nobody reads a clock from a moving lift
    const dt = Math.min(delta, 130);
    if (!paused && !over) time += dt / HOUR_MS;
    const h = Math.min(23, Math.floor(time)); const part = Math.min(1, time - h);
    const w = mixHour(hourAt(h), hourAt(h + 1), part);
    if (hold === 'ajar') pull += (heldBy(h, part) - pull) * Math.min(1, dt / 90);
    angle += (angleOf(pull) - angle) * Math.min(1, dt / 70);
    // Ajar's own window moves at the full hour exactly, so that the demonstration gives the numbers of the plan.
    while (!paused && !game.done && game.steps < time * STEPS_PER_HOUR) { const i = Math.floor(game.steps / STEPS_PER_HOUR); game.step(tiltArea(hold === 'ajar' ? angleOf(heldBy(i, (game.steps % STEPS_PER_HOUR) / STEPS_PER_HOUR)) : angle)); }
    show(w);
    dust(dt, w);
    if (game.done && !over) finish();
  }

  function race() {
    const h = Math.min(23, Math.floor(time)); const part = Math.min(1, time - h);
    for (const [id, list] of Object.entries(now.totals)) root.querySelector(`[data-race="${id}"]`).style.width = `${(100 * lerp(h ? list[h - 1] : 0, list[h], part)) / now.max}%`;
    root.querySelector('[data-race="you"]').style.width = `${hold === 'you' ? Math.min(100, (100 * game.burden) / now.max) : 0}%`;
  }

  function show(w) {
    placeGrab();
    const { pm25, co2, tAir } = game.state;
    if (performance.now() - painted > 110) { painted = performance.now(); paintSky([stage], skyFor(w)); race(); }
    murk.style.opacity = (clamp(pm25 / 110) * 0.5).toFixed(3);
    stage.classList.toggle('is-bad', pm25 > 35);
    get('out').textContent = Math.round(w.pm25); get('warm-out').textContent = deg(w.temp);
    get('in').textContent = Math.round(pm25); get('warm-in').textContent = deg(tAir);
    get('air').textContent = number.format(Math.round(co2 / 10) * 10);
    root.querySelector('.is-air').classList.toggle('is-over', co2 > 1500); root.querySelector('.is-warm').classList.toggle('is-over', tAir > 26 || tAir < 17);
    const clock = pad(w.clock);
    if (clock !== last) {
      last = clock; get('clock').textContent = clock;
      if (hold === 'ajar') range.value = Math.round(pull);
      range.style.setProperty('--fill', `${range.value}%`);
    }
  }

  const total = () => DAYS.reduce((a, [id]) => a + (scores[id] ?? 0), 0);
  const played = () => DAYS.filter(([id]) => scores[id] !== undefined).length;
  function drawCards() {
    cards.querySelectorAll('.dayc').forEach((b) => { const id = b.dataset.day; b.setAttribute('aria-pressed', String(id === day)); b.querySelector('em').textContent = scores[id] ?? ''; b.classList.toggle('is-won', scores[id] >= 100); });
    drawDaily();
    get('total').textContent = played() ? `${total()} points from ${played()} of 5 days` : 'Follow Ajar exactly and you get 100 points a day. You may do better.';
  }

  const wordFor = (got) => (got > 100 ? 'You beat Ajar.' : got >= 90 ? 'As good as Ajar.' : got >= 60 ? 'Better than any habit.' : got > 25 ? 'Not bad. The room had a hard time.' : 'About as good as doing nothing.');
  function finishDaily() {
    const got = points(plan, game.burden); const first = !tries[dayNow];
    if (first) {
      const cost = weighRun(plan.day, plan.run.hours).map((x, i, all) => x - (all[i - 1] ?? 0));
      tries = cleanPlayed({ ...tries, [dayNow]: { points: got, squares: squares(game.hours.map((h) => h.cost), cost), city: daily.name } });
      try { localStorage.setItem(DAILY, JSON.stringify(tries)); } catch { /* private mode */ }
      dispatchEvent(new Event('ajar-pins')); if (connected) sendScore(dayNow, got).catch(() => { /* the next page sends it */ }).then(drawBest);
    }
    drawCards(); const mine = tries[dayNow];
    end.innerHTML = `<p class="toy__points"><b>${got}</b> points</p><h3>${wordFor(got)}</h3><p>${first ? lesson(plan, game.hours) : `This was practice. Your first try stays: ${mine.points} points.`}</p>${first ? `<p class="toy__squares" aria-hidden="true">${mine.squares}</p>` : ''}<div class="toy__next"><button type="button" class="btn btn--lamp" data-share>Share it</button><button type="button" class="btn btn--line" data-see>See how Ajar did it</button></div>`;
    end.hidden = false; get('score').textContent = `${got} points. ${wordFor(got)} ${lesson(plan, game.hours)}`;
    if (!reduced) gsap.from(end, { y: 26, scale: 0.94, autoAlpha: 0, duration: 0.5, ease: 'back.out(1.7)' });
  }

  function finish() {
    over = true;
    if (hold === 'ajar') { setTimeout(() => { if (over && hold === 'ajar') restart(); }, 1600); return; }
    if (day === 'daily') { finishDaily(); return; }
    const got = points(plan, game.burden); const best = scores[day] ?? -1;
    scores[day] = Math.max(best, got); try { localStorage.setItem(KEY, JSON.stringify(scores)); } catch { /* private mode */ }
    drawCards(); dispatchEvent(new Event('ajar-pins'));
    const next = DAYS.map(([id]) => id).find((id) => scores[id] === undefined);
    const word = wordFor(got);
    end.innerHTML = `<p class="toy__points"><b>${got}</b> points</p><h3>${word}</h3><p>${lesson(plan, game.hours)}</p><div class="toy__next">${next ? `<button type="button" class="btn btn--lamp" data-go="${next}">Next: ${about[next].name}</button>` : '<button type="button" class="btn btn--lamp" data-copy>Copy my score</button>'}<button type="button" class="btn btn--line" data-go="${day}">Try again</button></div>${next ? '' : `<p class="toy__sum">All five days: ${total()} points</p>`}`;
    end.hidden = false; get('score').textContent = `${got} points. ${word} ${lesson(plan, game.hours)}`;
    if (!reduced) gsap.from(end, { y: 26, scale: 0.94, autoAlpha: 0, duration: 0.5, ease: 'back.out(1.7)' });
  }

  function restart() { time = 0; game = newGame(plan); over = false; last = null; end.hidden = true; painted = -1000; }
  /** Whoever takes the window starts with a fresh day, so that the scores can be compared. */
  const give = (who, again = false) => {
    if (hold === who && !again && !over) return;
    hold = who; root.querySelectorAll('[data-hold]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hold === hold)));
    root.classList.toggle('is-mine', hold === 'you'); get('score').textContent = ''; restart();
  };
  const take = () => give('you');
  async function pickDay(id, who = hold) {
    const mine = pickDay.run = (pickDay.run ?? 0) + 1;
    day = id; drawCards(); const loaded = await planOf(id); if (mine !== pickDay.run) return;
    now = loaded; plan = now.plan; give(who, true); drawCards();
  }
  cards.addEventListener('click', (event) => { const b = event.target.closest('[data-day]'); if (b) pickDay(b.dataset.day); });
  askDaily.then((x) => { daily = x; drawDaily(); });
  root.addEventListener('click', async (event) => {
    if (event.target.closest('[data-share]')) { share(event.target.closest('[data-share]')); return; }
    if (event.target.closest('[data-see]')) { give('ajar'); pause(false); return; }
    if (banner.contains(event.target) && event.target.closest('[data-go]')) { pull = 0; range.value = 0; await pickDay('daily', 'you'); pause(false); stage.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); range.focus({ preventScroll: true }); }
  });
  end.addEventListener('click', async (event) => {
    const go = event.target.closest('[data-go]'); if (go) { pull = 0; range.value = 0; await pickDay(go.dataset.go, 'you'); pause(false); range.focus({ preventScroll: true }); }
    const copy = event.target.closest('[data-copy]');
    if (copy) { const text = `Beat Ajar: ${DAYS.map(([id]) => `${about[id].name} ${scores[id]}`).join(', ')}. ${total()} points in all. https://viktor-nedev.github.io/ajar/#window`; try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = `${total()} points`; } }
  });
  range.addEventListener('input', () => { const to = Number(range.value); take(); pull = to; range.value = to; range.style.setProperty('--fill', `${to}%`); if (paused && !over) pause(false); });
  root.querySelectorAll('[data-hold]').forEach((b) => b.addEventListener('click', async () => { if (b.dataset.hold === 'ajar' && day === 'daily' && !tries[dayNow]) { await pickDay(DAYS[0][0], 'ajar'); pause(false); return; } if (b.dataset.hold === 'you' && hold !== 'you') { pull = 0; range.value = 0; } give(b.dataset.hold); pause(false); }));
  const pause = (value) => { paused = value; get('pause').setAttribute('aria-pressed', String(paused)); get('pause').textContent = paused ? 'Play' : 'Pause'; };
  get('pause').addEventListener('click', () => pause(!paused));
  pause(paused); drawCards();

  const drag = (event) => {
    const box = stage.getBoundingClientRect();
    const [hx, hy] = toScreen(...HINGE);
    const a = (Math.atan2(event.clientX - box.left - hx, hy - (event.clientY - box.top)) * 180) / Math.PI;
    take(); if (paused && !over) pause(false); pull = pullOf(a); range.value = Math.round(pull); range.style.setProperty('--fill', `${pull}%`);
  };
  grab.addEventListener('pointerdown', (e) => { grab.setPointerCapture(e.pointerId); root.classList.add('is-touched'); drag(e); });
  grab.addEventListener('pointermove', (e) => { if (grab.hasPointerCapture(e.pointerId)) drag(e); });

  new ResizeObserver(fit).observe(stage);
  fit();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '60px' }).observe(stage);
  show(mixHour(hourAt(0), hourAt(1), 0));
  gsap.ticker.add(frame);
  ScrollTrigger.refresh();
}
