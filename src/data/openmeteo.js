// Weather and air quality from Open-Meteo (CC BY 4.0). No key, no account, asked straight from the browser.
import { sunPosition } from '../engine/solar.js';
import { POLLEN_HIGH } from '../engine/constants.js';

const AIR = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const WEATHER = 'https://api.open-meteo.com/v1/forecast';
const ARCHIVE = 'https://archive-api.open-meteo.com/v1/archive';
const PLACES = 'https://geocoding-api.open-meteo.com/v1/search';

const AIR_VARS = 'pm2_5,nitrogen_dioxide,ozone';
const SPECIES = Object.keys(POLLEN_HIGH);
const POLLEN_VARS = SPECIES.map((s) => `${s}_pollen`).join(',');
const WEATHER_VARS = 'temperature_2m,wind_speed_10m,wind_gusts_10m,precipitation,cloud_cover,'
  + 'shortwave_radiation,direct_normal_irradiance,diffuse_radiation,dew_point_2m';

/** Fill gaps of up to a few hours in a straight line. Longer holes mean we have no answer. */
export function fillGaps(list, maxGap = 6) {
  const out = list.map((x) => (Number.isFinite(x) ? x : null));
  let last = -1;
  for (let i = 0; i <= out.length; i++) {
    if (i < out.length && out[i] === null) continue;
    const gap = i - last - 1;
    if (gap > 0) {
      if (gap > maxGap) return { values: out, complete: last + 1 };
      const a = last >= 0 ? out[last] : out[i];
      const b = i < out.length ? out[i] : out[last];
      for (let j = last + 1; j < i; j++) out[j] = a + ((b - a) * (j - last)) / (gap + 1);
    }
    last = i;
  }
  return { values: out, complete: out.length };
}

/** Clock hour in the city itself, so that days with 23 or 25 hours come out right. */
export function clockIn(zone) {
  const format = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' });
  return (unix) => Number(format.format(new Date(unix * 1000)));
}

/** Join both answers into one list of hours the engine understands. */
export function toSeries(air, weather, { lat, lon }) {
  const zone = weather.timezone && weather.timezone !== 'auto' ? weather.timezone : 'UTC';
  const clock = clockIn(zone);
  const airAt = new Map(air.hourly.time.map((t, i) => [t, i]));
  const times = weather.hourly.time.filter((t) => airAt.has(t));
  const at = new Map(weather.hourly.time.map((t, i) => [t, i]));
  const column = (source, index, name) => {
    const list = source.hourly[name];
    if (!list) throw new Error(`The forecast came back without ${name}.`);
    return fillGaps(times.map((t) => list[index.get(t)]));
  };
  const cols = {
    pm25: column(air, airAt, 'pm2_5'), no2: column(air, airAt, 'nitrogen_dioxide'), o3: column(air, airAt, 'ozone'),
    temp: column(weather, at, 'temperature_2m'), wind: column(weather, at, 'wind_speed_10m'),
    gust: column(weather, at, 'wind_gusts_10m'), rain: column(weather, at, 'precipitation'),
    cloud: column(weather, at, 'cloud_cover'), ghi: column(weather, at, 'shortwave_radiation'),
    dni: column(weather, at, 'direct_normal_irradiance'), dhi: column(weather, at, 'diffuse_radiation'),
  };
  // Older saved files have no dew point, and only Europe has a pollen forecast.
  if (weather.hourly.dew_point_2m) cols.dew = column(weather, at, 'dew_point_2m');
  const pollen = SPECIES.filter((s) => air.hourly[`${s}_pollen`]?.some(Number.isFinite))
    .map((s) => [s, times.map((t) => air.hourly[`${s}_pollen`][airAt.get(t)])]);
  const length = Math.min(times.length, ...Object.values(cols).map((c) => c.complete));
  const series = [];
  for (let i = 0; i < length; i++) {
    const hour = { t: times[i], clock: clock(times[i]) };
    for (const [name, c] of Object.entries(cols)) hour[name] = Math.max(name === 'temp' || name === 'dew' ? -90 : 0, c.values[i]);
    if (pollen.length) {
      // 1 is the line above which MeteoSwiss calls the load high. Species add up.
      hour.grains = Object.fromEntries(pollen.map(([s, list]) => [s, Math.max(0, list[i] ?? 0)]));
      hour.pollen = pollen.reduce((sum, [s]) => sum + hour.grains[s] / POLLEN_HIGH[s], 0);
    }
    // Irradiance is the mean of the hour just gone, so the sun belongs half an hour back.
    hour.sun = sunPosition(times[i] - 1800, lat, lon);
    series.push(hour);
  }
  // Homes are heated when the days around are cold, and thick walls remember the last day.
  const meanTemp = (list) => list.reduce((a, h) => a + h.temp, 0) / list.length;
  series.forEach((hour, i) => {
    hour.heatingSeason = meanTemp(series.slice(Math.max(0, i - 24), i + 24)) < 14;
    hour.dayMean = meanTemp(series.slice(Math.max(0, i - 23), Math.max(i + 1, 24)));
  });
  return { series, zone };
}

