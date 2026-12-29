// The pharmacy: a cabinet with a language in every drawer, cards by the sheet, a poster for the door,
// a list of people to call, and a calendar that renews itself.
import { deg } from '../data/units.js';
import '../styles/pharmacy.css';
import { openPlace } from '../shell/place.js';
import { planFor, SAVED_DAYS, state, subscribe } from '../store.js';
import { cleanSettings, encodeLink } from '../settings.js';
import { localName } from '../data/openmeteo.js';
import { CITIES } from '../data/cities.js';
import { makeSteps } from '../engine/explain.js';
import { makeAlerts } from '../engine/alerts.js';
import { PROFILES } from '../engine/health.js';
import { bestAiring, kindOf, shutAround } from '../engine/best.js';
import { LANGUAGES, WORDS } from '../i18n/words.js';
import { cardOf, fillCard } from '../ui/paper.js';
import { qrSvg } from '../ui/qr.js';
import { art, pic } from '../ui/art.js';
import { pad } from '../ui/facade.js';
import { slab } from '../ui/seams.js';
import { onceVisible, reduced } from '../ui/motion.js';
import { $, $$, el, keep, paintScene, printSheet, recall, select, seg, strip } from '../shell/tools.js';

const SITE = 'https://viktor-nedev.github.io/ajar/';
const KEY = 'ajar:pharmacy:v1';
const kept = recall(KEY) ?? {};
const list = (x) => (Array.isArray(x) ? x : []);
const oneOf = (x, all, other) => (all.includes(x) ? x : other);
const letter = /-(US|CA)$/i.test(navigator.language ?? '');
const mine = {
  lang: oneOf(kept.lang, LANGUAGES, 'en'), profile: oneOf(kept.profile, Object.keys(PROFILES), 'older'), level: oneOf(kept.level, ['ground', 'middle', 'top'], 'top'),
  copies: Object.fromEntries(LANGUAGES.map((l) => [l, Math.min(40, Math.max(0, Math.round(Number(kept.copies?.[l] ?? { en: 2, es: 2 }[l] ?? 0)) || 0))])),
  size: oneOf(String(kept.size), ['4', '2', '1'], '4'), paper: oneOf(kept.paper, ['a4', 'letter'], letter ? 'letter' : 'a4'),
  door: [oneOf(kept.door?.[0], LANGUAGES, 'en'), oneOf(kept.door?.[1], LANGUAGES, 'es')], shop: String(kept.shop ?? '').slice(0, 40),
  people: list(kept.people).slice(0, 60).map((p) => ({ name: String(p?.name ?? '').slice(0, 40), phone: String(p?.phone ?? '').slice(0, 24), profile: oneOf(p?.profile, Object.keys(PROFILES), 'older'), top: Boolean(p?.top), called: String(p?.called ?? '') })).filter((p) => p.name),
};
const save = () => keep(KEY, mine);

/* ---------- Cards ---------- */

const plans = new Map(); // one plan for each kind of person and floor, thrown away when the weather changes
function planOf(profile, level) {
  const key = `${profile}/${level}`;
  if (!plans.has(key)) {
    const settings = cleanSettings({ profile, level });
    const plan = planFor(settings);
    plans.set(key, { settings, plan, steps: makeSteps(plan), alerts: makeAlerts(plan) });
  }
  return plans.get(key);
}

const names = new Map();
/** The city's name in the language of the card. The English one stays if nobody knows better. */
async function nameIn(lang) {
  const { place, savedId } = state; const key = `${lang}/${place.lat},${place.lon}`;
  if (!names.has(key)) names.set(key, lang === 'en' ? place.name : SAVED_DAYS.find((d) => d.id === savedId)?.[lang] ?? await localName(place, lang).catch(() => null) ?? place.name);
  return names.get(key);
}

/** The link in the code holds the city and the kind of person. It never holds a name or an address. */
const linkFor = (settings) => `${SITE}#${encodeLink({ ...state, settings })}`;

