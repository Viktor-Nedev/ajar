// Four neighbours, one weather. Each door shows how that person's day would look.
import { DEFAULTS, planFor, setSettings, state, subscribe } from '../store.js';
import { onceVisible } from './motion.js';

export const PEOPLE = {
  mila: `<g><path d="M60 330c0-70 12-112 60-112s60 42 60 112z" fill="#e06a3c"/><path d="M98 226h44v18a22 22 0 0 1-44 0z" fill="#d59a72"/><circle cx="120" cy="176" r="50" fill="#e8b189"/><g fill="#3a2218"><circle cx="78" cy="150" r="24"/><circle cx="96" cy="126" r="26"/><circle cx="124" cy="118" r="28"/><circle cx="152" cy="130" r="25"/><circle cx="166" cy="154" r="21"/><circle cx="70" cy="176" r="18"/><circle cx="171" cy="180" r="17"/></g><circle cx="102" cy="180" r="5" fill="#231a18"/><circle cx="140" cy="180" r="5" fill="#231a18"/><path d="M106 202q14 12 28 0" fill="none" stroke="#9c4a34" stroke-width="5" stroke-linecap="round"/><path d="M168 262c24 4 30-10 26-34l-16 0c0 10-6 12-20 12z" fill="#e8b189"/><path d="M172 190h22v40h18v14h-40z" fill="#3f8fc9"/><path d="M168 178h30v14h-30z" fill="#eaf0f5"/><path d="M92 300h56v30H92z" fill="#f0c874"/><path d="M110 292l10-16 10 16z" fill="#f0c874"/></g>`,
  elena: `<g><path d="M44 330c0-78 20-108 76-108s76 30 76 108z" fill="#7a3550"/><path d="M84 236l36 46 36-46 10 94H74z" fill="#f2e7d4"/><circle cx="120" cy="100" r="24" fill="#d5d6de"/><circle cx="120" cy="172" r="52" fill="#ecc09b"/><path d="M66 172c-6-64 114-64 108 0-10-24-30-34-54-34s-44 10-54 34z" fill="#d5d6de"/><g fill="none" stroke="#2a3148" stroke-width="5"><circle cx="100" cy="178" r="16"/><circle cx="142" cy="178" r="16"/><path d="M116 176h10"/></g><circle cx="100" cy="179" r="4.500" fill="#2a2a30"/><circle cx="142" cy="179" r="4.500" fill="#2a2a30"/><path d="M104 206q17 11 34 0" fill="none" stroke="#9c4a34" stroke-width="5" stroke-linecap="round"/><g transform="translate(146 250)"><path d="M0 56c-4-34 10-46 26-46s28 14 24 46z" fill="#e0913f"/><circle cx="24" cy="4" r="19" fill="#e0913f"/><path d="M8-6l1-17 14 11zM40-6l-1-17-14 11z" fill="#e0913f"/><path d="M14 4q4 4 8 0M27 4q4 4 8 0" stroke="#5a2f14" stroke-width="3" fill="none" stroke-linecap="round"/><path class="tail" d="M48 54c22 0 24-18 14-30" stroke="#e0913f" stroke-width="9" fill="none" stroke-linecap="round"/></g></g>`,
  ada: `<g><path d="M46 330c0-74 20-106 74-106s74 32 74 106z" fill="#2f6b57"/><path d="M98 220h44v20a22 22 0 0 1-44 0z" fill="#8a5636"/><circle cx="120" cy="158" r="50" fill="#a36a44"/><path d="M66 176c-14-86 118-92 108 4-4 40 8 60 14 72-20 4-32-8-32-30 0-28 0-48-14-58-20 14-50 14-62 8-2 20 0 50-6 72-10 10-22 10-30 4 12-16 24-36 22-72z" fill="#1f1716"/><circle cx="104" cy="164" r="5" fill="#1a1210"/><circle cx="140" cy="164" r="5" fill="#1a1210"/><path d="M108 186q14 11 28 0" fill="none" stroke="#5c2618" stroke-width="5" stroke-linecap="round"/><g transform="rotate(-18 120 276)"><path d="M58 262c0-24 24-34 62-34s66 14 66 42-28 44-66 44-62-18-62-52z" fill="#fbf3e0"/><path d="M70 296c30 14 80 12 106-8" stroke="#e3cfa4" stroke-width="5" fill="none"/><circle cx="92" cy="258" r="25" fill="#b97f58"/><path d="M82 260q5 4 10 0M98 260q5 4 9 0" stroke="#3a1f14" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="96" cy="270" r="3" fill="#7c3524"/></g></g>`,
  petrov: `<g><path d="M40 330c0-78 22-110 80-110s80 32 80 110z" fill="#24406f"/><path d="M92 222h56l-28 50z" fill="#f7f1e1"/><path d="M116 240h9l6 58-11 14-10-14z" fill="#a8462c"/><circle cx="120" cy="170" r="52" fill="#e0a884"/><path d="M62 150c4-40 112-42 118-2l14 6c2 8-8 10-20 10H70c-10 0-14-6-8-14z" fill="#5d5346"/><path d="M96 200c8-12 18-10 24-4 6-6 16-8 24 4-10 4-16 6-24 2-8 4-14 2-24-2z" fill="#cfd0d6"/><circle cx="102" cy="180" r="5" fill="#231a18"/><circle cx="140" cy="180" r="5" fill="#231a18"/><path d="M186 330V262c0-22 30-22 30 0" fill="none" stroke="#7a4a24" stroke-width="10" stroke-linecap="round"/><circle cx="184" cy="262" r="15" fill="#e0a884"/></g>`,
};

