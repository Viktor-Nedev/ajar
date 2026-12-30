// The square: a station board with 66 cities, a map with an hour that can be moved, the sensors of the neighbours,
// and three days of all the cities at once.
import { deg } from '../data/units.js';
import '../styles/square.css';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { openPlace } from '../shell/place.js';
import { linkTo } from '../shell/places.js';
import { pastDate, planFor, state, subscribe } from '../store.js';
import { CITIES } from '../data/cities.js';
import { cityRows } from '../data/board.js';
import { dateStart, POSITION } from '../data/feed.js';
import { nightPath, sunOver, VIEWS } from '../data/geo.js';
import { bendForecast, nearbyDust } from '../data/sensors.js';
import WORLD from '../data/world.json';
import { bestAiring } from '../engine/best.js';
import { art, pic } from '../ui/art.js';
import { pad } from '../ui/facade.js';
import { slab } from '../ui/seams.js';
import { reduced } from '../ui/motion.js';
import { $, $$, el, paintScene, seg, select, OPEN_SKY, strip } from '../shell/tools.js';

const KIND = { smog: 'Dirty air', heat: 'Hot day', pollen: 'Pollen', frost: 'Frost', fine: 'Fine day' };
const EUROPE = new Set(CITIES.filter((c) => c.lon > -12 && c.lon < 36 && c.lat > 35).map((c) => c.id));
const REGIONS = { all: () => true, europe: (c) => EUROPE.has(c.id), america: (c) => c.lon < -30, rest: (c) => !EUROPE.has(c.id) && c.lon > -30 };
const DUST = [[5, '#e2bd90', 'up to 5'], [15, '#cc955c', '5 to 15'], [35, '#a96a33', '15 to 35'], [75, '#77411c', '35 to 75'], [Infinity, '#3f1c0c', 'more than 75']];
const WARM = [[0, '#1e4fa3', `below ${deg(0)}`], [10, '#7fa8d8', `${deg(0)} to ${deg(10)}`], [18, '#c3d3e0', `${deg(10)} to ${deg(18)}`], [26, '#ece4cf', `${deg(18)} to ${deg(26)}`], [32, '#e08d57', `${deg(26)} to ${deg(32)}`], [Infinity, '#a8321c', `above ${deg(32)}`]];
const levelOf = (x, scale) => scale.findIndex(([limit]) => x <= limit);

let cities = []; // { ...city, row, skip }: skip is how many hours of the row have already passed
let hoursAhead = 48; let ahead = 0; let chosen = 'toronto'; let view = 'world'; let layer = 'dust'; let region = 'all';
const cityOf = (id) => cities.find((c) => c.id === id) ?? cities[0];
const at = (c, h = ahead) => { const i = Math.min(c.skip + h, c.row.plan.length - 1); return { i, dust: c.row.dust[i], temp: c.row.temp[i], position: POSITION[c.row.plan[i]], clock: (c.row.clock + i) % 24 }; };
const nextBest = (c) => { const i = c.row.best.find((b) => b !== null && b >= c.skip); return i === undefined ? null : (c.row.clock + i) % 24; };
const dateNow = (c) => c.row.best.findLastIndex((_, d) => dateStart(c.row.clock, d) <= c.skip);
const kindNow = (c) => c.row.kind[dateNow(c)];

/* ---------- The board ---------- */