function makeCard(lang, name, { profile = mine.profile, level = mine.level } = {}) {
  const p = planOf(profile, level); const box = el('article', 'rx');
  const code = el('span', 'rx__code'); code.innerHTML = qrSvg(linkFor(p.settings), { level: 'L' });
  fillCard(box, cardOf({ ...p, zone: state.zone }, WORDS[lang], name, { hour: true }), lang, code);
  box.setAttribute('aria-label', `${WORDS[lang].title}, ${WORDS[lang].name}`);
  return box;
}

/** The largest value with which the card is not higher than its frame. The card has to be on the page already. */
function largest(card, height, low, high, set) {
  set(high); if (card.offsetHeight <= height) return high;
  let a = low; let b = high;
  for (let i = 0; i < 7; i++) { const mid = (a + b) / 2; set(mid); if (card.offsetHeight <= height) a = mid; else b = mid; }
  set(a); return a;
}
/** Letters as large as the width allows, and then the steps grow until the paper is full. */
function fitCard(card, height) {
  card.style.setProperty('--grow', 1);
  const size = largest(card, height, 5, card.offsetWidth / 23.5, (x) => { card.style.fontSize = `${x.toFixed(2)}px`; });
  const grow = largest(card, height, 1, 1.75, (x) => card.style.setProperty('--grow', x.toFixed(3)));
  return { size, grow };
}

/* ---------- The shop ---------- */

const CROSS = '<svg class="cross" viewBox="0 0 200 200" aria-hidden="true"><path d="M70 12h60v58h58v60h-58v58H70v-58H12V70h58z" fill="#12362b" stroke="#0a1f19" stroke-width="7" stroke-linejoin="round"/><g fill="none" stroke-linejoin="round" stroke-width="8"><path class="cross__a" d="M80 24h40v56h56v40h-56v56H80v-56H24V80h56z"/><path class="cross__b" d="M90 48h20v42h42v20h-42v42H90v-42H48V90h42z"/></g></svg>';

const HELLO = { en: 'Hello!', bg: 'Здравейте!', de: 'Guten Tag!', fr: 'Bonjour !', es: '¡Buenos días!', it: 'Buongiorno!', pt: 'Bom dia!', pl: 'Dzień dobry!', ro: 'Bună ziua!', uk: 'Добрий день!', tr: 'Merhaba!', el: 'Καλημέρα!' };
// Where the twelve drawers are in the picture, which is 2000 by 1125.
const DRAWER = { x: [191, 400, 608, 810, 1016, 1224], y: [686, 838], w: 194, h: 142 };
const drawer = (l, i) => { const x = DRAWER.x[i % 6] - DRAWER.w / 2; const y = DRAWER.y[Math.floor(i / 6)] - DRAWER.h / 2; const share = (a, b) => `${((100 * a) / b).toFixed(2)}%`;
  return `<button type="button" class="drawer" data-drawer="${l}" lang="${l}" aria-pressed="false" style="--x:${share(x, 2000)};--y:${share(y, 1125)};--px:${share(x, 2000 - DRAWER.w)};--py:${share(y, 1125 - DRAWER.h)}"><span>${WORDS[l].name}</span><i></i></button>`; };

const SCENE = `<div class="shop__stage"><img class="shop__room" src="${art('bg-pharmacy')}" srcset="${art('bg-pharmacy-s')} 1000w, ${art('bg-pharmacy')} 2000w" sizes="(max-width: 860px) 700px, 100vw" alt="" draggable="false" />
    <div class="shop__rosa"><p class="shop__hello" role="status"></p>${pic('rosa', 'is-calm', { eager: true })}${pic('rosa-2', 'is-busy', { eager: true })}</div></div>
  <div class="shop__in">
    <p class="cab__top">A language in every drawer</p><div class="cab__grid">${LANGUAGES.map(drawer).join('')}</div>
    <h2 class="sr">The card</h2><div class="shop__card" aria-live="polite"></div>
    <div class="shop__till">${select('for', 'A card for', Object.entries(PROFILES).map(([id, p]) => [id, p.label]))}${select('floor', 'Who lives', [['ground', 'On the ground floor'], ['middle', 'In the middle'], ['top', 'Under the roof']])}<button type="button" class="btn btn--lamp" data-one>Print this card</button></div>
  </div>`;

