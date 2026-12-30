import { deg } from '../data/units.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { forgetLink, keptAt, pastDate, SAVED_DAYS, searchPlaces, setHour, showPlace, showSaved, state, subscribe } from '../store.js';
import { buildCity, buildSky, buildStars, buildStreet } from './city.js';
import { pic } from './art.js';
import { buildHouse, drawHouse, LEAVES, lightAt, markHour, pad, PANES, STATE_NAMES } from './facade.js';
import { flowing, holdDay, initFlow, isPaused, pauseDay, releaseDay } from './flow.js';
import { setSky, skyFor } from './sky.js';
import { makeSmog } from './smog.js';

const $ = (s, r = document) => r.querySelector(s);
let stage; let painted; let smog; let sun;

export function initHero({ reduced }) {
  stage = $('.hero__stage');
  buildSky($('.sky'));
  buildStars($('.sky__stars'));
  buildCity($('.city'));
  buildStreet($('.street'));
  buildHouse($('.house'));
  // The ticket at the bottom carries a bigger copy of the chosen window.
  $('.now__win').innerHTML = `<span class="win__hole">${PANES}</span>${LEAVES}${pic('flowers', 'win__flowers', { eager: true })}`;
  $('.now__bars').addEventListener('click', (event) => { const bar = event.target.closest('i'); if (bar) { holdDay(); setHour([...bar.parentNode.children].indexOf(bar)); } });
  painted = stage.querySelectorAll('.sky, .sun-path, .city, .haze, .house__roof, .house__shade, .house__base, .street');
  smog = makeSmog($('.smog'), { max: innerWidth < 860 ? 170 : 420, still: reduced });
  sun = $('.sun');
  initSun(reduced);
  initBell();
  subscribe((s, change) => {
    if (change === 'loading') { status('Looking out of the window there…'); return; }
    if (change === 'day' || change === 'plan') { drawHouse(stage); describePlace(); drawBars(); }
    if (change !== 'ready') showHour(change === 'day');
    if (change === 'ready') describePlace();
  });
  if (!reduced) { initZoom(); initParallax(); }
}

/** The dust of the day as a row of bars, yellow where the window is open. */
function drawBars() {
  const hours = state.plan.day.hours.slice(0, 24); const most = Math.max(30, ...hours.map((h) => h.pm25));
  $('.now__bars').innerHTML = hours.map((h, i) => `<i class="is-${state.plan.positions[i]}" style="--h:${Math.max(7, (h.pm25 / most) * 100).toFixed(0)}%"></i>`).join('');
  $('.now__ticks').innerHTML = [0, 6, 12, 18].map((i) => `<span>${pad(hours[i].clock)}:00</span>`).join('');
}

/** Move the whole scene to the chosen hour. */
function showHour(instant) {
  const { plan, hour } = state;
  const w = plan.day.hours[hour];
  if (!flowing() || innerWidth < 860) setSky(stage, painted, w, { instant });
  smog.set(w, skyFor(w).dark > 0.5);
  markHour(stage);
  sun.setAttribute('aria-valuenow', hour);
  sun.setAttribute('aria-valuetext', `${pad(w.clock)}:00, ${STATE_NAMES[plan.positions[hour]]}`);
  [...$('.now__bars').children].forEach((bar, i) => bar.classList.toggle('is-now', i === hour));
  const step = state.steps.find((s) => hour >= s.from && hour < s.to);
  $('.now__hour b').textContent = `${pad(w.clock)}:00`;
  $('.now__title').textContent = STATE_NAMES[plan.positions[hour]];
  $('.now__why').textContent = step.text;
  Object.assign($('.now__win').dataset, { state: plan.positions[hour], light: lightAt(hour) });
  $('[data-now="out"]').innerHTML = `${Math.round(w.pm25)} <small>µg/m³</small>`;
  $('[data-now="in"]').innerHTML = `${Math.round(plan.run.hours[hour].pm25)} <small>µg/m³</small>`;
  $('[data-now="temp"]').textContent = deg(w.temp);
}

const status = (text) => { $('.hero__status').textContent = text; };
let guessed = false;
export function setGuessed(value) { guessed = value; describePlace(); }