const ROWS = 8; const SIZE = [13, 5, 5, 9]; const LETTERS = 'ABCDEFGHIJKLMNOPRSTUVWZ0123456789';
const flaps = (n, name) => `<span class="flap5 flap5--${name}">${'<i></i>'.repeat(n)}</span>`;
const SCENE = `${OPEN_SKY}<img class="plaza__town" src="${art('bg-square')}" srcset="${art('bg-square-s')} 1000w, ${art('bg-square')} 2000w" sizes="(max-width: 860px) 1100px, 125vw" alt="" draggable="false" />
  <div class="plaza" aria-hidden="true"><span class="plaza__tree">${pic('sq-tree', 'is-green', { eager: true })}${pic('sq-bare', 'is-bare', { eager: true })}</span>${pic('sq-kiosk', 'plaza__kiosk', { eager: true })}${pic('tram', 'plaza__tram', { eager: true })}${pic('sq-bus', 'plaza__tram plaza__tram--bus', { eager: true })}${pic('sq-bench', 'plaza__bench', { eager: true })}${pic('sq-dog', 'plaza__dog', { eager: true })}${pic('sq-pigeons', 'plaza__birds', { eager: true })}${pic('sq-fountain', 'plaza__fountain', { eager: true })}</div>
  <div class="pillar">${pic('sq-column', '', { eager: true })}<p></p></div>
  <div class="station"><div class="station__clock" aria-hidden="true">${pic('sq-clock', '', { eager: true })}<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="58" fill="#f7f0dc"/>${Array.from({ length: 12 }, (_, i) => `<path d="M60 7v${i % 3 ? 7 : 13}" stroke="#16213a" stroke-width="${i % 3 ? 3 : 5}" transform="rotate(${i * 30} 60 60)"/>`).join('')}<g class="station__h"><path d="M60 64V32" stroke="#16213a" stroke-width="7" stroke-linecap="round"/></g><g class="station__m"><path d="M60 66V17" stroke="#16213a" stroke-width="4.500" stroke-linecap="round"/></g><circle cx="60" cy="60" r="5" fill="#a8462c"/></svg></div>
    <div class="station__case"><div class="station__head" data-title></div>
      <div class="station__cols" aria-hidden="true"><span>City</span><span>There now</span><span>Best hour to air</span><span>Today</span></div>
      <ol class="station__rows" aria-label="Cities, and when to open a window there">${Array.from({ length: ROWS }, (_, i) => `<li><button type="button" class="line5" data-line="${i}"><span class="sr"></span><span class="line5__in" aria-hidden="true">${flaps(SIZE[0], 'city')}${flaps(SIZE[1], 'now')}${flaps(SIZE[2], 'best')}${flaps(SIZE[3], 'kind')}<b class="line5__lamp"></b></span></button></li>`).join('')}</ol>
      <div class="station__foot">${seg('region', 'Show', [['all', 'All'], ['europe', 'Europe'], ['america', 'Americas'], ['rest', 'Asia, Africa, Oceania']], 'all')}<div class="station__turn"><button type="button" data-page="-1" aria-label="The cities before">&larr;</button><output data-pages></output><button type="button" data-page="1" aria-label="More cities">&rarr;</button><button type="button" data-hold aria-pressed="false">Stop the board</button></div></div></div>
    <div class="station__legs" aria-hidden="true"><i></i><i></i></div></div>`;

let page = 0; let held = reduced; let timer = null;
const shown = () => cities.filter(REGIONS[region]);
const pages = () => Math.max(1, Math.ceil(shown().length / ROWS));

function flip(cells, text, wait) {
  const target = text.toUpperCase().padEnd(cells.length).slice(0, cells.length);
  cells.forEach((cell, i) => {
    const goal = target[i]; if (cell.dataset.goal === goal) return; cell.dataset.goal = goal;
    if (reduced) { cell.textContent = goal; return; }
    const turns = 3 + ((i * 5 + wait) % 5); let n = 0;
    const step = () => {
      if (cell.dataset.goal !== goal) return;
      cell.textContent = n >= turns ? goal : LETTERS[Math.floor(Math.random() * LETTERS.length)];
      cell.classList.remove('is-turning'); void cell.offsetWidth; cell.classList.add('is-turning');
      if (n++ < turns) setTimeout(step, 62);
    };
    setTimeout(step, wait * 55 + i * 16);
  });
}