let shown = 0;
async function drawShop() {
  const ticket = ++shown; const { lang } = mine;
  $$('[data-drawer]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.drawer === lang)));
  const hello = $('.shop__hello'); if (hello.lang !== lang) { hello.lang = lang; hello.textContent = HELLO[lang]; $('.shop__rosa').classList.toggle('is-busy'); }
  $('[name=for]').value = mine.profile; $('[name=floor]').value = mine.level;
  const show = (name) => { const card = makeCard(lang, name); const box = $('.shop__card'); box.replaceChildren(card); fitCard(card, innerWidth > 860 ? box.clientHeight : 640); return card; };
  const card = show(names.get(`${lang}/${state.place.lat},${state.place.lon}`) ?? state.place.name);
  if (!reduced) card.classList.add('is-new');
  const name = await nameIn(lang);
  if (ticket === shown && !card.textContent.includes(name)) show(name);
}

/* ---------- Cards by the sheet ---------- */

const SHEET = `<div class="wrap batch">
  <div class="batch__form"><header class="head5"><h2 id="sheet-h">Cards for the whole street</h2><p>Print them in the morning and hand them out with the medicine. No app, no account, big letters.</p></header>
    <ul class="batch__langs">${LANGUAGES.map((l) => `<li><span lang="${l}">${WORDS[l].name}</span><button type="button" data-less="${l}" aria-label="One less in ${WORDS[l].name}">&minus;</button><output data-count="${l}">0</output><button type="button" data-more="${l}" aria-label="One more in ${WORDS[l].name}">+</button></li>`).join('')}</ul>
    <div class="batch__row">${seg('size', 'On one page', [['4', '4 cards'], ['2', '2 cards'], ['1', '1 card']], mine.size)}${select('paper', 'Paper', [['a4', 'A4'], ['letter', 'US Letter']])}</div>
    <div class="batch__do"><button type="button" class="btn" data-print>Print</button><p class="batch__sum" role="status"></p></div></div>
  <div class="batch__pages" aria-hidden="true"></div></div>`;

const order = () => LANGUAGES.flatMap((l) => Array(mine.copies[l]).fill(l));
const PAPER = { a4: [190, 276], letter: [195, 258] }; // what is left inside a margin of a centimetre, in mm

/** Pages of cards in their real size. They go into the document first, because only there can the letters be fitted. */
async function makePages(langs, box, limit = Infinity) {
  const per = Number(mine.size); const known = Object.fromEntries(await Promise.all([...new Set(langs)].map(async (l) => [l, await nameIn(l)])));
  const pages = [];
  for (let i = 0; i < langs.length && pages.length < limit; i += per) {
    const page = el('div', `page5 page5--${per}`); [page.style.width, page.style.height] = PAPER[mine.paper].map((x) => `${x}mm`);
    langs.slice(i, i + per).forEach((l) => { const cell = el('div', 'page5__cell'); cell.append(makeCard(l, known[l])); page.append(cell); });
    pages.push(page);
  }
  box.replaceChildren(...pages);
  const done = new Map();
  pages.forEach((page) => [...page.children].forEach((cell) => {
    const card = cell.firstElementChild; const key = card.lang;
    if (!done.has(key)) { const s = getComputedStyle(cell); done.set(key, fitCard(card, cell.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - 2)); }
    const { size, grow } = done.get(key); card.style.fontSize = `${size.toFixed(2)}px`; card.style.setProperty('--grow', grow.toFixed(3));
  }));
  return pages;
}

let drawn = 0;
async function drawSheet() {
  const ticket = ++drawn; const langs = order(); const pages = Math.ceil(langs.length / Number(mine.size));
  LANGUAGES.forEach((l) => { $(`[data-count=${l}]`).textContent = mine.copies[l]; $(`[data-less=${l}]`).disabled = !mine.copies[l]; $(`[data-count=${l}]`).closest('li').classList.toggle('is-on', mine.copies[l] > 0); });
  $('[name=paper]').value = mine.paper;
  $('.batch__sum').textContent = langs.length ? `${langs.length} ${langs.length === 1 ? 'card' : 'cards'} on ${pages} ${pages === 1 ? 'page' : 'pages'}, for ${WORDS.en.who[mine.profile]}.` : 'Choose at least one language.';
  $('[data-print]').disabled = !langs.length;
  const draft = el('div', 'batch__draft'); $('.batch__pages').append(draft);
  await makePages(langs.length ? langs : ['en'], draft, 2);
  if (ticket !== drawn) { draft.remove(); return; }
  draft.classList.toggle('is-empty', !langs.length); const [w, h] = PAPER[mine.paper].map((mm) => (mm * 96) / 25.4); const room = $('.batch__pages');
  [...draft.children].forEach((page) => { page.style.zoom = Math.min((room.clientHeight - 34) / h, (room.clientWidth - 40) / w).toFixed(3); });
  $$('.batch__pages > *').forEach((d) => { if (d !== draft) d.remove(); }); draft.classList.add('is-ready');
}

/* ---------- The poster on the door ---------- */

const ICON = { smog: 'smoke-1', heat: 'sun', pollen: 'flowers', frost: 'moon', fine: 'cloud-3' };
const DOOR = `<div class="wrap entry"><div class="entry__copy"><header class="head5"><h2 id="door-h">A poster for the door</h2><p>One look while walking past: what kind of day it is, and when to open. The square code opens a plan for the reader's own room.</p></header>
    <div class="entry__form">${select('door0', 'First language', LANGUAGES.map((l) => [l, WORDS[l].name]))}${select('door1', 'Second language', LANGUAGES.map((l) => [l, WORDS[l].name]))}<div class="field"><label for="shop">Name of the place</label><input id="shop" name="shop" maxlength="40" placeholder="Linden pharmacy" autocomplete="organization" /></div></div>
    <button type="button" class="btn btn--lamp" data-door>Print the poster</button></div>
  <div class="entry__leaf"><div class="entry__frame"><article class="sign5" aria-label="Preview of the poster"></article></div></div></div>`;

const hours = (from, to) => `${pad(from)}:00 – ${pad(to)}:00`;
async function makeSign() {
  const [a, b] = mine.door; const { plan } = planOf('anyone', 'middle'); const day = plan.day.hours.slice(0, 24);
  const kind = kindOf(day); const best = bestAiring(plan); const shut = shutAround(plan); const bad = kind !== 'fine' && shut && shut.hours > 1 && shut.hours < 24;
  const [nameA, nameB] = [await nameIn(a), await nameIn(b)];
  const date = (l) => new Intl.DateTimeFormat(WORDS[l].locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: state.zone }).format(day[0].t * 1000);
  const both = (key, className) => { const p = el('p', className); const one = el('b', '', WORDS[a][key]); one.lang = a; p.append(one); if (b !== a) { const two = el('span', '', WORDS[b][key]); two.lang = b; p.append(two); } return p; };
  const sign = el('div', `sign5__in sign5--${kind}`);
  const top = el('header', 'sign5__top'); top.append(el('p', 'sign5__shop', mine.shop || 'Ajar'));
  const when = el('p', 'sign5__when'); when.append(el('b', '', `${nameA}, ${date(a)}`)); if (b !== a) when.append(el('span', '', `${nameB}, ${date(b)}`)); top.append(when);
  const word = el('div', 'sign5__word'); word.innerHTML = pic(ICON[kind], '', { eager: true }); word.append(both(kind, ''));
  const facts = el('div', 'sign5__facts');
  const fact = (key, value) => { const box = el('section', `sign5__fact sign5__fact--${key}`); box.append(both(key, ''), el('strong', '', value)); return box; };
  if (best) facts.append(fact('best', `${pad(best.clock)}:00`));
  if (bad || !best) facts.append(fact('shut', best ? hours(shut.from, shut.to) : '24 h'));
  const care = { smog: 'easy', heat: 'hot' }[kind];
  const foot = el('footer', 'sign5__foot'); const code = el('div', 'sign5__code'); code.innerHTML = qrSvg(linkFor(cleanSettings({ profile: 'anyone' })), { level: 'M' });
  const note = el('p', 'sign5__note', WORDS[a].note); note.append(' ', el('span', '', 'viktor-nedev.github.io/ajar'));
  const say = el('div'); say.append(both('scan', 'sign5__scan'), both('ask', 'sign5__ask'), note); foot.append(code, say);
  sign.append(top, word, facts, strip(plan)); if (care) sign.append(both(care, 'sign5__care')); sign.append(foot);
  return sign;
}
let signed = 0;
/** On a day with much to say the letters get smaller, so that the poster stays one sheet of paper. */
function fitSign(sign) {
  // Measured on a sheet of its own, because the preview on a phone has another shape than the paper.
  const bench = el('div', 'bench5'); const sheet = el('article', 'sign5 sign5--print'); sheet.style.width = '560px'; const copy = sign.cloneNode(true); sheet.append(copy); bench.append(sheet); document.body.append(bench);
  for (const fit of [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7]) { sign.style.setProperty('--fit', fit); copy.style.setProperty('--fit', fit); if (copy.offsetHeight <= (copy.offsetWidth * 268) / 190 + 2) break; }
  bench.remove(); return sign;
}
async function drawDoor() {
  const ticket = ++signed; $('[name=door0]').value = mine.door[0]; $('[name=door1]').value = mine.door[1];
  const sign = await makeSign(); if (ticket !== signed) return; $('.sign5').replaceChildren(sign); fitSign(sign);
}

