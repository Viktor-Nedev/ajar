// The paper card: on screen, on the printer, as a picture and as calendar reminders.
import { gsap } from 'gsap';
import { localName } from '../data/openmeteo.js';
import { makeLink, SAVED_DAYS, setWhatIf, state, subscribe } from '../store.js';
import { TRY } from './flat.js';
import { LANGUAGES, WORDS } from '../i18n/words.js';
import { pad } from './facade.js';
import { cardOf, fillCard, jobsOf } from './paper.js';
import { makeCalendar } from './ics.js';
import { onceVisible, reduced } from './motion.js';
import { pic } from './art.js';
import { qrPaint, qrSvg } from './qr.js';

let lang = 'en';
let localPlace = null; // the city's name in the language of the card

const cardContent = (words = WORDS[lang]) => cardOf(state, words, localPlace ?? state.place.name);
let withCode = true;
const draw = () => {
  let code; if (withCode) { code = Object.assign(document.createElement('span'), { className: 'rx__code', innerHTML: qrSvg(makeLink(), { level: 'L' }) }); }
  const box = document.querySelector('#rx'); fillCard(box, cardContent(), lang, code); box.classList.toggle('rx--code', withCode);
};

/** A6 at 300 dpi, drawn by hand so that it looks the same everywhere. */
export async function drawPicture() {
  await document.fonts.ready;
  const c = cardContent(); const W = 1240; const pad0 = 84;
  const sign = "'Sofia Sans Extra Condensed Variable'"; const label = "'Sofia Sans Condensed Variable'";
  const rowH = Math.max(94, Math.min(150, 900 / c.steps.length));
  const canvas = document.createElement('canvas'); const g = canvas.getContext('2d');
  const wrap = (text, width) => {
    const lines = ['']; for (const word of text.split(' ')) { const next = `${lines.at(-1)} ${word}`.trim(); if (g.measureText(next).width > width && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; }
    return lines;
  };
  g.font = `650 40px ${label}`;
  const care = c.care.map((t) => wrap(t, W - 2 * pad0 - 40));
  const careH = care.flat().length * 50 + care.length * 14 + 44;
  const codeH = withCode ? 260 : 0; const H = Math.max(1748, 640 + c.steps.length * rowH + careH + codeH + 190);
  canvas.width = W; canvas.height = H;
  const text = (t, x, y, font, colour = '#16213a', align = 'left') => { g.font = font; g.fillStyle = colour; g.textAlign = align; g.fillText(t, x, y); };
  const fit = (t, width, size, face = sign, weight = 800) => { g.font = `${weight} ${size}px ${face}`; return Math.min(size, (size * width) / g.measureText(t).width); };
  const window = (x, y, w, h, position) => {
    g.fillStyle = position === 'closed' ? '#1e4fa3' : '#ffc45c'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#16213a'; g.lineWidth = Math.max(3, w * 0.07); g.strokeRect(x, y, w, h);
    g.fillStyle = position === 'closed' ? '#1e4fa3' : '#fff';
    const leaf = (left, open) => {
      const dir = left ? 1 : -1; const x0 = left ? x : x + w; const reach = open ? w * 0.2 : w / 2;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + dir * reach, y + (open ? h * 0.1 : 0)); g.lineTo(x0 + dir * reach, y + h - (open ? h * 0.1 : 0)); g.lineTo(x0, y + h); g.closePath(); g.fill(); g.stroke();
    };
    leaf(true, position === 'open' || position === 'burst'); leaf(false, position !== 'closed');
  };
  g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#16213a'; g.lineWidth = 8; g.strokeRect(34, 34, W - 68, H - 68);
  g.fillStyle = '#1e4fa3'; g.beginPath(); g.roundRect(pad0, 90, 250, 168, 24); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.roundRect(pad0 + 12, 102, 226, 144, 16); g.stroke();
  text('Ajar', pad0 + 125, 218, `900 132px ${sign}`, '#fff', 'center');
  const room = W - 2 * pad0 - 290; const under = `${c.place}, ${c.date}`;
  text(c.title, pad0 + 290, 180, `900 ${fit(c.title, room, 118, sign, 900)}px ${sign}`); text(under, pad0 + 290, 240, `650 ${fit(under, room, 44, label, 650)}px ${label}`);
  text(c.who, pad0, 330, `650 ${fit(c.who, W - 2 * pad0, 46, label, 650)}px ${label}`, '#3a4560');
  const cell = (W - 2 * pad0) / 12;
  c.hours.forEach((h, i) => { const x = pad0 + (i % 12) * cell; const y = 372 + Math.floor(i / 12) * 122; window(x + 14, y, cell - 32, 66, h.position); if (i % 3 === 0) text(pad(h.clock), x + 14 + (cell - 32) / 2, y + 104, `700 34px ${label}`, '#3a4560', 'center'); });
  let y = 636;
  c.steps.forEach((s) => {
    g.strokeStyle = 'rgb(22 33 58 / .22)'; g.lineWidth = 3; g.beginPath(); g.moveTo(pad0, y); g.lineTo(W - pad0, y); g.stroke();
    window(pad0 + 6, y + rowH * 0.18, rowH * 0.5, rowH * 0.64, s.position);
    const size = Math.min(100, rowH * 0.74);
    text(s.time, pad0 + 130, y + rowH / 2 + size * 0.33, `900 ${size}px ${sign}`); const act = fit(s.act, W - 2 * pad0 - 400, size * 0.86);
    text(s.act, pad0 + 400, y + rowH / 2 + size * 0.33, `800 ${act}px ${sign}`);
    y += rowH;
  });
  y += 24; g.fillStyle = '#f7dfa8'; g.fillRect(pad0, y, W - 2 * pad0, careH); y += 58;
  care.forEach((lines) => { g.fillStyle = '#a8462c'; g.fillRect(pad0 + 18, y - 24, 14, 14); lines.forEach((t) => { text(t, pad0 + 48, y, `650 40px ${label}`); y += 50; }); y += 14; });
  if (withCode) { qrPaint(g, makeLink(), W - pad0 - 230, H - 350, 230, 'L'); g.font = `650 42px ${label}`; wrap(WORDS[lang].scan, W - 2 * pad0 - 300).forEach((t, i) => text(t, pad0, H - 250 + i * 50, `650 42px ${label}`)); }
  text(c.note, pad0, H - 78, `650 34px ${label}`, '#3a4560'); text('viktor-nedev.github.io/ajar', W - pad0, H - 78, `650 34px ${label}`, '#3a4560', 'right');
  return canvas;
}