function drawBoard() {
  const list = shown(); page = (page + pages()) % pages(); const part = list.slice(page * ROWS, page * ROWS + ROWS);
  $$('.line5').forEach((line, i) => {
    const c = part[i]; const cells = (n) => $$(`.flap5--${n} i`, line); line.disabled = !c; const best = c && nextBest(c); const now = c && `${pad(at(c, 0).clock)}:${pad(new Date().getMinutes())}`;
    flip(cells('city'), c?.name ?? '', i); flip(cells('now'), now ?? '', i + 2); flip(cells('best'), c ? (best === null ? 'SHUT' : `${pad(best)}:00`) : '', i + 3); flip(cells('kind'), c ? KIND[kindNow(c)] : '', i + 4);
    line.dataset.kind = c ? kindNow(c) : ''; line.dataset.city = c?.id ?? '';
    $('.sr', line).textContent = c ? `${c.name}, ${now} there now. ${best === null ? 'Keep the window shut today' : `Best hour to air ${pad(best)}:00`}. ${KIND[kindNow(c)]}.` : '';
  });
  $('[data-pages]').textContent = `${page + 1} of ${pages()}`;
}
function turnBoard() { clearInterval(timer); if (!held) timer = setInterval(() => { if (!document.hidden && scrollY < innerHeight) { page++; drawBoard(); } }, 9000); $('[data-hold]').setAttribute('aria-pressed', String(held)); $('[data-hold]').textContent = held ? 'Start the board' : 'Stop the board'; }

/* ---------- The map ---------- */

const MAP = `<div class="wrap atlas"><div class="atlas__side"><header class="head5"><h2 id="map-h">Move the hour</h2><p>Two days ahead, for every city on the board. The dark side of the map is where it is night.</p></header>
  <div class="atlas__tools">${seg('view', 'Map', [['world', 'The world'], ['europe', 'Europe']], 'world')}${seg('layer', 'Show', [['dust', 'Fine dust'], ['temp', 'Warmth'], ['plan', 'Windows']], 'dust')}${select('town', 'City', CITIES.map((c) => [c.id, c.name]).sort((a, b) => a[1].localeCompare(b[1])))}</div>
  <article class="atlas__card" aria-live="polite"></article></div>
  <div class="atlas__main"><div class="atlas__frame"><svg class="atlas__map" role="img" aria-label="Map of the cities. The table with the same numbers is further down."></svg><div class="atlas__tip" hidden></div><ul class="atlas__key"></ul></div>
  <div class="atlas__time"><button type="button" class="btn btn--lamp" data-play aria-pressed="false">Play</button><label><span class="sr">Hours from now</span><input type="range" id="ahead" min="0" max="48" step="1" value="0" /></label><output class="atlas__when"></output></div></div></div>`;

function markOf(c) {
  const p = at(c); if (layer === 'dust') { const l = levelOf(p.dust, DUST); return { fill: DUST[l][1], r: [7, 8.5, 10.5, 13, 16][l] }; }
  if (layer === 'temp') return { fill: WARM[levelOf(p.temp, WARM)][1], r: 10 };
  return { fill: { closed: '#1e4fa3', ajar: 'url(#half5)', open: '#ffc45c', burst: '#ffc45c' }[p.position], r: p.position === 'burst' ? 7 : 10.5 };
}
const onView = (c) => { const [x, y] = VIEWS[view].at(c.lon, c.lat); return view === 'world' || EUROPE.has(c.id) || (x > 10 && x < VIEWS[view].width - 10 && y > 10 && y < VIEWS[view].height - 10) ? [x, y] : null; };

