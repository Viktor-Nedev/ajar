// Dust sensors that neighbours hang on their balconies: Sensor.Community, open data, no key.
// The forecast covers a square of about 11 km. A few sensors nearby say whether your streets are dustier right now.

const URL_ = 'https://data.sensor.community/airrohr/v1/filter/area=';
const median = (list) => { const s = [...list].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/**
 * From the raw answer to one number. Cheap sensors break, sit in kitchens and drown in fog, so: outdoor ones only, one
 * voice per address, nothing that is far from what the others say, and no answer at all from fewer than three.
 */
export function readSensors(raw) {
  const places = new Map();
  for (const row of Array.isArray(raw) ? raw : []) {
    if (row?.location?.indoor) continue;
    const dust = parseFloat(row?.sensordatavalues?.find((v) => v.value_type === 'P2')?.value);
    if (!Number.isFinite(dust) || dust <= 0 || dust > 900) continue;
    const id = row.location?.id;
    if (!places.has(id)) places.set(id, { lat: Number(row.location.latitude), lon: Number(row.location.longitude), values: [] });
    places.get(id).values.push(dust);
  }
  const all = [...places.values()].map((p) => ({ lat: p.lat, lon: p.lon, dust: median(p.values) }));
  if (all.length < 3) return { sensors: [], dropped: all.length, dust: null };
  const middle = median(all.map((s) => s.dust));
  const sensors = all.filter((s) => s.dust <= Math.max(middle * 4, middle + 15) && s.dust >= middle / 5);
  if (sensors.length < 3) return { sensors: [], dropped: all.length, dust: null };
  return { sensors, dropped: all.length - sensors.length, dust: median(sensors.map((s) => s.dust)) };
}

export async function nearbyDust(place, { km = 6, signal } = {}) {
  // Two decimals are about a kilometre: enough to find the neighbours, not enough to find the house.
  const response = await fetch(`${URL_}${place.lat.toFixed(2)},${place.lon.toFixed(2)},${km}`, { signal });
  if (!response.ok) throw new Error(`The sensor network answered with ${response.status}.`);
  return readSensors(await response.json());
}

/**
 * Bend the forecast towards the sensors: fully now, less every hour, half after six. Never by more than a factor of two,
 * because in damp air these sensors read too high.
 */
export function bendForecast(series, now, measured) {
  const i = series.findIndex((h) => h.t + 3600 > now);
  if (i < 0 || !measured || !series[i].pm25) return { series, factor: 1 };
  const factor = Math.min(2, Math.max(0.5, measured / series[i].pm25));
  return { factor, series: series.map((h, k) => (k < i ? h : { ...h, pm25: h.pm25 * factor ** (0.5 ** ((k - i) / 6)) })) };
}
