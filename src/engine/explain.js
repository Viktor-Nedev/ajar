import { deg } from '../data/units.js';
import { play } from './planner.js';
import { LIMITS } from './constants.js';

const pad = (h) => `${String(h).padStart(2, '0')}:00`;
const round = (x) => Math.round(x);

/** Merge equal neighbouring hours into stretches. A 10-minute airing stays its own stretch. */
export function stretches(positions, hours) {
  const list = [];
  positions.forEach((position, i) => {
    const last = list[list.length - 1];
    if (last && last.position === position && position !== 'burst') last.to = i + 1;
    else list.push({ position, from: i, to: i + 1 });
  });
  return list.map((s, i) => ({
    ...s,
    // A 10-minute airing ends at ten past, so the window is shut from then on.
    start: list[i - 1]?.position === 'burst' && s.position === 'closed' ? `${pad(hours[s.from - 1].clock).slice(0, 2)}:10` : pad(hours[s.from].clock),
    end: pad(hours[s.to]?.clock ?? (hours[s.to - 1].clock + 1) % 24),
    hours: s.to - s.from,
  }));
}

/**
 * Why this position, at this time? We answer by trying the opposite: replay the day with only
 * this stretch changed, and report the hazard that would have grown the most.
 */
export function explainStretch(plan, stretch) {
  const { day, run } = plan;
  const other = stretch.position === 'closed' ? 'ajar' : 'closed';
  const positions = run.positions.map((p, i) => (i >= stretch.from && i < stretch.to ? other : p));
  const alt = play(day, positions);

  // Effects linger, so look at the stretch and a few hours after it.
  const window = [];
  for (let i = stretch.from; i < Math.min(stretch.to + 6, run.hours.length); i++) window.push(i);
  let key = null;
  let gain = 0.02;
  for (const k of ['pm25', 'no2', 'o3', 'heat', 'cold', 'stale', 'damp', 'pollen']) {
    const diff = window.reduce((a, i) => a + (alt.hours[i].burden[k] - run.hours[i].burden[k])
      * day.profile[k] * (day.who[i].home ? 1 : 0.08), 0);
    if (diff > gain) { gain = diff; key = k; }
  }
  const span = day.hours.slice(stretch.from, stretch.to);
  const outPeak = (field) => span.reduce((a, w) => ((w[field] ?? 0) > (a[field] ?? 0) ? w : a));
  const outMean = (field) => span.reduce((a, w) => a + (w[field] ?? 0), 0) / span.length;
  const facts = { key, other, gain, away: span.every((_, i) => !day.who[stretch.from + i].home) };

  if (key) {
    const field = { heat: 'temp', cold: 'temp', stale: 'co2', damp: 'corner' }[key] ?? key;
    const out = { heat: 'temp', cold: 'temp', stale: 'pm25', damp: 'pm25' }[key] ?? key;
    const gap = (i) => Math.abs(alt.hours[i][field] - run.hours[i][field]);
    // Quote the hour in which the two choices differ the most.
    const i = window.reduce((best, j) => (gap(j) > gap(best) ? j : best), window[0]);
    const tidy = field === 'co2' ? (x) => round(x / 10) * 10 : round;
    facts.value = tidy(run.hours[i][field]);
    facts.altValue = tidy(alt.hours[i][field]);
    const peak = outPeak(out);
    facts.outside = round(stretch.position === 'closed' && key !== 'cold' ? peak[out] : outMean(out));
    facts.outsideAt = pad(peak.clock);
  }
  facts.text = sentence(stretch, facts);
  return facts;
}

const NAMES = {
  pm25: { it: 'Fine dust', climbs: 'climbs', limit: LIMITS.pm25 },
  no2: { it: 'Traffic fumes (NO₂)', climbs: 'climb', limit: LIMITS.no2 },
  o3: { it: 'Ozone', climbs: 'climbs', limit: LIMITS.o3 },
};

function sentence(stretch, f) {
  const shut = stretch.position === 'closed';
  if (f.away && shut) return 'Nobody is home, so the window stays shut.';
  switch (f.key) {
    case 'pm25': case 'no2': case 'o3': {
      const { it, climbs, limit } = NAMES[f.key];
      if (!shut) return `The air outside is cleaner than in the room, about ${f.outside} µg/m³. This flushes the room.`;
      if (f.outside < limit) return `The room is cleaner than the street: about ${f.value} µg/m³ inside, up to ${f.outside} outside.`;
      return `${it} outside ${climbs} to ${f.outside} µg/m³ around ${f.outsideAt}. With the window ajar the room would reach ${f.altValue}. Shut, it stays near ${f.value}.`;
    }
    case 'heat':
      if (f.value === f.altValue) return shut ? `Up to ${deg(f.outside)} outside, so opening would not cool the room.` : `About ${deg(f.outside)} outside, a little relief for the room.`;
      if (shut) return `It gets up to ${deg(f.outside)} outside. With the window ajar the room would be at ${deg(f.altValue)} instead of ${deg(f.value)}.`;
      return `Lets the heat out while it is about ${deg(f.outside)} outside. Shut, the room would be at ${deg(f.altValue)} instead of ${deg(f.value)}.`;
    case 'cold':
      if (!shut) return `It is milder outside, about ${deg(f.outside)}. Shut, the room would be at ${deg(f.altValue)} instead of ${deg(f.value)}.`;
      return `It is about ${deg(f.outside)} outside. With the window ajar the room would drop to ${deg(f.altValue)}. WHO asks for at least ${deg(LIMITS.cold)}.`;
    case 'damp':
      if (shut) return `The air outside is wet. With the window ajar the cold corner of the wall would be at ${f.altValue}% humidity instead of ${f.value}%.`;
      return `Dries the room. Without it the cold corner of the wall would be at ${f.altValue}% humidity instead of ${f.value}%. Above 80% mould can grow.`;
    case 'pollen':
      return shut ? `Pollen outside is highest around ${f.outsideAt}. Shut, most of it stays out.` : 'There is less pollen in the air at this hour, so this is the time to open.';
    case 'stale':
      return `Clears out stale air. Without it CO₂ would be at ${f.altValue} ppm instead of ${f.value}.`;
    default:
      return shut ? 'Nothing to gain from opening now, so leave it be.' : 'Every room needs fresh air once a day, and this is the best hour for it.';
  }
}

/** The plan as a short list of things to do, in order. */
export function makeSteps(plan) {
  const hours = plan.day.hours;
  return stretches(plan.positions, hours).map((s) => ({ ...s, ...explainStretch(plan, s) }));
}

