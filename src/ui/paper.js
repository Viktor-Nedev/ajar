// The window card as data and as an element. The card on the fridge and the cards from the pharmacy are the same one.
import { pad } from './facade.js';

const el = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };

/** Shutting the window after a 10-minute airing is part of the airing, not a separate job. */
export const jobsOf = (steps) => steps.filter((s, i, all) => !(s.position === 'closed' && all[i - 1]?.position === 'burst'));

/** Everything the card says, once, so that screen, print and picture always agree. `hour: true` prints the hour in place of "Now". */
export function cardOf({ plan, steps, alerts, zone, settings }, words, name, { hour = false } = {}) {
  const first = plan.day.hours[0].t;
  const date = new Intl.DateTimeFormat(words.locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: zone }).format(first * 1000);
  const has = (id) => alerts.some((a) => a.id === id);
  return {
    title: words.title, place: name, date, who: `${words.for}: ${words.who[settings.profile]}`,
    hours: plan.positions.map((position, i) => ({ position, clock: plan.day.hours[i].clock })),
    steps: steps.every((s) => s.position === 'closed') ? [{ position: 'closed', time: '24 h', act: words.allShut }]
      : jobsOf(steps).map((s, i) => ({ position: s.position, time: i === 0 && words.now && !hour ? words.now : s.start, act: words.act[s.position] })),
    care: [has('heat') && words.hot, words.fire, (settings.profile === 'baby' || settings.profile === 'asthma') && words.child, words.sick].filter(Boolean),
    note: words.note, stamp: words.stamp,
  };
}

const glyph = (position) => { const g = el('span', 'glyph'); g.dataset.state = position; g.setAttribute('aria-hidden', 'true'); g.append(el('i'), el('i')); return g; };

/** Fills `box` with the card. `extra` is an element for the foot, for example a QR code. */
export function fillCard(box, c, lang, extra) {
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
  const foot = el('footer', 'rx__foot'); if (extra) foot.append(extra); foot.append(el('span', '', c.note), el('span', '', 'viktor-nedev.github.io/ajar'));
  box.replaceChildren(head, day, list, care, stamp, foot);
  box.classList.toggle('rx--long', c.steps.length > 6);
  box.style.setProperty('--grow', Math.min(1.7, Math.max(1, 8 / (c.steps.length + 1))).toFixed(2));
}
