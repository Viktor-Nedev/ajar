// The second floor: your own room. Form, cutaway, steps and comparison.
import { deg, inUnit, unitName } from '../data/units.js';
import { PROFILES } from '../engine/health.js';
import { LIMITS } from '../engine/constants.js';
import { setHour, setSettings, setWhatIf, state, subscribe } from '../store.js';
import { EVENTS } from '../engine/events.js';
import { inShort } from './doors.js';
import { AIR, pic, piece, quilt, QUILTS, tile } from './art.js';
import { layer } from './city.js';
import { LEAVES, lightAt, pad, PANES, STATE_NAMES, stopTour } from './facade.js';
import { paintSky, skyFor } from './sky.js';
import { clamp } from './color.js';
import { initCharts } from './charts.js';

const $ = (s, r = document) => r.querySelector(s);
const hours = Array.from({ length: 24 }, (_, h) => [h, `${pad(h)}:00`]);

const select = (name, label, options) => `<label class="field"><span>${label}</span><select name="${name}">${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
const chips = (name, label, options) => `<fieldset class="field"><legend>${label}</legend><div class="seg">${options.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" /><span>${t}</span></label>`).join('')}</div></fieldset>`;

const FORM = `
  ${select('profile', 'Who sleeps here?', Object.entries(PROFILES).map(([id, p]) => [id, p.label]))}
  <div class="pair">${select('bed', 'To bed', hours)}${select('wake', 'Up again', hours)}</div>
  ${chips('level', 'Which floor?', [['ground', 'Ground'], ['middle', 'Middle'], ['top', 'Under the roof']])}
  ${chips('window', 'How big is the window?', [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']])}
  ${chips('facing', 'Which way does it look?', [['north', 'North'], ['east', 'East'], ['south', 'South'], ['west', 'West']])}
  <fieldset class="field"><legend>Is the room empty during the day?</legend>
    <div class="seg"><label><input type="radio" name="away" value="1" /><span>Yes</span></label><label><input type="radio" name="away" value="0" /><span>No</span></label></div>
    <div class="pair" data-away>${select('awayFrom', 'From', hours)}${select('awayTo', 'To', hours)}</div></fieldset>
  <label class="check"><input type="checkbox" name="fire" /><span>There is a stove, gas heater or fireplace</span></label>
  <details class="more"><summary>More about the room</summary>
    <label class="field range"><span>Size of the room: <output data-out="floor"></output> m²</span><input type="range" name="floor" min="6" max="45" /></label>
    ${chips('leakage', 'How well does the closed window seal?', [['tight', 'New and tight'], ['normal', 'Average'], ['draughty', 'Draughty']])}
    ${chips('people', 'How many people sleep in it?', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']])}
    ${select('cleaner', 'Air cleaner', [[0, 'None'], [100, 'Small, 100 m³/h'], [200, 'Medium, 200 m³/h'], [350, 'Large, 350 m³/h']])}
  </details>`;

const BED = [424, 332, 404, 222];
const ROOM = `<svg class="room__art" viewBox="0 0 900 600" preserveAspectRatio="xMidYMax slice">
  <defs>${tile('room-wall', 'wall-room', 380)}${tile('room-floor', 't-oak', 560, 202)}<radialGradient id="bedlamp"><stop offset="0" stop-color="#ffdf94" stop-opacity=".9"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient></defs>
  <rect width="900" height="600" fill="url(#room-wall)"/><rect width="900" height="400" fill="#f7dcc0" opacity=".2"/><path d="M0 398h900v90H0z" fill="#f1e6cc"/><path d="M0 390h900v10H0z" fill="#d9c49c"/><path d="M0 400h900" stroke="#a98a55" stroke-width="1.500"/><path d="M0 476h900v12H0z" fill="#e0cfa8"/>
  <rect y="488" width="900" height="112" fill="url(#room-floor)"/><path d="M0 488h900v9H0z" fill="#3b2208" opacity=".28"/>
  ${piece('rug', 330, 500, 470, 96, '', 'none')}${piece('radiator', 138, 394, 196, 103)}${piece('plant', 712, 316, 116, 181)}${piece('ro-rack', 6, 402, 200, 150, 'room__try room__try--laundry')}${piece('ro-cleaner', 252, 410, 84, 131, 'room__try room__try--cleaner')}
  ${piece('bed-empty', ...BED, 'room__bed room__bed--empty', 'xMidYMax meet')}<g class="room__bed room__bed--asleep">${piece('bed-asleep', ...BED, '', 'xMidYMax meet')}${quilt('quilt-asleep', BED, QUILTS.asleep)}</g>${piece('bed-awake', BED[0], BED[1] - 12, BED[2], BED[3] + 12, 'room__bed room__bed--awake', 'xMidYMax meet')}
  <circle cx="385" cy="412" r="190" fill="url(#bedlamp)" class="room__lamp"/>${piece('nightstand', 342, 388, 86, 153)}<circle cx="385" cy="412" r="60" fill="url(#bedlamp)" class="room__lamp"/></svg>
  <div class="room__window"><span class="win"><span class="win__hole"><span class="room__sky">${AIR}${layer('city-mid', { sizes: '700px' })}<i class="room__haze"></i></span>${PANES}</span>${LEAVES}${pic('w-sill', 'win__sill')}</span></div>
  <svg class="room__clock" viewBox="0 0 100 100">${piece('clock', 0, 0, 100, 100)}<path class="room__hand" d="M50 54V29" stroke="#16213a" stroke-width="6" stroke-linecap="round"/><path d="M50 54V20" stroke="#a8462c" stroke-width="3.500" stroke-linecap="round"/><circle cx="50" cy="50" r="4.500" fill="#16213a"/></svg>
  <div class="room__air"></div><div class="room__night"></div>
  <dl class="room__read"><div><dt>Dust</dt><dd data-room="pm25"></dd><small>µg/m³</small></div><div><dt>Warmth</dt><dd data-room="temp"></dd><small>${unitName()}</small></div><div><dt>CO₂</dt><dd data-room="co2"></dd><small>ppm</small></div><div><dt>Cold corner</dt><dd data-room="corner"></dd><small>% damp</small></div><div data-pollen hidden><dt>Pollen</dt><dd data-room="pollen"></dd><small></small></div></dl>`;

export const TRY = [['frying', 'ro-stove', 'We fry dinner'], ['candles', 'ro-candle', 'We light candles'], ['laundry', 'ro-rack', 'We dry laundry'], ['guests', 'in-man', 'Four guests come'], ['cleaner', 'ro-cleaner', 'We get an air cleaner']];
const CLEANER = 200; // m3 an hour, a medium one

const number = new Intl.NumberFormat('en');

export function initFlat() {
  const form = $('#room-form'); const room = $('.room'); const strip = $('.room__strip');
  form.innerHTML = FORM; room.innerHTML = ROOM;
  strip.innerHTML = Array.from({ length: 24 }, (_, i) => `<button type="button" data-i="${i}"><i></i><span></span></button>`).join('');

  const fill = () => {
    for (const el of form.elements) {
      if (!el.name) continue;
      const value = state.settings[el.name];
      if (el.type === 'radio') el.checked = el.value === String(typeof value === 'boolean' ? Number(value) : value);
      else if (el.type === 'checkbox') el.checked = value;
      else el.value = value;
    }
    $('[data-away]', form).hidden = !state.settings.away;
    $('[data-out="floor"]', form).textContent = state.settings.floor;
    form.elements.floor.style.setProperty('--fill', `${((state.settings.floor - 6) / 39) * 100}%`);
  };
  let wait = 0; let patch = {};
  form.addEventListener('input', (event) => {
    const { name, type, checked, value } = event.target;
    if (!name) return;
    if (name === 'floor') { $('[data-out="floor"]', form).textContent = value; event.target.style.setProperty('--fill', `${((value - 6) / 39) * 100}%`); }
    clearTimeout(wait);
    patch[name] = type === 'checkbox' ? checked : name === 'away' ? value === '1' : value;
    wait = setTimeout(() => { const all = patch; patch = {}; setSettings(all); }, type === 'range' ? 160 : 0);
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  strip.addEventListener('click', (event) => { const b = event.target.closest('button'); if (b) { stopTour(); setHour(Number(b.dataset.i)); } });
  strip.addEventListener('keydown', (event) => {
    const to = state.hour + ({ ArrowRight: 1, ArrowLeft: -1 }[event.key] ?? NaN);
    if (!(to >= 0 && to < 24)) return;
    event.preventDefault(); stopTour(); setHour(to); strip.children[to].focus();
  });
  $('.steps').addEventListener('click', (event) => { const b = event.target.closest('button'); if (b) { stopTour(); setHour(Number(b.dataset.from)); } });
  const what = $('.whatif');
  what.innerHTML = `<h3>What if</h3><div class="whatif__row" role="group" aria-label="What if">${TRY.map(([id, art, text]) => `<button type="button" aria-pressed="false" data-try="${id}">${pic(art)}<span>${text}</span></button>`).join('')}</div><p class="whatif__say" role="status"></p>`;
  what.addEventListener('click', (event) => {
    const b = event.target.closest('[data-try]'); if (!b) return;
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); // answer the finger first, a slow phone needs a moment for the plan
    requestAnimationFrame(() => setTimeout(() => tryOut(b.dataset.try)));
  });
  const tryOut = (id) => {
    const { events, cleaner } = state.whatIf; let from = null;
    if (id === 'cleaner') setWhatIf({ cleaner: cleaner ? 0 : CLEANER });
    else { const on = events.includes(id); setWhatIf({ events: on ? events.filter((x) => x !== id) : [...events, id] }); if (!on) from = state.plan.day.hours.findIndex((h) => h.clock === EVENTS[id].clock); }
    if (from !== null && from >= 0 && from < 24) { stopTour(); setHour(from); }
  };
  const drawCharts = initCharts();

  // While the hours run in the hero, nobody sees this floor. It catches up when somebody comes near.
  let near = false; let stale = false;
  const draw = (change) => {
    if (change === 'loading' || change === 'ready') return;
    if (change === 'hour' && !near) { stale = true; return; }
    stale = false;
    if (change !== 'hour') { fill(); drawStrip(strip); drawWhatIf(what); drawSteps(); drawAlerts(); drawVersus(); }
    drawRoom(room, strip);
    drawCharts(change);
  };
  subscribe((_, change) => draw(change));
  if (state.plan) draw('day');
  // One per cent of the height of the room. Container units stayed at zero here in some layouts.
  new ResizeObserver(([e]) => room.style.setProperty('--h', `${(e.contentRect.height / 100).toFixed(2)}px`)).observe(room);
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && stale) draw('hour'); }, { rootMargin: '700px 0px' }).observe(document.querySelector('#flat'));
}