function drawMap() {
  const v = VIEWS[view]; const map = $('.atlas__map'); map.setAttribute('viewBox', `0 0 ${v.width} ${v.height}`); const k = view === 'world' ? 0.72 : 1;
  map.innerHTML = `<defs><linearGradient id="half5"><stop offset=".5" stop-color="#1e4fa3"/><stop offset=".5" stop-color="#ffc45c"/></linearGradient></defs><rect width="${v.width}" height="${v.height}" fill="#a9cbd2"/><g class="atlas__waves">${Array.from({ length: Math.floor(v.height / 34) }, (_, i) => `<path d="M0 ${18 + i * 34}h${v.width}" stroke="#fff" stroke-width="1" opacity=".22"/>`).join('')}</g>
    <path d="${WORLD[view].land}" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round" opacity=".28"/><path d="${WORLD[view].land}" fill="#f4ecd6" stroke="#16213a" stroke-width="1.800" stroke-linejoin="round"/><path d="${WORLD[view].border}" fill="none" stroke="#b9a67c" stroke-width="1.300"/>
    <path class="atlas__night" fill="#0d1530" opacity=".34"/><g class="atlas__dots">${cities.map((c) => { const p = onView(c); return p ? `<g class="dot5" data-dot="${c.id}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${k})"><circle class="dot5__ring" r="23"/><circle class="dot5__hit" r="22"/><circle class="dot5__c"/></g>` : ''; }).join('')}</g><g class="atlas__name"></g>`;
  $('.atlas__key').innerHTML = layer === 'plan' ? '<li><i style="background:#1e4fa3"></i>shut</li><li><i style="background:linear-gradient(90deg,#1e4fa3 50%,#ffc45c 50%)"></i>ajar</li><li><i style="background:#ffc45c"></i>wide open</li><li><i class="is-small" style="background:#ffc45c"></i>10 minutes</li>'
    : `${(layer === 'dust' ? DUST : WARM).map(([, colour, text]) => `<li><i style="background:${colour}"></i>${text}</li>`).join('')}${layer === 'dust' ? '<li class="atlas__unit">µg/m³ of PM2.5. WHO advises at most 15 for a day.</li>' : ''}`;
  drawHour();
}
const hourName = (zone, unix) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: zone }).format(unix * 1000);
function drawHour() {
  if (!cities.length) return;
  const unix = Math.floor(Date.now() / 3.6e6) * 3600 + ahead * 3600; $('.atlas__night').setAttribute('d', nightPath(view, sunOver(unix + 1800)));
  $$('[data-dot]').forEach((g) => { const m = markOf(cityOf(g.dataset.dot)); const c = $('.dot5__c', g); c.setAttribute('r', m.r); c.style.fill = m.fill; g.classList.toggle('is-here', g.dataset.dot === chosen); });
  const input = $('#ahead'); input.max = hoursAhead; input.value = ahead; input.style.setProperty('--fill', `${(100 * ahead) / hoursAhead}%`);
  const c = cityOf(chosen); const p = onView(c); const words = hourName(c.row.zone, c.row.t + (c.skip + ahead) * 3600); $('.atlas__when').textContent = `${words} in ${c.name}`; if (p) $('.atlas__map').style.setProperty('--at', Math.min(100, Math.max(0, (200 * p[0]) / VIEWS[view].width - 50)).toFixed(1)); input.setAttribute('aria-valuetext', $('.atlas__when').textContent);
  $('.atlas__name').innerHTML = p ? `<text x="${p[0]}" y="${p[1] - 26 * (view === 'world' ? 0.8 : 1)}" text-anchor="middle" font-size="25" font-weight="850">${c.name}</text>` : '';
  drawCity();
}
function drawCity() {
  const c = cityOf(chosen); const p = at(c); const card = $('.atlas__card'); $('[name=town]').value = c.id;
  const head = el('div', 'atlas__city'); head.append(el('h3', '', c.name), el('p', '', `${p.dust} µg/m³ of fine dust, ${deg(p.temp)}. The window: ${{ closed: 'shut', ajar: 'ajar', open: 'wide open', burst: 'open for 10 minutes' }[p.position]}.`));
  const days = el('ol', 'atlas__days');
  c.row.best.forEach((b, d) => { const i = b ?? dateStart(c.row.clock, d); if (d < dateNow(c) || (d === dateNow(c) && (b ?? 0) < c.skip) || days.children.length === 3) return; const li = el('li'); li.append(el('span', '', new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: c.row.zone }).format((c.row.t + i * 3600) * 1000)), el('b', '', b === null ? 'Shut' : `${pad((c.row.clock + i) % 24)}:00`), el('small', '', KIND[c.row.kind[d]])); days.append(li); });
  const go = el('a', 'btn', 'Open the building there'); go.href = linkTo('building', `#at=${c.lat},${c.lon}&name=${encodeURIComponent(c.name)}`);
  card.replaceChildren(head, days, go);
}
function choose(id, jump) { chosen = id; if (!onView(cityOf(id))) { view = 'world'; $('[name=view][value=world]').checked = true; drawMap(); } else drawHour(); if (jump) $('#map').scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' }); }

let playing = null;
function play(on) { clearInterval(playing); playing = on ? setInterval(() => { ahead = ahead >= hoursAhead ? 0 : ahead + 1; drawHour(); }, 420) : null; const b = $('[data-play]'); b.textContent = on ? 'Stop' : 'Play'; b.setAttribute('aria-pressed', String(on)); }

/* ---------- The neighbours' sensors ---------- */

const RADAR = `<svg class="radar" viewBox="0 0 400 400" role="img" aria-label="Sensors around you"><circle cx="200" cy="200" r="190" fill="#f4ecd6" stroke="#16213a" stroke-width="6"/><g fill="none" stroke="#b9a67c" stroke-width="2" stroke-dasharray="4 7"><circle cx="200" cy="200" r="60"/><circle cx="200" cy="200" r="120"/></g><clipPath id="radar-in"><circle cx="200" cy="200" r="186"/></clipPath><g clip-path="url(#radar-in)" stroke="#d9caa2" stroke-width="7">${[[40, 90, 352, 300], [70, 320, 330, 60], [200, 12, 214, 388], [14, 214, 386, 186], [110, 32, 300, 366]].map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}"/>`).join('')}</g><g class="radar__dots"></g><path d="M182 206l18-17 18 17M187 203v17h26v-17" fill="#ffc45c" stroke="#16213a" stroke-width="4" stroke-linejoin="round"/><g font-size="19" font-weight="700" text-anchor="middle"><text x="200" y="137">2 km</text><text x="200" y="77">4 km</text></g></svg>`;
const NEAR = `<div class="wrap near"><div class="near__copy"><header class="head5"><h2 id="near-h">What do your streets say?</h2><p>The forecast covers a square of about 11 kilometres. Neighbours all over the world hang small dust sensors on their balconies and share them. Ajar can ask the ones around you and correct your plan.</p></header>
    <div class="near__do"><button type="button" class="btn btn--lamp" data-ask>Ask the sensors</button></div><p class="near__small">Your browser asks <a href="https://sensor.community/">Sensor.Community</a> directly. It sends the area to the nearest kilometre and nothing else.</p></div>
  <div class="near__map">${RADAR}</div>
  <div class="near__say" role="status"><p class="near__idle">Press the button and the sensors appear on the map.</p></div></div>`;

async function askSensors() {
  const say = $('.near__say'); const dots = $('.radar__dots'); const { place, live, series, start } = state; const button = $('[data-ask]');
  if (!live) { say.replaceChildren(el('p', 'near__idle', 'This is a day from the archive. Choose your own city at the top, and the sensors of today will answer.')); return; }
  button.disabled = true; say.replaceChildren(el('p', 'near__idle', 'Asking…'));
  try {
    const found = await nearbyDust(place, { signal: AbortSignal.timeout(12_000) }); if (place !== state.place) return;
    if (found.dust === null) { dots.replaceChildren(); say.replaceChildren(el('p', 'near__idle', `Fewer than three working sensors within 6 km of ${place.name}. The plan stays with the forecast.`)); return; }
    const km = (s) => [(s.lon - place.lon) * 111.3 * Math.cos((place.lat * Math.PI) / 180), (s.lat - place.lat) * 110.6];
    dots.innerHTML = found.sensors.map((s, i) => { const [x, y] = km(s); return Math.hypot(x, y) > 6.2 ? '' : `<circle cx="${(200 + x * 30).toFixed(1)}" cy="${(200 - y * 30).toFixed(1)}" r="8" fill="${DUST[levelOf(s.dust, DUST)][1]}" stroke="#16213a" stroke-width="3" style="animation-delay:${i * 18}ms"><title>${s.dust.toFixed(0)} µg/m³</title></circle>`; }).join('');
    const { series: bent, factor } = bendForecast(series, Date.now() / 1000, found.dust);
    const old = planFor(state.settings); const fresh = planFor(state.settings, { series: bent, start }); const moved = fresh.positions.filter((p, i) => p !== old.positions[i]).length;
    const two = el('div', 'near__two'); const box = (name, value, small) => { const d = el('p'); d.append(el('span', '', name), el('b', '', String(Math.round(value))), el('small', '', small)); return d; };
    two.append(box('Forecast', series[start].pm25, 'µg/m³ now'), box('Your streets', found.dust, `middle of ${found.sensors.length} sensors`));
    const [a, b] = [bestAiring(old), bestAiring(fresh)];
    const verdict = moved === 0 ? `The sensors ${Math.abs(factor - 1) < 0.2 ? 'agree with the forecast' : 'disagree, but not enough to matter'}. Your plan stays as it is.` : `With their numbers the window stands differently in ${moved} of the next 24 hours${a && b && a.clock !== b.clock ? `, and the best hour moves from ${pad(a.clock)}:00 to ${pad(b.clock)}:00` : ''}.`;
    const lines = el('div', 'near__plans'); const line = (name, plan) => { const d = el('div'); d.append(el('span', '', name), strip(plan)); return d; }; lines.append(line('Plan from the forecast', old)); if (moved) lines.append(line('Plan with your streets', fresh));
    say.replaceChildren(two, el('p', 'near__verdict', verdict), lines, el('p', 'near__small', `${found.dropped ? `${found.dropped} left out as broken or far off. ` : ''}Cheap sensors read too high in damp air, so they may change the forecast by a factor of two at most, and less with every hour.`));
  } catch { say.replaceChildren(el('p', 'near__idle', 'The sensor network does not answer right now. The plan stays with the forecast.')); } finally { button.disabled = false; }
}

/* ---------- Three days of all the cities ---------- */

const WALL = `<div class="wrap wall5"><header class="head5"><h2 id="all-h">One rule for everybody does not work</h2><p class="wall5__find"></p></header><div class="wall5__scroll" tabindex="0" role="region" aria-label="Fine dust by the hour in every city"><table class="wall5__table"><thead></thead><tbody></tbody></table><button type="button" class="btn" data-all aria-expanded="false">Show all cities</button></div><ul class="atlas__key wall5__key">${DUST.map(([, colour, text]) => `<li><i style="background:${colour}"></i>${text}</li>`).join('')}<li class="atlas__unit">µg/m³ of PM2.5. A small window marks the best hour of each day.</li></ul></div>`;

function drawWall() {
  const parts = 24; // one column is two hours, for two days
  const mean = (c) => c.row.dust.reduce((a, b) => a + b, 0) / c.row.dust.length; const list = [...cities].sort((a, b) => mean(b) - mean(a));
  $('.wall5__table thead').innerHTML = `<tr><th scope="col">City</th>${Array.from({ length: parts }, (_, i) => `<th scope="col"${i % 6 ? ' class="is-quiet"' : ''}>+${i * 2} h</th>`).join('')}</tr>`;
  $('.wall5__table tbody').replaceChildren(...list.map((c, n) => {
    const tr = el('tr'); if (n >= 16) tr.className = 'is-more'; const th = el('th', '', c.name); th.scope = 'row'; tr.append(th); const best = new Set(c.row.best.map((b) => (b === null ? -1 : Math.floor((b - c.skip) / 2))));
    for (let i = 0; i < parts; i++) { const a = c.row.dust[Math.min(c.skip + i * 2, c.row.dust.length - 1)]; const b = c.row.dust[Math.min(c.skip + i * 2 + 1, c.row.dust.length - 1)]; const v = Math.round((a + b) / 2); const td = el('td'); td.style.background = DUST[levelOf(v, DUST)][1]; td.title = `${c.name}, ${pad((c.row.clock + c.skip + i * 2) % 24)}:00: ${v} µg/m³`; td.append(el('span', 'sr', String(v))); if (best.has(i)) td.className = 'is-best'; tr.append(td); }
    return tr;
  }));
  // What if everybody aired at eight in the morning?
  const pairs = cities.flatMap((c) => c.row.best.flatMap((b, d) => { if (b === null) return []; const eight = dateStart(c.row.clock, d) + (d ? 8 : 8 - c.row.clock); return eight >= 0 && eight < c.row.dust.length ? [[c.row.dust[eight], c.row.dust[b]]] : []; }));
  const worse = pairs.filter(([a, b]) => a > b).length; const sum = (k) => pairs.reduce((t, p) => t + p[k], 0) / pairs.length; const more = Math.round((sum(0) / sum(1) - 1) * 100);
  $('.wall5__find').textContent = more > 0 ? `If all ${cities.length} cities aired at eight in the morning, the air they let in would hold ${more}% more fine dust than at the hour Ajar picks for each of them. Eight o'clock is the dustier choice on ${worse} of ${pairs.length} days.` : `Every row is a city, every step to the right is two hours. The best hour is somewhere else in almost every row.`;
}

