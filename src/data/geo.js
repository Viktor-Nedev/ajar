// Two flat pictures of a round earth. The outlines in world.json were drawn with the same functions (tools/map.mjs).
const RAD = Math.PI / 180;
const cone = (() => { // Lambert's conic projection: Europe keeps its shape
  const [a, b, lat0, lon0] = [42, 62, 50, 13].map((x) => x * RAD); const t = (x) => Math.tan(Math.PI / 4 + x / 2);
  const n = Math.log(Math.cos(a) / Math.cos(b)) / Math.log(t(b) / t(a)); const f = (Math.cos(a) * t(a) ** n) / n; const r0 = f / t(lat0) ** n;
  return (lon, lat) => { const r = f / t(Math.max(-60, lat) * RAD) ** n; const turn = n * (lon * RAD - lon0); return [r * Math.sin(turn), r0 - r * Math.cos(turn)]; };
})();

/** Each view: size of the picture and where a place lies in it. */
export const VIEWS = {
  europe: { width: 1200, height: 740, at(lon, lat) { const [x, y] = cone(lon, lat); return [575 + x * 1180, 332 - y * 1180]; } },
  world: { width: 1200, height: 520, at: (lon, lat) => [((lon + 168) / 350) * 1200, ((76 - lat) / 133) * 520] },
};
/** The outline of the night on a map, as a path. The sun's place comes from its declination and the longitude where it is noon. */
export function nightPath(view, { declination, noon }) {
  const d = Math.abs(declination) < 0.3 ? 0.3 * Math.sign(declination || 1) : declination; const points = [];
  for (let lon = -200; lon <= 200; lon += 4) points.push([lon, Math.atan(-Math.cos((lon - noon) * RAD) / Math.tan(d * RAD)) / RAD]);
  const edge = d > 0 ? -89 : 89; const { at } = VIEWS[view]; const clampLat = (x) => (view === 'europe' ? Math.min(88, Math.max(-20, x)) : x);
  const all = view === 'europe' ? points.filter(([lon]) => lon >= -110 && lon <= 136) : points;
  const ring = [...all, [all.at(-1)[0], edge], ...(view === 'europe' ? all.map(([lon]) => [lon, edge]).reverse() : [[all[0][0], edge]])];
  return `M${ring.map(([lon, lat]) => at(lon, clampLat(lat)).map((x) => x.toFixed(0)).join(' ')).join('L')}Z`;
}
/** Declination of the sun and the longitude under it, good to about a degree. */
export function sunOver(unix) {
  const day = unix / 86400 - 10957.5; const g = (357.529 + 0.98560028 * day) * RAD; const q = 280.459 + 0.98564736 * day; const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD; const e = 23.44 * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD; const sidereal = (280.46062 + 360.98564737 * day) % 360;
  return { declination: Math.asin(Math.sin(e) * Math.sin(l)) / RAD, noon: ((((ra - sidereal) % 360) + 540) % 360) - 180 };
}
