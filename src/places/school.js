// The school: a class that gets sleepy, a timetable for the windows, myths about air and three experiments.
import '../styles/school.css';
import { openPlace } from '../shell/place.js';
import { state, subscribe } from '../store.js';
import { CLASS_LINES, clockOf, makeClass, planSchool, PUPILS } from '../engine/school.js';
import { airChanges } from '../engine/airflow.js';
import { startState, stepper } from '../engine/room.js';
import { MYTHS } from '../data/myths.js';
import { pic, piece } from '../ui/art.js';
import { slab } from '../ui/seams.js';
import { $, $$, eager, el, keep, paintScene, printSheet, recall, seg, select } from '../shell/tools.js';

const KEY = 'ajar:school:v1';
const kept = recall(KEY) ?? {};
const inside = (x, low, high, or) => (Number.isFinite(Number(x)) && x !== null && x !== '' ? Math.min(high, Math.max(low, Math.round(Number(x)))) : or);
const mine = {
  pupils: inside(kept.pupils, 5, 40, 26), age: PUPILS[kept.age] ? kept.age : 'young', windows: inside(kept.windows, 1, 6, 3), start: inside(kept.start, 420, 600, 480), lesson: inside(kept.lesson, 30, 60, 45),
  rhythm: ['long', 'even', 'short'].includes(kept.rhythm) ? kept.rhythm : 'long', lessons: inside(kept.lessons, 3, 8, 6), duty: String(kept.duty ?? '').slice(0, 300),
};
const save = () => keep(KEY, mine);
/** Breaks between the lessons: with one long break in the middle, all alike, or short ones. */
const breaksOf = () => Array.from({ length: mine.lessons - 1 }, (_, i) => ({ long: i === Math.floor((mine.lessons - 1) / 2) ? 20 : 10, even: 15, short: i % 2 ? 15 : 5 }[mine.rhythm]));
const view = { days: [], day: 0, result: null, minute: 0, mode: 'plan' };

/* ---------- The classroom ---------- */