/* ---------- Everything together ---------- */

function wire() {
  $('.scene').addEventListener('click', (event) => {
    const line = event.target.closest('[data-line]'); if (line?.dataset.city) choose(line.dataset.city, true);
    const turn = event.target.closest('[data-page]'); if (turn) { page += Number(turn.dataset.page); drawBoard(); turnBoard(); }
    if (event.target.closest('[data-hold]')) { held = !held; turnBoard(); }
  });
  $('.scene').addEventListener('change', (event) => { if (event.target.name === 'region') { region = event.target.value; page = 0; drawBoard(); turnBoard(); } });
  const map = $('#map');
  map.addEventListener('change', (event) => { const { name, value } = event.target; if (name === 'view') { view = value; drawMap(); } if (name === 'layer') { layer = value; drawMap(); } if (name === 'town') choose(value); });
  $('#ahead').addEventListener('input', (event) => { play(false); ahead = Number(event.target.value); drawHour(); });
  $('[data-play]').addEventListener('click', () => play(!playing));
  map.addEventListener('click', (event) => { const dot = event.target.closest('[data-dot]'); if (dot) choose(dot.dataset.dot); });
  const tip = $('.atlas__tip');
  map.addEventListener('pointermove', (event) => {
    const dot = event.target.closest('[data-dot]'); tip.hidden = !dot; if (!dot) return;
    const c = cityOf(dot.dataset.dot); const p = at(c); const box = $('.atlas__frame').getBoundingClientRect(); const d = dot.getBoundingClientRect();
    tip.textContent = `${c.name}, ${pad(p.clock)}:00: ${p.dust} µg/m³, ${deg(p.temp)}`; tip.style.left = `${Math.min(box.width - 130, Math.max(130, d.left + d.width / 2 - box.left))}px`; tip.style.top = `${d.top - box.top}px`;
  });
  map.addEventListener('pointerleave', () => { tip.hidden = true; });
  $('[data-ask]').addEventListener('click', askSensors);
  $('[data-all]').addEventListener('click', (event) => { const on = $('.wall5__table').classList.toggle('is-all'); event.target.setAttribute('aria-expanded', String(on)); event.target.textContent = on ? 'Show fewer' : 'Show all cities'; ScrollTrigger.refresh(); });
}

