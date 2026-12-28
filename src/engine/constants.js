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
/**
 * De Gids and Phaff measured windows that stood wide open. In three bedrooms with real CO2 readings (docs/validation.md)
 * a window that was only ajar moved 1.7 to 7 times less air than their formula gives for our gap, so we count half.
 * That is 1 to 3 air changes an hour, inside the 0.8 to 4 that the health office of Lower Saxony gives for a tilted window.
 */
export const AJAR_FLOW = 0.5;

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

/**
 * Water. People: about 40 g an hour asleep (1.12 litres for four people a night, Science Learning Hub,
 * New Zealand), 55 awake is our own step up from that. The coldest corner of an outer wall sits at
 * Tout + fRsi (Tin - Tout); 0.70 is the least that DIN 4108-2 allows, so an old wall can be worse.
 * Walls, beds and curtains soak water up and give it back, which we treat as extra volume of air.
 */
export const DAMP = { asleep: 40, awake: 55, corner: 0.7, soak: 4, mould: 80, humid: 65 };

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

/**
 * Daily mean, grains per m3, at which MeteoSwiss calls the load "high". Our pollen number is the sum of
 * grains / line over the species, so 1 means "high" for a single one. Big grains settle fast indoors:
 * about 1 cm a second, in a room 2.6 m high, is 14 an hour.
 */
export const POLLEN_HIGH = { alder: 100, birch: 70, grass: 50, mugwort: 15, ragweed: 11 };
export const POLLEN = { p: 0.1, k: 14 };

export const STATES = ['closed', 'burst', 'ajar', 'open'];