const HAIR = ['#2b1d18', '#5b3520', '#8a4f28', '#c98a3c', '#1d1a22', '#7a2f1f', '#d9b26a']; const SKIN = ['#8a5636', '#c98f66', '#e6b591', '#6b4128', '#d9a27c']; const WEAR = ['#c65f2e', '#2f6b57', '#d9a83c', '#24406f', '#7a3650', '#a8462c', '#5f8a6f', '#e6dcc0'];
/** One pupil from behind. Nothing here is a real child: hair, skin and jumper go round in circles of different length. */
function pupil(x, y, s, i) {
  const h = HAIR[(i * 5) % 7]; const k = SKIN[(i * 3) % 5]; const c = WEAR[(i * 5 + 2) % 8]; const line = 'stroke="#2a1a14" stroke-width="3.5"';
  const head = `<ellipse cx="-39" cy="4" rx="7" ry="11" fill="${k}" ${line}/><ellipse cx="39" cy="4" rx="7" ry="11" fill="${k}" ${line}/><path d="M-14 28h28v26h-28z" fill="${k}"/>`;
  const hair = [
    `<path d="M-38 10q-4-54 38-54t38 54q-2 26-14 27q-24 8-48 0q-12-2-14-27z" fill="${h}" ${line}/>`,
    `<path d="M-42 34q-10-80 42-80t42 80q-6 12-14 10q-28 8-56 0q-8 2-14-10z" fill="${h}" ${line}/>`,
    `<path d="M-38 12q-4-56 38-56t38 56q-4 22-16 23h-44q-12-1-16-23z" fill="${h}" ${line}/><path d="M-11-6q11-10 22 0q12 30 4 74q-15 12-30 0q-8-44 4-74z" fill="${h}" ${line}/><path d="M-12-4h24v9h-24z" fill="${c}" ${line}/>`,
    `<g fill="${h}" ${line}>${[[-30, -8], [-26, -30], [0, -42], [26, -30], [30, -8], [-28, 16], [28, 16]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="17"/>`).join('')}</g><ellipse cx="0" cy="-4" rx="36" ry="36" fill="${h}"/>`,
    `<path d="M-38 10q-4-54 38-54t38 54q-3 24-15 25h-46q-12-1-15-25z" fill="${h}" ${line}/><circle cx="-34" cy="-40" r="16" fill="${h}" ${line}/><circle cx="34" cy="-40" r="16" fill="${h}" ${line}/><path d="M0-43v76" stroke="${k}" stroke-width="3" opacity=".7"/>`,
    `<path d="M-44 46q-8-94 44-94t44 94q-44 24-88 0z" fill="${WEAR[(i * 3 + 1) % 8]}" ${line}/><path d="M-20-34q20 16 40 0" fill="none" stroke="#2a1a14" stroke-width="2" opacity=".4"/>`,
    `<path d="M-40 60q-12-106 40-106t40 106q-40 16-80 0z" fill="${h}" ${line}/>`,
  ][(i * 4 + 1) % 7];
  const hand = i % 4 === 1 ? `<g class="hand"><path d="M58 70q22-60 12-112l20-4q14 60-6 122z" fill="${c}" ${line}/><path d="M69-44q-6-24 2-32q12-4 18 8q4 12 0 22z" fill="${k}" ${line}/></g>` : '';
  return `<g transform="translate(${x} ${y}) scale(${s})">${hand}<path d="M-66 150q-6-88 34-96q32 14 64 0q40 8 34 96z" fill="${c}" ${line}/><g class="nod" style="animation-delay:-${(i * 0.37) % 3}s">${head}${hair}</g><path d="M-72 104h144v46h-144z" fill="#a86d33" stroke="#5e3a17" stroke-width="4"/><path d="M-72 112h144" stroke="#d9a468" stroke-width="4"/>${i % 3 === 0 ? `<g class="zed" style="animation-delay:-${(i * 0.7) % 4}s"><path d="M30-62h20l-20 24h20" fill="none" stroke="#16213a" stroke-width="6"/></g>` : ''}</g>`;
}
function drawPupils() {
  const back = Math.ceil(mine.pupils / 2); const front = mine.pupils - back;
  const row = (n, y, s, from, shift) => Array.from({ length: n }, (_, i) => pupil(800 + (i - (n - 1) / 2) * Math.min(1720 / n, 178 * s + 20) + shift, y, s * Math.min(1, 15 / n), from + i)).join('');
  $('.class__pupils').innerHTML = `<rect class="class__shade" y="150" width="1600" height="210" fill="#3b2208" opacity=".16"/>${row(back, 118, 0.86, 0, 0)}${row(front, 232, 1.06, back, 8)}`;
}

const opening = (x, i) => `<g class="hw" data-pane="${i}"><rect class="hw__sky" x="${x + 24}" y="34" width="112" height="162"/><g clip-path="url(#s-hole${i})">${piece('city-mid', x - 160, 124, 480, 88, 'class__town', 'xMidYMax slice')}</g>${piece('w-leaf', x + 24, 34, 56, 162, 'hw__leaf hw__leaf--l', 'none')}${piece('w-leaf', x + 80, 34, 56, 162, 'hw__leaf hw__leaf--r', 'none')}${piece('w-frame', x, 0, 160, 220, '', 'none')}<clipPath id="s-hole${i}"><rect x="${x + 24}" y="34" width="112" height="162"/></clipPath></g>`;
const SCENE = eager(`<div class="class__wall" aria-hidden="true"></div>
  <div class="wrap class">
    <div class="board5"><div class="board5__top"><div class="board5__title"></div><p class="board5__now"></p></div>
      <div class="board5__chart" tabindex="-1"></div>
      <div class="board5__ledge">${seg('mode', 'Show the class', [['plan', 'With the plan'], ['shut', 'Windows shut']], 'plan')}<label class="board5__time"><span class="sr">Time of the school day</span><input type="range" id="bell" min="0" max="100" value="0" /></label></div></div>
    <div class="class__right"><div class="class__clock">${pic('clock', '', { eager: true })}<i class="class__h"></i><i class="class__m"></i></div>
      <svg class="class__windows" viewBox="0 0 520 300" aria-hidden="true">${[0, 180, 360].map(opening).join('')}${piece('w-sill', -10, 212, 540, 40, '', 'none')}${piece('in-plant', 6, 146, 46, 70)}${piece('in-books', 440, 160, 74, 54)}</svg>
      <p class="class__state" role="status"></p></div>
  </div>
  <i class="class__haze" aria-hidden="true"></i><svg class="class__pupils" viewBox="0 0 1600 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg>`);

/* ---------- Timetable ---------- */

