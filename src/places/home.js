// My home: a house cut open, five rooms with a plan each, four days ahead.
import '../styles/home.css';
import { openPlace } from '../shell/place.js';
import { searchPlaces, specOf, state, subscribe } from '../store.js';
import { loadForecast, hourIndex } from '../data/openmeteo.js';
import { cleanSettings, encodeLink } from '../settings.js';
import { changeRoom, home, loadHome, ROOMS, saveHome, settingsOf, WHERE } from '../home.js';
import { isBusy, planRooms } from '../planner-desk.js';
import { nextMoves } from '../engine/week.js';
import { makeSteps } from '../engine/explain.js';
import { makeAlerts } from '../engine/alerts.js';
import { PROFILES } from '../engine/health.js';
import { EVENTS } from '../engine/events.js';
import { airChangeFrom, describeLeak } from '../engine/calibrate.js';
import { pic, piece, quilt, QUILTS, tile } from '../ui/art.js';
import { pad, STATE_NAMES } from '../ui/facade.js';
import { clamp } from '../ui/color.js';
import { $, $$, DO, eager, el, headline, HOURS, note, NOW, paintScene, printSheet, select, showRoad, SKY, strip } from '../shell/tools.js';
import { slab } from '../ui/seams.js';

/* ---------- The house, drawn once ---------- */

const win = (x, y, w, id) => { // the hole, two leaves on hinges, the frame
  const h = w * 1.376; const [hx, hy, hw, hh] = [x + w * 0.15, y + h * 0.14, w * 0.7, h * 0.72];
  return `<g class="hw" data-win="${id}"><rect class="hw__sky" x="${hx}" y="${hy}" width="${hw}" height="${hh}"/><g class="hw__leaf hw__leaf--l">${piece('w-leaf', hx, hy, hw / 2, hh, '', 'none')}</g><g class="hw__leaf hw__leaf--r">${piece('w-leaf', hx + hw / 2, hy, hw / 2, hh, '', 'none')}</g>${piece('w-frame', x, y, w, h, '', 'none')}</g>`;
};
const flame = (x, y) => `<g class="flame"><path d="M${x - 5} ${y}h10v34h-10z" fill="#f6ecd2" stroke="#b99f6a"/><path class="flame__fire" d="M${x} ${y - 20}c7 9 8 19 0 19s-7-10 0-19z" fill="#ffb53a"/><circle class="flame__glow" cx="${x}" cy="${y - 8}" r="46" fill="url(#h-lamp)"/></g>`;
const smoke = (x, y, name, n = 4) => Array.from({ length: n }, (_, i) => piece(name, x + (i % 2) * 14 - 24, y - 24, 54, 48, `rise rise--${i}`)).join('');
const box = (id, x, y, w, h, paper, extra = '') => `<g class="cell" data-cell="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${paper}"/><rect x="${x}" y="${y + h - 62}" width="${w}" height="36" fill="#f0e5cb"/><path d="M${x} ${y + h - 62}h${w}" stroke="#b69a65" stroke-width="3"/><rect x="${x}" y="${y + h - 26}" width="${w}" height="26" fill="url(#h-oak)"/><path d="M${x} ${y + h - 26}h${w}v6H${x}z" fill="#3b2208" opacity=".25"/>${extra}<rect class="cell__dust" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="cell__night" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="cell__off" x="${x}" y="${y}" width="${w}" height="${h}"/></g>`;

