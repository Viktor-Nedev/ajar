// The second floor: your own room. Form, cutaway, steps and comparison.
import { deg, inUnit, unitName } from '../data/units.js';
import { PROFILES } from '../engine/health.js';
import { LIMITS } from '../engine/constants.js';
import { setHour, setSettings, setWhatIf, state, subscribe } from '../store.js';
import { EVENTS } from '../engine/events.js';
import { inShort } from './doors.js';
import { AIR, pic, piece } from './art.js';
import { layer } from './city.js';
import { LEAVES, lightAt, pad, PANES, STATE_NAMES } from './facade.js';
import { holdDay } from './flow.js';
import { paintSky, skyFor } from './sky.js';
import { clamp } from './color.js';
import { initCharts } from './charts.js';
import { nextOpening } from '../engine/best.js';
import { wallSun } from '../engine/solar.js';
import { doneButton } from '../account/done.js';
import { me } from '../account/me.js';
import { drawFace } from '../avatar/draw.js';

const $ = (s, r = document) => r.querySelector(s);
const NOTE = 'ajar:note:v1'; const NOBODY = [3, 2, 2, 1, 1, 3, 0, 0, 0, 0, 0, 0]; // the face in the mirror of somebody who has not moved in
const hours = Array.from({ length: 24 }, (_, h) => [h, `${pad(h)}:00`]);