const TABLE = `<section class="floor rota" id="timetable">${slab('beams')}<div class="wrap rota__grid">
  <form class="rota__form"><div class="head5"><h2>A timetable for the windows</h2><p>Tell Ajar how your school day runs. The forecast does the rest.</p></div>
    <div class="rota__fields"><label class="field"><span>Pupils in the room</span><input name="pupils" type="number" min="5" max="40" inputmode="numeric" /></label>${select('age', 'How old', Object.entries(PUPILS).map(([id, p]) => [id, p.label]))}${select('windows', 'Windows that open', [1, 2, 3, 4, 5, 6].map((n) => [n, n]))}${select('start', 'First bell', [420, 435, 450, 465, 480, 495, 510, 525, 540].map((m) => [m, clockOf(m)]))}${select('lesson', 'A lesson lasts', [40, 45, 50, 60].map((m) => [m, `${m} minutes`]))}${select('lessons', 'Lessons', [3, 4, 5, 6, 7, 8].map((n) => [n, n]))}${select('rhythm', 'Breaks', [['long', '10 minutes, one of 20'], ['even', '15 minutes each'], ['short', '5 and 15 in turn']])}</div>
    <label class="field rota__duty"><span>Names for the window duty, one on each line</span><textarea name="duty" rows="4" maxlength="300" placeholder="Mila&#10;Anton&#10;Reni" autocomplete="off"></textarea></label><p class="rota__small">The names stay in this browser.</p>
    <div class="rota__days" role="group" aria-label="Which day"></div></form>
  <div class="rota__side"><article class="sheet5" aria-label="Preview of the poster"></article><button type="button" class="btn" data-poster>Print the poster</button></div>
</div></section>`;

/* ---------- Myth or fact ---------- */

const GAME = `<section class="floor myths" id="myths">${slab('stone')}<div class="wrap myths__grid">
  <header class="myths__head"><h2>Myth or fact?</h2><p>${MYTHS.length} things people say about air. Vote as a class, then stamp.</p><ol class="myths__score" aria-label="Your answers"></ol><button type="button" class="btn btn--line" data-quiz>Print it as a quiz</button></header>
  <div class="myths__play"><article class="rumour" aria-live="polite"><p class="rumour__n"></p><p class="rumour__say"></p><i class="rumour__stamp" aria-hidden="true"></i><div class="rumour__why" hidden><p></p><a></a></div></article>
    <div class="stamps"><button type="button" class="stamper stamper--myth" data-vote="false"><i></i><b>Myth</b></button><button type="button" class="stamper stamper--fact" data-vote="true"><i></i><b>Fact</b></button><button type="button" class="btn" data-more hidden>Next one</button></div></div>
</div></section>`;

/* ---------- Three experiments ---------- */

const LAB = `<section class="floor lab" id="lab">${slab('beams')}<div class="wrap">
  <header class="head5"><h2>A lesson of 45 minutes</h2><p>Three experiments with things from the kitchen drawer. For pupils from about 8 years, with one grown-up at the window.</p></header>
  <ol class="lab__time">${[['5', 'Myth or fact'], ['10', 'The paper flag'], ['20', 'The climb'], ['5', 'The cold glass'], ['5', 'Hang the poster']].map(([m, t]) => `<li style="--m:${m}"><b>${m} min</b><span>${t}</span></li>`).join('')}</ol>
  <div class="lab__grid">
    <article class="exp"><svg viewBox="0 0 320 170" aria-hidden="true"><path d="M20 12h84v140H20z" fill="#a9cfe4" stroke="#8a7a5a" stroke-width="8"/><path d="M104 12l34 16v140l-34-16z" fill="#fbf7ec" stroke="#8a7a5a" stroke-width="6"/><path d="M196 28v124" stroke="#a86d33" stroke-width="8" stroke-linecap="round"/><path class="flag5" d="M200 34q34 12 58 2t56 10q-30 14-56 10t-58 6z" fill="#e46f3c" stroke="#8f3214" stroke-width="3"/><g stroke="#5f8fb0" stroke-width="4" fill="none" stroke-linecap="round"><path d="M112 60q30-10 56 0M112 96q34 10 62 0M112 128q26-8 48 0"/></g></svg>
      <h3>1. The paper flag</h3><p><b>You need</b> a pencil, tape and a strip of tissue paper as long as your hand.</p><p><b>Do this.</b> Hold the flag in the window: tilted, wide open, and wide open with the door open too. How high does it fly?</p><p class="exp__say" data-say="flag"></p></article>
    <article class="exp"><div class="climb" aria-live="polite"></div>
      <h3>2. The climb</h3><p><b>You need</b> a CO₂ meter and 20 minutes with the windows shut. Then open them all.</p><form class="climb__form"><div>${[0, 5, 10, 15, 20].map((m) => `<label class="field"><span>${m} min</span><input type="number" name="m${m}" min="400" max="9999" inputmode="numeric" placeholder="${[620, 910, 1190, 1450, 1700][m / 5]}" /></label>`).join('')}</div></form><p class="exp__say" data-say="climb">Type in at least two readings and your class is drawn next to the model.</p></article>
    <article class="exp"><svg viewBox="0 0 320 170" aria-hidden="true"><path d="M70 20h92l-10 136H80z" fill="#cfe6ef" stroke="#5f8fb0" stroke-width="6"/><path d="M75 74h82l-6 78H81z" fill="#8fc0d8"/><g fill="#fff" stroke="#5f8fb0" stroke-width="2.500">${[[84, 50], [100, 92], [122, 60], [140, 104], [112, 128], [148, 44], [92, 120], [132, 84]].map(([x, y]) => `<path d="M${x} ${y}q8 10 0 15q-8-5 0-15z"/>`).join('')}</g><path d="M206 30h20v82h-20z" fill="#fbf7ec" stroke="#16213a" stroke-width="4"/><circle cx="216" cy="126" r="19" fill="#a8321c" stroke="#16213a" stroke-width="4"/><path d="M216 120V66" stroke="#a8321c" stroke-width="8"/><path d="M234 46h14M234 64h14M234 82h14" stroke="#16213a" stroke-width="4"/><rect x="186" y="150" width="118" height="8" fill="#a86d33"/></svg>
      <h3>3. The cold glass</h3><p><b>You need</b> a glass of water from the fridge and a thermometer.</p><p><b>Do this.</b> Put the glass on a desk and wait for drops. They come from the air. A cold corner behind a cupboard does the same, and that is where mould begins.</p><p class="exp__say" data-say="glass"></p></article>
  </div><button type="button" class="btn" data-lesson>Print the worksheet</button>
</div></section>`;