export const NEIGHBOURS = [
  { id: 'mila', name: 'Mila, 7', about: 'Has asthma. Sleeps on the third floor, walks to school at eight.', colour: '#a8462c', set: { profile: 'asthma', people: 1, level: 'middle', away: true, awayFrom: 8, awayTo: 15, bed: 21, wake: 7 } },
  { id: 'elena', name: 'Grandma Elena, 81', about: 'Lives right under the roof and is home all day.', colour: '#1e4fa3', set: { profile: 'older', people: 1, level: 'top', away: false, bed: 22, wake: 6 } },
  { id: 'ada', name: 'Ada, 3 weeks', about: 'New to the building. Shares a room with her mother.', colour: '#7a3550', set: { profile: 'baby', people: 2, level: 'middle', away: false, bed: 22, wake: 7 } },
  { id: 'petrov', name: 'Mr Petrov, 67', about: 'A weak heart, a ground-floor flat, windows on the street side.', colour: '#2f6b57', set: { profile: 'heart', people: 1, level: 'ground', away: false, facing: 'west', bed: 23, wake: 7 } },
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
  box.innerHTML = NEIGHBOURS.map((n, i) => `<button type="button" class="door" role="radio" aria-checked="false" data-id="${n.id}" style="--door:${n.colour}" tabindex="${i ? -1 : 0}">
      <span class="door__frame"><span class="door__room" aria-hidden="true"><svg viewBox="0 0 240 330">${PEOPLE[n.id]}</svg></span>
      <span class="door__leaf" aria-hidden="true"><i></i><i></i><b>${i + 7}</b><u></u></span><span class="door__bell" aria-hidden="true"></span></span>
      <span class="door__name">${n.name}</span><span class="door__about">${n.about}</span>
      <span class="door__strip" aria-hidden="true">${'<i></i>'.repeat(24)}</span><span class="door__plan">&nbsp;</span></button>`).join('');
  const doors = [...box.children];

  const mark = () => {
    const chosen = NEIGHBOURS.findIndex(matches);
    doors.forEach((door, i) => { door.setAttribute('aria-checked', String(i === chosen)); door.tabIndex = i === Math.max(chosen, 0) ? 0 : -1; });
  };
  const choose = (i) => { setSettings({ ...NEIGHBOURS[i].set }); doors[i].focus({ preventScroll: true }); };
  box.addEventListener('click', (event) => { const door = event.target.closest('.door'); if (door) choose(doors.indexOf(door)); });
  box.addEventListener('keydown', (event) => {
    const at = doors.indexOf(document.activeElement);
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1 }[event.key];
    if (to === undefined || at < 0) return;
    event.preventDefault(); choose((to + doors.length) % doors.length);
  });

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