/* ---------- Who to call today ---------- */

const CALLS = `<div class="wrap calls"><div class="calls__book"><header class="head5"><h2 id="calls-h">Who to call today</h2><p>On a hot or smoky day a short call helps more than any poster. Write down the people you worry about, and the weather puts them in order.</p></header>
    <form class="calls__form"><div class="field"><label for="who">First name</label><input id="who" name="who" maxlength="40" required autocomplete="off" placeholder="Elena" /></div><div class="field"><label for="tel">Phone</label><input id="tel" name="tel" type="tel" maxlength="24" autocomplete="off" placeholder="555 0142" /></div>${select('case', 'Watch out for', Object.entries(PROFILES).filter(([id]) => id !== 'anyone').map(([id, p]) => [id, p.label]))}<label class="calls__top"><input type="checkbox" name="roof" /> <span>Lives under the roof</span></label><button type="submit" class="btn">Add</button></form>
    <p class="calls__safe">The list stays in this browser. Nothing is sent anywhere, so nobody else can see it, and nobody can bring it back if you erase it. <button type="button" class="calls__wipe" data-wipe>Erase the list</button></p></div>
  <div class="calls__list"><p class="calls__day"></p><ol></ol></div></div>`;

const EXAMPLE = [{ name: 'Elena', phone: '', profile: 'older', top: true, called: '' }, { name: 'Mila', phone: '', profile: 'asthma', top: false, called: '' }, { name: 'Petrov', phone: '', profile: 'heart', top: false, called: '' }];
const WEAK = { heat: ['older', 'baby', 'pregnant', 'heart'], smog: ['asthma', 'heart', 'older', 'pregnant', 'baby'], pollen: ['hayfever', 'asthma'], frost: ['older', 'baby', 'heart'] };