async function getJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}.`);
  const data = await response.json();
  const kept = Number(response.headers.get('x-ajar-kept')); // set by public/sw.js when the service did not answer
  return kept ? Object.assign(data, { kept }) : data;
}

const query = (base, params) => `${base}?${new URLSearchParams(params)}`;

/** Yesterday, today and the next days for a place. */
export async function loadForecast(place, { signal, days = 5 } = {}) {
  const where = { latitude: place.lat.toFixed(3), longitude: place.lon.toFixed(3), timeformat: 'unixtime', timezone: 'auto', past_days: 1, forecast_days: days };
  const [air, weather] = await Promise.all([
    getJson(query(AIR, { ...where, hourly: `${AIR_VARS},${POLLEN_VARS}` }), signal),
    getJson(query(WEATHER, { ...where, hourly: WEATHER_VARS, wind_speed_unit: 'ms' }), signal),
  ]);
  return { ...toSeries(air, weather, place), kept: air.kept || weather.kept ? Math.min(air.kept ?? Infinity, weather.kept ?? Infinity) : null };
}

/** The same for many places with two questions instead of two for each. */
export async function loadMany(places, { signal, days = 4 } = {}) {
  const all = (key) => places.map((p) => p[key].toFixed(3)).join(',');
  const where = { latitude: all('lat'), longitude: all('lon'), timeformat: 'unixtime', timezone: 'auto', past_days: 1, forecast_days: days };
  const [air, weather] = await Promise.all([
    getJson(query(AIR, { ...where, hourly: `${AIR_VARS},${POLLEN_VARS}` }), signal),
    getJson(query(WEATHER, { ...where, hourly: WEATHER_VARS, wind_speed_unit: 'ms' }), signal),
  ]);
  const list = (x) => (Array.isArray(x) ? x : [x]);
  return places.map((place, i) => toSeries(list(air)[i], list(weather)[i], place));
}

/** Past days, for the backtest and the saved examples. */
export async function loadPast(place, from, to, options) {
  const { air, weather } = await askPast(place, from, to, options);
  return toSeries(air, weather, place);
}
export async function askPast(place, from, to, { signal } = {}) {
  const where = { latitude: place.lat.toFixed(3), longitude: place.lon.toFixed(3), timeformat: 'unixtime', timezone: 'auto', start_date: from, end_date: to };
  const [air, weather] = await Promise.all([
    getJson(query(AIR, { ...where, hourly: `${AIR_VARS},${POLLEN_VARS}` }), signal),
    getJson(query(ARCHIVE, { ...where, hourly: WEATHER_VARS, wind_speed_unit: 'ms' }), signal),
  ]);
  return { air, weather };
}

export async function searchPlaces(name, { signal, count = 6 } = {}) {
  if (name.trim().length < 2) return [];
  const data = await getJson(query(PLACES, { name: name.trim(), count, language: 'en', format: 'json' }), signal);
  return (data.results ?? []).map((r) => ({
    name: r.name, region: [r.admin1 !== r.name ? r.admin1 : null, r.country].filter(Boolean).join(', '),
    lat: r.latitude, lon: r.longitude,
  }));
}

/** What the people who live there call it: "Plovdiv" is "Пловдив" on a Bulgarian card. */
export async function localName(place, language) {
  const look = async (lang) => (await getJson(query(PLACES, { name: place.name, count: 10, language: lang, format: 'json' }))).results ?? [];
  // The town itself, and not its old part or its airport.
  const near = (list) => list.filter((r) => Math.abs(r.latitude - place.lat) < 0.15 && Math.abs(r.longitude - place.lon) < 0.15 && /^PPL(?!X)/.test(r.feature_code ?? 'PPL')).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
  const found = near(await look(language)); if (found) return found.name;
  // In another alphabet the search does not know the English name, so the town is asked for by its number.
  const { id } = near(await look('en')) ?? {}; if (!id) return null;
  return (await getJson(query(PLACES.replace('search', 'get'), { id, language, format: 'json' }))).name ?? null;
}

/** Index of the hour we are in now. */
export function hourIndex(series, unixNow) {
  const i = series.findIndex((h) => h.t + 3600 > unixNow);
  return i < 0 ? 0 : i;
}