const BED = [762, 336, 246, 135]; const CHILD = [300, 352, 214, 116];
const HOUSE = eager(`<svg class="doll" viewBox="0 0 1200 800" aria-hidden="true"><defs>
  ${tile('h-red', 'wall-room', 190)}${tile('h-cream', 'wall-child', 170)}${tile('h-oak', 't-oak', 300, 108)}${tile('h-brick', 'tex-brick', 170)}${tile('h-plaster', 't-plaster', 300)}
  <pattern id="h-tiles" width="30" height="21" patternUnits="userSpaceOnUse"><rect width="30" height="21" fill="#a8462c"/><path d="M0 20.500h30M7 0v20M22 0v20" stroke="#7c2f1c" stroke-width="2.500"/><path d="M0 1.500h30" stroke="#c96b4c" stroke-width="2"/></pattern>
  <pattern id="h-white" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="#e9efe6"/><path d="M0 33.500h34M33.500 0v34" stroke="#b9c9bf" stroke-width="1.500"/></pattern>
  <radialGradient id="h-lamp"><stop offset="0" stop-color="#ffdf94" stop-opacity=".85"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient>
  <clipPath id="h-bedroom"><rect x="610" y="260" width="466" height="226"/></clipPath><clipPath id="h-attic"><path d="M270 232L600 46L930 232z"/></clipPath></defs>
  <rect x="880" y="40" width="58" height="140" fill="url(#h-brick)"/><rect x="872" y="32" width="74" height="16" fill="#c9b893"/>
  <path d="M40 246L600 2L1160 246z" fill="url(#h-tiles)" stroke="#5d2a1c" stroke-width="5"/>
  <g clip-path="url(#h-attic)">${box('study', 270, 40, 660, 192, 'url(#h-cream)', `${piece('shelf', 640, 104, 96, 52)}<path d="M470 150h120v8H470z" fill="#8a5a2c"/><path d="M480 158h8v50h-8zM572 158h8v50h-8z" fill="#6e441d"/>${piece('in-books', 500, 116, 60, 36)}${piece('in-tulips', 660, 158, 46, 54)}${piece('cat-sit', 612, 168, 28, 42)}`)}</g>
  <path d="M270 232L600 46L930 232" fill="none" stroke="#6e3a22" stroke-width="12" stroke-linejoin="round"/>
  <rect x="96" y="238" width="1008" height="522" fill="url(#h-brick)"/><rect x="96" y="238" width="1008" height="522" fill="#d8924f" opacity=".3"/>
  <rect x="70" y="232" width="1060" height="16" fill="#d9c79f" stroke="#8c7548" stroke-width="2"/>
  ${box('child', 124, 260, 466, 226, 'url(#h-cream)', `${piece('shelf', 384, 272, 110, 58)}${piece('poster', 266, 272, 52, 80)}${piece('rug', 260, 452, 220, 40, '', 'none')}${piece('bed-child', ...CHILD, 'cell__asleep')}<g class="cell__asleep">${quilt('quilt-child', CHILD, QUILTS.child)}</g>${piece('mila', 420, 342, 78, 124, 'cell__awake')}`)}
  ${box('bedroom', 610, 260, 466, 226, 'url(#h-red)', `<rect x="610" y="260" width="466" height="164" fill="#f7dcc0" opacity=".22"/>${piece('radiator', 648, 414, 96, 50)}${piece('bed-empty', ...BED, 'cell__awake', 'xMidYMax meet')}<g class="cell__asleep">${piece('bed-asleep', ...BED, '', 'xMidYMax meet')}${quilt('quilt-asleep', BED, QUILTS.asleep)}</g>${piece('nightstand', 1012, 376, 50, 90)}<g clip-path="url(#h-bedroom)"><circle cx="1037" cy="392" r="110" fill="url(#h-lamp)" class="cell__lamp"/></g><g class="ev ev--shower">${smoke(1060, 330, 'smoke-2')}</g>`)}
  ${box('kitchen', 124, 510, 466, 226, 'url(#h-white)', `<path d="M300 590h190v10H300z" fill="#d9b06a"/><path d="M300 600h190v110H300z" fill="#2f6b57"/><path d="M362 604v104M426 604v104" stroke="#1f4a3c" stroke-width="3"/><g fill="#c9a24a"><circle cx="352" cy="650" r="4"/><circle cx="372" cy="650" r="4"/><circle cx="436" cy="650" r="4"/></g><path d="M494 588h82v122h-82z" fill="#f6f1e2" stroke="#7a7460" stroke-width="3"/><rect x="504" y="628" width="62" height="56" rx="6" fill="#24304c"/><g fill="#a8462c"><circle cx="510" cy="608" r="5"/><circle cx="527" cy="608" r="5"/><circle cx="544" cy="608" r="5"/><circle cx="561" cy="608" r="5"/></g><path d="M506 574h50v14h-50z" fill="#3a4560"/><path d="M556 578h28v5h-28z" fill="#3a4560"/>${piece('in-plant', 318, 540, 38, 52)}${piece('grille', 500, 522, 60, 42)}${piece('petrov', 424, 566, 100, 142, 'cell__awake')}<g class="ev ev--frying">${smoke(530, 560, 'smoke-1', 5)}</g>`)}
  ${box('living', 610, 510, 466, 226, 'url(#h-plaster)', `${piece('pendant', 836, 508, 48, 92)}<circle cx="860" cy="590" r="150" fill="url(#h-lamp)" class="cell__lamp"/>${piece('rug', 740, 696, 270, 44, '', 'none')}<path d="M790 654h170v10H790z" fill="#8a5a2c"/><path d="M804 664h10v52h-10zM936 664h10v52h-10z" fill="#6e441d"/>${piece('in-books', 944, 532, 92, 60)}${piece('plant', 1010, 616, 60, 96)}<g class="cell__awake">${piece('elena', 966, 590, 84, 126)}</g><g class="ev ev--candles">${[826, 850, 900, 924].map((x) => flame(x, 620)).join('')}</g><g class="ev ev--laundry"><path d="M616 540Q730 566 846 532" stroke="#fbf3df" stroke-width="3" fill="none"/>${[[1, 640], [2, 684], [6, 730], [8, 776]].map(([n, x], i) => piece(`wash-${n}`, x, 550 + (i % 2) * 2, 40, 62, 'wet', 'xMidYMin meet')).join('')}</g><g class="ev ev--guests">${piece('ada', 740, 588, 86, 128)}${piece('in-man', 886, 596, 78, 100)}${piece('mila-2', 704, 618, 60, 98)}${piece('in-granny', 822, 606, 66, 90)}</g>`)}
  ${win(170, 286, 82, 'child')}${win(664, 284, 82, 'bedroom')}${win(176, 536, 82, 'kitchen')}${win(640, 580, 88, 'living')}${win(376, 118, 62, 'study')}
  <path d="M590 248h20v512h-20zM96 486h1008v24H96z" fill="#6e3a22"/><path d="M96 486h1008v5H96z" fill="#a8693f"/><path d="M96 736h1008v24H96z" fill="#5a4a3e"/>
  <path d="M70 758h1060v42H70z" fill="#8d8475"/><path d="M70 758h1060v6H70z" fill="#b9b09f"/></svg>`);

