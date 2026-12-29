// The best hour to push a pram. Our own simple sorting, not a medical score: each reason to stay in costs points,
// and the dust line is the WHO daily guideline because nobody publishes one for a single hour.
import { deg } from '../data/units.js';
import { LIMITS } from './constants.js';

/** `points` 0 is a fine hour. 3 and more means better stay in. */
export function walkHour(h) {
  const reasons = [];
  const add = (points, text) => { if (points > 0) reasons.push({ points, text }); };
  add(h.pm25 > 50 ? 3.5 : h.pm25 > 35 ? 3 : h.pm25 > LIMITS.pm25 ? 1 + (h.pm25 - LIMITS.pm25) / 20 : 0, `fine dust at ${Math.round(h.pm25)}`);
  add(h.temp > 32 ? 3.5 : h.temp > 27 ? 1.5 : 0, `heat, ${deg(h.temp)}`);
  add(h.temp < -10 ? 3 : h.temp < 0 ? 1 : 0, `frost, ${deg(h.temp)}`);
  add(h.rain > 1 ? 3 : h.rain > 0.1 ? 1.5 : 0, 'rain');
  add(h.gust > 17 ? 3.5 : h.gust > 11 ? 1.5 : 0, `gusts of ${Math.round(h.gust * 3.6)} km/h`);
  add(h.o3 > 120 ? 2 : 0, `ozone at ${Math.round(h.o3)}`);
  add(h.sun.altitude > 45 && h.cloud < 60 && h.temp > 20 ? 1.2 : 0, 'strong sun, keep to the shade');
  add(h.sun.altitude < 0 ? 0.6 : 0, 'dark');
  reasons.sort((a, b) => b.points - a.points);
  const points = reasons.reduce((a, r) => a + r.points, 0);
  return { points, reasons: reasons.map((r) => r.text), verdict: points >= 3 ? 'stay' : points >= 1 ? 'short' : 'go' };
}

/** Daytime hours of one day, scored. The best is the lowest score; a tie goes to the cleaner air. */
export function walkDay(hours, { from = 7, to = 20 } = {}) {
  const list = hours.map((h, i) => ({ i, h, ...walkHour(h) })).filter((x) => x.h.clock >= from && x.h.clock <= to);
  const best = list.reduce((a, b) => (!a || b.points < a.points - 0.05 || (Math.abs(b.points - a.points) <= 0.05 && b.h.pm25 < a.h.pm25) ? b : a), null);
  return { list, best };
}
