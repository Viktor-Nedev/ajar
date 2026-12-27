import { gsap } from 'gsap';
import { setHour, state } from '../store.js';

export const STATE_NAMES = { closed: 'Keep it shut', ajar: 'Leave it ajar', open: 'Open it wide', burst: 'Air for 10 minutes' };
export const pad = (n) => String(n).padStart(2, '0');

// Who and what lives behind the glass. Decoration only.
const LIFE = {
  2: '<svg viewBox="0 0 60 50"><path d="M20 50c-3-16 2-24 10-24s13 8 10 24z" fill="#1c1a24"/><circle cx="30" cy="21" r="9" fill="#1c1a24"/><path d="M22 16l1-10 7 6zM38 16l-1-10-7 6z" fill="#1c1a24"/><g fill="#ffd257"><circle cx="26.500" cy="20" r="1.700"/><circle cx="33.500" cy="20" r="1.700"/></g><path class="tail" d="M40 48c12 0 12-10 8-16" fill="none" stroke="#1c1a24" stroke-width="4" stroke-linecap="round"/></svg>',
  7: '<svg viewBox="0 0 60 50"><path d="M22 36h16l-3 14H25z" fill="#a8462c"/><path d="M30 38C12 34 10 20 14 12c8 4 14 12 16 26 0-18 6-28 14-32 6 12 0 26-14 32z" fill="#4c8a58"/><path d="M30 38c-2-14-2-22 0-30 4 8 3 20 0 30z" fill="#6aa86a"/></svg>',
  10: '<svg viewBox="0 0 60 50"><path d="M10 50c0-16 8-22 20-22s20 6 20 22z" fill="#8d3b4a"/><circle cx="30" cy="17" r="10" fill="#e9b98f"/><path d="M19 17c0-12 22-14 22 0-4-5-18-5-22 0z" fill="#d9d9df"/><circle cx="30" cy="5" r="4" fill="#d9d9df"/></svg>',
  15: '<svg viewBox="0 0 60 50"><rect x="8" y="42" width="44" height="8" fill="#6f4a2d"/><g><rect x="12" y="24" width="6" height="18" fill="#a8462c"/><rect x="19" y="20" width="5" height="22" fill="#1e4fa3"/><rect x="25" y="26" width="7" height="16" fill="#e3b04f"/><rect x="33" y="22" width="5" height="20" fill="#2f6b57"/><rect x="40" y="25" width="6" height="17" fill="#c9cbd6" transform="rotate(12 43 42)"/></g></svg>',
  19: '<svg viewBox="0 0 60 50"><path d="M30 0v14" stroke="#2a2a34" stroke-width="2"/><path d="M16 26c0-8 6-13 14-13s14 5 14 13z" fill="#e06a3c"/><circle cx="30" cy="27" r="4" fill="#fff2c4"/></svg>',
  21: '<svg viewBox="0 0 60 50"><path d="M14 50c0-14 6-19 16-19s16 5 16 19z" fill="#2f6b57"/><circle cx="30" cy="21" r="9" fill="#8a5a3a"/><path d="M20 22c-2-16 22-16 20 0 0-8-6-9-10-9s-10 2-10 9z" fill="#231c1a"/></svg>',
};

function windowMarkup(i) {
  return `<button type="button" class="win" style="--i:${i}" data-i="${i}" aria-pressed="false">
    <span class="win__hole"><span class="win__life">${LIFE[i] ?? ''}</span><span class="win__curtain win__curtain--l"></span><span class="win__curtain win__curtain--r"></span></span>
    <span class="win__leaf win__leaf--l"></span><span class="win__leaf win__leaf--r"></span><span class="win__sill"></span><span class="win__plate"></span></button>`;
}

