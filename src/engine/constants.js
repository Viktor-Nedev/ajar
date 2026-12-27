// Every number the model uses, in one place, with where it comes from.
// The full reading notes are in docs/evidence.md.

/** Hours are simulated in 5-minute steps. */
export const STEP_H = 1 / 12;
export const STEPS_PER_HOUR = 12;

/**
 * De Gids & Phaff (1982), as given in Larsen et al. (2018), eq. 6 and 7:
 *   Um = sqrt(0.001 U10^2 + 0.0035 h dT + 0.01),   Q = 1/2 A Um
 * Fitted to 33 full-scale measurements on real buildings. Used in EN 15242:2007.
 */
export const WINDOW_FLOW = { wind: 0.001, stack: 0.0035, turbulence: 0.01 };

/** How far a tilted (ajar) window stands from its frame, in metres. */
export const AJAR_GAP = 0.1;

/** Minutes a "10-minute airing" keeps the window wide open. */
export const BURST_MIN = 10;

/**
 * Air changes per hour through a closed window and the rest of the envelope.
 * 0.18 and 0.45 are the lower and central residential values in the
 * EPA Exposure Factors Handbook, ch. 19. "Draughty" is our own assumption.
 */
export const LEAKAGE = { tight: 0.18, normal: 0.45, draughty: 1.0 };

/**
 * How each pollutant gets in and dies out indoors.
 *  p: share that survives the trip through cracks (an open window lets all of it in)
 *  k: loss to surfaces, per hour
 * PM2.5: published ranges are p 0.3 to 1 and k 0.1 to 5 (Thatcher et al. 2003). Ours are
 *        chosen inside them so that the share of outdoor PM2.5 that ends up indoors
 *        lands in the range measured in the MESA Air homes (0.62 +/- 0.21).
 * NO2:   k 0.11 to 1.4 per hour in furnished homes (Logue et al. 2014).
 * O3:    k 2.8 +/- 1.3 per hour in 43 homes (Lee et al. 1999, in Weschler 2006).
 */
export const POLLUTANTS = {
  pm25: { p: 0.8, k: 0.5 },
  no2: { p: 1, k: 0.75 },
  o3: { p: 1, k: 2.8 },
};

/** CO2: outdoor background in ppm and litres breathed out per person per hour. */
export const CO2_OUT = 425;
export const CO2_ASLEEP_LPH = 12;
export const CO2_AWAKE_LPH = 18;

/** Lines we compare the room with. All from WHO except CO2 (DTU sleep studies). */
export const LIMITS = {
  pm25: 15, // ug/m3, 24 h
  no2: 25, // ug/m3, 24 h
  o3: 100, // ug/m3, 8 h
  heatNight: 24, // C, WHO heatwave advice
  heatDay: 27, // C, WHO heat fact sheet (thermostat advice)
  heatDanger: 32, // C, WHO heatwave advice, daytime
  cold: 18, // C, WHO housing and health guidelines
  co2Fresh: 750, // ppm, no effect on sleep
  co2Stale: 1150, // ppm, sleep affected
};

export const STATES = ['closed', 'burst', 'ajar', 'open'];