const SPOT = { study: [50, 12], child: [30, 32.4], bedroom: [70.200, 32.4], kitchen: [30, 63.7], living: [70.200, 63.7] };

/* ---------- The page ---------- */

const view = { day: 0, hour: 0, room: 'bedroom', plans: {}, before: null };
const on = () => ROOMS.filter((r) => home.rooms[r.id].on);

const SCENE = `${SKY}
  <div class="wrap my">
    <div class="my__left"><div class="next" aria-live="polite"><p class="next__label">Next at home</p><p class="next__time">…</p><p class="next__what"></p><p class="next__in"></p><ol class="next__more"></ol></div>
      <div class="ifs" role="group" aria-label="What are you up to today?"><h2>What are you up to today?</h2><div class="ifs__row">${Object.keys(WHERE).map((id) => `<button type="button" data-event="${id}" aria-pressed="false">${{ frying: pic('smoke-1'), candles: '<svg viewBox="0 0 40 50" aria-hidden="true"><path d="M14 22h12v26H14z" fill="#f6ecd2" stroke="#b99f6a" stroke-width="2"/><path d="M20 3c8 9 7 17 0 17s-8-8 0-17z" fill="#ffb53a" stroke="#b5611d" stroke-width="1.500"/></svg>', laundry: pic('wash-1'), shower: pic('smoke-2'), guests: pic('in-man') }[id]}<span>${EVENTS[id].name}</span></button>`).join('')}</div><p class="ifs__says" role="status">Tap one and the plan for that room is made again around it.</p></div></div>
    <div class="house5">${HOUSE}<div class="house5__tags"></div></div>
    <div class="clock5"><label class="sr" for="hour5">Hour</label><output class="clock5__now" for="hour5"></output><input id="hour5" type="range" min="0" max="23" value="0" /><div class="clock5__days" aria-hidden="true"></div></div>
  </div><i class="scene__road" aria-hidden="true"></i>`;

const ROOM_FORM = `${select('profile', 'Protect first', Object.entries(PROFILES).map(([id, p]) => [id, p.label]))}${select('window', 'Window', [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']])}${select('facing', 'It looks', [['north', 'North'], ['east', 'East'], ['south', 'South'], ['west', 'West']])}${select('level', 'Floor', [['ground', 'Ground'], ['middle', 'Middle'], ['top', 'Under the roof']])}${select('people', 'People in it', [1, 2, 3, 4, 5].map((n) => [n, n]))}<span class="field--bed">${select('bed', 'To bed', HOURS)}${select('wake', 'Up again', HOURS)}</span>`;

