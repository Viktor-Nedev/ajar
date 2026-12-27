import { gsap } from 'gsap';
import { clamp, contrast, css, hex, lerp, mix } from './color.js';

// Sky colours by height of the sun: top, middle, horizon.
const STOPS = [
  [-18, '#0b1230', '#141f47', '#27356a'], [-8, '#141d45', '#2f3970', '#7a5a80'], [-2, '#2c3c78', '#9b6a86', '#eb9467'],
  [4, '#5b8cc0', '#e0a98c', '#ffcf8a'], [14, '#5fa6d9', '#a9d3e2', '#f6e3b4'], [35, '#3f93d4', '#8cc8e6', '#dcefec'],
].map(([alt, ...c]) => [alt, ...c.map(hex)]);
const INK = hex('#121b33');
const CREAM = hex('#fffaf0');

function base(altitude) {
  const a = clamp(altitude, STOPS[0][0], STOPS[STOPS.length - 1][0]);
  const i = Math.max(0, STOPS.findIndex((s, j) => j && a <= s[0]) - 1);
  const [lo, hi] = [STOPS[i], STOPS[i + 1]];
  const t = (a - lo[0]) / (hi[0] - lo[0]);
  return [1, 2, 3].map((k) => mix(lo[k], hi[k], t));
}

/** Everything that colours the scene, for one hour. */
export function skyFor(hour) {
  const altitude = hour.sun.altitude;
  const dark = clamp((3 - altitude) / 11);
  const cloud = clamp(hour.cloud / 100);
  const smoke = clamp(hour.pm25 / 115) ** 0.75;
  const grey = mix(hex('#b4bec7'), hex('#2a3352'), dark);
  const dirt = mix(hex('#a58569'), hex('#4a3b45'), dark);
  const colors = base(altitude).map((c, i) => mix(mix(c, grey, cloud * 0.42), dirt, smoke * [0.45, 0.7, 0.85][i]));
  return { colors, dark, cloud, smoke, dirt };
}

let current = null;
let target = null;

/** Hands the colours to the given elements only. Setting them higher up would restyle every window on every frame. */
export function paintSky(roots, { colors, dark, cloud, smoke, dirt }) {
  const values = {
    '--sky-1': css(colors[0]), '--sky-2': css(colors[1]), '--sky-3': css(colors[2]),
    '--dark': dark.toFixed(3), '--cloud': cloud.toFixed(3), '--smoke': smoke.toFixed(3), '--haze': css(dirt),
    // Far roofs melt into the horizon, near ones keep their own colour.
    '--city-far': css(mix(colors[2], mix(hex('#5d7fa0'), hex('#1a2550'), dark), 0.38)),
    '--city-mid': css(mix(colors[2], mix(hex('#58708c'), hex('#141d42'), dark), 0.66)),
    '--city-near': css(mix(colors[2], mix(hex('#3f526e'), hex('#0e1634'), dark), 0.86)),
  };
  for (const root of roots) for (const [name, value] of Object.entries(values)) root.style.setProperty(name, value);
}

/** Slide the sky towards the given hour. Text ink flips at once, whichever reads better. */
export function setSky(root, parts, hour, { instant = false } = {}) {
  target = skyFor(hour);
  const behindText = mix(target.colors[0], target.colors[1], 0.7);
  root.style.setProperty('--sky-ink', css(contrast(INK, behindText) >= contrast(CREAM, behindText) ? INK : CREAM));
  root.classList.toggle('is-night', hour.sun.altitude < -2);
  if (instant || !current) { current = structuredClone(target); paintSky(parts, current); return; }
  if (!setSky.running) { setSky.running = true; gsap.ticker.add(step); }
  setSky.parts = parts;
}

function step(_, delta) {
  const t = 1 - Math.exp(-delta / 190);
  let far = 0;
  current.colors = current.colors.map((c, i) => mix(c, target.colors[i], t));
  current.dirt = mix(current.dirt, target.dirt, t);
  for (const key of ['dark', 'cloud', 'smoke']) { current[key] = lerp(current[key], target[key], t); far = Math.max(far, Math.abs(current[key] - target[key])); }
  far = Math.max(far, ...current.colors.flatMap((c, i) => c.map((x, j) => Math.abs(x - target.colors[i][j]) / 255)));
  if (far < 0.004) { current = structuredClone(target); setSky.running = false; gsap.ticker.remove(step); }
  paintSky(setSky.parts, current);
}