const ROOF = `<svg viewBox="0 0 1060 150" preserveAspectRatio="none"><g fill="#8d4a34"><rect x="190" y="6" width="62" height="70"/><rect x="742" y="0" width="74" height="78"/></g><g fill="#6d3626"><rect x="182" y="2" width="78" height="12"/><rect x="734" y="-6" width="90" height="13"/><rect x="236" y="14" width="16" height="62"/><rect x="796" y="7" width="20" height="71"/></g>
  <path d="M96 58H964L1040 138H20z" fill="#a8462c"/><path d="M96 58H964l14 15H82z" fill="#c25a3a"/><g stroke="#8a3521" stroke-width="3" opacity=".6"><path d="M66 90H994M44 113H1016"/><path d="M150 58l-26 80M230 58l-20 80M310 58l-14 80M390 58l-9 80M470 58l-4 80M590 58l4 80M670 58l9 80M750 58l14 80M830 58l20 80M910 58l26 80" opacity=".5"/></g>
  <g><path d="M480 128V86c0-22 100-22 100 0v42z" fill="#efe6d0"/><path d="M494 128V92c0-13 72-13 72 0v36z" fill="#2c3d57"/><path d="M494 128V92c0-13 72-13 72 0v36z" fill="#ffd27a" style="opacity:var(--dark)"/><path d="M528 82h5v46h-5zM494 103h72v5h-72z" fill="#efe6d0"/></g>
  <path class="shade" d="M96 58H964L1040 138H20zM182 2h78v56h-78zM734-6h90v64h-90z"/><rect x="12" y="134" width="1036" height="16" fill="#efe6d0"/><rect x="12" y="144" width="1036" height="6" fill="#cdbf9f"/></svg>`;

const ROOF_LIFE = `<svg viewBox="0 0 1060 150"><g stroke="#28304a" stroke-width="4" fill="none"><path d="M350 62V-44M318-34h64M326-20h48M334-6h32"/><path d="M880 62V22"/></g><path d="M856 30c0-22 40-26 44-4-14 10-32 12-44 4z" fill="#dfe3ea" stroke="#28304a" stroke-width="3"/>
  <g fill="#565f78"><g transform="translate(604 38)"><g class="pigeon"><path d="M0 16c2-10 16-12 24-6l12 6-12 4c-8 4-20 4-24-4z"/><circle cx="3" cy="7" r="5"/><path d="M-6 8l5-2v4z" fill="#e0a13c"/></g></g><g transform="translate(652 38)"><g class="pigeon"><path d="M0 16c2-10 16-12 24-6l12 6-12 4c-8 4-20 4-24-4z"/><circle cx="3" cy="7" r="5"/><path d="M-6 8l5-2v4z" fill="#e0a13c"/></g></g><g transform="translate(430 38)"><g class="pigeon"><path d="M0 16c2-10 16-12 24-6l12 6-12 4c-8 4-20 4-24-4z"/><circle cx="3" cy="7" r="5"/><path d="M-6 8l5-2v4z" fill="#e0a13c"/></g></g></g>
  <g fill="#1c1a24"><path d="M130 60c-4-22 4-34 14-34s18 12 14 34z"/><circle cx="144" cy="20" r="11"/><path d="M134 14l1-13 9 8zM154 14l-1-13-9 8z"/><path class="tail" d="M156 56c18 2 20-12 14-24" fill="none" stroke="#1c1a24" stroke-width="6" stroke-linecap="round"/></g></svg>`;

// Balcony rails, washing, a drainpipe and ivy. Coordinates are in hundredths of the house width.
const DECOR = `<svg viewBox="0 0 100 92" preserveAspectRatio="none"><g fill="none" stroke="#1f2a44" stroke-width=".42"><path d="M2.300 0v92" stroke="#7d5a2a" stroke-width="1.100"/><path d="M1.500 20h1.700M1.500 46h1.700M1.500 72h1.700" stroke="#5a3d18" stroke-width=".9"/></g>
  <path d="M100 92V30c-2 4-1 8-3 11 2 4 0 8-2 12 3 3 1 8-1 12 2 4 1 9 0 13 1 5 0 9 1 14z" fill="#3c6b4a"/><path d="M100 92V44c-1.500 5 0 9-2 13 2 5 0 9-1 14 1 7 0 12 1 21z" fill="#558a5a"/>
  <g><path d="M11 64.200C36 66.800 62 66.800 90 64.200" fill="none" stroke="#f7f1e1" stroke-width=".25"/>${[
    [15.6, 64.8, 'M0 0h5.500l1 1.600-1.300.7v4.600H1V2.300l-1.300-.7z', '#c33d2e'], [31, 65.700, 'M0 0h4.600v6H0z', '#fff'], [46.5, 66, 'M0 0h2.600v5.200l1.600 1.400H1.300L0 5z', '#1e4fa3'],
    [61, 65.800, 'M0 0h5v5.500H0z', '#f0c874'], [76, 65.200, 'M0 0h4.800v3h-.4l-.4 4H2.800l-.4-3-.4 3H.8L.4 3H0z', '#2f6b57'],
  ].map(([x, y, d, fill]) => `<g transform="translate(${x} ${y})"><path class="washing" d="${d}" fill="${fill}"/></g>`).join('')}</g></svg>`;