const PAGE = `
<section class="floor days" id="days">${slab('beams')}<div class="wrap">
  <header class="head5"><h2>Four days, every room</h2><p>Tear off a day. Each strip below is one window: tall means wide open, a thin line means shut.</p></header>
  <div class="pads" role="tablist" aria-label="Days"></div>
  <div class="plan5" role="tabpanel" aria-live="polite"><div class="rows5"></div>
    <article class="why5"><header><h3></h3><button type="button" class="chip" data-change aria-expanded="false">Change this room</button></header><form class="why5__form" hidden>${ROOM_FORM}<label class="check"><input type="checkbox" name="on" /> <span>This room is in my home</span></label></form><ol class="why5__steps"></ol><div class="why5__alerts"></div></article></div>
</div></section>
<section class="floor second" id="second">${slab('beams')}<div class="wrap second__grid">
  <header class="head5"><h2>Somebody you look after</h2><p>Your mother in another town, a friend who had a baby. Give Ajar their city, and see what to tell them on the phone.</p>
    <form class="second__form"><label class="field"><span>Who is it?</span><input name="who" maxlength="30" value="Grandma" autocomplete="off" /></label>${select('profile', 'In that room lives', Object.entries(PROFILES).map(([id, p]) => [id, p.label]))}${select('level', 'Floor', [['ground', 'Ground'], ['middle', 'Middle'], ['top', 'Under the roof']])}
      <div class="field second__city"><label for="second-city">Their city</label><input id="second-city" type="search" placeholder="A town or a city" autocomplete="off" /><ul></ul></div></form></header>
  <div class="phone5"><div class="phone5__paper"></div><div class="phone5__who">${pic('elena-2')}</div></div>
</div></section>
<section class="floor yours" id="yours">${slab('beams')}<div class="wrap yours__grid">
  <article class="meter"><h2>How leaky is your room?</h2><p>We guess. A CO₂ meter knows. After a night with the window shut, leave the room, close the door and read the meter twice.</p>
    <div class="meter__box"><div class="meter__screen"><b>1240</b><span>ppm CO₂</span><i></i></div>
    <form><label class="field"><span>First reading, ppm</span><input name="a" type="number" inputmode="numeric" min="400" max="9999" placeholder="1800" /></label><label class="field"><span>Second reading, ppm</span><input name="b" type="number" inputmode="numeric" min="400" max="9999" placeholder="1200" /></label><label class="field"><span>Minutes between them</span><input name="m" type="number" inputmode="numeric" min="1" max="600" placeholder="60" /></label>${select('room', 'Which room?', ROOMS.map((r) => [r.id, r.name]))}<button class="btn">Work it out</button></form></div><p class="meter__says" role="status"></p></article>
  <article class="diary"><h2>Sleep and cough diary</h2><p>Two taps in the morning. After two weeks you have something to show the doctor. It stays in this browser.</p>
    <div class="diary__today"></div><div class="diary__grid" tabindex="0" role="region" aria-label="The last fourteen days"></div><div class="diary__do"><button type="button" class="btn" data-diary="print">Print for the doctor</button><button type="button" class="btn btn--line" data-diary="clear">Erase the diary</button></div><p class="diary__says" role="status"></p></article>
</div></section>`;

/* ---------- Time ---------- */

const first = () => Object.values(view.plans)[0];
const count = () => first()?.length ?? 1;
const hourOf = (day, hour) => first()?.[day]?.day.hours[hour];
const dateOf = (t, options) => new Intl.DateTimeFormat('en-GB', { timeZone: state.zone, ...options }).format(t * 1000);
const dayName = (day) => {
  const t = hourOf(day, 0).t;
  if (state.live && day === 0) return 'From now';
  return dateOf(t, { weekday: 'long' });
};
/** On a day from the archive the clock stands where the plan starts. */
const nowIs = () => (state.live ? Date.now() / 1000 : state.series[state.start].t);
const when = (t) => {
  const at = dateOf(t, { hour: '2-digit', minute: '2-digit' });
  return dateOf(t, { day: 'numeric' }) === dateOf(nowIs(), { day: 'numeric' }) ? at : `${dateOf(t, { weekday: 'short' })} ${at}`;
};

/* ---------- Drawing ---------- */

