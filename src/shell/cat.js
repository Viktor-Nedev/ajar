// The cat of the town. Only numbers here, no page, so that it can be tested. She is painted from the side, so she goes along the picture and never straight up or down it.
import { route } from './walk.js';

export const STRIDE = { pictures: 24, across: 6, down: 4, length: 18.3 }; // how far one whole stride takes her, in the picture of the map: her paws stay where she puts them
const PACE = 34; const SOFT = 46; const UP = 380; // quiet steps, a slow start and a slow end, a moment to get up
/** Where she sits down: in the open, never behind a tree, a stall or the name of a house. */
export const RESTS = [[760, 540], [830, 560], [940, 520], [1000, 500], [1062, 532], [1186, 574], [600, 680], [1560, 620], [800, 610]];
/** From every one of them, the places she may go to next. */
export const NEXT = [[2, 3, 4, 5], [2, 3, 4, 5], [0, 1, 4, 5, 6], [0, 1, 5, 6], [0, 1, 2, 7], [0, 1, 2, 7], [2, 3, 8], [4, 5], [6]];

export const newCat = (place = 2) => ({ place, at: [...RESTS[place]], way: [], side: 1, sits: true, until: 0, pace: 0, gone: 0 });
/** One moment of her day. `side` is 1 when she looks to the left, as she is painted. */
export function live(cat, now, dt, random = Math.random) {
  if (!cat.way.length) {
    cat.until ||= now + 1600; if (now < cat.until) return cat;
    const next = NEXT[cat.place]; cat.place = next[Math.floor(random() * next.length)]; cat.way = route(cat.at, RESTS[cat.place]); cat.sits = false; cat.pace = 0; cat.until = now + UP;
    if (cat.way.length) cat.side = cat.way[0][0] < cat.at[0] ? 1 : -1; return cat;
  }
  if (now < cat.until) return cat; // she is getting up
  const left = cat.way.reduce(([sum, p], q) => [sum + Math.hypot(q[0] - p[0], q[1] - p[1]), q], [0, cat.at])[0];
  cat.pace = Math.min(PACE, cat.pace + SOFT * dt, 7 + left * 1.6); let go = Math.min(left, cat.pace * dt); cat.gone += go;
  while (cat.way.length) { const [x, y] = cat.way[0]; const d = Math.hypot(x - cat.at[0], y - cat.at[1]); if (d > go) { cat.at = [cat.at[0] + ((x - cat.at[0]) * go) / d, cat.at[1] + ((y - cat.at[1]) * go) / d]; break; } cat.at = cat.way.shift(); go -= d; if (go <= 0 && cat.way.length) break; }
  if (!cat.way.length) { cat.sits = true; cat.until = now + 3200 + random() * 4200; } return cat;
}
/** Which picture of the stride she is in, as a place in the sheet. */
export function picture(gone) { const n = Math.floor((gone / STRIDE.length) * STRIDE.pictures) % STRIDE.pictures; return [n % STRIDE.across, Math.floor(n / STRIDE.across)]; }