/** Leaves on the tree outside the tropics only from April to October, or the other half of the year south of the equator. */
function dressSquare() {
  const month = (state.live ? new Date() : new Date(pastDate())).getMonth(); const winter = state.place.lat > 0 ? month < 3 || month > 9 : month > 3 && month < 10;
  $('.plaza__tree').classList.toggle('is-winter', winter && Math.abs(state.place.lat) > 24);
  const best = state.plan && bestAiring(state.plan); const poster = $('.pillar p');
  poster.replaceChildren(el('b', '', state.place.name), el('span', '', best ? 'best hour to air' : 'keep the window'), el('strong', '', best ? `${pad(best.clock)}:00` : 'shut'));
}

function tick() { const zone = state.zone ?? 'UTC'; const [h, m] = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(Date.now()).split(':').map(Number); $('.station__h').setAttribute('transform', `rotate(${h * 30 + m / 2} 60 60)`); $('.station__m').setAttribute('transform', `rotate(${m * 6} 60 60)`); }

async function fill() {
  $$('.line5').forEach((line, i) => { line.disabled = true; flip($$('.flap5--city i', line), i === 3 ? 'One moment' : '', i); });
  try {
    const show = (rows) => {
      const now = Date.now() / 1000; const again = cities.length > 0;
      cities = CITIES.map((c, i) => ({ ...c, row: rows[i], skip: Math.max(0, Math.floor((now - rows[i].t) / 3600)) })); hoursAhead = Math.min(48, ...cities.map((c) => c.row.plan.length - 1 - c.skip));
      drawBoard(); if (!again) turnBoard(); drawMap(); drawWall();
    };
    const count = (n) => { if (!cities.length && n % 3 === 0 && n < CITIES.length) flip($$('.line5')[4].querySelectorAll('.flap5--city i'), `${n} of ${CITIES.length}`, 0); };
    show(await cityRows(CITIES, { later: show, tick: count }));
  } catch { $$('.line5').forEach((line, i) => flip($$('.flap5--city i', line), ['No forecast', 'right now.', 'Try again', 'later.'][i] ?? '', i)); $('.wall5__find').textContent = 'The weather service does not answer right now.'; }
}

