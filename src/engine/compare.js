// Why do two people in the same weather get two different plans?
import { PROFILES } from './health.js';
import { PLAN_HOURS } from './planner.js';

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const NAMES = { pm25: 'Fine dust counts', heat: 'Heat counts', cold: 'Cold counts', pollen: 'Pollen counts', damp: 'Damp counts', stale: 'Stale air counts' };

/** Up to `most` reasons, the strongest first. `a` and `b` are { name, set } with the answers about the room. */
export function whyDifferent(a, b, most = 3) {
  const list = [];
  const one = (key, value) => (a.set[key] === value) !== (b.set[key] === value) && (a.set[key] === value ? a : b);
  const roof = one('level', 'top'); if (roof) list.push(`${roof.name} lives right under the roof. The sun heats it all day and it cools quickly at night.`);
  const ground = one('level', 'ground'); if (ground) list.push(`${ground.name} lives on the ground floor, where no window stays wide open at night or in an empty flat.`);
  const away = (x) => (x.set.away ? `${x.set.awayFrom}-${x.set.awayTo}` : '');
  if (away(a) !== away(b)) { const x = a.set.away ? a : b; list.push(`Nobody is in ${x.name === 'You' ? 'your' : `${x.name}'s`} room from ${pad(x.set.awayFrom)} to ${pad(x.set.awayTo)}, so those hours matter less.`); }
  const [p, q] = [a, b].map((x) => PROFILES[x.set.profile]);
  const key = Object.keys(NAMES).reduce((best, k) => (Math.abs(p[k] - q[k]) > Math.abs(p[best] - q[best]) ? k : best));
  if (Math.abs(p[key] - q[key]) > 0.15) list.push(`${NAMES[key]} more for ${(p[key] > q[key] ? a : b).name === 'You' ? 'you' : (p[key] > q[key] ? a : b).name}.`);
  if (a.set.people !== b.set.people) { const x = a.set.people > b.set.people ? a : b; list.push(`More people sleep in ${x.name === 'You' ? 'your' : `${x.name}'s`} room, so the air is used up sooner.`); }
  if (a.set.bed !== b.set.bed || a.set.wake !== b.set.wake) list.push('They do not sleep at the same hours, and nobody is asked to get up at night.');
  return list.slice(0, most);
}

/** In how many hours do the two windows stand differently? */
export const hoursApart = (a, b) => a.positions.slice(0, PLAN_HOURS).filter((p, i) => p !== b.positions[i]).length;
