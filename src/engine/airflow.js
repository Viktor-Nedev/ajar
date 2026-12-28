import { WINDOW_FLOW, AJAR_FLOW, AJAR_GAP, LEAKAGE } from './constants.js';

/** Free opening of the window in m2 for a given position. */
export function openArea(state, { width, height }) {
  if (state === 'open') return width * height;
  if (state === 'ajar') {
    // A tilted sash leaves a slot along the top and a triangle on each side.
    return Math.min(AJAR_GAP * (width + height), width * height);
  }
  return 0;
}

/** Mean air speed in the opening, m/s (De Gids & Phaff). */
export function openingSpeed(wind10, tIn, tOut, height) {
  const { wind, stack, turbulence } = WINDOW_FLOW;
  return Math.sqrt(wind * wind10 * wind10 + stack * height * Math.abs(tIn - tOut) + turbulence);
}

/** Air changes per hour, split into what comes through cracks and through the opening. */
export function airChanges(state, room, wind10, tIn, tOut) {
  const cracks = room.ach ?? LEAKAGE[room.leakage] ?? LEAKAGE.normal; // `ach` was measured, see calibrate.js
  const area = openArea(state, room.window);
  if (!area) return { cracks, opening: 0, total: cracks };
  const flow = (state === 'ajar' ? AJAR_FLOW : 1) * 0.5 * area * openingSpeed(wind10, tIn, tOut, room.window.height) * 3600;
  const opening = ((room.windows ?? 1) * flow) / room.volume;
  return { cracks, opening, total: cracks + opening };
}
