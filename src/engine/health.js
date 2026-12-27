import { LIMITS } from './constants.js';

/**
 * Who lives in the room. The weights say what to protect first when hazards pull in
 * different directions. They are priorities, not medical risk numbers.
 */
export const PROFILES = {
  anyone: { label: 'Anyone', pm25: 1, no2: 1, o3: 1, heat: 1, cold: 1, stale: 1 },
  asthma: { label: 'A child with asthma', pm25: 1.6, no2: 1.6, o3: 1.6, heat: 1, cold: 1.2, stale: 1 },
  older: { label: 'An older person', pm25: 1.3, no2: 1, o3: 1, heat: 2, cold: 1.6, stale: 0.8 },
  baby: { label: 'A newborn', pm25: 1.4, no2: 1.2, o3: 1.2, heat: 1.6, cold: 1.6, stale: 1 },
  heart: { label: 'A heart or lung condition', pm25: 1.8, no2: 1.3, o3: 1.3, heat: 1.6, cold: 1.4, stale: 0.8 },
};

const over = (x, limit, span) => Math.max(0, x - limit) / span;

/**
 * How hard one hour is on the people in the room. 1 is roughly "at the guideline line".
 * Dirty air counts from zero, because no safe level of PM2.5 has been found.
 */
export function hourBurden(mean, night) {
  const heatLine = night ? LIMITS.heatNight : LIMITS.heatDay;
  const heat = over(mean.temp, heatLine, 2);
  return {
    pm25: mean.pm25 / LIMITS.pm25,
    no2: (0.5 * mean.no2) / LIMITS.no2,
    o3: (0.5 * mean.o3) / LIMITS.o3,
    heat: heat + 0.25 * heat * heat,
    cold: over(-mean.temp, -LIMITS.cold, 2) * 1.5,
    stale: over(mean.co2, LIMITS.co2Fresh, LIMITS.co2Stale - LIMITS.co2Fresh) * 0.5,
  };
}

export function weigh(burden, profile) {
  let sum = 0;
  for (const key of Object.keys(burden)) sum += burden[key] * profile[key];
  return sum;
}