/** Why this person comes first today, and what to say. The order is a rule of ours, not a medical score. */
function urgency(person) {
  const { plan, steps } = planOf(person.profile, person.top ? 'top' : 'middle'); const day = plan.day.hours.slice(0, 24);
  const max = (key) => Math.max(...day.map((h) => h[key] ?? 0)); const why = []; const say = []; let score = 0;
  const room = Math.round(plan.summary.tempMax); const cold = Math.min(...day.map((h) => h.temp)); const first = steps.find((s) => s.position === 'closed' && s.hours > 1); const best = bestAiring(plan);
  if (WEAK.heat.includes(person.profile) && (max('temp') > 30 || room > 28)) { score += (room - 26) * 2 + (person.top ? 2 : 0); why.push(`the room can reach ${deg(room)}`); say.push('Is there a cooler place for the hot hours? Water within reach?'); }
  if (WEAK.smog.includes(person.profile) && max('pm25') > 35) { score += max('pm25') / 12; why.push(`dust outside up to ${Math.round(max('pm25'))} µg/m³`); say.push(person.profile === 'asthma' || person.profile === 'heart' ? 'Are the medicines at home, and is there enough?' : 'No need to go out today?'); }
  if (WEAK.pollen.includes(person.profile) && max('pollen') > 1) { score += 3; why.push('a lot of pollen'); say.push('Laundry indoors, a shower after coming home.'); }
  if (WEAK.frost.includes(person.profile) && cold < 0) { score += 2 - cold / 4; why.push(`down to ${deg(cold)}`); say.push('Does the heating work? Vents open, alarm for carbon monoxide?'); }
  if (first && score) say.push(`Window shut from ${first.start} to ${first.end}.`);
  if (best && score) say.push(`Best hour to air: ${pad(best.clock)}:00.`);
  return { score, why, say };
}

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: state.zone }).format(state.series[state.start].t * 1000);
function drawCalls() {
  const real = mine.people.length > 0; const people = (real ? mine.people : EXAMPLE).map((p, i) => ({ ...p, i, ...urgency(p) })).sort((a, b) => b.score - a.score);
  const first = people.filter((p) => p.score > 0).length;
  $('.calls__day').textContent = `${state.place.name}: ${first ? `${first} ${first === 1 ? 'call' : 'calls'} today` : 'a calm day, nobody has to be called'}${real ? '' : ' (an example)'}`;
  $('.calls__list ol').replaceChildren(...people.map((p, n) => {
    const done = p.called === today(); const li = el('li', `call5${p.score ? '' : ' call5--calm'}${done ? ' is-done' : ''}`);
    const tick = el('button', 'call5__tick'); tick.type = 'button'; tick.dataset.called = p.i; tick.setAttribute('aria-pressed', String(done)); tick.textContent = done ? '✓' : p.score ? n + 1 : ''; tick.setAttribute('aria-label', `${tick.textContent} Called ${p.name}`.trim());
    const text = el('div'); const head = el('h3', '', `${p.name} `); head.append(el('small', '', `${PROFILES[p.profile].label.toLowerCase()}${p.top ? ', under the roof' : ''}`));
    text.append(head, el('p', 'call5__why', p.why.length ? `${p.why.join(', ').replace(/^./, (c) => c.toUpperCase())}.` : 'No need to call today.'));
    if (p.say.length) text.append(el('p', 'call5__say', p.say.join(' ')));
    const side = el('div', 'call5__side');
    const number = p.phone.replace(/[^\d+]/g, ''); if (number) { const a = el('a', 'btn', 'Call'); a.href = `tel:${number}`; a.title = p.phone; side.append(a); }
    if (real) { const x = el('button', 'call5__drop', '×'); x.type = 'button'; x.dataset.drop = p.i; x.setAttribute('aria-label', `Remove ${p.name}`); side.append(x); }
    li.append(tick, text, side); return li;
  }));
  $('[data-wipe]').hidden = !real;
}

