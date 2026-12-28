// The paper card: on screen, on the printer, as a picture and as calendar reminders.
import { gsap } from 'gsap';
import { localName } from '../data/openmeteo.js';
import { makeLink, SAVED_DAYS, state, subscribe } from '../store.js';
import { pad } from './facade.js';
import { makeCalendar } from './ics.js';
import { onceVisible, reduced } from './motion.js';

export const WORDS = {
  en: {
    locale: 'en-GB', title: 'Window card', for: 'For', from: 'From', to: 'to', at: 'At', now: 'Now', until: 'until',
    act: { closed: 'Shut the window', ajar: 'Leave it ajar', open: 'Open it wide', burst: 'Air 10 minutes, then shut' },
    allShut: 'Keep the window shut all day', who: { anyone: 'anyone', asthma: 'a child with asthma', older: 'an older person', baby: 'a newborn', heart: 'a heart or lung condition', pregnant: 'someone expecting a baby', hayfever: 'someone with hay fever' },
    fire: 'Stove, gas heater or fireplace? Never seal the room. Fit a carbon monoxide alarm.',
    child: 'Small children: fit a window guard first.', hot: 'Dangerous heat: spend the hot hours somewhere cooler and drink water.',
    sick: 'Worse breathing, confusion or fainting: call a doctor.', note: 'An estimate from a model, not medical advice.', stamp: ['Good for', 'one day'],
  },
  bg: {
    locale: 'bg-BG', title: 'План за прозореца', for: 'За', from: 'От', to: 'до', at: 'В', now: 'Сега', until: 'до',
    act: { closed: 'Затвори прозореца', ajar: 'Открехни го', open: 'Отвори широко', burst: 'Проветри 10 минути и затвори' },
    allShut: 'Дръж прозореца затворен цял ден', who: { anyone: 'всеки', asthma: 'дете с астма', older: 'възрастен човек', baby: 'новородено', heart: 'човек с болно сърце или бял дроб', pregnant: 'бременна', hayfever: 'човек със сенна хрема' },
    fire: 'Печка, газ или камина? Никога не уплътнявай стаята. Сложи датчик за въглероден оксид.',
    child: 'Малки деца: първо сложи предпазител на прозореца.', hot: 'Опасна жега: прекарай горещите часове на по-хладно и пий вода.',
    sick: 'По-тежко дишане, обърканост или припадък: обади се на лекар.', note: 'Това е оценка от модел, не медицински съвет.', stamp: ['Важи', 'един ден'],
  },
};
let lang = 'en';
let localPlace = null; // the city's name in the language of the card

/** Shutting the window after a 10-minute airing is part of the airing, not a separate job. */
const jobs = () => state.steps.filter((s, i, all) => !(s.position === 'closed' && all[i - 1]?.position === 'burst'));

/** Everything the card says, once, so that screen, print and picture always agree. */
export function cardContent(words = WORDS[lang]) {
  const { plan, steps, alerts, place, zone, settings } = state;
  const first = plan.day.hours[0].t;
  const date = new Intl.DateTimeFormat(words.locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: zone }).format(first * 1000);
  const allShut = steps.every((s) => s.position === 'closed');
  const has = (id) => alerts.some((a) => a.id === id);
  return {
    title: words.title, place: localPlace ?? place.name, date, who: `${words.for}: ${words.who[settings.profile]}`,
    hours: plan.positions.map((position, i) => ({ position, clock: plan.day.hours[i].clock })),
    steps: allShut ? [{ position: 'closed', time: '24 h', act: words.allShut }]
      : jobs().map((s, i) => ({ position: s.position, time: i === 0 ? words.now : s.start, act: words.act[s.position] })),
    care: [has('heat') && words.hot, words.fire, (settings.profile === 'baby' || settings.profile === 'asthma') && words.child, words.sick].filter(Boolean),
    note: words.note, stamp: words.stamp,
  };
}

const el = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };
const glyph = (position) => { const g = el('span', 'glyph'); g.dataset.state = position; g.setAttribute('aria-hidden', 'true'); g.append(el('i'), el('i')); return g; };

