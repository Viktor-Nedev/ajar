// Saves a few real past days, so the site can show them without a network.
// Usage: node tools/save-days.mjs
import { writeFile } from 'node:fs/promises';

const DAYS = [
  { id: 'toronto', name: 'Toronto', region: 'Canada', lat: 43.65, lon: -79.38, date: '2026-07-18', title: 'Smoky July day' },
  { id: 'sofia', name: 'Sofia', region: 'Bulgaria', lat: 42.7, lon: 23.32, date: '2026-01-30', title: 'Winter evening smog' },
  { id: 'athens', name: 'Athens', region: 'Greece', lat: 37.98, lon: 23.73, date: '2026-08-23', title: 'August heatwave' },
  { id: 'krakow', name: 'Kraków', region: 'Poland', lat: 50.06, lon: 19.94, date: '2026-01-19', title: 'Frost and coal smoke' },
  { id: 'delhi', name: 'Delhi', region: 'India', lat: 28.61, lon: 77.21, date: '2026-01-17', title: 'Heavy winter smog' },
];
const AIR = 'pm2_5,nitrogen_dioxide,ozone';
const WEATHER = 'temperature_2m,wind_speed_10m,wind_gusts_10m,precipitation,cloud_cover,shortwave_radiation,direct_normal_irradiance,diffuse_radiation,dew_point_2m';
const shift = (date, days) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);
const get = async (base, params) => {
  const response = await fetch(`${base}?${new URLSearchParams(params)}`);
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
  return response.json();
};

await Promise.all(DAYS.map(async (day) => {
  const where = { latitude: day.lat, longitude: day.lon, timeformat: 'unixtime', timezone: 'auto', start_date: shift(day.date, -1), end_date: shift(day.date, 2) };
  const [air, weather] = await Promise.all([
    get('https://air-quality-api.open-meteo.com/v1/air-quality', { ...where, hourly: AIR }),
    get('https://archive-api.open-meteo.com/v1/archive', { ...where, hourly: WEATHER, wind_speed_unit: 'ms' }),
  ]);
  const file = { ...day, air: { hourly: air.hourly }, weather: { timezone: weather.timezone, hourly: weather.hourly } };
  await writeFile(new URL(`../src/data/replay/${day.id}.json`, import.meta.url), JSON.stringify(file));
  console.log(day.id, air.hourly.time.length, 'hours');
}));