/** Reminders for every change of the window that is still ahead. */
export function reminders(words = WORDS[lang]) {
  const { plan } = state; const now = Date.now() / 1000;
  return jobsOf(state.steps).filter((s) => s.from > 0 || s.position !== 'closed').map((s) => ({
    start: plan.day.hours[s.from].t, minutes: s.position === 'burst' ? 10 : 15, title: words.act[s.position], text: `${words.note} https://viktor-nedev.github.io/ajar/`,
  })).filter((e) => e.start > now - 3600);
}

/** Ask for the city's local name, and quietly keep the English one if there is no answer. */
async function translate() {
  localPlace = null;
  if (lang === 'en') return;
  const { place, savedId } = state;
  const name = SAVED_DAYS.find((d) => d.id === savedId)?.[lang] ?? await localName(place, lang).catch(() => null);
  if (name && place === state.place && lang !== 'en') { localPlace = name; draw(); }
}

const save = (blob, name) => {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 4000);
};
const letter = (c, colour, x, y, turn) => `<b class="toy5" style="left:${x}%;top:${y}%;color:${colour};rotate:${turn}deg">${c}</b>`;
/** A sheet of paper and the magnet that holds it. They move together. */
const paper = (kind, x, y, turn, magnet, inside) => `<span class="toy5 toy5--${kind}" style="left:${x}%;top:${y}%;rotate:${turn}deg">${inside}${pic(magnet, 'toy5__hold')}</span>`;
const FRIDGE = `<div class="fridge__top">${pic('fr-handle', 'fridge__handle')}<p class="fridge__brand" aria-hidden="true">Ajar</p>
    <div class="magnets" role="group" aria-label="Language of the card">${LANGUAGES.map((id) => `<button type="button" class="magnet" data-lang="${id}" lang="${id}" aria-pressed="${id === 'en'}">${WORDS[id].name}</button>`).join('')}</div></div>
  <div class="fridge__door">${pic('fr-handle', 'fridge__handle')}<div class="fridge__card"><article class="rx" id="rx" aria-label="Your window card"></article>${pic('pin-red', 'fridge__pin fridge__pin--l')}${pic('pin-blue', 'fridge__pin fridge__pin--r')}</div>
    <div class="fridge__toys" aria-hidden="true">${letter('A', '#a8462c', 8, 1, -9)}${letter('J', '#1e4fa3', 30, 2.5, 6)}${letter('A', '#d98a14', 50, 0.5, 11)}${letter('R', '#2f6b57', 74, 2.5, -6)}
      ${paper('cat', 0, 12, 4, 'mag-house', `${pic('lost-cat')}<em>Found him!</em>`)}${paper('drawing', 24, 45, -3, 'mag-lemon', pic('kid-drawing'))}${paper('note', 0, 70, 2, 'mag-tomato', '<em>bread<br />milk<br />call Grandma<br />window at <u></u></em>')}
      ${pic('mag-cat', 'toy5 toy5--magnet', { style: 'left:77%;top:21%' })}${pic('mag-lavender', 'toy5 toy5--magnet', { style: 'left:1%;top:50%' })}</div></div>
  <div class="fridge__feet" aria-hidden="true"><i></i><i></i></div>`;

