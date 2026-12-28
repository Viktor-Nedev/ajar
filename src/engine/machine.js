// The machine in the boiler room: three valves, and what the model says at once. The same formulas as the plan.
import { airChanges } from './airflow.js';
import { CO2_ASLEEP_LPH, CO2_OUT, POLLUTANTS } from './constants.js';
import { indoorShare, makeRoom } from './room.js';

export const INSIDE = 21;

/** wind in m/s, temp outside in °C, open from 0 (shut) to 1 (the whole window). `people` sleep in the room. */
export function readMachine({ wind, temp, open }, room = makeRoom(), people = 2) {
  const { width, height } = room.window;
  const ach = airChanges(open > 0 ? open * width * height : 'closed', room, wind, INSIDE, temp);
  return {
    ach: ach.total,
    minutes: (3 / ach.total) * 60, // three air changes leave 5% of the old air
    co2: CO2_OUT + (people * CO2_ASLEEP_LPH * 1000) / (ach.total * room.volume),
    dust: indoorShare(ach, POLLUTANTS.pm25),
  };
}

const CFM = 1.699; // cubic feet a minute to m3 an hour
/** Home-made air cleaners, as measured with wildfire smoke by the US EPA. The number is the clean air they deliver. */
export const BOXES = [
  { id: 'none', name: 'No box', filters: 0, thick: 0, ring: false, clean: 0 },
  { id: 'one', name: 'A fan and one filter', filters: 1, thick: 1, ring: false, clean: Math.round(111 * CFM) },
  { id: 'ring', name: 'The same with a cardboard ring', filters: 1, thick: 1, ring: true, clean: Math.round(156 * CFM) },
  { id: 'thick', name: 'One thick filter and the ring', filters: 1, thick: 4, ring: true, clean: Math.round(248 * CFM) },
  { id: 'four', name: 'Four filters and the ring', filters: 4, thick: 1, ring: true, clean: Math.round(401 * CFM) },
];