/* ---------- The calendar and the window for other sites ---------- */

const FEED = `<div class="wrap feed"><div class="feed__cal" aria-hidden="true"><b class="feed__month"></b><i class="feed__day"></i><span class="feed__moves"></span></div>
  <div class="feed__copy"><header class="head5"><h2 id="feed-h">A calendar that renews itself</h2><p>Subscribe once. Four times a day the calendar gets a new plan for the next three days, and the phone rings when it is time for the window.</p></header>
    <div class="feed__row">${select('city', 'City', CITIES.map((c) => [c.id, c.name]).sort((a, b) => a[1].localeCompare(b[1])))}<a class="btn" data-sub>Subscribe</a><button type="button" class="btn btn--line" data-copy="feed">Copy the address</button></div>
    <p class="feed__small">For an ordinary bedroom on a middle floor, empty from 8 to 16. Some calendars ask for news only once a day, so three days are always inside. For your own room, use “Add to calendar” in <a href="../#card">the building</a>.</p></div>
  <div class="feed__site"><h3>For your own website</h3><p>A small window with today's plan for your city. Free, without cookies or trackers.</p><iframe title="Preview of the small window" loading="lazy" width="320" height="190"></iframe><button type="button" class="btn btn--line" data-copy="frame">Copy the code</button><p class="feed__said" role="status"></p></div></div>`;