function drawNext() {
  const moves = nextMoves(on().filter((r) => view.plans[r.id]).map((r) => ({ room: r, plans: view.plans[r.id] })), nowIs());
  const [now, ...later] = moves; const box = $('.next');
  if (!now) { $('.next__time').textContent = 'Nothing to do'; $('.next__what').textContent = 'Every window stays as it is.'; $('.next__in').textContent = ''; $('.next__more').replaceChildren(); return; }
  const minutes = Math.round((now.t - nowIs()) / 60);
  $('.next__time', box).textContent = minutes <= 0 ? 'Now' : when(now.t);
  $('.next__what', box).replaceChildren(el('b', '', now.room.name), el('span', '', DO[now.position]));
  $('.next__in', box).textContent = !state.live ? `on ${dateOf(state.series[state.start].t, { day: 'numeric', month: 'long', year: 'numeric' })}, a day from the archive` : minutes <= 0 ? 'this is the hour for it' : minutes < 60 ? `in ${minutes} minutes` : `in ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  $('.next__more', box).replaceChildren(...later.filter((m) => m.t > now.t || m.room !== now.room).slice(0, 3).map((m) => { const li = el('li'); li.dataset.state = m.position; li.append(el('b', '', m.t <= nowIs() ? 'Now' : when(m.t)), el('span', '', `${m.room.name}: ${DO[m.position].toLowerCase()}`)); return li; }));
}

function drawHouse() {
  const w = hourOf(view.day, view.hour);
  if (!w) return;
  paintScene($('.scene'), w);
  for (const { id } of ROOMS) {
    const cell = $(`[data-cell="${id}"]`); const plan = home.rooms[id].on ? view.plans[id]?.[view.day] : null;
    cell.classList.toggle('is-off', !home.rooms[id].on);
    const tag = $(`[data-tag="${id}"]`);
    tag.classList.toggle('is-off', !home.rooms[id].on);
    tag.setAttribute('aria-pressed', String(id === view.room));
    if (!plan) { $('small', tag).textContent = home.rooms[id].on ? '…' : 'not in use'; continue; }
    const position = plan.positions[view.hour]; const r = plan.run.hours[view.hour]; const who = plan.day.who[view.hour];
    $(`[data-win="${id}"]`).dataset.state = position;
    cell.style.setProperty('--dust', (clamp(r.pm25 / 110) * 0.6).toFixed(3));
    cell.classList.toggle('is-asleep', who.asleep); cell.classList.toggle('is-home', who.home && !who.asleep);
    cell.classList.toggle('is-lit', who.home && !who.asleep && w.sun.altitude < 0);
    tag.dataset.state = position;
    $('small', tag).textContent = `${NOW[position]}, dust ${Math.round(r.pm25)}`;
  }
  for (const id of Object.keys(WHERE)) $(`.ev--${id}`).classList.toggle('is-on', home.events.includes(id) && home.rooms[WHERE[id]].on && (w.clock - EVENTS[id].clock + 24) % 24 < EVENTS[id].hours);
  $('.clock5__now').textContent = `${dayName(view.day)}, ${pad(w.clock)}:00`;
  const input = $('#hour5'); input.max = count() * 24 - 1; input.value = view.day * 24 + view.hour;
  input.style.setProperty('--fill', `${(100 * input.value) / input.max}%`);
  input.setAttribute('aria-valuetext', $('.clock5__now').textContent);
}

function drawPads() {
  const box = $('.pads');
  const list = first() ?? [];
  if (list.length) $('.days h2').textContent = `${['One day', 'Two days', 'Three days', 'Four days'][list.length - 1]}, every room`;
  box.style.setProperty('--n', list.length || 4);
  box.replaceChildren(...list.map((plan, i) => {
    const hours24 = plan.day.hours.slice(0, 24); const h = headline(hours24);
    const b = el('button', 'pad'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === view.day)); b.tabIndex = i === view.day ? 0 : -1;
    b.innerHTML = `<span class="pad__top"></span><span class="pad__date"></span>${pic(h.icon)}<span class="pad__say"></span><span class="pad__small"></span>`;
    $('.pad__top', b).textContent = i === 0 && state.live ? 'From now' : dateOf(hours24[0].t, { weekday: 'long' });
    $('.pad__date', b).textContent = dateOf(hours24[0].t, { day: 'numeric' });
    $('.pad__say', b).textContent = h.text;
    const temps = hours24.map((x) => x.temp);
    $('.pad__small', b).textContent = `${Math.round(Math.min(...temps))}° to ${Math.round(Math.max(...temps))}°, dust up to ${Math.round(Math.max(...hours24.map((x) => x.pm25)))}`;
    b.addEventListener('click', () => { view.day = i; drawAll(); $$('.pad')[i].focus(); });
    return b;
  }));
  $('.clock5__days').replaceChildren(...list.map((plan, i) => el('span', '', i === 0 && state.live ? 'From now' : dateOf(plan.day.hours[0].t, { weekday: 'short', day: 'numeric' }))));
}

function drawRows() {
  $('.rows5').replaceChildren(...on().map((r) => {
    const plan = view.plans[r.id]?.[view.day];
    const row = el('button', 'row5'); row.type = 'button'; row.setAttribute('aria-pressed', String(r.id === view.room)); row.dataset.room = r.id;
    row.append(el('b', '', r.name));
    row.append(plan ? strip(plan) : el('span', 'row5__strip'));
    const moves = plan ? nextMoves([{ room: r, plans: [plan] }], 0) : [];
    row.append(el('small', '', !plan ? 'Working it out…' : moves.length ? moves.slice(0, 3).map((m) => `${pad(m.clock)}:00 ${NOW[m.position]}`).join(', ') + (moves.length > 3 ? ` and ${moves.length - 3} more` : '') : 'Stays as it is all day'));
    return row;
  }));
}

function drawWhy() {
  const r = ROOMS.find((x) => x.id === view.room); const box = $('.why5'); const plan = view.plans[r.id]?.[view.day];
  $('h3', box).textContent = r.name;
  const form = $('form', box); const s = settingsOf(r.id);
  for (const item of form.elements) if (item.name && item.name !== 'on') item.value = s[item.name];
  form.elements.on.checked = home.rooms[r.id].on; form.elements.on.closest('label').hidden = r.id === 'bedroom';
  $('.field--bed', form).hidden = !r.sleeps;
  if (!home.rooms[r.id].on) { $('.why5__steps').replaceChildren(el('li', 'why5__none', 'This room is switched off. Tick the box above to plan it.')); $('.why5__alerts').replaceChildren(); return; }
  if (!plan) return;
  $('.why5__steps').replaceChildren(...makeSteps(plan).map((x) => {
    const li = el('li'); li.dataset.state = x.position;
    const text = el('span'); text.append(el('strong', '', STATE_NAMES[x.position]), x.key === 'stale' && !r.sleeps && x.position === 'closed' ? '' : ` ${x.text}`);
    li.append(el('b', '', x.hours === 24 ? 'All day' : x.position === 'burst' ? x.start : `${x.start} to ${x.end}`), text);
    return li;
  }));
  $('.why5__alerts').replaceChildren(...makeAlerts(plan, { fire: s.fire }).slice(0, 3).map(note));
}

function drawAll() { drawNext(); drawPads(); drawRows(); drawHouse(); drawWhy(); }

/* ---------- Working it out ---------- */

const jobFor = (r, days = 4) => ({ key: r.id, ...specOf(settingsOf(r.id)), days });
/** Without a list every room is planned again. */
async function plan(ids = on().map((r) => r.id), after) {
  if (!state.series) return;
  const rooms = ROOMS.filter((r) => ids.includes(r.id) && home.rooms[r.id].on).sort((a, b) => (a.id === view.room ? -1 : b.id === view.room ? 1 : 0));
  document.body.classList.add('is-planning');
  const mine = state.series; // plans for a place that was left behind are no use
  const fresh = await planRooms('home', { series: state.series, start: state.start }, rooms.map((r) => jobFor(r)), (key, plans) => { if (mine !== state.series) return; view.plans[key] = plans; if (view.day >= plans.length) view.day = 0; drawAll(); });
  if (!isBusy()) document.body.classList.remove('is-planning');
  if (!fresh) return;
  after?.();
}

/** What a change did to a room, in one sentence. */
function difference(id, old, event, added) {
  const say = $('.ifs__says'); const plans = view.plans[id];
  const room = ROOMS.find((r) => r.id === id).name;
  if (!plans) { say.textContent = ''; return; }
  old ??= plans;
  const moves = (list) => nextMoves([{ room: null, plans: [list[0]] }], 0).map((m) => `${NOW[m.position]} at ${pad(m.clock)}:00`);
  const [a, b] = [moves(old), moves(plans)];
  const fresh = b.filter((x) => !a.includes(x)); const gone = a.filter((x) => !b.includes(x));
  if (!added) { say.textContent = `${room}: back to the plan without it.`; return; }
  const damp = plans[0].summary.dampHours - old[0].summary.dampHours; const dust = Math.round(Math.max(...plans[0].run.hours.slice(0, 24).map((h) => h.pm25)));
  const effect = EVENTS[event].dust ? `Dust in there peaks near ${dust} µg/m³.` : damp > 1 ? `The cold corner stays damp for ${damp} hours more.` : '';
  say.textContent = `${room}: ${fresh.length ? `now ${fresh.slice(0, 2).join(' and ')}${gone.length ? `, instead of ${gone.slice(0, 2).join(' and ')}` : ''}.` : 'the plan already covers it.'} ${effect}`;
}

/* ---------- The second address ---------- */

let secondData = null;
async function drawSecond() {
  const paper = $('.phone5__paper'); const s = home.second;
  if (!s) { paper.replaceChildren(el('h3', '', 'Pick their city'), el('p', '', 'Then this note says what to tell them today, and why.')); return; }
  try {
    if (secondData?.place !== s.place) { paper.replaceChildren(el('h3', '', s.who), el('p', '', `Looking outside in ${s.place.name}…`)); const { series, zone } = await loadForecast(s.place, { days: 3 }); secondData = { place: s.place, series, zone, start: hourIndex(series, Date.now() / 1000) }; }
  } catch { paper.replaceChildren(el('h3', '', s.who), el('p', '', 'No answer from the weather service right now. Try again a little later.')); return; }
  const mine = secondData;
  await planRooms('second', mine, [{ key: 'second', ...specOf(s.settings), days: 1 }], (_, [plan]) => {
    const alerts = makeAlerts(plan, {}); const moves = nextMoves([{ room: null, plans: [plan] }], Date.now() / 1000);
    const at = (t) => (t <= Date.now() / 1000 ? 'Now' : new Intl.DateTimeFormat('en-GB', { timeZone: mine.zone, hour: '2-digit', minute: '2-digit' }).format(t * 1000));
    const w = plan.day.hours.slice(0, 24); const say = headline(w);
    const list = el('ol'); list.append(...(moves.length ? moves.slice(0, 4).map((m) => { const li = el('li'); li.dataset.state = m.position; li.append(el('b', '', at(m.t)), el('span', '', DO[m.position])); return li; }) : [el('li', '', 'Keep the window as it is today.')]));
    const link = `${new URL('../', location.href).href}#${encodeLink({ settings: s.settings, live: true, place: s.place })}`;
    const copy = el('button', 'btn', 'Copy their plan as a link'); copy.type = 'button';
    const said = el('p', 'phone5__note'); said.setAttribute('role', 'status');
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); said.textContent = 'Copied. Paste it into a message.'; } catch { said.textContent = link; } });
    paper.replaceChildren(el('h3', '', `Call ${s.who}`), el('p', 'phone5__where', `${s.place.name}: ${say.text.toLowerCase()}`), list, ...alerts.slice(0, 1).map(note), copy, said);
  });
}

