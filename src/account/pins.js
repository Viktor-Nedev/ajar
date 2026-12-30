// Pins for the lapel. Each one stands for something a room is better off with, and none can be lost again.
import { log, longest } from './log.js';
import { me, saveMe } from './me.js';

/* Each one is painted: src/art/pin-<id>.webp */
export const ALL_PINS = [
  { id: 'window', name: 'First window', how: 'Open one, and say so.' },
  { id: 'bell', name: 'Right on time', how: 'Air in the very hour that the plan asks for.' },
  { id: 'day', name: 'Seven in a row', how: 'A week with at least one airing every day.' },
  { id: 'cup', name: 'Beat Ajar', how: 'A hundred points or more in the window game.' },
  { id: 'cot', name: 'Safe nursery', how: 'All nine checks in the nursery done.' },
  { id: 'book', name: 'Myth breaker', how: 'Get 14 of the myths at school right.' },
  { id: 'pigeon', name: 'Around the town', how: 'Visit all six places.' },
  { id: 'home', name: 'Full house', how: 'Share a door with somebody of your family.' },
];

/** What has been earned, from what lies in the browser. */
export function earned({ list = log, nursery = null, game = null, daily = null, seen = [], myths = 0, family = false } = {}) {
  const best = Math.max(0, ...Object.values(game ?? {}).filter(Number.isFinite), ...Object.values(daily ?? {}).map((x) => Number(x?.points) || 0));
  return Object.entries({
    window: list.length > 0, bell: list.some((x) => x.on), day: longest(list) >= 7, cup: best >= 100, cot: (nursery?.fixed?.length ?? 0) >= 9,
    book: Number(myths) >= 14, pigeon: ['building', 'home', 'school', 'nursery', 'pharmacy', 'square'].every((p) => seen.includes(p)), home: family,
  }).filter(([, yes]) => yes).map(([id]) => id);
}
/** Pins that are new are added and returned, so that somebody can be told. */
export function award(ids) { const fresh = ids.filter((id) => !me.pins.includes(id)); if (fresh.length) saveMe({ pins: [...me.pins, ...fresh] }); return fresh; }
