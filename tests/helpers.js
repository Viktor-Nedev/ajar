import { sunPosition } from '../src/engine/solar.js';

/** A made-up but plausible stretch of weather. `shape(clock, i)` overrides any field. */
export function fakeSeries(count, shape = () => ({}), { lat = 42.7, lon = 23.3, start = 1767225600 } = {}) {
  return Array.from({ length: count }, (_, i) => {
    const t = start + i * 3600;
    const clock = (i % 24);
    const sun = sunPosition(t - 1800, lat, lon);
    const hour = {
      t, clock, sun, pm25: 15, no2: 20, o3: 40, temp: 15, wind: 2, gust: 5, rain: 0, cloud: 30,
      ghi: 0, dni: 0, dhi: 0, dayMean: 15, heatingSeason: false,
    };
    return { ...hour, ...shape(clock, i) };
  });
}
