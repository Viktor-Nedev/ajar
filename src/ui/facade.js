import { gsap } from 'gsap';
import { setHour, state } from '../store.js';
import { pic } from './art.js';
import { puffs } from './city.js';

export const STATE_NAMES = { closed: 'Keep it shut', ajar: 'Leave it ajar', open: 'Open it wide', burst: 'Air for 10 minutes' };
export const pad = (n) => String(n).padStart(2, '0');

// Who and what lives behind the glass, and where somebody grows geraniums. Decoration only.
const LIFE = { 2: 'cat', 5: 'tulips', 7: 'plant', 10: 'granny', 13: 'girl', 15: 'books', 19: 'lamp', 21: 'man' };
const FLOWERS = [1, 4, 8, 12, 17, 22];

/** Frame, glass, curtains and two leaves on hinges. The room on the second floor uses the same window. */
export const PANES = '<span class="win__curtain win__curtain--l"></span><span class="win__curtain win__curtain--r"></span>';
export const LEAVES = '<span class="win__leaf win__leaf--l"></span><span class="win__leaf win__leaf--r"></span>';

function windowMarkup(i) {
  return `<button type="button" class="win" style="--i:${i}" data-i="${i}" aria-pressed="false">
    <span class="win__hole">${LIFE[i] ? `<span class="win__life win__life--${LIFE[i]}">${pic(`in-${LIFE[i]}`, '', { eager: true })}</span>` : ''}${PANES}</span>
    ${LEAVES}${FLOWERS.includes(i) ? pic('flowers', 'win__flowers', { eager: true }) : ''}<span class="win__plate"></span></button>`;
}

const now = { eager: true };
const pigeon = (x) => `<span class="pigeon" style="left:${x}%">${pic('pigeon', '', now)}${pic('pigeon-peck', '', now)}</span>`;
const ROOF = `${pic('dish', 'roof__dish', now)}${pic('antenna', 'roof__antenna', now)}${pic('roof', 'house__pic', now)}<i class="glow glow--attic"></i>
  ${pic('cat-sit', 'roof__cat', now)}${pigeon(57)}${pigeon(62.5)}${pigeon(69)}<span class="roof__smoke">${puffs([[19.5, 0], [80.8, 0]])}</span>`;

// Two washing lines, a drainpipe and ivy. Places are in hundredths of the house width.
const LINES = [['M10 0Q36 3.400 62 0', [[1, 18.5], [6, 33.6], [7, 48.4]]], ['M8 0Q50 4.200 92 0', [[4, 17.6], [8, 33.5], [3, 49.2], [2, 63.4], [5, 79.4]]]];
const DECOR = `${pic('drainpipe', 'decor__pipe', now)}${pic('ivy', 'decor__ivy', now)}${LINES.map(([d, items], n) => `<div class="line line--${n + 1}"><svg viewBox="0 0 100 5" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#fbf3df" stroke-width=".28"/></svg>${items.map(([k, x], i) => pic(`wash-${k}`, 'washing', { ...now, style: `left:${x}%;--sag:${(1 - ((x - 50) / 50) ** 2).toFixed(2)};--w:-${(i * 1.3).toFixed(1)}s` })).join('')}</div>`).join('')}`;
const BASE = `${pic('ground', 'house__pic', now)}<i class="glow glow--shop"></i><i class="glow glow--shop2"></i>`;

export function buildHouse(root) {
  root.querySelector('.house__roof').innerHTML = ROOF;
  root.querySelector('.house__decor').innerHTML = DECOR;
  root.querySelector('.house__base').innerHTML = BASE;
  const box = root.querySelector('.house__windows');
  box.innerHTML = Array.from({ length: 24 }, (_, i) => windowMarkup(i)).join('');
  const pick = (event) => {
    const win = event.target.closest('.win');
    if (win) { stopTour(); setHour(Number(win.dataset.i)); }
  };
  box.addEventListener('click', pick);
  // One stop for the Tab key, arrows inside.
  box.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 6, ArrowUp: -6 }[event.key];
    const at = Number(event.target.closest('.win')?.dataset.i);
    if (!move || !(at + move >= 0 && at + move < 24)) return;
    event.preventDefault(); stopTour(); setHour(at + move); box.children[at + move].focus();
  });
  box.addEventListener('focusin', (event) => { if (event.target.matches(':focus-visible')) pick(event); });
  if (matchMedia('(hover: hover)').matches) box.addEventListener('pointerover', (event) => { if (!touring()) pick(event); });
}

export function lightAt(i) {
  const { plan } = state;
  if (plan.day.hours[i].sun.altitude > -3) return 'day';
  return plan.day.who[i].asleep ? 'dark' : 'lamp';
}

export function drawHouse(root) {
  const { plan } = state;
  root.querySelectorAll('.house .win').forEach((win, i) => {
    const hour = plan.day.hours[i];
    const position = plan.positions[i];
    win.dataset.state = position;
    win.dataset.light = lightAt(i);
    win.querySelector('.win__plate').textContent = pad(hour.clock);
    win.setAttribute('aria-label', `${pad(hour.clock)}:00. ${STATE_NAMES[position]}. Dust outside ${Math.round(hour.pm25)}, in the room ${Math.round(plan.run.hours[i].pm25)} micrograms.`);
  });
}

export function markHour(root) {
  root.querySelectorAll('.house .win').forEach((win, i) => { win.setAttribute('aria-pressed', String(i === state.hour)); win.tabIndex = i === state.hour ? 0 : -1; });
}

// A quick tour through the day when the page opens. Any touch ends it.
let tour = null;
export const touring = () => Boolean(tour);
export function stopTour() { if (tour) { tour.kill(); tour = null; } }
export function startTour(after) {
  stopTour();
  const clock = { h: 0 };
  tour = gsap.to(clock, {
    h: 23, duration: 7.5, ease: 'power1.inOut', delay: 0.5,
    onUpdate: () => setHour(Math.round(clock.h)),
    onComplete: () => { tour = null; setHour(0); after?.(); },
  });
}
