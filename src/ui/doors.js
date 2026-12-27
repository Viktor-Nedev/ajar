// Four neighbours, one weather. Each door shows how that person's day would look.
import { DEFAULTS, planFor, setSettings, state, subscribe } from '../store.js';
import { art, pic } from './art.js';
import { onceVisible } from './motion.js';

export const NEIGHBOURS = [
  { id: 'mila', name: 'Mila, 7', about: 'Has asthma. Sleeps on the third floor, walks to school at eight.', set: { profile: 'asthma', people: 1, level: 'middle', away: true, awayFrom: 8, awayTo: 15, bed: 21, wake: 7 } },
  { id: 'elena', name: 'Grandma Elena, 81', about: 'Lives right under the roof and is home all day.', set: { profile: 'older', people: 1, level: 'top', away: false, bed: 22, wake: 6 } },
  { id: 'ada', name: 'Ada, 3 weeks', about: 'New to the building. Shares a room with her mother.', set: { profile: 'baby', people: 2, level: 'middle', away: false, bed: 22, wake: 7 } },
  { id: 'petrov', name: 'Mr Petrov, 67', about: 'A weak heart, a ground-floor flat, windows on the street side.', set: { profile: 'heart', people: 1, level: 'ground', away: false, facing: 'west', bed: 23, wake: 7 } },
];

const matches = (n) => Object.entries(n.set).every(([key, value]) => state.settings[key] === value);

/** "Air for 10 minutes at 13:00, tilt 17:00 to 19:00" in few words, from a list of positions. */
export function inShort(positions, hours) {
  const names = { open: 'open', ajar: 'ajar', burst: '10 min at' };
  const pad = (h) => `${String(h % 24).padStart(2, '0')}:00`;
  const parts = [];
  for (let i = 0; i < positions.length;) {
    let j = i + 1;
    while (j < positions.length && positions[j] === positions[i] && positions[i] !== 'burst') j++;
    if (positions[i] === 'burst') parts.push(`10 minutes at ${pad(hours[i].clock)}`);
    else if (positions[i] !== 'closed') parts.push(j - i === 24 ? `${names[positions[i]]} all day` : `${names[positions[i]]} ${pad(hours[i].clock)} to ${pad(hours[j - 1].clock + 1)}`);
    i = j;
  }
  if (!parts.length) return 'Shut all day.';
  const text = parts.join(', ');
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}

export function initDoors() {
  const box = document.querySelector('.doors');
  box.innerHTML = NEIGHBOURS.map((n, i) => `<button type="button" class="door" aria-pressed="false" data-id="${n.id}">
      <span class="door__frame" aria-hidden="true"><span class="door__room">${pic(n.id)}${pic(`${n.id}-2`)}</span>${pic(`case-${n.id}`, 'door__case')}
      <span class="door__leaf" style="background-image:url(${art(`leaf-${n.id}`)})"><b>${i + 7}</b></span></span>
      <span class="door__card"><span class="door__name">${n.name}</span><span class="door__about">${n.about}</span>
      <span class="door__strip" aria-hidden="true">${'<i></i>'.repeat(24)}</span><span class="door__plan">&nbsp;</span></span></button>`).join('');
  const doors = [...box.children];

  const KEYS = [...new Set(NEIGHBOURS.flatMap((n) => Object.keys(n.set)))];
  let opened = -1; let own = null; // whose door is open, and what the visitor had answered before that
  const mark = () => {
    opened = NEIGHBOURS.findIndex(matches);
    if (opened < 0) own = null;
    doors.forEach((door, i) => door.setAttribute('aria-pressed', String(i === opened)));
  };
  /** A click opens a door, one more click shuts it and brings the visitor's own room back. */
  const ring = (i) => {
    const shut = i === opened;
    own ??= opened < 0 ? { ...state.settings } : DEFAULTS;
    const mine = Object.fromEntries(KEYS.map((key) => [key, own[key]]));
    doors[i].classList.toggle('is-shut', shut);
    setSettings(shut ? mine : { ...mine, ...NEIGHBOURS[i].set });
  };
  box.addEventListener('click', (event) => { const door = event.target.closest('.door'); if (door) ring(doors.indexOf(door)); });
  doors.forEach((door) => door.addEventListener('pointerleave', () => door.classList.remove('is-shut')));

  // Four extra plans are worth a moment of work, so wait until somebody looks.
  let run = 0;
  const work = async () => {
    const mine = ++run;
    for (const [i, n] of NEIGHBOURS.entries()) {
      await new Promise((next) => { setTimeout(next, 30); });
      if (mine !== run) return;
      const plan = planFor({ ...DEFAULTS, ...n.set });
      doors[i].querySelector('.door__plan').textContent = inShort(plan.positions, plan.day.hours);
      [...doors[i].querySelector('.door__strip').children].forEach((el, h) => { el.dataset.state = plan.positions[h]; });
    }
  };
  onceVisible(box, () => { work(); subscribe((_, change) => { if (change === 'day') work(); }); }, '300px 0px');
  subscribe((_, change) => { if (change === 'plan' || change === 'day') mark(); });
  if (state.plan) mark();
}