/* ---------- Drawing ---------- */

const number = new Intl.NumberFormat('en-GB');
const ppm = (x) => number.format(Math.round(x / 10) * 10);
const trace = () => view.result?.[view.mode].trace ?? [];
const point = () => { const list = trace(); return list.reduce((a, x) => (x.minute <= view.minute ? x : a), list[0]); };
const dateOf = (t, options) => new Intl.DateTimeFormat('en-GB', { timeZone: state.zone, ...options }).format(t * 1000);

function chart() {
  const { plan, shut } = view.result; const small = $('.board5__chart').clientWidth < 520; const [W, H, L, R, T, B] = small ? [520, 330, 62, 14, 16, 40] : [900, 330, 62, 128, 16, 40];
  const [from, to] = [plan.trace[0].minute, plan.trace.at(-1).minute + 5]; const top = Math.max(2600, Math.ceil(Math.max(...shut.trace.map((x) => x.co2)) / 1000) * 1000);
  const x = (m) => L + ((m - from) / (to - from)) * (W - L - R); const y = (v) => H - B - (v / top) * (H - T - B);
  const path = (list) => list.map((p, i) => `${i ? 'L' : 'M'}${x(p.minute + 2.5).toFixed(1)} ${y(p.co2).toFixed(1)}`).join('');
  const lessons = plan.blocks.filter((b) => b.kind === 'lesson').map((b) => `<rect x="${x(b.from).toFixed(1)}" y="${T}" width="${(x(b.from + b.minutes) - x(b.from)).toFixed(1)}" height="${H - T - B}" fill="#fff" opacity=".07"/><text x="${x(b.from + b.minutes / 2).toFixed(1)}" y="${H - 14}" text-anchor="middle" font-size="19">${b.n}</text>`).join('');
  const lines = Array.from({ length: Math.floor(top / 1000) }, (_, i) => (i + 1) * 1000).map((v) => `<path d="M${L} ${y(v).toFixed(1)}H${W - R}" stroke="#fff" stroke-width="${v === CLASS_LINES.bad ? 2.5 : 1.2}" ${v === CLASS_LINES.bad ? 'stroke-dasharray="8 7" opacity=".85"' : 'opacity=".25"'}/><text x="${L - 9}" y="${(y(v) + 6).toFixed(1)}" text-anchor="end" font-size="18">${number.format(v)}</text>`).join('');
  const open = plan.trace.filter((p) => p.position !== 'closed').map((p) => `<rect x="${x(p.minute).toFixed(1)}" y="${H - B - 13}" width="${Math.max(3, x(p.minute + 5) - x(p.minute) - 1.5).toFixed(1)}" height="13" rx="2" fill="#5f9fe0"/>`).join('');
  const ends = [[plan, 'with the plan', '#5f9fe0'], [shut, 'windows shut', '#d5803a']].map(([r, name, c]) => { const e = r.trace.at(-1); return `<circle cx="${x(e.minute + 2.5)}" cy="${y(e.co2)}" r="6" fill="${c}" stroke="#1f4437" stroke-width="2"/><text x="${small ? W - R - 6 : W - R + 14}" y="${(y(e.co2) + (small ? -18 : 6)).toFixed(1)}" ${small ? 'text-anchor="end" ' : ''}font-size="19" font-weight="750" ${small && r === shut ? 'dy="52"' : ''}>${name}</text>`; }).join('');
  const bottom = `<text x="${L - 9}" y="${H - 14}" text-anchor="end" font-size="16">lesson</text>`;
  const box = $('.board5__chart');
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Carbon dioxide during the school day. With the windows shut it reaches ${ppm(shut.summary.peak)} ppm, with the plan ${ppm(plan.summary.peak)}. The table of the day is below.">${lessons}${lines}<text x="${L + 8}" y="${(y(CLASS_LINES.bad) - 8).toFixed(1)}" font-size="17">too stale above this line</text>${open}<path d="${path(shut.trace)}" fill="none" stroke="#d5803a" stroke-width="4" stroke-linejoin="round"/><path d="${path(plan.trace)}" fill="none" stroke="#5f9fe0" stroke-width="4" stroke-linejoin="round"/>${ends}${bottom}<g class="cursor5"><path d="M0 ${T}V${H - B}" stroke="#ffc45c" stroke-width="3"/><circle r="8" fill="#ffc45c" stroke="#1f4437" stroke-width="2.500"/></g></svg>`;
  chart.x = x; chart.y = y; chart.from = from; chart.to = to; chart.box = [W, L, R];
}