const frameOf = (city) => `<iframe src="${SITE}widget/#city=${city}" title="When to open the window today" width="320" height="190" style="border:0" loading="lazy"></iframe>`;
function drawFeed(city) {
  const c = CITIES.find((x) => x.id === city) ?? CITIES[0]; $('[name=city]').value = c.id;
  $('[data-sub]').href = `${SITE.replace('https', 'webcal')}feeds/${c.id}.ics`;
  const frame = $('.feed__site iframe'); const src = new URL(`../widget/#city=${c.id}`, location.href).href; if (frame.src !== src) { const fresh = frame.cloneNode(); fresh.src = src; frame.replaceWith(fresh); }
}
function drawLeaf() {
  const { plan, steps } = planOf('anyone', 'middle'); const t = plan.day.hours[0].t * 1000; const f = (o) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: state.zone }).format(t);
  $('.feed__month').textContent = f({ month: 'long' }); $('.feed__day').textContent = f({ day: 'numeric' });
  $('.feed__moves').replaceChildren(...steps.slice(0, 3).map((s) => { const p = el('span'); p.append(el('b', '', s.start), ` ${WORDS.en.act[s.position]}`); return p; }));
}
const nearest = () => CITIES.map((c) => [c.id, Math.hypot(c.lat - state.place.lat, (c.lon - state.place.lon) * Math.cos((c.lat * Math.PI) / 180))]).reduce((a, b) => (b[1] < a[1] ? b : a))[0];

/* ---------- Everything together ---------- */

// The pages lie further down and take a moment to fit, so they wait until the door of the shop is open.
let laid = false;
function layPages() { if (laid) return; laid = true; drawSheet(); drawDoor(); }
function drawAll() { drawShop(); if (laid) { drawSheet(); drawDoor(); } else { setTimeout(layPages, 2600); onceVisible($('#sheet'), layPages, '0px'); } drawCalls(); drawLeaf(); }

