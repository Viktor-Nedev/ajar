// Water in the air: how much there is, and how close the coldest corner of the wall is to growing mould.
import { DAMP } from './constants.js';

/** Most water a cubic metre of air can hold at this temperature, g/m3 (Magnus formula). */
export const saturation = (t) => (216.7 * 6.112 * Math.exp((17.62 * t) / (243.12 + t))) / (273.15 + t);

/** Water in the air outside from its dew point, g/m3. */
export const outsideWater = (w) => saturation(w.dew ?? w.temp - 3);

export const humidity = (water, t) => Math.min(100, (100 * water) / saturation(t));

/** Relative humidity right at the coldest corner of an outer wall. Above 80 for hours on end, mould can grow. */
export function cornerHumidity(water, tIn, tOut, factor = DAMP.corner) {
  return humidity(water, tOut + factor * (tIn - tOut));
}