openPlace(() => {
  const scene = $('.scene'); const title = $('h1', scene); scene.insertAdjacentHTML('beforeend', SCENE); $('[data-title]').append(title);
  scene.insertAdjacentHTML('afterend', `<section class="floor atlas5" id="map" aria-labelledby="map-h">${slab('stone')}${MAP}</section><section class="floor near5" id="sensors" aria-labelledby="near-h">${slab('beams')}${NEAR}</section><section class="floor walls5" id="all" aria-labelledby="all-h">${slab('stone')}${WALL}</section>`);
  wire(); fill(); tick(); setInterval(tick, 20_000); setInterval(() => { if (!document.hidden && scrollY < innerHeight && cities.length) drawBoard(); }, 60_000);
  let first = true;
  subscribe((_, change) => {
    if (change !== 'day') return;
    paintScene($('.scene'), state.series[state.start]); tick(); dressSquare(); $('[data-ask]').textContent = `Ask the sensors near ${state.place.name}`; $('.radar__dots').replaceChildren(); $('.near__say').replaceChildren(el('p', 'near__idle', 'Press the button and the sensors appear on the map.'));
    const near = CITIES.map((c) => [c.id, Math.hypot(c.lat - state.place.lat, c.lon - state.place.lon)]).reduce((a, b) => (b[1] < a[1] ? b : a)); if (near[1] < 3 && (first || near[0] !== chosen)) { chosen = near[0]; if (first && EUROPE.has(chosen)) { view = 'europe'; $('[name=view][value=europe]').checked = true; if (cities.length) drawMap(); } first = false; if (cities.length) choose(chosen); }
  });
});
