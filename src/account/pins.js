// Pins for the lapel. Each one stands for something a room is better off with, and none can be lost again.
import { log, longest } from './log.js';
import { me, saveMe } from './me.js';

const line = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const ALL_PINS = [
  { id: 'window', name: 'First window', how: 'Open one, and say so.', icon: line('M5 3.500h14v17H5zM12 3.500v17M3.500 20.500h17M5 12h14') },
  { id: 'bell', name: 'Right on time', how: 'Air in the very hour that the plan asks for.', icon: line('M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 20.800h4M12 3v2') },
  { id: 'day', name: 'Seven in a row', how: 'A week with at least one airing every day.', icon: line('M4.500 6h15v14h-15zM4.500 10h15M8.500 3.500V7M15.500 3.500V7M9 15l2 2 4-4') },
  { id: 'cup', name: 'Beat Ajar', how: 'A hundred points or more in the window game.', icon: line('M7.500 4h9v6a4.500 4.500 0 0 1-9 0zM7.500 5.500H4.500c0 3 1 4.500 3 5M16.500 5.500h3c0 3-1 4.500-3 5M12 14.500v4M8.500 20h7') },
  { id: 'cot', name: 'Safe nursery', how: 'All nine checks in the nursery done.', icon: line('M4 8v11M20 8v11M4 16.500h16M4 10.500h16M8 10.500v6M12 10.500v6M16 10.500v6') },
  { id: 'book', name: 'Myth breaker', how: 'Get 14 of the myths at school right.', icon: line('M12 6.500C9.500 4.500 6.500 4.500 4 5v13.500c2.500-.5 5.500-.5 8 1.500 2.500-2 5.500-2 8-1.500V5c-2.500-.5-5.500-.5-8 1.500zM12 6.500V20') },
  { id: 'pigeon', name: 'Around the town', how: 'Visit all six places.', icon: line('M12 21s6.500-6.200 6.500-11a6.500 6.500 0 1 0-13 0c0 4.800 6.500 11 6.500 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z') },
  { id: 'home', name: 'Full house', how: 'Share a door with somebody of your family.', icon: line('M3.500 11.500L12 4l8.500 7.500M6 10v10h12V10M9.500 20v-3a2.500 2.500 0 0 1 5 0v3') },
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