/** The letters, the cat and the note can be pushed around, like on any fridge. */
function playWithMagnets(box) {
  let held = null; let from = null;
  box.addEventListener('pointerdown', (event) => { held = event.target.closest('.toy5'); if (!held) return; event.preventDefault(); held.setPointerCapture(event.pointerId); const [x = 0, y = 0] = (held.style.translate || '0px 0px').split(' ').map(parseFloat); from = [event.clientX - x, event.clientY - y]; held.classList.add('is-held'); });
  box.addEventListener('pointermove', (event) => { if (held?.hasPointerCapture(event.pointerId)) held.style.translate = `${event.clientX - from[0]}px ${event.clientY - from[1]}px`; });
  const drop = () => { held?.classList.remove('is-held'); held = null; };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
}

/** The size of the sheet goes into the print dialogue by itself. */
const SHEETS = { a6: ['A6', '7mm'], a5: ['A5', '9mm'], a4: ['A4', '12mm'] };
function setSheet(id) {
  let style = document.querySelector('#sheet-size'); if (!style) { style = Object.assign(document.createElement('style'), { id: 'sheet-size' }); document.head.append(style); }
  const [size, margin] = SHEETS[id]; style.textContent = `@media print { @page { size: ${size} portrait; margin: ${margin}; } }`;
}

const fileName = (ending) => `ajar-${state.place.name.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.${ending}`;

export function initCard() {
  document.querySelector('.fridge').innerHTML = FRIDGE; playWithMagnets(document.querySelector('.fridge__toys')); setSheet('a6');
  document.querySelector('.post__sheet').addEventListener('change', (event) => { if (event.target.name === 'sheet') setSheet(event.target.value); if (event.target.name === 'code') { withCode = event.target.checked; draw(); } });
  // A card with a dinner in it that nobody is going to fry would be a wrong card.
  const tried = document.querySelector('.post__what');
  const drawTried = () => {
    const { events, cleaner } = state.whatIf; const names = TRY.filter(([id]) => (id === 'cleaner' ? cleaner > 0 : events.includes(id))).map(([, , text]) => text.replace(/^./, (c) => c.toLowerCase()));
    tried.hidden = !names.length; tried.querySelector('span').textContent = `This card counts on what you tried on the second floor: ${names.join(', ')}. The code and the link leave it out.`;
  };
  tried.querySelector('button').addEventListener('click', () => setWhatIf({ events: [], cleaner: 0 })); drawTried();
  const status = document.querySelector('.post__status');
  const say = (text) => { status.textContent = text; };
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    lang = b.dataset.lang; translate(); document.querySelectorAll('[data-lang]').forEach((o) => o.setAttribute('aria-pressed', String(o === b))); draw();
    const card = document.querySelector('.fridge__card'); card.classList.remove('is-new'); void card.offsetWidth; card.classList.add('is-new');
  }));
  const actions = {
    print: () => window.print(),
    png: async () => { const canvas = await drawPicture(); canvas.toBlob((blob) => { save(blob, fileName('png')); say('Saved as a picture. Send it to whoever needs it.'); }); },
    ics: () => {
      if (!state.live) { say('This is a day from the archive. Pick your own city at the top to get reminders for today.'); return; }
      const events = reminders();
      if (!events.length) { say('Nothing to remind you of: the window stays shut all day.'); return; }
      save(new Blob([makeCalendar(events, { name: `Ajar, ${state.place.name}` })], { type: 'text/calendar' }), fileName('ics'));
      say(`${events.length === 1 ? 'One reminder' : `${events.length} reminders`} saved. Open the file to add ${events.length === 1 ? 'it' : 'them'} to your calendar.`);
    },
    link: async () => {
      const link = makeLink();
      try { await navigator.clipboard.writeText(link); say('Link copied. It holds the city and your answers about the room, so share it with people you trust.'); } catch { say(link); }
    },
  };
  document.querySelectorAll('[data-card]').forEach((b) => b.addEventListener('click', () => actions[b.dataset.card]()));
  subscribe((_, change) => { if (change === 'day') translate(); if (change === 'day' || change === 'plan') { draw(); say(''); note(); drawTried(); } });
  const note = () => { const s = state.steps.find((x) => x.position !== 'closed'); document.querySelector('.toy5--note u').textContent = s ? s.start : '?'; };
  if (state.plan) { draw(); note(); }
  if (!reduced) {
    const card = document.querySelector('.fridge__card'); gsap.set(card, { autoAlpha: 0 });
    onceVisible(document.querySelector('.fridge__door'), () => gsap.timeline()
      .fromTo(card, { autoAlpha: 0, y: -60, rotate: -7, scale: 1.12 }, { autoAlpha: 1, y: 0, rotate: 0, scale: 1, duration: 0.7, ease: 'power3.out' })
      .from('.fridge__pin', { scale: 2.4, autoAlpha: 0, duration: 0.28, stagger: 0.14, ease: 'power4.in' })
      .from('.rx__stamp', { scale: 2.6, autoAlpha: 0, duration: 0.35, ease: 'power4.in' })
      .set(card, { clearProps: 'all' }));
  }
}
