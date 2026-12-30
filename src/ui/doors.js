// Six neighbours, one weather. Each door shows how that person's day would look, whoever opens says why,
// and any two of them can be laid side by side.
import { deg } from '../data/units.js';
import { DEFAULTS, planFor, setSettings, state, subscribe } from '../store.js';
import { art, pic } from './art.js';
import { onceVisible } from './motion.js';
import { makeSteps } from '../engine/explain.js';
import { hoursApart, whyDifferent } from '../engine/compare.js';

export const NEIGHBOURS = [
  { id: 'mila', name: 'Mila, 7', short: 'Mila', says: 'I have an inhaler in my backpack.', about: 'Has asthma. Sleeps on the third floor, walks to school at eight.', set: { profile: 'asthma', people: 1, level: 'middle', away: true, awayFrom: 8, awayTo: 15, bed: 21, wake: 7 } },
  { id: 'elena', name: 'Grandma Elena, 81', short: 'Elena', says: 'I live right under the roof. You feel every degree up here.', about: 'Lives right under the roof and is home all day.', set: { profile: 'older', people: 1, level: 'top', away: false, bed: 22, wake: 6 } },
  { id: 'ada', name: 'Ada, 3 weeks', short: 'Ada', says: 'Quiet, please. She has just fallen asleep.', about: 'New to the building. Shares a room with her mother.', set: { profile: 'baby', people: 2, level: 'middle', away: false, bed: 22, wake: 7 } },
  { id: 'petrov', name: 'Mr Petrov, 67', short: 'Mr Petrov', says: 'My doctor told me to mind the dust.', about: 'A weak heart, a ground-floor flat, windows on the street side.', set: { profile: 'heart', people: 1, level: 'ground', away: false, facing: 'west', bed: 23, wake: 7 } },
  { id: 'iva', name: 'Iva, seven months pregnant', short: 'Iva', says: 'Two of us breathe through this one window.', about: 'Two months to go. Works from the kitchen table, sleeps badly when it is warm.', set: { profile: 'pregnant', people: 2, level: 'middle', away: false, bed: 22, wake: 7 } },
  { id: 'niko', name: 'Niko, 21', short: 'Niko', says: 'It is not a cold, it is the birch outside.', about: 'A student with hay fever. Out from nine to five, up until midnight.', set: { profile: 'hayfever', people: 1, level: 'middle', away: true, awayFrom: 9, awayTo: 17, bed: 0, wake: 8 } },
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
  const saying = document.querySelector('.saying');

  const KEYS = [...new Set(NEIGHBOURS.flatMap((n) => Object.keys(n.set)))];
  let opened = -1; let own = null; // whose door is open, and what the visitor had answered before that
  const mark = () => {
    opened = NEIGHBOURS.findIndex(matches);
    if (opened < 0) own = null;
    doors.forEach((door, i) => door.setAttribute('aria-pressed', String(i === opened)));
    speak();
  };
  /** Whoever stands in the open door says what they do today, and why. */
  const speak = () => {
    saying.dataset.open = String(opened); saying.style.setProperty('--at', `${((opened + 0.5) / NEIGHBOURS.length) * 100}%`);
    if (opened < 0) { saying.innerHTML = '<p>Ring a bell. Whoever opens tells you what they do today.</p>'; return; }
    const steps = state.steps.filter((s) => s.position !== 'closed'); const first = steps[0] ?? state.steps[0];
    const when = { burst: `at ${first.start} I air for ten minutes`, ajar: `from ${first.start} to ${first.end} my window is ajar`, open: `from ${first.start} to ${first.end} my window is wide open`, closed: 'my window stays shut all day' }[first.position];
    const text = document.createElement('p'); text.append(Object.assign(document.createElement('b'), { textContent: NEIGHBOURS[opened].says }), ` ${state.live ? 'Today' : 'On this day,'} ${when}. ${first.text}`);
    saying.replaceChildren(text); saying.classList.remove('is-new'); void saying.offsetWidth; saying.classList.add('is-new');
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

  // Six extra plans are worth a moment of work, so wait until somebody looks.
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
  const duo = initDuo();
  onceVisible(box, () => { if (state.series) { work(); duo(); } subscribe((_, change) => { if (change === 'day') { work(); duo(); } else if (change === 'plan') duo('you'); }); }, '300px 0px');
  subscribe((_, change) => { if (change === 'plan' || change === 'day') mark(); });
  if (state.plan) mark();
}

/* ---------- Two of them, side by side ---------- */

const pad = (h) => String(h % 24).padStart(2, '0');
function initDuo() {
  const root = document.querySelector('.duo'); const people = [{ id: 'you', name: 'You', short: 'You' }, ...NEIGHBOURS];
  const options = people.map((n) => `<option value="${n.id}">${n.name}</option>`).join('');
  root.innerHTML = `<h3>Two flats, one sky</h3><div class="duo__pick"><label><span class="sr">First</span><select name="a">${options}</select></label><i aria-hidden="true">and</i><label><span class="sr">Second</span><select name="b">${options}</select></label></div>
    <div class="duo__bars" aria-hidden="true"></div><p class="duo__say" role="status"></p><ul class="duo__why"></ul>
    <table class="duo__table"><thead><tr><td></td><th scope="col"></th><th scope="col"></th></tr></thead><tbody></tbody></table>`;
  const pick = { a: root.querySelector('[name=a]'), b: root.querySelector('[name=b]') }; pick.a.value = 'mila'; pick.b.value = 'elena';
  const who = (id) => { const n = people.find((x) => x.id === id); return { ...n, name: n.short, set: n.id === 'you' ? state.settings : { ...DEFAULTS, ...n.set } }; };
  const draw = (only) => {
    if (!state.plan || (only === 'you' && pick.a.value !== 'you' && pick.b.value !== 'you')) return;
    const [a, b] = [who(pick.a.value), who(pick.b.value)]; const [p, q] = [a, b].map((x) => (x.id === 'you' ? state.plan : planFor(x.set)));
    const row = (plan, other, side) => plan.positions.map((x, i) => `<i class="duo__${side}${x !== other.positions[i] ? ' is-apart' : ''}" data-state="${x}"></i>`).join('');
    root.querySelector('.duo__bars').innerHTML = `<b>${a.name}</b><div>${row(p, q, 'up')}</div><em>${p.day.hours.slice(0, 24).map((h, i) => `<span>${i % 3 ? '' : pad(h.clock)}</span>`).join('')}</em><b>${b.name}</b><div>${row(q, p, 'down')}</div>`;
    const apart = hoursApart(p, q); const same = a.id === b.id;
    root.querySelector('.duo__say').textContent = same ? 'Pick two different people.' : apart ? `Same street, same weather, and in ${apart} of 24 hours their windows stand differently.` : 'Today both do the same. On other days they would not.';
    root.querySelector('.duo__why').replaceChildren(...(same ? [] : whyDifferent(a, b)).map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    [a, b].forEach((x, i) => { root.querySelectorAll('thead th')[i].textContent = x.name; });
    const rows = [['Dust they breathe, µg/m³', (s) => Math.round(s.pm25)], ['Warmest at night', (s) => deg(s.nightMax)], ['Hours in stale air', (s) => s.staleHours], ['Times at the window', (s) => s.actions]];
    root.querySelector('tbody').innerHTML = rows.map(([name, f]) => `<tr><th scope="row">${name}</th><td>${f(p.summary)}</td><td>${f(q.summary)}</td></tr>`).join('');
  };
  root.addEventListener('change', () => draw());
  return draw;
}