function drawMoment() {
  const p = point(); if (!p) return;
  const { plan } = view.result; const block = [...plan.blocks].reverse().find((b) => b.from <= p.minute);
  const w = state.series[view.days[view.day].midnight + Math.floor(p.minute / 60)];
  const root = $('.scene'); paintScene(root, w);
  const where = { before: 'Before the bell', lesson: `Lesson ${block.n}`, break: `Break ${block.n}` }[block.kind];
  const mood = p.co2 > CLASS_LINES.bad ? 'stale' : p.co2 > 1400 ? 'dull' : 'fresh';
  root.dataset.mood = p.lesson ? mood : 'break'; root.style.setProperty('--stale', Math.min(1, Math.max(0, (p.co2 - 900) / 3200)).toFixed(3));
  $$('[data-pane]').forEach((g, i) => { g.dataset.state = i < mine.windows ? p.position : 'closed'; });
  $('.class__state').textContent = p.position === 'closed' ? 'Windows shut' : p.position === 'ajar' ? 'Windows ajar' : 'All windows wide open';
  $('.board5__now').innerHTML = `<b>${clockOf(p.minute)}</b><span>${where}<br />${ppm(p.co2)} ppm CO₂, ${Math.round(p.temp)}°</span>`;
  $('.class__h').style.rotate = `${(p.minute / 720) * 360}deg`; $('.class__m').style.rotate = `${((p.minute % 60) / 60) * 360}deg`;
  const cursor = $('.cursor5'); if (cursor) { cursor.setAttribute('transform', `translate(${chart.x(p.minute + 2.5).toFixed(1)} 0)`); $('circle', cursor).setAttribute('cy', chart.y(p.co2).toFixed(1)); }
  const input = $('#bell'); input.min = chart.from; input.max = chart.to - 5; input.step = 5; input.value = p.minute; input.style.setProperty('--fill', `${(100 * (p.minute - chart.from)) / (chart.to - 5 - chart.from)}%`); input.setAttribute('aria-valuetext', `${clockOf(p.minute)}, ${where}, ${ppm(p.co2)} ppm`);
}

const names = () => mine.duty.split(/[\n,;]/).map((x) => x.trim().slice(0, 24)).filter(Boolean);
/** What to do with the windows in one block, in words short enough for a wall. */
function words(b) {
  if (b.choice.id === 'shut') return 'Shut';
  if (b.choice.id === 'ajar') return 'Leave them ajar';
  if (b.choice.id === 'pause') return `Open wide for 5 minutes at ${b.choice.at.map((m) => clockOf(b.from + m)).join(' and ')}`;
  return b.choice.minutes >= b.minutes ? 'All wide open, the whole time' : `All wide open for ${b.choice.minutes} minutes`;
}
function drawPoster() {
  const { plan, shut } = view.result; const list = names(); const t = state.series[view.days[view.day].midnight].t;
  const end = (r, b) => r.trace.filter((p) => p.minute >= b.from && p.minute < b.from + b.minutes).at(-1).co2;
  const table = el('table'); const head = el('tr'); head.append(...['Time', 'Lesson', 'Windows', 'Who', 'CO₂ at the end'].map((x, i) => { const th = el('th', i === 4 ? 'sheet5__num' : '', x); if (i === 1 || (i === 3 && !list.length)) th.replaceChildren(el('span', 'sr', x)); th.scope = 'col'; return th; })); table.append(head);
  let turn = Number(dateOf(t, { day: 'numeric' }));
  for (const b of plan.blocks) {
    const tr = el('tr', `is-${b.kind}${b.choice.id === 'shut' ? '' : ' is-open'}`); const open = b.choice.id !== 'shut';
    const co2 = el('td', 'sheet5__num'); if (b.kind === 'lesson') { co2.append(el('b', '', ppm(end(plan, b))), el('small', '', ` instead of ${ppm(end(shut, b))}`)); }
    tr.append(el('td', '', clockOf(b.from)), el('td', '', { before: 'Before the bell', lesson: `Lesson ${b.n}`, break: 'Break' }[b.kind]), el('td', '', words(b)), el('td', 'sheet5__who', open && list.length ? list[turn++ % list.length] : ''), co2);
    table.append(tr);
  }
  $('.sheet5').replaceChildren(el('p', 'sheet5__hi', `${state.place.name}, ${dateOf(t, { weekday: 'long', day: 'numeric', month: 'long' })}`), el('h3', '', 'Fresh air for our class'), table,
    el('p', 'sheet5__rule', 'A grown-up opens the windows. Everybody else stays a step back. Out loud: “Open!” and five minutes later “Shut!”'),
    el('p', 'sheet5__small', `Worked out for ${mine.pupils} pupils and ${mine.windows} ${mine.windows === 1 ? 'window' : 'windows'} from the forecast. Up to 1,000 ppm is good, above 2,000 is too stale (German Environment Agency). An estimate, a CO₂ meter knows better.`));
}