function drawStrip(strip) {
  [...strip.children].forEach((b, i) => {
    const h = state.plan.day.hours[i];
    b.dataset.state = state.plan.positions[i];
    b.querySelector('span').textContent = i % 3 === 0 ? pad(h.clock) : '';
    b.setAttribute('aria-label', `${pad(h.clock)}:00, ${STATE_NAMES[state.plan.positions[i]]}`);
  });
}

function drawRoom(room, strip) {
  const { plan, hour } = state;
  const w = plan.day.hours[hour]; const r = plan.run.hours[hour]; const who = plan.day.who[hour];
  paintSky([room], skyFor(w));
  const win = $('.win', room);
  win.dataset.state = plan.positions[hour];
  win.dataset.light = 'day';
  room.dataset.light = lightAt(hour);
  room.classList.toggle('is-empty', !who.home);
  room.classList.toggle('is-awake', who.home && !who.asleep);
  $('.room__hand', room).style.transform = `rotate(${(w.clock % 12) * 30}deg)`;
  $('.room__air', room).style.opacity = (clamp(r.pm25 / 110) * 0.55).toFixed(3);
  const read = { pm25: [Math.round(r.pm25), r.pm25 > LIMITS.pm25], temp: [Math.round(inUnit(r.temp)), r.temp > (who.night ? LIMITS.heatNight : LIMITS.heatDay) || r.temp < LIMITS.cold], co2: [Math.round(r.co2 / 10) * 10, r.co2 > LIMITS.co2Stale] };
  read.corner = [Math.round(r.corner), r.corner > 80];
  const some = plan.day.hours.some((h) => h.pollen > 0.05); $('[data-pollen]', room).hidden = !some; if (some) { const level = POLLEN_NAMES.findIndex(([top]) => r.pollen <= top); $('[data-room="pollen"]', room).textContent = POLLEN_NAMES[level][1]; $('[data-pollen]', room).classList.toggle('is-over', level > 2); }
  for (const [key, [value, bad]] of Object.entries(read)) {
    const el = $(`[data-room="${key}"]`, room);
    el.textContent = number.format(value); el.parentElement.classList.toggle('is-over', bad);
  }
  [...strip.children].forEach((b, i) => { b.setAttribute('aria-pressed', String(i === hour)); b.tabIndex = i === hour ? 0 : -1; });
  document.querySelectorAll('.steps button').forEach((b) => b.setAttribute('aria-pressed', String(hour >= Number(b.dataset.from) && hour < Number(b.dataset.to))));
}

