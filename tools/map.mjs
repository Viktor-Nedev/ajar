// Draws src/data/world.json from the free outlines of Natural Earth (public domain).
// Usage: node tools/map.mjs <folder with the geojson files>
import { readFileSync, writeFileSync } from 'node:fs';
import { VIEWS } from '../src/data/geo.js';

const dir = process.argv[2]; const read = (name) => JSON.parse(readFileSync(`${dir}/${name}.geojson`)).features;
const rings = (g) => ({ Polygon: () => g.coordinates, MultiPolygon: () => g.coordinates.flat(), LineString: () => [g.coordinates], MultiLineString: () => g.coordinates })[g.type]();

/** Drop points that change the line by less than `e` (Douglas and Peucker). */
function thin(p, e) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)]; const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const long = Math.hypot(dx, dy); let far = 0; let k = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = long ? Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / long : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d > far) { far = d; k = i; } }
  return far > e ? [...thin(p.slice(0, k + 1), e).slice(0, -1), ...thin(p.slice(k), e)] : [a, b];
}
function draw(view, features, { closed, e, small = 0, box }) {
  const { width, height, at } = VIEWS[view]; let out = '';
  for (const f of features) for (const ring of rings(f.geometry)) {
    if (box && !ring.some(([lon, lat]) => lon > box[0] && lon < box[2] && lat > box[1] && lat < box[3])) continue;
    const flat = ring.map(([lon, lat]) => at(box ? Math.min(box[2] + 30, Math.max(box[0] - 30, lon)) : lon, lat));
    const xs = flat.map((p) => p[0]); const ys = flat.map((p) => p[1]);
    if (Math.max(...xs) < 0 || Math.min(...xs) > width || Math.max(...ys) < 0 || Math.min(...ys) > height) continue;
    if (closed && (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < small) continue;
    const half = closed ? flat.length >> 1 : 0; const line = closed ? [...thin(flat.slice(0, half + 1), e).slice(0, -1), ...thin(flat.slice(half), e)] : thin(flat, e);
    if (line.length < (closed ? 4 : 2)) continue;
    let [px, py] = [0, 0]; line.forEach(([x, y], i) => { const [rx, ry] = [Math.round(x), Math.round(y)]; if (i && rx === px && ry === py) return; out += i ? `l${rx - px} ${ry - py}` : `M${rx} ${ry}`; [px, py] = [rx, ry]; }); if (closed) out += 'z';
  }
  return out.replace(/ -/g, '-');
}
const europe = [-32, 22, 62, 75];
const lines = (name) => read(name).filter((f) => /^International/.test(f.properties.FEATURECLA)); // only borders that nobody disputes
const map = {
  europe: { land: draw('europe', read('ne_50m_land'), { closed: true, e: 0.8, small: 26, box: europe }), border: draw('europe', lines('ne_50m_admin_0_boundary_lines_land'), { e: 0.8, box: europe }) },
  world: { land: draw('world', read('ne_110m_land'), { closed: true, e: 0.6, small: 12 }), border: draw('world', lines('ne_110m_admin_0_boundary_lines_land'), { e: 0.7 }) },
};
writeFileSync(new URL('../src/data/world.json', import.meta.url), `${JSON.stringify(map)}\n`);
console.log(Object.entries(map).map(([k, v]) => `${k}: ${v.land.length} + ${v.border.length}`).join(', '));
