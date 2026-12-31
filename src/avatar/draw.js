// The picture of a person: painted parts laid over each other on a square of 240 by 240, and coloured on the way.
// Hair, cloth and skin are painted once. A filter gives them their colour, so ten hair colours cost nothing to load.
import { cleanFace, CLOTH_COLOURS, GROUNDS, HAIR_COLOURS, layers, SKIN } from './face.js';
import { PLACE } from './parts.js';

const files = import.meta.glob('../art/face/*.webp', { eager: true, query: '?url', import: 'default' });
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); const n3 = (x) => Math.round(Math.min(1, Math.max(0, x)) * 1000) / 1000;
const css = (c) => `rgb(${c.map((x) => Math.round(Math.min(1, x) * 255)).join(' ')})`; const shade = (hex, by) => css(rgb(hex).map((x) => x * by));
const table = (hex, steps) => rgb(hex).map((c, i) => `<feFunc${'RGB'[i]} type="table" tableValues="${steps(c).map(n3).join(' ')}"/>`).join('');
/** From the darkest to the lightest grey of the painting. Its middle becomes the colour itself. */
const HAIR = (c) => [c * 0.1, c * 0.55, c, c * 1.16 + (1 - c) * 0.16, c * 0.6 + 0.4]; const CLOTH = (c) => [c * 0.14, c * 0.38, c * 0.63, c * 0.9, c * 1.12 + 0.04];
const NECK = [0.98, 0.98, 0.98, 0.98, 0.97, 0.97, 0.92, 0.86]; // how light the painted neck ends, by face
const BASE = [226, 173, 130].map((x) => x / 255);
const PAINT = { hair: (f) => table(HAIR_COLOURS[f[3]], HAIR), cloth: (f) => table(CLOTH_COLOURS[f[5]], CLOTH), hat: (f) => table(CLOTH_COLOURS[(f[5] + 1) % CLOTH_COLOURS.length], CLOTH), skin: (f) => rgb(SKIN[f[1]]).map((c, i) => `<feFunc${'RGB'[i]} type="linear" slope="${Math.round((c / BASE[i]) * 1000) / 1000}"/>`).join('') };
const mark = Math.random().toString(36).slice(2, 7); let count = 0;

/** Hair comes out from under a hat in a bow, not along a ruler. */
const under = ([l, r, w], tail) => `M-10 250V${l + 62}H28C30 ${l + 16} ${86 - w} ${l - 4} ${120 - w} ${l}L${120 + w} ${r}${tail ? `Q184 ${r + 8} 194 ${r + 38}T216 ${r + 92}` : `C${154 + w} ${r - 4} 210 ${r + 16} 212 ${r + 62}`}H250V250Z`;

/** The inside of the picture, without its frame. */
function person(face) {
  const id = `f${mark}${count += 1}`; const used = new Set(); const skin = SKIN[face[1]]; const tint = HAIR_COLOURS[face[3]];
  let round = null;
  const html = layers(face).map(({ part, paint, down, rim, behind, neck, collar, scarf, lining, tail }) => {
    let one;
    if (neck) one = `<path d="${face[0] ? 'M97 172H143' : 'M103 161H137'}L141 208H99Z" fill="${shade(skin, NECK[face[0]])}"/>`;
    else if (collar) one = `<path d="M91 ${collar + 3}Q120 ${collar - 5} 149 ${collar + 3}V206H91Z" fill="${face[4] === 7 ? '#c9c2b2' : shade(CLOTH_COLOURS[face[5]], 0.46)}"/>`;
    else if (lining) one = `<path d="M120 50C152 50 166 84 164 116C162 150 146 182 120 184C94 182 78 150 76 116C74 84 88 50 120 50Z" fill="${shade(CLOTH_COLOURS[(face[5] + 1) % CLOTH_COLOURS.length], 0.4)}"/>`;
    else if (scarf) one = '<path d="M77 146Q120 128 157 148V188H77Z" fill="#234c3d"/>';
    else if (behind) { const [w, y0, y1, r = 14] = behind; one = `<path d="M${120 - w} ${y0}H${120 + w}V${y1 - r}Q${120 + w} ${y1} ${120 + w - r} ${y1}H${120 - w + r}Q${120 - w} ${y1} ${120 - w} ${y1 - r}Z" fill="${shade(tint, 0.42)}"/>`; } else { const [x, y, w, h] = PLACE[part]; if (paint) used.add(paint); one = `<image href="${files[`../art/face/${part}.webp`]}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"${paint ? ` filter="url(#${id}${paint})"` : ''}/>`; }
    if (rim) { round = [rim, tail]; one = `<g clip-path="url(#${id}rim)">${one}</g>`; }
    return down ? `<g transform="translate(0 ${down})">${one}</g>` : one;
  }).join('');
  return `<defs>${[...used].map((p) => `<filter id="${id}${p}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feComponentTransfer>${PAINT[p](face)}</feComponentTransfer></filter>`).join('')}${round ? `<clipPath id="${id}rim"><path d="${under(...round)}"/></clipPath>` : ''}</defs>${html}`;
}
const frame = (box, inside, title) => `<svg class="face6" viewBox="0 0 ${box}" xmlns="http://www.w3.org/2000/svg" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>${inside}</svg>`;