function describePlace() {
  const { place, live, savedId } = state;
  document.querySelectorAll('[data-place]').forEach((el) => { el.textContent = place.name; });
  if (live) {
    // One line only: the note about the hour sits right below.
    const full = [place.name, place.region].filter(Boolean).join(', ');
    const where = full.length > 44 && place.region ? `${place.name}, ${place.region.split(', ').at(-1)}` : full;
    if (state.kept) status(`${place.name}. No fresh forecast, so this plan uses the one from ${keptAt()}.`);
    else status(guessed ? `${place.name}, the next 24 hours. City guessed from your clock.` : `${where}, the next 24 hours from now.`);
  } else {
    status(`${place.name}, ${pastDate()}. A real day from the archive.`);
  }
  document.querySelectorAll('.hero__days button').forEach((b) => b.setAttribute('aria-pressed', String(!live && b.dataset.day === savedId)));
}

function initSun(still) {
  const path = $('.sun-path');
  const follow = (event) => {
    const box = path.getBoundingClientRect();
    setHour(Math.min(23, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * 23))));
  };
  sun.addEventListener('pointerdown', (event) => { holdDay(); sun.setPointerCapture(event.pointerId); follow(event); });
  sun.addEventListener('pointermove', (event) => { if (sun.hasPointerCapture(event.pointerId)) { holdDay(6000); follow(event); } });
  sun.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[event.key];
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? 23 : move ? Math.min(23, Math.max(0, state.hour + move)) : null;
    if (to === null) return;
    event.preventDefault(); holdDay(14000); setHour(to);
  });

  // The sun slides by itself. Only its place changes from frame to frame, so it costs next to nothing.
  const rail = $('.sun-ride'); const tag = $('.sun__tag'); let wide = 0; let high = 0; let text = ''; let late = null;
  const place = (t, shown, running) => {
    const p = t / 23; const arc = Math.sin(Math.PI * Math.min(1, p));
    rail.style.transform = `translate3d(${(p * wide).toFixed(2)}px, ${((p * 2.2 - arc * (innerWidth < 860 ? 0.4 : 1.2)) * high).toFixed(2)}px, 0)`; rail.style.opacity = shown < 1 ? shown.toFixed(3) : '';
    const hours = state.plan.day.hours; const i = Math.min(23, Math.max(0, Math.floor(t + 0.001))); const m = running ? Math.floor((t - i) * 6) * 10 : 0;
    const now = `${pad(hours[running ? i : state.hour].clock)}:${pad(Math.min(50, Math.max(0, m)))}`; if (now !== text) { text = now; tag.textContent = now; }
    if (late !== p > 0.8) { late = p > 0.8; sun.classList.toggle('is-late', late); }
  };
  let last = [0, 1, false];
  new ResizeObserver(() => { wide = path.clientWidth; high = innerHeight / 100; if (state.plan) place(...last); }).observe(path);
  subscribe((_, change) => { if (change === 'day') place(state.hour, 1, false); });
  const button = $('.now__run'); button.hidden = still;
  const say = () => { button.setAttribute('aria-label', isPaused() ? 'Let the day run' : 'Stop the day'); button.classList.toggle('is-paused', isPaused()); };
  button.addEventListener('click', () => pauseDay(!isPaused()));
  initFlow(stage, { move: (...a) => { last = a; place(...a); }, paint: (w) => setSky(stage, painted, w, { small: true }), changed: say }); say();
}