const select = (name, label, options) => `<label class="field"><span>${label}</span><select name="${name}">${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
const chips = (name, label, options) => `<fieldset class="field"><legend>${label}</legend><div class="seg">${options.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" /><span>${t}</span></label>`).join('')}</div></fieldset>`;

// Seven portraits on the wall. Everybody who lives in the building has one, and the mirror is for everybody else.
const FACES = { anyone: '', asthma: 'mila', older: 'elena', baby: 'ada-2', heart: 'petrov', pregnant: 'iva', hayfever: 'niko' };
const portrait = ([id, p]) => `<label class="face3 face3--${id}"><input type="radio" name="profile" value="${id}" /><span class="face3__frame">${FACES[id] ? `<span>${pic(FACES[id])}</span>` : `<span class="face3__me"></span>${pic('ha-mirror')}`}</span><span class="face3__name">${p.label}</span></label>`;
const COMPASS = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#1e4fa3" stroke="#d2a955" stroke-width="6"/><circle cx="50" cy="50" r="46" fill="none" stroke="#6b4d17" stroke-width="1.500"/><g fill="#fff6df" font-family="Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif" font-weight="900" font-size="17" text-anchor="middle"><text x="50" y="23">N</text><text x="83" y="56">E</text><text x="50" y="90">S</text><text x="17" y="56">W</text></g><g class="drawer__needle"><path d="M50 22l8 28h-16z" fill="#ffc45c" stroke="#16213a" stroke-width="2" stroke-linejoin="round"/><path d="M50 76l7 -26h-14z" fill="#fff6df" stroke="#16213a" stroke-width="2" stroke-linejoin="round"/></g><circle cx="50" cy="50" r="4" fill="#16213a"/></svg>';
const drawer = (icon, body, name) => `<div class="drawer drawer--${name}"><span class="drawer__sign" aria-hidden="true">${icon}</span>${body}</div>`;

export const TRY = [['frying', 'ro-stove', 'We fry dinner'], ['candles', 'ro-candle', 'We light candles'], ['laundry', 'ro-rack', 'We dry laundry'], ['guests', 'in-man', 'Four guests come'], ['cleaner', 'ro-cleaner', 'We get an air cleaner']];
const CLEANER = 200; // m3 an hour, a medium one

const DIALS = [['pm25', 'Dust', 'µg/m³'], ['temp', 'Warmth', unitName()], ['co2', 'CO₂', 'ppm'], ['corner', 'Cold corner', '% damp'], ['pollen', 'Pollen', '']];
const ROOM = `<div class="room" aria-hidden="true">
    <div class="room__rafters"></div><div class="room__floor"></div>
    <div class="room__in">
      ${pic('ha-coats', 'room__coats')}${pic('rug', 'room__rug')}${pic('radiator', 'room__heat')}
      <div class="room__window"><span class="win"><span class="win__hole"><span class="room__sky">${AIR}${layer('city-far', { sizes: '700px' })}${layer('city-mid', { sizes: '700px' })}${layer('city-near', { sizes: '1100px' })}<i class="room__haze"></i></span>${PANES}</span>${LEAVES}${pic('w-sill', 'win__sill')}</span></div>
      <i class="room__sun"></i>
      ${pic('ro-rack', 'room__try room__try--laundry')}${pic('ro-cleaner', 'room__try room__try--cleaner')}${pic('plant', 'room__plant')}
      <div class="room__bed">${pic('bed-empty', 'is-empty')}${pic('bed-asleep', 'is-asleep')}${pic('bed-awake', 'is-awake')}${pic('bed-child', 'is-child')}</div>
      <div class="room__night6"><i class="room__lamp"></i>${pic('nightstand')}${pic('ro-candle', 'room__try room__try--candles')}</div>
      <svg class="room__clock" viewBox="0 0 100 100">${piece('clock', 0, 0, 100, 100)}<path class="room__hand" d="M50 54V29" stroke="#16213a" stroke-width="6" stroke-linecap="round"/><path d="M50 54V20" stroke="#a8462c" stroke-width="3.500" stroke-linecap="round"/><circle cx="50" cy="50" r="4.500" fill="#16213a"/></svg>
    </div>
    <div class="room__air"></div><div class="room__night"></div>
  </div>`;
const FORM = `<div class="bedroom__wall"><i class="bedroom__rail" aria-hidden="true"></i>${ROOM}
    <div class="bedroom__in">
      <fieldset class="faces"><legend>Who sleeps here?</legend>${Object.entries(PROFILES).map(portrait).join('')}</fieldset>
      <dl class="room__read">${DIALS.map(([id, name, unit]) => `<div data-dial="${id}"${id === 'pollen' ? ' hidden' : ''}><i class="dial6" aria-hidden="true">${pic('gauge')}${pic('needle')}</i><dt>${name}</dt><dd><b data-room="${id}"></b> <small>${unit}</small></dd></div>`).join('')}</dl>
    </div></div>
  <div class="chest">
    <div class="whatif"></div>
    <div class="chest__body">
      <div class="chest__hours"><p class="chest__now"><b></b><span></span></p><div class="room__strip" role="group" aria-label="The plan, hour by hour"></div></div>
      <div class="chest__drawers">
        ${drawer(pic('pin-day'), `<div class="pair">${select('bed', 'To bed', hours)}${select('wake', 'Up again', hours)}</div>`, 'sleep')}
        ${drawer(pic('pin-home'), chips('level', 'Which floor?', [['ground', 'Ground'], ['middle', 'Middle'], ['top', 'Under the roof']]), 'level')}
        ${drawer(pic('pin-window'), chips('window', 'How big is the window?', [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']]), 'window')}
        ${drawer(COMPASS, chips('facing', 'Which way does it look?', [['north', 'North'], ['east', 'East'], ['south', 'South'], ['west', 'West']]), 'facing')}
        ${drawer(pic('ha-key'), `<fieldset class="field"><legend>Is the room empty during the day?</legend>
          <div class="away3"><div class="seg"><label><input type="radio" name="away" value="1" /><span>Yes</span></label><label><input type="radio" name="away" value="0" /><span>No</span></label></div>
          <div class="pair" data-away>${select('awayFrom', 'From', hours)}${select('awayTo', 'To', hours)}</div></div></fieldset>`, 'away')}
        <div class="drawer drawer--more"><label class="check"><input type="checkbox" name="fire" /><span>There is a stove, gas heater or fireplace</span></label></div>
      </div>
      <details class="more"><summary>More about the room</summary><div class="more__in">
        <label class="field range"><span>Size of the room: <output data-out="floor"></output> m²</span><input type="range" name="floor" min="6" max="45" /></label>
        ${chips('leakage', 'How well does the closed window seal?', [['tight', 'New and tight'], ['normal', 'Average'], ['draughty', 'Draughty']])}
        ${chips('people', 'How many people sleep in it?', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']])}
        ${select('cleaner', 'Air cleaner', [[0, 'None'], [100, 'Small, 100 m³/h'], [200, 'Medium, 200 m³/h'], [350, 'Large, 350 m³/h']])}
      </div></details>
    </div>
    <i class="chest__legs" aria-hidden="true"></i>
  </div>`;

const number = new Intl.NumberFormat('en');

export function initFlat() {
  const form = $('#room-form'); form.innerHTML = FORM; const room = $('.room'); const strip = $('.room__strip');
  strip.innerHTML = Array.from({ length: 24 }, (_, i) => `<button type="button" data-i="${i}"><i class="mw"></i><span></span></button>`).join('');
  $('.face3__me').innerHTML = drawFace(me.face ?? NOBODY);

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
    const { window: size, level, facing, profile, fire } = state.settings; Object.assign(form.dataset, { size, level, facing, child: Number(profile === 'asthma'), fire: Number(fire) });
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
  strip.addEventListener('click', (event) => { const b = event.target.closest('button'); if (b) { holdDay(); setHour(Number(b.dataset.i)); } });
  strip.addEventListener('keydown', (event) => {
    const to = state.hour + ({ ArrowRight: 1, ArrowLeft: -1 }[event.key] ?? NaN);
    if (!(to >= 0 && to < 24)) return;
    event.preventDefault(); holdDay(); setHour(to); strip.children[to].focus();
  });
  $('.steps').addEventListener('click', (event) => { const b = event.target.closest('button'); if (b) { holdDay(); setHour(Number(b.dataset.from)); } });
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
    if (from !== null && from >= 0 && from < 24) { holdDay(); setHour(from); }
  };
  const drawCharts = initCharts();

  /* "I did it", next to the steps. Whoever does not want the note closes it, and it stays closed. */
  const aired = $('.aired'); let next = null; const again = doneButton($('[data-done]', aired), () => ({ room: 'bedroom', what: next?.position, on: Boolean(state.live && next?.from === 0) }));
  const unwanted = () => { try { return localStorage.getItem(NOTE) === 'closed'; } catch { return false; } };
  const drawAired = () => { next = nextOpening(state.steps); aired.hidden = !state.live || unwanted(); again(); };
  $('.aired__close').addEventListener('click', () => { aired.hidden = true; try { localStorage.setItem(NOTE, 'closed'); } catch { /* private mode */ } $('.steps button')?.focus({ preventScroll: true }); });

  // While the hours run in the hero, nobody sees this floor. It catches up when somebody comes near.
  let near = false; let stale = false;
  const draw = (change) => {
    if (change === 'loading' || change === 'ready') return;
    if (change === 'hour' && !near) { stale = true; return; }
    stale = false;
    if (change !== 'hour') { fill(); drawStrip(strip); drawWhatIf(what); drawSteps(); drawAlerts(); drawVersus(); drawAired(); }
    drawRoom(room, strip);
    drawCharts(change);
  };
  subscribe((_, change) => draw(change));
  if (state.plan) draw('day');
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && stale) draw('hour'); }, { rootMargin: '700px 0px' }).observe(document.querySelector('#flat'));
}