function wire() {
  $('.scene').addEventListener('click', (event) => {
    const drawer = event.target.closest('[data-drawer]'); if (drawer) { mine.lang = drawer.dataset.drawer; save(); drawShop(); }
    if (event.target.closest('[data-one]')) printPages([mine.lang]);
  });
  $('.scene').addEventListener('change', (event) => { if (event.target.name === 'for') mine.profile = event.target.value; else if (event.target.name === 'floor') mine.level = event.target.value; else return; save(); drawShop(); drawSheet(); });
  $('#sheet').addEventListener('click', (event) => {
    const b = event.target.closest('[data-more], [data-less]'); if (b) { const l = b.dataset.more ?? b.dataset.less; mine.copies[l] = Math.min(40, Math.max(0, mine.copies[l] + (b.dataset.more ? 1 : -1))); save(); drawSheet(); if (b.disabled) $(`[data-more=${l}]`).focus(); }
    if (event.target.closest('[data-print]')) printPages(order());
  });
  $('#sheet').addEventListener('change', (event) => { if (event.target.name in { size: 1, paper: 1 }) { mine[event.target.name] = event.target.value; save(); drawSheet(); } });
  $('#shop').value = mine.shop;
  $('#door').addEventListener('input', (event) => { const { name, value } = event.target; if (name === 'shop') mine.shop = value.slice(0, 40); else mine.door[Number(name.at(-1))] = value; save(); drawDoor(); });
  $('[data-door]').addEventListener('click', async () => { const sheet = el('article', 'sign5 sign5--print'); sheet.append(fitSign(await makeSign())); printSheet(sheet); });
  $('.calls__form').addEventListener('submit', (event) => {
    event.preventDefault(); const f = event.target.elements; const name = f.who.value.trim(); if (!name) return;
    mine.people.push({ name: name.slice(0, 40), phone: f.tel.value.trim().slice(0, 24), profile: f.case.value, top: f.roof.checked, called: '' }); save(); event.target.reset(); f.who.focus(); drawCalls();
  });
  $('#calls').addEventListener('click', (event) => {
    const { called, drop } = event.target.closest('button')?.dataset ?? {};
    if (called !== undefined && mine.people.length) { const p = mine.people[Number(called)]; p.called = p.called === today() ? '' : today(); save(); drawCalls(); $(`[data-called="${called}"]`)?.focus(); }
    if (drop !== undefined) { mine.people.splice(Number(drop), 1); save(); drawCalls(); }
    if (event.target.closest('[data-wipe]') && confirm('Erase all names and numbers from this browser?')) { mine.people = []; save(); drawCalls(); }
  });
  $('[name=city]').addEventListener('change', (event) => drawFeed(event.target.value));
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const id = $('[name=city]').value; const text = b.dataset.copy === 'feed' ? `${SITE}feeds/${id}.ics` : frameOf(id);
    try { await navigator.clipboard.writeText(text); $('.feed__said').textContent = 'Copied.'; } catch { $('.feed__said').textContent = text; }
  }));
}

async function printPages(langs) {
  const bench = el('div', 'bench5'); document.body.append(bench); const size = mine.size; if (langs.length === 1) mine.size = '1';
  const pages = await makePages(langs, bench); mine.size = size;
  printSheet(pages); bench.remove();
}

openPlace(() => {
  $('.scene').insertAdjacentHTML('beforeend', SCENE);
  $('.scene h1').classList.add('shop__sign'); $('.shop__stage').append($('.scene h1')); $('.shop__sign').insertAdjacentHTML('afterbegin', CROSS);
  $('.scene').insertAdjacentHTML('afterend', `<section class="floor sheets" id="sheet" aria-labelledby="sheet-h">${slab('beams')}${SHEET}</section><section class="floor doorway" id="door" aria-labelledby="door-h">${slab('stone')}${DOOR}</section><section class="floor phone5" id="calls" aria-labelledby="calls-h">${slab('beams')}${CALLS}</section><section class="floor feeds" id="calendar" aria-labelledby="feed-h">${slab('stone')}${FEED}</section>`);
  wire();
  let city = null;
  subscribe((_, change) => {
    if (change !== 'day') return;
    plans.clear(); paintScene($('.scene'), state.series[state.start]); drawAll();
    const near = nearest(); if (near !== city) { city = near; drawFeed(near); }
  });
  let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (state.plan) drawShop(); }, 200); });
});