const BASE = `<svg viewBox="0 0 1000 155" preserveAspectRatio="none"><g stroke="#6a5c48" stroke-width="3" opacity=".7"><path d="M0 48h1000M0 90h1000M0 130h1000M90 8v40M250 8v40M760 8v40M920 8v40M160 48v42M330 48v42M700 48v42M850 48v42"/></g>
  <rect x="418" y="14" width="164" height="141" fill="#efe6d0"/><rect x="434" y="30" width="132" height="125" fill="#2f6b57"/><path d="M500 30v125" stroke="#1f4c3e" stroke-width="5"/><g fill="#1f4c3e"><rect x="446" y="44" width="42" height="50"/><rect x="512" y="44" width="42" height="50"/></g><g fill="#ffd27a" style="opacity:calc(.25 + var(--dark)*.75)"><rect x="446" y="44" width="42" height="50"/><rect x="512" y="44" width="42" height="50"/></g><g fill="#c9a24a"><circle cx="492" cy="104" r="5"/><circle cx="508" cy="104" r="5"/></g>
  <g><rect x="606" y="52" width="34" height="60" rx="4" fill="#c9a24a"/><g fill="#16213a"><circle cx="623" cy="66" r="3.500"/><circle cx="623" cy="80" r="3.500"/><circle cx="623" cy="94" r="3.500"/></g></g>
  <rect x="60" y="22" width="270" height="110" fill="#22324f"/><rect x="60" y="22" width="270" height="110" fill="#ffd27a" style="opacity:calc(var(--dark)*.8)"/><path d="M44 10h302l16 34H28z" fill="#c33d2e"/><path d="M88 10h44l-4 34H72zM176 10h40l4 34h-48zM262 10h42l16 34h-50z" fill="#fff"/><g fill="#7a4a24"><rect x="78" y="104" width="234" height="28"/></g><g><circle cx="110" cy="98" r="12" fill="#e8582c"/><circle cx="136" cy="98" r="12" fill="#f0a030"/><circle cx="172" cy="98" r="12" fill="#5b9a4a"/><circle cx="198" cy="98" r="12" fill="#5b9a4a"/><circle cx="236" cy="98" r="12" fill="#c33d2e"/><circle cx="262" cy="98" r="12" fill="#c33d2e"/><circle cx="288" cy="98" r="12" fill="#f0a030"/></g>
  <rect x="690" y="30" width="250" height="102" fill="#22324f"/><rect x="690" y="30" width="250" height="102" fill="#ffd27a" style="opacity:calc(var(--dark)*.6)"/><path d="M815 30v102M690 74h250" stroke="#efe6d0" stroke-width="6"/><path d="M720 132V98h70v34z" fill="#2f6b57"/><path d="M850 132c0-30 60-30 60 0z" fill="#a8462c"/></svg>`;

export function buildHouse(root) {
  root.querySelector('.house__roof').innerHTML = ROOF + ROOF_LIFE;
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
  root.querySelectorAll('.win').forEach((win, i) => {
    const hour = plan.day.hours[i];
    const position = plan.positions[i];
    win.dataset.state = position;
    win.dataset.light = lightAt(i);
    win.querySelector('.win__plate').textContent = pad(hour.clock);
    win.setAttribute('aria-label', `${pad(hour.clock)}:00. ${STATE_NAMES[position]}. Dust outside ${Math.round(hour.pm25)}, in the room ${Math.round(plan.run.hours[i].pm25)} micrograms.`);
  });
}

export function markHour(root) {
  root.querySelectorAll('.win').forEach((win, i) => { win.setAttribute('aria-pressed', String(i === state.hour)); win.tabIndex = i === state.hour ? 0 : -1; });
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