/* ---------- The diary ---------- */

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const back = (n) => new Date(Date.parse(today()) - n * 86400000).toISOString().slice(0, 10);
const SLEEP = ['Good', 'So-so', 'Bad']; const COUGH = ['None', 'Some', 'A lot'];

function drawDiary() {
  const day = today(); const entry = home.diary[day] ?? {};
  const group = (key, title, names) => { const f = el('fieldset', 'field'); f.append(el('legend', '', title)); const seg = el('div', 'seg'); names.forEach((n, i) => { const l = el('label'); const r = Object.assign(document.createElement('input'), { type: 'radio', name: `d-${key}`, checked: entry[key] === i }); r.addEventListener('change', () => { write({ [key]: i }); }); l.append(r, el('span', '', n)); seg.append(l); }); f.append(seg); return f; };
  $('.diary__today').replaceChildren(group('sleep', 'Last night’s sleep', SLEEP), group('cough', 'Cough at night', COUGH));
  drawGrid();
}
function write(patch) {
  const day = today();
  // Remember how dusty the day was next to it, so that the two can be read side by side.
  const dust = state.live && view.plans.bedroom ? Math.round(view.plans.bedroom[0].day.hours.slice(0, 24).reduce((a, h) => a + h.pm25, 0) / 24) : null;
  home.diary[day] = { sleep: null, cough: null, note: '', ...home.diary[day], dust, ...patch };
  saveHome(); drawGrid();
}
function drawGrid() {
  const days = Array.from({ length: 14 }, (_, i) => back(13 - i)); const some = days.some((d) => home.diary[d]);
  const short = (d, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(new Date(d));
  const cell = (d, key) => { const v = home.diary[d]?.[key]; const td = el('td'); const i = el('i', `dot dot--${v ?? 'none'}`); td.append(i, el('span', 'sr', v === null || v === undefined ? 'no entry' : (key === 'sleep' ? SLEEP : COUGH)[v])); return td; };
  const row = (name, make) => { const tr = el('tr'); const th = el('th', '', name); th.scope = 'row'; tr.append(th, ...days.map(make)); return tr; };
  const table = el('table'); const head = el('tr'); head.append(el('td'), ...days.map((d) => { const th = el('th'); th.scope = 'col'; th.append(el('small', '', short(d, { weekday: 'narrow' })), short(d, { day: 'numeric' })); return th; }));
  table.append(head, row('Sleep', (d) => cell(d, 'sleep')), row('Cough', (d) => cell(d, 'cough')), row('Dust outside', (d) => el('td', '', home.diary[d]?.dust ?? '')));
  $('.diary__grid').replaceChildren(table);
  $('.diary__says').textContent = some ? 'Small dot: good. Big dot: bad. Dust is the forecast mean of the day, µg/m³.' : 'Nothing written yet. Start with last night.';
}
function printDiary() {
  const days = Object.keys(home.diary).sort().slice(-60);
  if (!days.length) { $('.diary__says').textContent = 'There is nothing to print yet.'; return; }
  const table = el('table'); const head = el('tr'); head.append(...['Date', 'Sleep', 'Cough at night', 'Dust outside, µg/m³', 'Notes'].map((t) => el('th', '', t)));
  table.append(head, ...days.map((d) => { const e = home.diary[d]; const tr = el('tr'); tr.append(...[d, SLEEP[e.sleep] ?? '', COUGH[e.cough] ?? '', e.dust ?? '', ''].map((t) => el('td', '', String(t)))); return tr; }));
  printSheet([el('h1', '', 'Sleep and cough diary'), el('p', '', `${days[0]} to ${days.at(-1)}. Written at home, ${days.length} ${days.length === 1 ? 'entry' : 'entries'}. Dust is the forecast mean of fine particles (PM2.5) for the city, not a measurement in the room.`), table, el('p', '', 'If breathing gets worse, do not wait for the next appointment.')]);
}

/* ---------- Start ---------- */

openPlace(() => {
  loadHome();
  $('.scene').insertAdjacentHTML('beforeend', SCENE);
  $('.my__left').prepend($('.scene h1'));
  showRoad();
  $('#main').insertAdjacentHTML('beforeend', PAGE);
  $('.house5__tags').innerHTML = ROOMS.map((r) => `<button type="button" class="tag5" data-tag="${r.id}" style="left:${SPOT[r.id][0]}%;top:${SPOT[r.id][1]}%" aria-pressed="false"><b>${r.name}</b><small>…</small></button>`).join('');
  $('.house5__tags').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; view.room = b.dataset.tag; drawRows(); drawHouse(); drawWhy(); });
  $('.rows5').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; view.room = b.dataset.room; drawRows(); drawHouse(); drawWhy(); $(`.row5[data-room="${view.room}"]`).focus(); });
  $('.pads').addEventListener('keydown', (e) => { const to = view.day + ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] ?? NaN); if (!(to >= 0 && to < count())) return; e.preventDefault(); view.day = to; drawAll(); $$('.pad')[to].focus(); });
  $('#hour5').addEventListener('input', (e) => { const at = Number(e.target.value); const day = Math.floor(at / 24); const moved = day !== view.day; view.day = day; view.hour = at % 24; if (moved) { drawPads(); drawRows(); drawWhy(); } drawHouse(); });
  $('.ifs__row').addEventListener('click', (e) => {
    const id = e.target.closest('button')?.dataset.event; if (!id) return;
    const added = !home.events.includes(id); const room = WHERE[id]; const old = view.plans[room];
    home.events = added ? [...home.events, id] : home.events.filter((x) => x !== id);
    if (added) home.rooms[room].on = true;
    saveHome(); marks();
    if (added && first()) { const i = first()[0].day.hours.findIndex((h) => h.clock === EVENTS[id].clock); view.day = 0; view.hour = Math.max(0, i); }
    $('.ifs__says').textContent = 'Working it out…'; drawHouse();
    plan([room], () => difference(room, old, id, added));
  });
  const marks = () => $$('[data-event]').forEach((b) => b.setAttribute('aria-pressed', String(home.events.includes(b.dataset.event)))); marks();

  $('[data-change]').addEventListener('click', (e) => { const f = $('.why5__form'); f.hidden = !f.hidden; e.target.setAttribute('aria-expanded', String(!f.hidden)); e.target.textContent = f.hidden ? 'Change this room' : 'Done'; });
  $('.why5__form').addEventListener('change', ({ target }) => {
    if (target.name === 'on') { home.rooms[view.room].on = target.checked; if (!target.checked) delete view.plans[view.room]; saveHome(); drawAll(); if (target.checked) plan([view.room]); return; }
    changeRoom(view.room, { [target.name]: target.value });
    if (view.room !== 'bedroom') plan([view.room]);
  });
  $('.why5__form').addEventListener('submit', (e) => e.preventDefault());

  // Somebody you look after
  const form = $('.second__form'); const list = $('ul', form); const input = $('#second-city'); let timer = 0; let abort = null;
  if (home.second) { form.elements.who.value = home.second.who; form.elements.profile.value = home.second.settings.profile; form.elements.level.value = home.second.settings.level; input.value = home.second.place.name; } else { form.elements.profile.value = 'older'; form.elements.level.value = 'top'; }
  const keep = (place = home.second?.place) => { if (!place) return; home.second = { who: form.elements.who.value.trim().slice(0, 30) || 'them', place, settings: cleanSettings({ people: 1, away: false, bed: 22, wake: 6, profile: form.elements.profile.value, level: form.elements.level.value }) }; saveHome(); drawSecond(); };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', (e) => { if (e.target !== input) keep(); });
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(async () => {
    const text = input.value.trim(); if (text.length < 2) { list.replaceChildren(); return; }
    abort?.abort(); abort = new AbortController();
    try { const found = await searchPlaces(text, { signal: abort.signal }); list.replaceChildren(...(found.length ? found.slice(0, 5).map((p) => { const li = el('li'); const b = el('button', '', p.name); b.type = 'button'; b.append(el('small', '', p.region)); b.addEventListener('click', () => { input.value = p.name; list.replaceChildren(); keep(p); }); li.append(b); return li; }) : [el('li', '', 'Nothing under that name. Try the nearest bigger town.')])); } catch (error) { if (error.name !== 'AbortError') list.replaceChildren(el('li', '', 'The city search does not answer. Try again a little later.')); }
  }, 260); });
  drawSecond();

  // The CO2 meter
  const meter = $('.meter form'); const says = $('.meter__says');
  meter.addEventListener('input', () => { const v = meter.elements.b.value || meter.elements.a.value; $('.meter__screen b').textContent = v || '1240'; });
  meter.addEventListener('submit', (e) => {
    e.preventDefault(); const { a, b, m, room } = meter.elements; const out = airChangeFrom(a.value, b.value, m.value);
    if (out.error) { says.textContent = out.error; return; }
    const leak = Math.round(out.ach * 100);
    if (!home.rooms[room.value].on) home.rooms[room.value].on = true;
    changeRoom(room.value, { leak }); if (room.value !== 'bedroom') plan([room.value]);
    says.textContent = `The air in there is replaced ${out.ach} times an hour with the window shut: ${describeLeak(out.ach)}. Its plan now uses this number.`;
  });

  // The diary
  drawDiary();
  $('[data-diary="print"]').addEventListener('click', printDiary);
  $('[data-diary="clear"]').addEventListener('click', (e) => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Really erase it all?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Erase the diary'; }, 5000); return; } home.diary = {}; saveHome(); drawDiary(); delete b.dataset.sure; b.textContent = 'Erase the diary'; });

  let last = null;
  subscribe((_, change) => {
    if (change === 'day') { view.plans = {}; view.day = 0; view.hour = 0; plan(); }
    if (change === 'plan' && last !== JSON.stringify(state.settings)) plan();
    last = JSON.stringify(state.settings);
  });
  setInterval(() => { if (!document.hidden && state.live && first()) drawNext(); }, 30000);
});
