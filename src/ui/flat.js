// The second floor: your own room. Form, cutaway, steps and comparison.
import { PROFILES } from '../engine/health.js';
import { LIMITS } from '../engine/constants.js';
import { setHour, setSettings, state, subscribe } from '../store.js';
import { pad, STATE_NAMES, lightAt, stopTour } from './facade.js';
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

const ROOM = `<svg class="room__art" viewBox="0 0 900 600" preserveAspectRatio="xMidYMax slice">
  <defs><pattern id="stripe" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#d9816a"/><rect width="26" height="60" fill="#d27660"/><path d="M43 18l5 10-5 10-5-10z" fill="#eeb39e"/></pattern><radialGradient id="bedlamp"><stop offset="0" stop-color="#ffdf94" stop-opacity=".9"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient></defs>
  <rect width="900" height="600" fill="url(#stripe)"/><path d="M0 398h900v90H0z" fill="#f4ead3"/><path d="M0 392h900v9H0z" fill="#d6c39a"/><rect y="488" width="900" height="112" fill="#8f5a33"/><path d="M0 488h900v9H0z" fill="#b07847"/><path d="M0 540h900M120 497v43M330 497v43M560 497v43M770 497v43M220 540v60M450 540v60M680 540v60" stroke="#744624" stroke-width="3"/>
  <ellipse cx="560" cy="556" rx="230" ry="27" fill="#24406f"/><ellipse cx="560" cy="556" rx="200" ry="20" fill="none" stroke="#f0c874" stroke-width="4" stroke-dasharray="14 10"/>
  <g transform="translate(152 408)"><path d="M0 0h190v80H0z" fill="#fbf7ec"/><path d="M12 4v74M34 4v74M56 4v74M78 4v74M100 4v74M122 4v74M144 4v74M166 4v74" stroke="#d4c8ab" stroke-width="9"/><path d="M-10 66h12v10h-12z" fill="#c9a24a"/></g>
  <g transform="translate(436 368) scale(.92)"><rect x="-6" y="-52" width="18" height="196" rx="6" fill="#5d3a20"/><rect x="392" y="14" width="16" height="130" rx="6" fill="#5d3a20"/><rect x="6" y="80" width="392" height="42" fill="#7c4d2a"/><rect x="6" y="50" width="392" height="38" rx="10" fill="#fff"/><ellipse cx="68" cy="46" rx="54" ry="20" fill="#fff" stroke="#e2d8c2" stroke-width="2"/>
    <g class="room__sleeper"><circle cx="78" cy="30" r="26" fill="#eebd95"/><path d="M52 28c-2-30 22-34 38-29 16 2 20 16 18 24-12-2-18-12-28-12-10 0-18 8-28 17z" fill="#3c251a"/><path d="M84 32q6 5 12 0" stroke="#3c251a" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <g class="room__reader"><path d="M50 70c-6-66 8-92 42-92s46 26 44 92z" fill="#a8462c"/><path d="M84-32h18v16H84z" fill="#dba67e"/><circle cx="94" cy="-54" r="26" fill="#eebd95"/><path d="M67-54c-4-32 20-38 37-33 16 2 21 15 19 24-13-1-20-10-30-10-9 0-15 8-26 19z" fill="#3c251a"/><path d="M98-52v5M112-52v5" stroke="#3c251a" stroke-width="4.5" stroke-linecap="round"/><path d="M100-39q6 4 11-1" stroke="#3c251a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M150 24l34-16v34l-34 16-34-16V8z" fill="#fbf7ec" stroke="#1e4fa3" stroke-width="5" stroke-linejoin="round"/><path d="M150 24v32M124 20l18 9M124 30l18 9M176 20l-18 9M176 30l-18 9" stroke="#b9b09a" stroke-width="3"/><path d="M76-2c2 28 18 40 44 38" stroke="#8d3821" stroke-width="15" fill="none" stroke-linecap="round"/><circle cx="123" cy="36" r="9" fill="#eebd95"/></g>
    <path class="toy__quilt" d="M100 52c16-20 76-30 146-26 72 2 130 6 152 26v62H100z" fill="#2f6b57"/><path d="M128 72h250M120 96h262" stroke="#f0c874" stroke-width="5" stroke-dasharray="4 13" stroke-linecap="round"/></g>
  <g transform="translate(368 416)"><rect width="52" height="74" rx="3" fill="#7c4d2a"/><path d="M6 10h40v24H6zM6 42h40v24H6z" fill="#94603a"/><path d="M22-34h8V0h-8z" fill="#c9a24a"/><path d="M4-34l10-32h24l10 32z" fill="#fff2c4"/><circle cx="26" cy="-44" r="120" fill="url(#bedlamp)" class="room__lamp"/></g>
  <g transform="translate(858 488)"><path d="M-26-44h52l-7 44h-38z" fill="#1e4fa3"/><path d="M0-42C-30-60-40-104-28-136 -6-122 0-86 0-42 2-90 14-124 40-138 44-104 28-64 0-42z" fill="#4c8a58"/><path d="M0-42c-6-44-4-84 4-118 14 34 12 76-4 118z" fill="#6aa86a"/></g></svg>
  <div class="room__window"><span class="win"><span class="win__hole"><span class="room__sky"></span><span class="win__curtain win__curtain--l"></span><span class="win__curtain win__curtain--r"></span></span><span class="win__leaf win__leaf--l"></span><span class="win__leaf win__leaf--r"></span><span class="win__sill"></span></span></div>
  <svg class="room__clock" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fbf7ec" stroke="#16213a" stroke-width="6"/>${Array.from({ length: 12 }, (_, i) => `<path d="M50 12v${i % 3 ? 5 : 9}" stroke="#16213a" stroke-width="${i % 3 ? 2.5 : 4.5}" transform="rotate(${i * 30} 50 50)"/>`).join('')}<path class="room__hand" d="M50 54V27" stroke="#16213a" stroke-width="7" stroke-linecap="round"/><path d="M50 54V17" stroke="#a8462c" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="50" r="5" fill="#16213a"/></svg>
  <div class="room__air"></div><div class="room__night"></div>
  <dl class="room__read"><div><dt>Dust</dt><dd data-room="pm25"></dd><small>µg/m³</small></div><div><dt>Warmth</dt><dd data-room="temp"></dd><small>°C</small></div><div><dt>CO₂</dt><dd data-room="co2"></dd><small>ppm</small></div></dl>`;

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
  const drawCharts = initCharts();

  const draw = (change) => {
    if (change === 'loading' || change === 'ready') return;
    if (change !== 'hour') { fill(); drawStrip(strip); drawSteps(); drawAlerts(); drawVersus(); }
    drawRoom(room, strip);
    drawCharts(change);
  };
  subscribe((_, change) => draw(change));
  if (state.plan) draw('day');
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
  const read = { pm25: [Math.round(r.pm25), r.pm25 > LIMITS.pm25], temp: [Math.round(r.temp), r.temp > (who.night ? LIMITS.heatNight : LIMITS.heatDay) || r.temp < LIMITS.cold], co2: [Math.round(r.co2 / 10) * 10, r.co2 > LIMITS.co2Stale] };
  for (const [key, [value, bad]] of Object.entries(read)) {
    const el = $(`[data-room="${key}"]`, room);
    el.textContent = number.format(value); el.parentElement.classList.toggle('is-over', bad);
  }
  [...strip.children].forEach((b, i) => { b.setAttribute('aria-pressed', String(i === hour)); b.tabIndex = i === hour ? 0 : -1; });
  document.querySelectorAll('.steps button').forEach((b) => b.setAttribute('aria-pressed', String(hour >= Number(b.dataset.from) && hour < Number(b.dataset.to))));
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
    ['Warmest it gets', (s) => `${Math.round(s.tempMax)}°`],
    ['Hours in stale air', (s) => String(s.staleHours)],
    ['Times you touch the window', (s) => String(s.actions)],
  ];
  $('.versus').innerHTML = `<div class="versus__scroll" tabindex="0" role="region" aria-label="Your plan and three habits"><table><caption>Your plan and three common habits</caption><thead><tr><td></td>${columns.map(([name]) => `<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${rows.map(([name, f]) => `<tr><th scope="row">${name}</th>${columns.map(([, s]) => `<td>${f(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