function draw() {
  const box = document.querySelector('#rx'); const c = cardContent();
  box.lang = lang;
  const head = el('header', 'rx__head');
  const words = el('div'); words.append(el('h3', '', c.title), el('p', '', `${c.place}, ${c.date}`), el('p', 'rx__who', c.who));
  head.append(el('span', 'rx__logo', 'Ajar'), words);
  const day = el('div', 'rx__day'); day.setAttribute('aria-hidden', 'true');
  c.hours.forEach((h, i) => { const cell = el('span', 'rx__hour'); cell.append(glyph(h.position), el('small', '', i % 3 === 0 ? pad(h.clock) : '')); day.append(cell); });
  const list = el('ol', 'rx__steps');
  c.steps.forEach((s) => { const li = el('li'); li.dataset.state = s.position; li.append(glyph(s.position), el('b', '', s.time), el('span', 'rx__act', s.act)); list.append(li); });
  const care = el('ul', 'rx__care'); care.append(...c.care.map((t) => el('li', '', t)));
  const stamp = el('div', 'rx__stamp'); stamp.setAttribute('aria-hidden', 'true'); stamp.append(el('b', '', c.stamp[0]), el('span', '', c.stamp[1]));
  const foot = el('footer', 'rx__foot'); foot.append(el('span', '', c.note), el('span', '', 'viktor-nedev.github.io/ajar'));
  box.replaceChildren(head, day, list, care, stamp, foot);
  box.classList.toggle('rx--long', c.steps.length > 6);
  box.style.setProperty('--grow', Math.min(1.7, Math.max(1, 8 / (c.steps.length + 1))).toFixed(2));
}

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
  const H = Math.max(1748, 640 + c.steps.length * rowH + careH + 190);
  canvas.width = W; canvas.height = H;
  const text = (t, x, y, font, colour = '#16213a', align = 'left') => { g.font = font; g.fillStyle = colour; g.textAlign = align; g.fillText(t, x, y); };
  const fit = (t, width, size) => { g.font = `800 ${size}px ${sign}`; return Math.min(size, (size * width) / g.measureText(t).width); };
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
  text(c.title, pad0 + 290, 180, `900 118px ${sign}`); text(`${c.place}, ${c.date}`, pad0 + 290, 240, `650 44px ${label}`);
  text(c.who, pad0, 330, `650 46px ${label}`, '#3a4560');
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
  text(c.note, pad0, H - 78, `650 34px ${label}`, '#3a4560'); text('viktor-nedev.github.io/ajar', W - pad0, H - 78, `650 34px ${label}`, '#3a4560', 'right');
  return canvas;
}

/** Reminders for every change of the window that is still ahead. */
export function reminders(words = WORDS[lang]) {
  const { plan } = state; const now = Date.now() / 1000;
  return jobs().filter((s) => s.from > 0 || s.position !== 'closed').map((s) => ({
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
const fileName = (ending) => `ajar-${state.place.name.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.${ending}`;

export function initCard() {
  const status = document.querySelector('.post__status');
  const say = (text) => { status.textContent = text; };
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    lang = b.dataset.lang; translate(); document.querySelectorAll('[data-lang]').forEach((o) => o.setAttribute('aria-pressed', String(o === b))); draw();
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
  subscribe((_, change) => { if (change === 'day') translate(); if (change === 'day' || change === 'plan') { draw(); say(''); } });
  if (state.plan) draw();
  if (!reduced) {
    const rx = document.querySelector('#rx'); gsap.set(rx, { clipPath: 'inset(100% -5% 0% -5%)', yPercent: -100 });
    onceVisible(document.querySelector('.post__box'), () => gsap.timeline()
      .to(rx, { clipPath: 'inset(0% -5% -5% -5%)', yPercent: 0, duration: 2.1, ease: 'steps(16)' })
      .set(rx, { clearProps: 'clipPath,transform' })
      .from('.rx__stamp', { scale: 2.6, autoAlpha: 0, duration: 0.35, ease: 'power4.in' }));
  }
}