/** The whole person as a string of SVG. `title` is read out; without it the picture is decoration. */
export function drawFace(list, { title = '', ground = true } = {}) {
  const face = cleanFace(list);
  return frame('240 240', `${ground ? `<rect width="240" height="240" fill="${GROUNDS[face[10]]}"/><circle cx="120" cy="96" r="104" fill="#fff" opacity=".16"/>` : ''}${person(face)}`, title);
}

/** The same person sitting on a bench: a lap, two legs and shoes, and arms where the sleeves are short. On 240 by 400. */
export function drawSitting(list) {
  const face = cleanFace(list); const EDGE = 'stroke="#43302b" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"'; const legs = face[5] === 7 ? '#7a5638' : '#3a4668'; const [skin, dark, light] = [SKIN[face[1]], shade(legs, 0.74), shade(legs, 1.22)]; const bare = [0, 2, 5].includes(face[4]);
  const both = (one) => one + `<g transform="matrix(-1 0 0 1 240 0)">${one}</g>`;
  const arm = `<path d="M32 236C24 262 30 290 48 304L74 292C64 280 64 262 68 240Z" fill="${skin}" ${EDGE}/>`;
  const leg = `<path d="M118 296C104 284 66 284 58 304C54 322 60 338 66 350L70 376H106L112 346C118 330 120 312 118 296Z" fill="${legs}" ${EDGE}/><path d="M70 306C78 298 96 298 104 304" fill="none" stroke="${light}" stroke-width="5" stroke-linecap="round" opacity=".7"/><path d="M106 330C104 346 102 360 100 372" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round" opacity=".7"/><path d="M68 374H108V392H56C54 382 60 376 68 374Z" fill="#8a4a2c" ${EDGE}/><path d="M56 392H108" stroke="#43302b" stroke-width="5" stroke-linecap="round"/>`;
  const hand = `<path d="M44 294C50 282 80 282 86 294C88 306 70 312 56 308C44 306 40 300 44 294Z" fill="${skin}" ${EDGE}/>`;
  return frame('240 400', `${bare ? both(arm) : ''}${person(face)}<g transform="matrix(1.17 0 0 1 -20.4 0)">${both(leg)}</g>${both(hand)}`);
}

/** The same person on their feet, for the walk through the town: two legs that can swing under a body that can sway. On 240 by 430. */
export function drawWalking(list) {
  const face = cleanFace(list); const EDGE = 'stroke="#33241f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'; const legs = face[5] === 7 ? '#7a5638' : '#3a4668'; const skin = SKIN[face[1]]; const bare = [0, 2, 5].includes(face[4]);
  const leg = (side) => `<g class="walker__leg walker__leg--${side}"><path d="${side === 'l' ? 'M66 282H121L118 344L115 400H76Z' : 'M174 282H119L122 344L125 400H164Z'}" fill="${side === 'l' ? legs : shade(legs, 0.84)}" ${EDGE}/><path d="${side === 'l' ? 'M74 396H117V424H58C55 408 62 400 74 396Z' : 'M166 396H123V424H182C185 408 178 400 166 396Z'}" fill="#8a4a2c" ${EDGE}/></g>`;
  const both = (one) => one + `<g transform="matrix(-1 0 0 1 240 0)">${one}</g>`;
  const arm = `<path d="M32 232C26 258 30 282 42 300L72 294C64 276 64 258 70 238Z" fill="${skin}" ${EDGE}/>`; const hand = `<path d="M38 292C44 282 72 282 76 293C78 308 66 316 54 314C42 312 36 302 38 292Z" fill="${skin}" ${EDGE}/>`;
  return frame('240 430', `${leg('r')}${leg('l')}<g class="walker__body">${bare ? both(arm) : ''}${person(face)}${both(hand)}</g>`).replace('face6', 'face6 walker__pic');
}