/** The doorbell: type a city, or pick one of the saved days. */
function initBell() {
  const form = $('#bell'); const input = $('#place'); const list = $('#places');
  let options = []; let active = -1; let abort = null; let timer = 0;

  const close = () => { list.hidden = true; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const mark = (i) => {
    active = i;
    list.querySelectorAll('[role=option]').forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) input.setAttribute('aria-activedescendant', `place-${i}`); else input.removeAttribute('aria-activedescendant');
  };
  const show = (title, items) => {
    options = items; active = -1;
    list.replaceChildren();
    const head = Object.assign(document.createElement('li'), { className: 'bell__group', textContent: title });
    head.setAttribute('role', 'presentation');
    list.append(head, ...items.map((item, i) => {
      const li = document.createElement('li');
      li.id = `place-${i}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
      li.append(Object.assign(document.createElement('b'), { textContent: item.name }), Object.assign(document.createElement('span'), { textContent: item.region }));
      li.addEventListener('pointerdown', (event) => { event.preventDefault(); choose(item); });
      return li;
    }));
    list.hidden = false; input.setAttribute('aria-expanded', 'true');
  };
  const savedDays = () => show('Or look at a real day from the archive', SAVED_DAYS.map((d) => ({ name: d.name, region: `${d.title}, ${d.date}`, saved: d.id })));

  async function choose(item) {
    clearTimeout(timer); abort?.abort(); forgetLink();
    close(); input.value = item.saved ? '' : item.name; input.blur(); guessed = false;
    try { await (item.saved ? showSaved(item.saved) : showPlace(item)); } catch { status('No answer from the weather service. Check the connection, or pick a day from the archive.'); }
  }
  // Three of the saved days are always in sight, for whoever does not feel like typing.
  const days = $('.hero__days');
  days.innerHTML = `<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 1Q50 12 100 1" vector-effect="non-scaling-stroke"/></svg>${SAVED_DAYS.slice(0, 3).map((d) => `<button type="button" data-day="${d.id}" aria-pressed="false"><i></i><span><b>${d.name}</b> <small>${d.title}</small></span></button>`).join('')}`;
  days.addEventListener('click', (event) => { const id = event.target.closest('button')?.dataset.day; if (id) choose({ saved: id }); });

  async function look() {
    abort?.abort(); abort = new AbortController();
    const text = input.value.trim();
    if (text.length < 2) { savedDays(); return []; }
    try {
      const places = await searchPlaces(text, { signal: abort.signal });
      if (places.length) { if (document.activeElement === input) show('Pick your place', places); } else { close(); status(`Nobody at home under "${text}". Try the nearest bigger town.`); }
      return places;
    } catch (error) {
      if (error.name !== 'AbortError') { savedDays(); status('Cannot reach the city search right now. The archive days work offline.'); }
      return [];
    }
  }
  input.addEventListener('input', () => {
    if (options[0]?.saved && input.value.trim().length > 1) close(); // do not offer the archive to somebody who is typing a city
    clearTimeout(timer); timer = setTimeout(look, 260);
  });
  input.addEventListener('focus', () => { holdDay(1e9); if (!input.value.trim()) savedDays(); });
  input.addEventListener('blur', () => { close(); releaseDay(); });
  input.addEventListener('keydown', (event) => {
    if (list.hidden) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const n = options.length; mark((active + (event.key === 'ArrowDown' ? 1 : -1) + n + (active < 0 && event.key === 'ArrowUp' ? 1 : 0)) % n);
    } else if (event.key === 'Escape') close();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); clearTimeout(timer);
    if (active >= 0) { choose(options[active]); return; }
    if (input.value.trim().length < 2) { input.focus(); savedDays(); return; }
    const places = await look();
    if (places.length) choose(places[0]);
  });
}

/** Scrolling flies the camera into the dustiest window of the day. */
function initZoom() {
  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', () => {
    const house = $('.house');
    document.documentElement.classList.add('has-zoom');
    let origin = '50% 50%';
    const aim = () => {
      if (!state.plan) return;
      const hours = state.plan.day.hours.slice(0, 24);
      const worst = hours.reduce((a, w, i) => (w.pm25 > hours[a].pm25 ? i : a), 0);
      const win = stage.querySelectorAll('.win')[worst];
      let x = win.offsetWidth / 2; let y = win.offsetHeight / 2;
      for (let el = win; el && el !== house; el = el.offsetParent) { x += el.offsetLeft; y += el.offsetTop; }
      origin = `${x}px ${y}px`;
    };
    const timeline = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true, onRefresh: aim, onUpdate: ({ progress }) => stage.classList.toggle('is-flying', progress > 0.005) } });
    timeline.to('.hero__copy, .now, .hero__title, .sun', { autoAlpha: 0, y: -60, duration: 0.14, stagger: 0.012, ease: 'power1.in' }, 0)
      .fromTo(house, { scale: 1, x: 0, transformOrigin: () => { aim(); return origin; } }, { scale: 3.6, x: () => -(house.offsetLeft + house.offsetWidth / 2 - innerWidth / 2) * 0.9, duration: 0.72, ease: 'power1.inOut', force3D: true }, 0.03)
      .to('.city', { scale: 1.4, y: 60, transformOrigin: '70% 100%', duration: 0.72, ease: 'power1.inOut' }, 0.03)
      .to('.street', { yPercent: 160, duration: 0.4, ease: 'power2.in' }, 0.05)
      .set({}, {}, 1);
    return () => { timeline.kill(); document.documentElement.classList.remove('has-zoom'); };
  });
  subscribe((_, change) => { if (change === 'day') ScrollTrigger.refresh(); });
}

function initParallax() {
  if (!matchMedia('(hover: hover) and (pointer: fine) and (min-width: 861px)').matches) return;
  const layers = [...document.querySelectorAll('.city [data-depth]')].map((el) => ({ depth: Number(el.dataset.depth), to: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }) }));
  stage.addEventListener('pointermove', (event) => {
    const n = event.clientX / innerWidth - 0.5;
    layers.forEach((l) => l.to(-n * l.depth * 90));
  });
}