function work() {
  const group = makeClass({ pupils: mine.pupils, age: mine.age, windows: mine.windows, start: mine.start, lesson: mine.lesson, breaks: breaksOf() });
  view.days = [];
  const { series, start } = state;
  for (let i = 0; i < series.length; i++) {
    if (series[i].clock !== 0) continue;
    const end = i + Math.ceil((mine.start + mine.lessons * mine.lesson + breaksOf().reduce((a, b) => a + b, 0)) / 60);
    if (end >= series.length || end <= start) continue;
    const day = new Date(series[i].t * 1000).toLocaleDateString('en-GB', { weekday: 'short', timeZone: state.zone });
    view.days.push({ midnight: i, rest: ['Sat', 'Sun'].includes(day) });
  }
  const school = view.days.filter((d) => !d.rest); if (school.length) view.days = school;
  view.days = view.days.slice(0, 4); if (!view.days.length) return;
  if (view.day >= view.days.length) view.day = 0;
  view.result = planSchool(series, view.days[view.day].midnight, group);
  if (!view.minute || view.minute < group.start - 15) { const first = view.result.plan.blocks.filter((b) => b.kind === 'lesson')[1] ?? view.result.plan.blocks[1]; view.minute = first.from + first.minutes - 5; }
  $('.rota__days').replaceChildren(...view.days.map((d, i) => { const b = el('button', 'chip', dateOf(series[d.midnight].t, { weekday: 'long', day: 'numeric' })); b.type = 'button'; b.setAttribute('aria-pressed', String(i === view.day)); b.addEventListener('click', () => { view.day = i; work(); $$('.rota__days button')[i].focus(); }); return b; }));
  chart(); drawPupils(); drawMoment(); drawPoster(); drawLab(group);
}

/* ---------- The laboratory ---------- */