const POLLEN_NAMES = [[0.1, 'None'], [0.5, 'Little'], [1, 'Some'], [Infinity, 'A lot']]; // 1 is where "high" begins in the classes of the weather offices

function drawWhatIf(what) {
  const { whatIf, before, plan } = state; const say = $('.whatif__say', what);
  $('.room__try--laundry').classList.toggle('is-on', whatIf.events.includes('laundry')); $('.room__try--cleaner').classList.toggle('is-on', whatIf.cleaner > 0 || state.settings.cleaner > 0);
  what.querySelectorAll('[data-try]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.try === 'cleaner' ? whatIf.cleaner > 0 : whatIf.events.includes(b.dataset.try))));
  if (!before) { say.textContent = 'Tap one and the whole day is planned again, as if it happened in this room.'; return; }
  const old = before.positions.join() === plan.positions.join();
  const [a, b] = [before.summary, plan.summary]; const facts = [];
  if (Math.abs(b.pm25 - a.pm25) >= 1) facts.push(`the dust you breathe goes from ${Math.round(a.pm25)} to ${Math.round(b.pm25)} µg/m³`);
  if (Math.abs(b.rh - a.rh) >= 2) facts.push(`the air holds ${b.rh > a.rh ? 'more' : 'less'} water, ${Math.round(b.rh)}% instead of ${Math.round(a.rh)}%`);
  if (Math.abs(b.staleHours - a.staleHours) >= 1) facts.push(`${b.staleHours} ${b.staleHours === 1 ? 'hour' : 'hours'} in stale air instead of ${a.staleHours}`);
  const list = facts.length ? `${facts.join(', ')}.` : 'the room hardly notices.';
  say.replaceChildren(Object.assign(document.createElement('b'), { textContent: old ? 'The window plan stays the same.' : `New plan: ${inShort(plan.positions, plan.day.hours).replace(/^./, (c) => c.toLowerCase())}` }), ` ${list[0].toUpperCase()}${list.slice(1)}`);
}

function drawSteps() {
  const { plan, steps, live, place } = state;
  $('.result__when').textContent = live ? `in ${place.name}, from now to ${pad(plan.day.hours[0].clock)}:00 tomorrow` : `in ${place.name} on that day`;
  $('.steps').replaceChildren(...steps.map((s) => {
    const li = document.createElement('li');
    li.dataset.state = s.position;
    li.innerHTML = '<button type="button"><span class="steps__time"></span><span class="steps__what"><b></b><span></span></span></button>';
    const b = li.firstChild; b.dataset.from = s.from; b.dataset.to = s.to;
    $('.steps__time', li).textContent = s.hours === 24 ? 'All day' : s.position === 'burst' ? s.start : `${s.start} to ${s.end}`;
    $('b', li).textContent = STATE_NAMES[s.position];
    $('.steps__what span', li).textContent = s.text;
    return li;
  }));
}

function drawAlerts() {
  $('.alerts').replaceChildren(...state.alerts.map((a) => {
    const box = document.createElement('section');
    box.className = `alert alert--${a.level}`;
    box.append(Object.assign(document.createElement('h3'), { textContent: a.title }), Object.assign(document.createElement('p'), { textContent: a.text }));
    return box;
  }));
}

function drawVersus() {
  const { summary, habits } = state.plan;
  const columns = [['Your plan', summary], ['Always ajar', habits.ajar.summary], ['Always shut', habits.closed.summary], ['Morning and evening', habits.routine.summary]];
  const rows = [
    ['Dust you breathe, µg/m³', (s) => String(Math.round(s.pm25))],
    ['Warmest it gets', (s) => deg(s.tempMax)],
    ['Hours in stale air', (s) => String(s.staleHours)],
    ['Times you touch the window', (s) => String(s.actions)],
  ];
  $('.versus').innerHTML = `<div class="versus__scroll" tabindex="0" role="region" aria-label="Your plan and three habits"><table><caption>Your plan and three common habits</caption><thead><tr><td></td>${columns.map(([name]) => `<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${rows.map(([name, f]) => `<tr><th scope="row">${name}</th>${columns.map(([, s]) => `<td>${f(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