function drawStrip(strip) {
  [...strip.children].forEach((b, i) => {
    const h = state.plan.day.hours[i];
    b.firstChild.dataset.state = state.plan.positions[i]; b.classList.toggle('is-dark', h.sun.altitude < -3);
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
  room.dataset.light = room.closest('form').dataset.light = lightAt(hour);
  room.classList.toggle('is-empty', !who.home);
  room.classList.toggle('is-awake', who.home && !who.asleep);
  room.classList.toggle('is-asleep', who.home && Boolean(who.asleep));
  const sun = clamp((wallSun(w, w.sun, state.settings.facing) - 160) / 420); $('.room__sun', room).style.opacity = (sun * (1 - clamp(w.pm25 / 160))).toFixed(2);
  const now = $('.chest__now'); now.firstChild.textContent = `${pad(w.clock)}:00`; now.lastChild.textContent = STATE_NAMES[plan.positions[hour]];
  $('.room__hand', room).style.transform = `rotate(${(w.clock % 12) * 30}deg)`;
  $('.room__air', room).style.opacity = (clamp(r.pm25 / 110) * 0.55).toFixed(3);
  // Value, too much or not, and how far round the needle goes.
  const read = {
    pm25: [Math.round(r.pm25), r.pm25 > LIMITS.pm25, r.pm25 / 70], temp: [Math.round(inUnit(r.temp)), r.temp > (who.night ? LIMITS.heatNight : LIMITS.heatDay) || r.temp < LIMITS.cold, (r.temp - 5) / 35],
    co2: [Math.round(r.co2 / 10) * 10, r.co2 > LIMITS.co2Stale, (r.co2 - 400) / 2600], corner: [Math.round(r.corner), r.corner > 80, (r.corner - 30) / 70],
  };
  const board = $('.room__read'); const some = plan.day.hours.some((h) => h.pollen > 0.05); $('[data-dial="pollen"]', board).hidden = !some;
  if (some) { const level = POLLEN_NAMES.findIndex(([top]) => r.pollen <= top); read.pollen = [POLLEN_NAMES[level][1], level > 2, level / 3.4]; }
  for (const [key, [value, bad, turn]] of Object.entries(read)) {
    const el = $(`[data-dial="${key}"]`, board); el.classList.toggle('is-over', bad); el.style.setProperty('--a', `${(-120 + clamp(turn) * 240).toFixed(0)}deg`);
    $('[data-room]', el).textContent = typeof value === 'number' ? number.format(value) : value;
  }
  [...strip.children].forEach((b, i) => { b.setAttribute('aria-pressed', String(i === hour)); b.tabIndex = i === hour ? 0 : -1; });
  document.querySelectorAll('.steps button').forEach((b) => b.setAttribute('aria-pressed', String(hour >= Number(b.dataset.from) && hour < Number(b.dataset.to))));
}

const POLLEN_NAMES = [[0.1, 'None'], [0.5, 'Little'], [1, 'Some'], [Infinity, 'A lot']]; // 1 is where "high" begins in the classes of the weather offices

function drawWhatIf(what) {
  const { whatIf, before, plan } = state; const say = $('.whatif__say', what);
  for (const id of ['laundry', 'candles']) $(`.room__try--${id}`).classList.toggle('is-on', whatIf.events.includes(id));
  $('.room__try--cleaner').classList.toggle('is-on', whatIf.cleaner > 0 || state.settings.cleaner > 0);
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
    li.innerHTML = '<button type="button"><i class="mw"></i><span class="steps__time"></span><span class="steps__what"><b></b><span></span></span></button>';
    const b = li.firstChild; b.firstChild.dataset.state = s.position; b.dataset.from = s.from; b.dataset.to = s.to;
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
  const columns = [['Your plan', summary, 'plan'], ['Always ajar', habits.ajar.summary, 'ajar'], ['Always shut', habits.closed.summary, 'closed'], ['Morning and evening', habits.routine.summary, 'burst']];
  const rows = [
    ['Dust you breathe, µg/m³', (s) => String(Math.round(s.pm25))],
    ['Warmest it gets', (s) => deg(s.tempMax)],
    ['Hours in stale air', (s) => String(s.staleHours)],
    ['Times you touch the window', (s) => String(s.actions)],
  ];
  $('.versus').innerHTML = `<div class="versus__scroll" tabindex="0" role="region" aria-label="Your plan and three habits"><table><caption>Your plan and three common habits</caption><thead><tr><td></td>${columns.map(([name, , look]) => `<th scope="col"><i class="mw" data-state="${look}"></i><span>${name}</span></th>`).join('')}</tr></thead><tbody>${rows.map(([name, f]) => `<tr><th scope="row">${name}</th>${columns.map(([, s]) => `<td>${f(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