function drawLab(group) {
  const { series } = state; const at = view.days[view.day].midnight + 10; const w = series[at]; const inside5 = 20;
  const one = { ...group.room, windows: 1 }; const flow = (p) => airChanges(p, one, w.wind, inside5, w.temp).opening * one.volume;
  $('[data-say="flag"]').textContent = `Ajar expects that a wide window moves about ${Math.round(flow('open') / flow('ajar'))} times as much air as a tilted one at 10:00 on this day.`;
  const drops = dew(inside5, 45); $('[data-say="glass"]').textContent = `In a classroom at 20° with 45% humidity, drops appear on everything colder than about ${Math.round(drops)}°.`;
  drawClimb(group, w);
}
/** Temperature at which air of `t` degrees and this humidity lets its water go (Magnus formula, WMO). */
const dew = (t, rh) => { const g = Math.log(rh / 100) + (17.62 * t) / (243.12 + t); return (243.12 * g) / (17.62 - g); };
function drawClimb(group, w) {
  const form = $('.climb__form'); const read = [0, 5, 10, 15, 20].map((m) => [m, Number(form.elements[`m${m}`].value)]).filter(([, v]) => v >= 380 && v <= 9999);
  const s = startState(w, group.room); s.co2 = read[0]?.[1] ?? 620; const step = stepper(group.room, w, { people: group.pupils + 1, home: true, asleep: false }, false);
  const from = read[0]?.[0] ?? 0; const model = [[from, s.co2]]; for (let m = from + 5; m <= 20; m += 5) { step(s, 'closed'); model.push([m, s.co2]); }
  const top = Math.max(2000, ...model.map((p) => p[1]), ...read.map((p) => p[1])) * 1.06; const [x, y] = [(m) => 44 + m * 11.6, (v) => 148 - (v / top) * 134];
  const line = (l) => l.map(([m, v], i) => `${i ? 'L' : 'M'}${x(m).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  $('.climb').innerHTML = `<svg viewBox="0 0 320 170" role="img" aria-label="CO₂ in twenty minutes with the windows shut: the model${read.length > 1 ? ' and your class' : ''}"><path d="M44 148H284M44 ${y(1000)}H284" stroke="#16213a" stroke-width="1.500" opacity=".35"/><text x="38" y="${y(1000) + 5}" text-anchor="end" font-size="13">1,000</text>${[0, 10, 20].map((m) => `<text x="${x(m)}" y="166" text-anchor="middle" font-size="13">${m}${m === 20 ? ' min' : ''}</text>`).join('')}<path d="${line(model)}" fill="none" stroke="#a8562a" stroke-width="3" stroke-dasharray="7 5"/><text x="${x(20) - 4}" y="${Math.max(13, y(model.at(-1)[1]) - 9)}" text-anchor="end" font-size="14" font-weight="700">model</text>${read.length > 1 ? `<path d="${line(read)}" fill="none" stroke="#1e5bb8" stroke-width="3.500"/>` : ''}${read.map(([m, v]) => `<circle cx="${x(m)}" cy="${y(v)}" r="6" fill="#1e5bb8" stroke="#fff" stroke-width="2"/>`).join('')}</svg>`;
  if (read.length < 2) { $('[data-say="climb"]').textContent = 'Type in at least two readings and your class is drawn next to the model.'; return; }
  const [a, b] = [read[0], read.at(-1)]; const mineRate = (b[1] - a[1]) / (b[0] - a[0]); const theirs = (model.find((p) => p[0] === b[0])[1] - a[1]) / (b[0] - a[0]);
  $('[data-say="climb"]').textContent = mineRate <= 0 ? 'Your numbers do not climb. Were all the windows and the door shut?' : `Your class climbs ${Math.round(mineRate)} ppm a minute, the model expected ${Math.round(theirs)}. ${mineRate < theirs * 0.75 ? 'Your room is leakier, or larger, than we guessed.' : mineRate > theirs * 1.25 ? 'Your room is smaller or tighter than we guessed.' : 'That is close.'}`;
}

/* ---------- The game ---------- */

const game = { order: MYTHS.map((_, i) => i), at: 0, votes: [] };
function drawGame() {
  const over = game.at >= MYTHS.length; const m = MYTHS[game.order[game.at]]; const vote = game.votes[game.at]; const done = vote !== undefined;
  const card = $('.rumour'); card.classList.toggle('is-done', done || over); card.dataset.stamp = over ? '' : done ? (m.true ? 'fact' : 'myth') : '';
  $('.myths__score').replaceChildren(...game.order.map((id, i) => { const v = game.votes[i]; const li = el('li', v === undefined ? (i === game.at ? 'is-now' : '') : v === MYTHS[id].true ? 'is-right' : 'is-wrong'); li.append(el('span', 'sr', `${i + 1}: ${v === undefined ? 'not answered' : v === MYTHS[id].true ? 'right' : 'wrong'}`)); return li; }));
  const right = game.votes.filter((v, i) => v === MYTHS[game.order[i]].true).length;
  $$('[data-vote]').forEach((b) => { b.hidden = done || over; }); const more = $('[data-more]'); more.hidden = !(done || over); more.textContent = over ? 'Play again' : game.at === MYTHS.length - 1 ? 'See the result' : 'Next one';
  const why = $('.rumour__why'); why.hidden = !done || over;
  if (over) { $('.rumour__n').textContent = 'The result'; $('.rumour__say').textContent = `${right} of ${MYTHS.length} right. ${right > 13 ? 'Teach it to somebody at home.' : right > 9 ? 'Better than most grown-ups would do.' : 'Now you know more than this morning.'}`; return; }
  $('.rumour__n').textContent = `${game.at + 1} of ${MYTHS.length}`; $('.rumour__say').textContent = m.say;
  if (done) { $('p', why).replaceChildren(el('b', '', vote === m.true ? 'Right. ' : 'Not quite. '), m.why); const a = $('a', why); a.href = m.source[1]; a.textContent = m.source[0]; }
}

/* ---------- Paper ---------- */

function quizSheet() {
  const list = el('ol', 'quiz'); list.append(...MYTHS.map((m) => { const li = el('li'); li.append(el('span', '', m.say), el('i', '', '☐ Myth  ☐ Fact')); return li; }));
  const answers = el('ol', 'quiz quiz--answers'); answers.append(...MYTHS.map((m) => { const li = el('li'); li.append(el('b', '', m.true ? 'Fact. ' : 'Myth. '), `${m.why} (${m.source[0]})`); return li; }));
  const page = el('article', 'paper5'); page.append(el('h1', '', 'Myth or fact?'), el('p', '', 'Name: ______________________________'), list); const back = el('article', 'paper5 paper5--next'); back.append(el('h1', '', 'The answers'), answers);
  return [page, back];
}
function lessonSheet() {
  const page = el('article', 'paper5'); page.append(el('h1', '', 'The air in our classroom'), el('p', '', 'Name: ______________________________    Date: ______________'));
  for (const [title, ask, lines] of [['1. The paper flag', 'Draw how high the flag flies: window tilted, window wide open, window and door wide open.', 0], ['2. The climb', 'Read the CO₂ meter every five minutes with the windows shut. Then open them all and read it once more after five minutes.', 1], ['3. The cold glass', 'After how many minutes do you see drops? Where could the same thing happen at home?', 2]]) {
    page.append(el('h2', '', title), el('p', '', ask));
    if (lines === 0) { const row = el('div', 'paper5__boxes'); row.append(...['Tilted', 'Wide open', 'With the door'].map((t) => el('i', '', t))); page.append(row); }
    if (lines === 1) { const table = el('table'); const [a, b] = [el('tr'), el('tr')]; a.append(...['Minutes', '0', '5', '10', '15', '20', 'aired'].map((t) => el('th', '', t))); b.append(...['ppm', '', '', '', '', '', ''].map((t) => el('td', '', t))); table.append(a, b); page.append(table, el('p', '', 'How many ppm does the class add in one minute? ______________')); }
    if (lines === 2) page.append(el('p', 'paper5__line', ''), el('p', 'paper5__line', ''));
  }
  return page;
}

openPlace(() => {
  $('.scene').insertAdjacentHTML('beforeend', SCENE);
  $('.board5__title').append($('.scene h1'));
  $('#main').insertAdjacentHTML('beforeend', TABLE + GAME + LAB);
  drawPupils(); drawGame();

  $('.scene').addEventListener('change', (e) => { if (e.target.name === 'mode') { view.mode = e.target.value; $('.scene').dataset.mode = view.mode; drawMoment(); } });
  $('#bell').addEventListener('input', (e) => { view.minute = Number(e.target.value); drawMoment(); });
  const box = $('.board5__chart'); const move = (e) => { const svg = $('svg', box); if (!svg || !view.result) return; const r = svg.getBoundingClientRect(); const [W, L, R] = chart.box; const share = ((e.clientX - r.left) / r.width * W - L) / (W - L - R); view.minute = Math.round((chart.from + Math.min(1, Math.max(0, share)) * (chart.to - 5 - chart.from)) / 5) * 5; drawMoment(); };
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e); }); box.addEventListener('pointerdown', move);

  const form = $('.rota__form'); for (const key of ['pupils', 'age', 'windows', 'start', 'lesson', 'lessons', 'rhythm', 'duty']) form.elements[key].value = mine[key];
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', ({ target }) => { if (target.name === 'duty') { mine.duty = target.value.slice(0, 300); save(); if (view.result) drawPoster(); } });
  form.addEventListener('change', ({ target }) => {
    const { name, value } = target; if (!name || name === 'duty') return;
    mine[name] = ['age', 'rhythm'].includes(name) ? value : name === 'pupils' ? inside(value, 5, 40, mine.pupils) : Number(value); target.value = mine[name];
    if (name === 'start') view.minute = 0; save(); if (state.series) work();
  });
  $('[data-poster]').addEventListener('click', () => { const p = $('.sheet5').cloneNode(true); p.classList.add('sheet5--print'); printSheet(p); });
  $('[data-quiz]').addEventListener('click', () => printSheet(quizSheet())); $('[data-lesson]').addEventListener('click', () => printSheet(lessonSheet()));
  $('.climb__form').addEventListener('input', () => view.result && drawClimb(view.result.group, state.series[view.days[view.day].midnight + 10])); $('.climb__form').addEventListener('submit', (e) => e.preventDefault());

  $('.stamps').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.vote) { game.votes[game.at] = b.dataset.vote === 'true'; drawGame(); $('[data-more]').focus({ preventScroll: true }); return; }
    if (game.at >= MYTHS.length) { game.at = 0; game.votes = []; for (let i = game.order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [game.order[i], game.order[j]] = [game.order[j], game.order[i]]; } } else game.at += 1;
    drawGame(); ($('[data-vote]:not([hidden])') ?? $('[data-more]')).focus({ preventScroll: true });
  });
  subscribe((_, change) => { if (change === 'day') { view.day = 0; work(); } });
});
