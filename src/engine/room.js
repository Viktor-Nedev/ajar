import { airChanges } from './airflow.js';
import { wallSun } from './solar.js';
import {
  STEP_H, STEPS_PER_HOUR, BURST_MIN, POLLUTANTS, CO2_OUT, CO2_ASLEEP_LPH, CO2_AWAKE_LPH,
} from './constants.js';

const AIR_J = 1206; // heat needed to warm 1 m3 of air by 1 C, J
const STEP_S = STEP_H * 3600;
const BURST_STEPS = Math.round((BURST_MIN / 60) * STEPS_PER_HOUR);

/** One room with the defaults of an ordinary bedroom in an older brick block. */
export function makeRoom(options = {}) {
  const floor = options.floor ?? 16;
  const ceiling = options.ceiling ?? 2.6;
  return {
    floor,
    volume: floor * ceiling,
    window: { width: 1.2, height: 1.4, ...options.window },
    leakage: options.leakage ?? 'normal',
    facing: options.facing ?? 'south',
    topFloor: options.topFloor ?? false,
    cleaner: options.cleaner ?? 0, // clean air delivery rate, m3/h
    heating: options.heating ?? true,
    setPoint: options.setPoint ?? 20,
  };
}

/** One pollutant over one step: exact solution of dC/dt = in - loss * C. */
export function relax(c, supply, loss, hours) {
  if (loss <= 0) return c + supply * hours;
  const steady = supply / loss;
  return steady + (c - steady) * Math.exp(-loss * hours);
}

/** Share of an outdoor pollutant found indoors once things settle. */
export function indoorShare(ach, { p, k }, cleanerPerHour = 0) {
  return (ach.cracks * p + ach.opening) / (ach.total + k + cleanerPerHour);
}

/** Position of the window during one 5-minute step of an hour. */
export function positionAt(state, step) {
  if (state !== 'burst') return state;
  return step < BURST_STEPS ? 'open' : 'closed';
}

/**
 * Advance the room by one hour.
 * state: { pm25, no2, o3, co2, tAir, tMass }
 * w:     outdoor hour { pm25, no2, o3, temp, wind, dni, dhi, ghi, sun, dayMean, heatingSeason }
 * who:   { people, asleep, home }
 * Returns the new state and the averages people breathed during that hour.
 */
export function simulateHour(state, position, room, w, who, shaded) {
  const s = { ...state };
  const mean = { pm25: 0, no2: 0, o3: 0, co2: 0, temp: 0, ach: 0, heat: 0 };
  const people = who.home ? who.people : 0;
  const co2Litres = people * (who.asleep ? CO2_ASLEEP_LPH : CO2_AWAKE_LPH);
  const cleaner = room.cleaner / room.volume;

  // Heat paths, W/K. Older brick wall and double glazing; a roof above the top floor.
  const wall = Math.max(0, Math.sqrt(room.floor) * 2.6 - room.window.width * room.window.height);
  const glass = room.window.width * room.window.height;
  const gEnvelope = wall * 1.2 + glass * 2.7;
  const gRoof = room.topFloor ? room.floor * 0.9 : 0;
  const gMass = room.floor * 9;
  const cAir = AIR_J * room.volume * 5; // air plus furniture
  const cMass = 260000 * room.floor; // brick and concrete, a heavy building
  const sun = wallSun(w, w.sun, room.facing) * glass * 0.6 * (shaded ? 0.25 : 1);
  // A roof bakes in the sun and gives heat back to a clear sky.
  const roofTemp = w.temp + 0.024 * w.ghi - 3;
  // The rest of the building sits near the average of the last day, a little warmer.
  const gInner = room.floor * (room.topFloor ? 1.5 : 2);
  const core = w.heatingSeason ? room.setPoint - 1 : w.dayMean + 2.5;
  const inner = 40 + people * (who.asleep ? 65 : 85);

  for (let i = 0; i < STEPS_PER_HOUR; i++) {
    const pos = positionAt(position, i);
    const ach = airChanges(pos, room, w.wind, s.tAir, w.temp);

    for (const key of ['pm25', 'no2', 'o3']) {
      const { p, k } = POLLUTANTS[key];
      const supply = (ach.cracks * p + ach.opening) * w[key];
      s[key] = relax(s[key], supply, ach.total + k + (key === 'pm25' ? cleaner : 0), STEP_H);
    }
    // Litres per hour into cubic metres is parts per thousand, hence the 1000 for ppm.
    s.co2 = relax(s.co2, ach.total * CO2_OUT + (co2Litres * 1000) / room.volume, ach.total, STEP_H);

    // Two-node heat balance, solved implicitly so that a wide-open window stays stable.
    const gVent = (AIR_J * room.volume * ach.total) / 3600;
    const top = (cAir / STEP_S) * s.tAir + (gEnvelope + gVent) * w.temp + gRoof * roofTemp
      + gInner * core + gMass * s.tMass + inner + sun * 0.5;
    const bottom = cAir / STEP_S + gEnvelope + gVent + gRoof + gInner + gMass;
    let tAir = top / bottom;
    if (room.heating && w.heatingSeason && tAir < room.setPoint) {
      const power = Math.min(room.floor * 100, (room.setPoint - tAir) * bottom);
      tAir += power / bottom;
      mean.heat += (power * STEP_H) / 1000;
    }
    s.tMass = ((cMass / STEP_S) * s.tMass + gMass * tAir + sun * 0.5) / (cMass / STEP_S + gMass);
    s.tAir = tAir;

    mean.pm25 += s.pm25; mean.no2 += s.no2; mean.o3 += s.o3;
    mean.co2 += s.co2; mean.temp += s.tAir; mean.ach += ach.total;
  }
  for (const key of ['pm25', 'no2', 'o3', 'co2', 'temp', 'ach']) mean[key] /= STEPS_PER_HOUR;
  return { state: s, mean };
}

/** A sensible starting point before the warm-up day. */
export function startState(w, room) {
  const share = (key) => w[key] * indoorShare({ cracks: 0.45, opening: 0, total: 0.45 }, POLLUTANTS[key]);
  const t = room.heating && w.heatingSeason ? room.setPoint : Math.max(w.temp + 2, 18);
  return { pm25: share('pm25'), no2: share('no2'), o3: share('o3'), co2: 700, tAir: t, tMass: t };
}
