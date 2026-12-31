// Eight things to find on a walk through the town. What they say is measured today or stands in the sources of the building.
import { deg } from '../data/units.js';
import { LIMITS } from '../engine/constants.js';
import { state } from '../store.js';

const clock = (h) => `${String(h.clock).padStart(2, '0')}:00`; const round = (v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v));
const now = () => state.series?.[state.start]; const ahead = () => state.series?.slice(state.start, state.start + 24) ?? []; const town = () => (state.live ? `${state.place.name}, right now` : `${state.place?.name ?? 'This town'}, on the day you are looking at`);
const least = (key, sign = 1) => ahead().reduce((a, b) => (sign * b[key] < sign * a[key] ? b : a));

export const FINDS = [
  { id: 'mast', at: [1130, 690], pic: 'niko', name: 'The weather mast', say: () => { const h = now(); return h ? `${town()}: ${round(h.pm25)} µg of fine dust, ${deg(h.temp)}. ${h.pm25 <= LIMITS.pm25 ? `That is under ${LIMITS.pm25}, the line of the WHO for a whole day. Good air to let in.` : `The line of the WHO for a whole day is ${LIMITS.pm25}. Air briefly, and not at the worst hour.`}` : 'It feels the wind and the dust of this hour. The plan of every window starts here.'; } },
  { id: 'crossing', at: [985, 410], pic: 'petrov', name: 'The crossing', say: () => { const h = ahead().length ? least('no2', -1) : null; return `Next to heavy traffic the air is worse than any forecast says, most of all in rush hour. Open the window on the quiet side.${h ? ` Today the most exhaust gas is expected at ${clock(h)}.` : ''}`; } },
  { id: 'bridge', at: [330, 285], pic: 'elena', name: 'The bridge', say: () => { const h = ahead().length ? least('pm25') : null; return h ? `Every day has a cleanest hour, and it moves. The next one comes at ${clock(h)}, with ${round(h.pm25)} µg of fine dust.` : 'Every day has a cleanest hour, and it moves.'; } },
  { id: 'market', at: [940, 915], pic: 'rosa', name: 'The market', say: () => 'Fresh vegetables, and then into the pan? An hour of frying can put more dust into a kitchen than the street does. Hood on, window open, and shut the door to the bedroom.' },
  { id: 'school', at: [1210, 505], pic: 'mila', name: 'The school gate', say: () => 'A class uses up its air in one lesson. Inside is a timetable that says in which break to open the windows, and for how many minutes.' },
  { id: 'laundry', at: [668, 985], pic: 'ada', name: 'The washing line', say: () => 'One load of wet laundry gives about five litres of water to the air. Out here it helps nobody. In a bedroom it feeds the mould in the coldest corner.' },
  { id: 'tree', at: [745, 718], pic: 'iva', name: 'The plane tree', say: () => { const h = now(); return Number.isFinite(h?.pollen) && h.pollen > 0.2 ? `There is pollen in the air today. ${h.pollen > 1 ? 'A lot of it. ' : ''}Wash your hair and change your clothes when you come home, then it stays outside.` : 'Lovely to sit under. But plants in a room are too slow to clean its air. A window does that in ten minutes.'; } },
  { id: 'corner', at: [1690, 905], pic: 'boyan', name: 'The quiet street', say: () => 'Pushing a pram? Take the back street. On 89 school runs in one English town, babies in prams could breathe 44% more harmful pollutants than their parents.' },
];
