import { gsap } from 'gsap';
import { clamp, contrast, css, hex, lerp, mix } from './color.js';

// Average colours of the painted skies on the side where the words are: top, behind the text, horizon.
const PICTURE = {
  day: ['#a9ccdf', '#d6e3e0', '#f5e9d0'], dusk: ['#6986a2', '#bca9a1', '#f3c78f'],
  night: ['#161f31', '#24344f', '#555565'], smog: ['#c7b797', '#a19170', '#6d5f45'],
};
for (const name of Object.keys(PICTURE)) PICTURE[name] = PICTURE[name].map(hex);
const INK = hex('#121b33');
const CREAM = hex('#fffaf0');
const ease = (t) => t * t * (3 - 2 * t);

/** Everything that colours the scene, for one hour. */
export function skyFor(hour) {
  const altitude = hour.sun.altitude;
  const cloud = clamp(hour.cloud / 100);
  const smoke = clamp(hour.pm25 / 115) ** 0.75;
  return {
    dark: clamp((3 - altitude) / 11), dusk: ease(clamp((11 - altitude) / 9)), deep: ease(clamp((1 - altitude) / 8)),
    cloud, smoke, grey: cloud * 0.5, dirt: mix(hex('#a58d6b'), hex('#37303a'), clamp((3 - altitude) / 11)),
  };
}

/** What the eye sees when the pictures lie on top of each other. The same sums as in scene.css. */
function seen({ dusk, deep, grey, smoke }) {
  const dim = 1 - deep * 0.74;
  return [0, 1, 2].map((i) => {
    let c = mix(mix(PICTURE.day[i], PICTURE.dusk[i], dusk), PICTURE.night[i], deep);
    c = mix(c, hex('#aab4bd').map((x) => x * dim), grey);
    return mix(c, PICTURE.smog[i].map((x) => x * dim), smoke * (0.9 - deep * 0.32));
  });
}

/** The weather between two hours, so that dusk does not come in steps. */
export function skyAt(hours, time) {
  const i = Math.max(0, Math.floor(time)); const a = hours[Math.min(i, hours.length - 1)]; const b = hours[Math.min(i + 1, hours.length - 1)]; const t = time - i;
  return { ...a, pm25: lerp(a.pm25, b.pm25, t), cloud: lerp(a.cloud, b.cloud, t), sun: { altitude: lerp(a.sun.altitude, b.sun.altitude, t) } };
}

let current = null;
let target = null;
const NUMBERS = ['dark', 'dusk', 'deep', 'cloud', 'grey', 'smoke'];

/** Hands the values to the given elements only. Setting them higher up would restyle every window on every frame. */
export function paintSky(roots, sky) {
  for (const root of roots) {
    for (const name of NUMBERS) root.style.setProperty(`--${name}`, sky[name].toFixed(3));
    root.style.setProperty('--haze', css(sky.dirt));
  }
}

/** Slide the sky towards the given hour. Text ink flips at once, whichever reads better. */
export function setSky(root, parts, hour, { instant = false, small = false } = {}) {
  target = skyFor(hour);
  const [top, middle] = seen(target);
  const worst = (ink) => Math.min(contrast(ink, top) * 1.5, contrast(ink, middle)); // the word on top is huge, so it needs less
  root.style.setProperty('--sky-ink', css(worst(INK) >= worst(CREAM) ? INK : CREAM));
  root.classList.toggle('is-night', hour.sun.altitude < -2);
  // On a phone the values jump once an hour and a CSS transition (scene.css) does the sliding, without restyling every frame.
  if (instant || !current || innerWidth < 860) { current = structuredClone(target); paintSky(parts, current); return; }
  // While the day runs by itself every step is tiny: paint it as it is, and only when somebody could see the difference.
  if (small && !setSky.running) { if (NUMBERS.some((key) => Math.abs(current[key] - target[key]) > 0.006)) { current = structuredClone(target); paintSky(parts, current); } return; }
  if (!setSky.running) { setSky.running = true; gsap.ticker.add(step); }
  setSky.parts = parts;
}

// Repainting the sky restyles the whole street. A slow phone gets fewer repaints, so that the rest keeps moving.
let since = 0; let pause = 0; let fresh = false;
function step(_, delta) {
  if (fresh) { fresh = false; pause = delta > 34 ? Math.min(260, delta * 2.5) : 0; }
  since += delta;
  if (since < pause) return;
  const t = 1 - Math.exp(-since / 190);
  since = 0; fresh = true;
  let far = 0;
  current.dirt = mix(current.dirt, target.dirt, t);
  for (const key of NUMBERS) { current[key] = lerp(current[key], target[key], t); far = Math.max(far, Math.abs(current[key] - target[key])); }
  if (far < 0.004) { current = structuredClone(target); setSky.running = false; gsap.ticker.remove(step); }
  paintSky(setSky.parts, current);
}
