// A person out of a few small numbers. The numbers are all that is kept and all that travels, never a photo.
// Everything is drawn here, on a square of 240 by 240.
const INK = '#16213a';
export const SKIN = ['#f8dfc9', '#f1c9a5', '#e2ad82', '#cd9264', '#b17647', '#8e5a36', '#6b422b', '#4d3022'];
export const HAIR_COLOURS = ['#231e25', '#3f281c', '#6d4326', '#96431f', '#cd6b2c', '#e3b762', '#9ba1a8', '#ece8df', '#2d6cb0', '#a8456f'];
export const CLOTH_COLOURS = ['#1e4fa3', '#a8462c', '#2f6b57', '#e0a53a', '#6f3a63', '#6da7c9', '#f0e6cf', '#2b3553', '#3a9a94', '#d98291'];
export const GROUNDS = ['#a9cfe4', '#ffc45c', '#e08d6a', '#8fbf9f', '#c9b2d6', '#dcae5e', '#22305c', '#f0e6cf'];

/** In the order in which they are kept. `size` is how many there are to choose from; `free` parts may be left out, which is number 0. */
export const PARTS = [
  { id: 'face', name: 'Face', size: 8 }, { id: 'skin', name: 'Skin', size: SKIN.length, colours: SKIN },
  { id: 'hair', name: 'Hair', size: 15, free: true }, { id: 'tint', name: 'Hair colour', size: HAIR_COLOURS.length, colours: HAIR_COLOURS },
  { id: 'clothes', name: 'Clothes', size: 10 }, { id: 'cloth', name: 'Colour', size: CLOTH_COLOURS.length, colours: CLOTH_COLOURS },
  { id: 'glasses', name: 'Glasses', size: 5, free: true }, { id: 'hat', name: 'On the head', size: 8, free: true },
  { id: 'beard', name: 'Beard', size: 5, free: true }, { id: 'extra', name: 'Something more', size: 7, free: true },
  { id: 'ground', name: 'Behind you', size: GROUNDS.length, colours: GROUNDS }, { id: 'door', name: 'Your door', size: 6 },
];
export const PLAIN = [3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0];
/** The painted doors, by the neighbour who has one like it. */
export const DOORS = [['petrov', 'Green'], ['ada', 'Plum'], ['elena', 'Blue'], ['iva', 'Yellow'], ['mila', 'Red'], ['niko', 'Teal']];

/** Numbers may come from somebody else's browser, so believe nothing. */
export function cleanFace(list) { return PARTS.map(({ size }, i) => { const n = list?.[i]; return Number.isInteger(n) && n >= 0 && n < size ? n : PLAIN[i]; }); }

const pickOf = (random, size) => Math.floor(random() * size) % size;
/** Somebody new. Beards, hats and the rest stay the exception, and only real hair colours come by chance. */
export function anybody(random = Math.random) {
  const f = PARTS.map(({ size }) => pickOf(random, size)); const rare = (i, chance) => { if (random() > chance) f[i] = 0; };
  const old = f[0] >= 6; f[2] = 1 + pickOf(random, 14); f[3] = old ? 6 + pickOf(random, 2) : pickOf(random, 6); if (f[1] > 3 && !old) f[3] = pickOf(random, 3);
  rare(6, 0.32); rare(7, 0.22); rare(9, 0.4); if (f[0] < 3 || [6, 7, 8, 9, 10, 11, 12].includes(f[2]) || f[7] === 3) f[8] = 0; else rare(8, 0.45);
  return f;
}

/* ---------- Drawing ---------- */

const FACES = [ // half the width and height of the head, how full the jaw and the chin are, the size of the eyes, the mouth
  { w: 47, h: 48, jaw: 0.8, chin: 28, eye: 7, mouth: 0, blush: 0.5 }, { w: 45, h: 53, jaw: 0.7, chin: 21, eye: 6.4, mouth: 1, blush: 0.34 },
  { w: 47, h: 54, jaw: 0.84, chin: 25, eye: 6, mouth: 2, blush: 0.24 }, { w: 50, h: 54, jaw: 0.86, chin: 31, eye: 5.8, mouth: 0, blush: 0.3 },
  { w: 44, h: 59, jaw: 0.72, chin: 21, eye: 5.7, mouth: 2, blush: 0.2 }, { w: 49, h: 57, jaw: 1, chin: 33, eye: 5.5, mouth: 1, blush: 0.16 },
  { w: 46, h: 55, jaw: 0.8, chin: 25, eye: 5.3, mouth: 2, blush: 0.4, old: 1 }, { w: 49, h: 57, jaw: 0.95, chin: 31, eye: 5.2, mouth: 0, blush: 0.26, old: 2 },
];
const CX = 120; const CY = 104;
const shade = (hex, by) => `#${[1, 3, 5].map((i) => Math.round(Math.min(255, Math.max(0, parseInt(hex.slice(i, i + 2), 16) * by))).toString(16).padStart(2, '0')).join('')}`;
const P = (d, fill, more = '') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
const line = (d, colour = INK, width = 4, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const dot = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const blob = (x, y, r, fill) => dot(x, y, r, fill, `stroke="${INK}" stroke-width="4"`);
const n1 = (x) => Math.round(x * 10) / 10;

function head({ w, h, jaw, chin }, skin) {
  const [l, r, b] = [CX - w, CX + w, CY + h];
  const ear = (x, s) => `<ellipse cx="${x}" cy="${CY + 9}" rx="9" ry="13" fill="${skin}" stroke="${INK}" stroke-width="4"/>${line(`M${x + 3 * s} ${CY + 4}q${-6 * s} 5 0 11`, shade(skin, 0.72), 3)}`;
  return ear(l, 1) + ear(r, -1) + P(`M${l} ${CY}C${l} ${n1(CY - h * 1.3)} ${r} ${n1(CY - h * 1.3)} ${r} ${CY}C${r} ${n1(CY + h * jaw)} ${CX + chin} ${b} ${CX} ${b}C${CX - chin} ${b} ${l} ${n1(CY + h * jaw)} ${l} ${CY}Z`, skin);
}

function look({ w, h, eye, mouth, blush, old }, skin, tint) {
  const x = w * 0.43; const y = CY + 7; const dark = shade(skin, 0.68); const brow = old ? shade(tint, 0.86) : shade(tint, 0.8); let s = '';
  for (const d of [-1, 1]) {
    const e = CX + d * x;
    s += `<ellipse cx="${e}" cy="${y + 21}" rx="10" ry="6.500" fill="#d9573f" opacity="${blush * 0.55}"/>`;
    s += `<ellipse cx="${e}" cy="${y}" rx="${eye + 2.6}" ry="${eye + 1.4}" fill="#fffdf6"/>${dot(e + 0.6, y + 0.5, n1(eye * 0.82), INK)}${dot(e + eye * 0.34, y - eye * 0.3, n1(eye * 0.27), '#fff')}${line(`M${e - eye - 3} ${y - eye * 0.5}Q${e} ${y - eye * 1.9} ${e + eye + 3} ${y - eye * 0.5}`, INK, 3.2)}`;
    s += line(`M${e - 9} ${y - 17 + (d < 0 ? 2 : -1)}Q${e} ${y - 23} ${e + 9} ${y - 17 + (d < 0 ? -1 : 2)}`, brow, old === 2 ? 6.5 : 4.4);
    if (old) s += line(`M${e - 8} ${y + 12}q8 5 16 0`, dark, 2.4, 'opacity=".7"') + line(`M${CX + d * (x - 3)} ${y + 24}q${d * 7} 6 ${d * 5} 15`, dark, 2.4, 'opacity=".6"');
  }
  if (old) s += line(`M${CX - 17} ${n1(CY - h * 0.45)}q17 -5 34 0`, dark, 2.4, 'opacity=".5"');
  s += line(`M${CX - 1} ${y + 5}q-7 13 3 15`, dark, 3.4);
  const m = y + h * 0.56;
  s += [line(`M${CX - 13} ${m - 2}Q${CX} ${m + 11} ${CX + 13} ${m - 2}`), `<path d="M${CX - 14} ${m - 3}Q${CX} ${m + 1} ${CX + 14} ${m - 3}Q${CX + 9} ${m + 12} ${CX} ${m + 12}Q${CX - 9} ${m + 12} ${CX - 14} ${m - 3}Z" fill="#fffdf6" stroke="${INK}" stroke-width="3.600" stroke-linejoin="round"/>`, line(`M${CX - 10} ${m + 2}Q${CX + 2} ${m + 8} ${CX + 12} ${m - 2}`)][mouth];
  return s;
}

/** Hair is two layers: what falls behind the neck, and what lies on the forehead. */
function hair(kind, { w, h }, c) {
  const [l, r, t] = [CX - w, CX + w, CY - h]; const hi = shade(c, 1.35); const lo = shade(c, 0.72);
  const cap = (line0, up = 20, side = 8) => `M${l - 4} ${CY + side}C${l - 14} ${t - up} ${r + 14} ${t - up} ${r + 4} ${CY + side}L${r - 3} ${CY - 6}C${r - 4} ${n1(CY - h * 0.5)} ${n1(CX + w * 0.5)} ${n1(CY - h * line0)} ${CX} ${n1(CY - h * line0)}C${n1(CX - w * 0.5)} ${n1(CY - h * line0)} ${l + 4} ${n1(CY - h * 0.5)} ${l + 3} ${CY - 6}Z`;
  const gloss = line(`M${CX - w * 0.55} ${t + 7}q${n1(w * 0.45)} -13 ${w} -3`, hi, 4.5, 'opacity=".55"');
  const parted = `M${l - 5} ${CY + 14}C${l - 16} ${t - 24} ${r + 16} ${t - 24} ${r + 5} ${CY + 14}L${r - 2} ${CY - 2}C${r - 2} ${CY - h * 0.5} ${CX + 20} ${t + 17} ${CX - 14} ${t + 8}C${CX - 24} ${t + 26} ${l + 6} ${CY - 24} ${l + 2} ${CY - 2}Z`;
  const bangs = `M${l - 5} ${CY + 12}C${l - 16} ${t - 23} ${r + 16} ${t - 23} ${r + 5} ${CY + 12}L${r - 2} ${CY - 12}Q${CX} ${CY - 26} ${l + 2} ${CY - 12}Z`;
  const ring = (list) => list.map(([x, y, a]) => blob(x, y, a, c)).join('') + list.map(([x, y, a]) => dot(x, y, a - 1.5, c)).join('');
  const round = (a, b, count, big, from = 180, to = 360) => Array.from({ length: count }, (_, i) => { const g = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180; return [n1(CX + Math.cos(g) * a), n1(CY - 8 + Math.sin(g) * b), big]; });
  const strands = (d) => line(d, lo, 3, 'opacity=".6"');
  switch (kind) {
    case 1: return ['', P(cap(0.56, 17), c) + gloss];
    case 2: return ['', P(`M${l - 4} ${CY + 6}C${l - 12} ${t - 22} ${r + 20} ${t - 26} ${r + 4} ${CY + 6}L${r - 3} ${CY - 12}C${r - 8} ${CY - h * 0.62} ${CX + 24} ${CY - h * 0.56} ${CX - 22} ${CY - h * 0.7}C${l + 10} ${CY - h * 0.5} ${l + 4} ${CY - 22} ${l + 3} ${CY - 8}Z`, c) + gloss + strands(`M${CX - 20} ${t + 13}q26 -6 48 7`)];
    case 3: return ['', P(`M${l - 3} ${CY + 2}C${l - 12} ${t + 4} ${l + 8} ${t - 12} ${CX - 24} ${t - 14}C${CX - 8} ${t - 38} ${CX + 48} ${t - 34} ${r - 2} ${t - 2}C${r + 12} ${t + 14} ${r + 6} ${CY - 16} ${r + 3} ${CY + 2}L${r - 4} ${CY - 14}C${r - 10} ${CY - h * 0.5} ${CX + 12} ${CY - h * 0.62} ${CX - 20} ${CY - h * 0.6}C${l + 10} ${CY - h * 0.56} ${l + 4} ${CY - 26} ${l + 3} ${CY - 10}Z`, c) + line(`M${CX - 16} ${t - 6}q22 -20 46 -4`, hi, 4.5, 'opacity=".55"')];
    case 4: return ['', ring(round(w + 1, h + 3, 9, 14, 176, 364)) + ring(round(w * 0.6, h * 0.76, 5, 13, 206, 334))];
    case 5: return [blob(CX, CY - 20, w + 36, c) + ring(round(w + 30, h + 26, 11, 15, 150, 390)) + dot(CX, CY - 20, w + 33, c), P(cap(0.6, 14, 4), c, 'stroke="none"')];
    case 6: return [P(`M${l - 14} ${CY + 46}C${l - 26} ${t - 34} ${r + 26} ${t - 34} ${r + 14} ${CY + 46}Q${CX} ${CY + 60} ${l - 14} ${CY + 46}Z`, c), P(bangs, c) + gloss];
    case 7: return [P(`M${l - 14} 196C${l - 24} ${t - 34} ${r + 24} ${t - 34} ${r + 14} 196Q${CX} 210 ${l - 14} 196Z`, c) + strands(`M${l - 6} 178V${CY + 6}M${r + 6} 178V${CY + 6}`), P(`M${l - 5} ${CY + 24}C${l - 14} ${t - 22} ${CX - 14} ${t - 16} ${CX} ${t - 9}C${CX + 14} ${t - 16} ${r + 14} ${t - 22} ${r + 5} ${CY + 24}C${r + 2} ${CY - 26} ${CX + 20} ${t + 18} ${CX} ${t + 6}C${CX - 20} ${t + 18} ${l - 2} ${CY - 26} ${l - 5} ${CY + 24}Z`, c) + gloss];
    case 8: return [P(`M${l - 12} 190q-16 -12 -5 -28q-14 -14 -2 -32q-10 -18 2 -34C${l - 8} ${t - 38} ${r + 8} ${t - 38} ${r + 17} 96q12 16 2 34q12 18 -2 32q11 16 -5 28q-14 12 -28 2H${l + 16}q-14 10 -28 -2Z`, c), P(parted, c) + gloss];
    case 9: return [P(`M${r - 4} ${t + 4}C${r + 52} ${t - 14} ${r + 46} ${CY + 40} ${r + 22} ${CY + 70}C${r + 20} ${CY + 30} ${r + 18} ${CY - 4} ${r - 8} ${t + 26}Z`, c) + strands(`M${r + 12} ${t + 12}q20 26 14 66`), P(cap(0.6, 18), c) + gloss + dot(r + 2, t + 14, 7, '#a8462c', `stroke="${INK}" stroke-width="3.500"`)];
    case 10: return [blob(CX + 2, t - 14, 22, c) + line(`M${CX - 10} ${t - 20}q12 -8 24 2`, hi, 4, 'opacity=".55"'), P(cap(0.6, 17), c) + gloss];
    case 11: return [[-1, 1].map((d) => [0, 1, 2, 3].map((i) => blob(CX + d * (w + 9 - i * 1.5), CY + 24 + i * 19, 12.5 - i, c)).join('') + dot(CX + d * (w + 4), CY + 97, 7, '#ffc45c', `stroke="${INK}" stroke-width="3.500"`)).join(''), P(`M${l - 5} ${CY + 20}C${l - 14} ${t - 22} ${CX - 12} ${t - 14} ${CX} ${t - 9}C${CX + 12} ${t - 14} ${r + 14} ${t - 22} ${r + 5} ${CY + 20}C${r + 1} ${CY - 26} ${CX + 20} ${t + 18} ${CX} ${t + 6}C${CX - 20} ${t + 18} ${l - 1} ${CY - 26} ${l - 5} ${CY + 20}Z`, c) + gloss];
    case 12: return [[-1, 1].map((d) => ring([[CX + d * (w + 8), t + 2, 22], [CX + d * (w + 22), t + 14, 15], [CX + d * (w + 2), t - 14, 14]])).join(''), P(cap(0.6, 13), c) + line(`M${CX} ${t - 10}V${n1(CY - h * 0.6)}`, lo, 3)];
    case 13: return [[-1, 1].map((d) => [0, 1, 2].map((i) => P(`M${CX + d * (w - 10 + i * 9)} ${CY - 20}C${CX + d * (w + 2 + i * 10)} ${CY + 10} ${CX + d * (w - 6 + i * 11)} ${CY + 40} ${CX + d * (w - 2 + i * 10)} ${CY + 76 - i * 8}`, 'none', 'style="stroke-width:17"') + line(`M${CX + d * (w - 10 + i * 9)} ${CY - 20}C${CX + d * (w + 2 + i * 10)} ${CY + 10} ${CX + d * (w - 6 + i * 11)} ${CY + 40} ${CX + d * (w - 2 + i * 10)} ${CY + 76 - i * 8}`, c, 10)).join('')).join(''), P(cap(0.62, 18), c) + [-0.6, -0.2, 0.2, 0.6].map((k) => line(`M${n1(CX + k * w)} ${n1(t - 6 + Math.abs(k) * 14)}L${n1(CX + k * w * 0.8)} ${n1(CY - h * 0.64)}`, lo, 3)).join('')];
    case 14: return [ring([[l - 4, CY - 10, 12], [l - 6, CY + 6, 11], [r + 4, CY - 10, 12], [r + 6, CY + 6, 11]]), line(`M${CX - 14} ${t + 1}q16 -7 32 1`, c, 4)];
    default: return ['', ''];
  }
}

const BODY = 'M18 250C20 200 58 184 94 176Q120 192 146 176C182 184 220 200 222 250Z';
function clothes(kind, c, skin) {
  const lo = shade(c, 0.76); const white = '#fbf7ec'; const round = `<path d="M92 175Q120 208 148 175L141 166H99Z" fill="${skin}"/>${line('M92 175Q120 208 148 175')}`;
  const body = P(BODY, c); const arms = line('M52 250q2 -26 10 -36M188 250q-2 -26 -10 -36', lo, 4);
  const v = (deep) => `<path d="M92 174L120 ${deep}L148 174L141 164H99Z" fill="${skin}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  switch (kind) {
    case 1: return body + `<g fill="none" stroke="${white}" stroke-width="8"><path d="M30 218Q120 238 210 218"/><path d="M22 240Q120 258 218 240"/><path d="M50 197Q84 208 98 206M190 197Q156 208 142 206"/></g>${P(BODY, 'none')}${arms}${round}`;
    case 2: return body + arms + v(206) + P('M92 172L120 204L104 218L80 184Z', c) + P('M148 172L120 204L136 218L160 184Z', c) + line('M120 208V250', lo, 4) + dot(127, 226, 3.4, white) + dot(127, 243, 3.4, white);
    case 3: return P('M78 186C70 150 170 150 162 186Q120 222 78 186Z', lo) + body + arms + round + P('M84 180Q120 224 156 180Q152 206 120 214Q88 206 84 180Z', lo) + line('M106 210V236M134 210V236', white, 4.5);
    case 4: return body + arms + P('M97 156H143V182Q120 194 97 182Z', c) + line('M98 168Q120 178 142 168', lo, 4);
    case 5: return P(BODY, white) + `<g stroke="#a8462c" stroke-width="5" fill="none" opacity=".8"><path d="M40 208Q80 222 94 218M200 208Q160 222 146 218"/></g>` + round + P('M70 250V212Q120 226 170 212V250Z', c) + P('M74 214L66 188L78 184L88 216Z', c) + P('M166 214L174 188L162 184L152 216Z', c) + dot(80, 219, 4.5, '#ffc45c', `stroke="${INK}" stroke-width="3"`) + dot(160, 219, 4.5, '#ffc45c', `stroke="${INK}" stroke-width="3"`);
    case 6: return P(BODY, white) + v(192) + P('M18 250C20 200 58 184 92 175L112 250Z', c) + P('M222 250C220 200 182 184 148 175L128 250Z', c) + dot(104, 238, 3.6, '#ffc45c') + arms;
    case 7: return body + `<g fill="${white}">${[[48, 224], [76, 206], [74, 240], [104, 222], [132, 240], [142, 212], [168, 226], [192, 238], [186, 208]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="3.200" cy="-5"/><circle r="3.200" cx="5" cy="-1"/><circle r="3.200" cx="3" cy="5"/><circle r="3.200" cx="-3" cy="5"/><circle r="3.200" cx="-5" cy="-1"/><circle r="2.400" fill="#ffc45c"/></g>`).join('')}</g>${P(BODY, 'none')}${round}`;
    case 8: return P('M80 184C70 146 170 146 160 184Q120 214 80 184Z', lo) + body + arms + round + line('M120 198V250', INK, 4) + line('M126 198V250', '#fbf7ec', 3) + P('M88 178Q120 214 152 178L158 192Q120 226 82 192Z', c);
    case 9: return P(BODY, c) + round + P('M18 250C20 200 58 184 92 175L114 250Z', white) + P('M222 250C220 200 182 184 148 175L126 250Z', white) + P('M92 175L74 196L92 204L84 214L112 246Z', white) + P('M148 175L166 196L148 204L156 214L128 246Z', white) + line('M178 226h18', c, 5);
    default: return body + arms + round;
  }
}

function hat(kind, { w, h }, c) {
  const [l, r, t] = [CX - w, CX + w, CY - h]; const lo = shade(c, 0.76); const y = CY - h * 0.42;
  switch (kind) {
    case 1: return P(`M${l - 7} ${y}C${l - 10} ${t - 40} ${r + 10} ${t - 40} ${r + 7} ${y}Z`, c) + [-0.5, 0, 0.5].map((k) => line(`M${n1(CX + k * w)} ${n1(t - 16 + Math.abs(k) * 10)}V${n1(y - 14)}`, lo, 3.4)).join('') + P(`M${l - 10} ${y - 12}Q${CX} ${y - 22} ${r + 10} ${y - 12}V${y + 7}Q${CX} ${y - 4} ${l - 10} ${y + 7}Z`, lo) + blob(CX, t - 30, 12, '#fbf7ec');
    case 2: return P(`M${l - 6} ${y}C${l - 8} ${t - 36} ${r + 8} ${t - 36} ${r + 6} ${y}Z`, c) + line(`M${CX} ${t - 27}V${y - 8}`, lo, 3.4) + P(`M${CX - 14} ${y - 6}Q${r + 8} ${y - 20} ${r + 40} ${y + 5}Q${r + 8} ${y + 8} ${CX - 16} ${y + 8}Z`, lo) + dot(CX, t - 28, 5, lo, `stroke="${INK}" stroke-width="3.500"`);
    case 4: return P(`M${l + 4} ${y - 4}C${l + 2} ${t - 38} ${r - 2} ${t - 38} ${r - 4} ${y - 4}Z`, '#e8c878') + P(`M${l + 3} ${y - 20}Q${CX} ${y - 10} ${r - 3} ${y - 20}V${y - 4}H${l + 3}Z`, c) + P(`M${l - 40} ${y + 1}Q${CX} ${y - 24} ${r + 40} ${y + 1}Q${CX} ${y + 14} ${l - 40} ${y + 1}Z`, '#e8c878');
    case 5: return P(`M${l - 4} ${y - 2}C${l - 34} ${t - 14} ${CX - 20} ${t - 38} ${CX + 14} ${t - 28}C${r + 32} ${t - 26} ${r + 24} ${y - 12} ${r + 4} ${y - 2}Q${CX} ${y - 14} ${l - 4} ${y - 2}Z`, c) + line(`M${CX + 6} ${t - 29}q2 -9 8 -11`) + line(`M${l + 4} ${t - 6}q20 -16 50 -14`, shade(c, 1.3), 4, 'opacity=".6"');
    case 6: return P(`M${l - 10} ${y + 2}C${l - 14} ${t - 46} ${r + 14} ${t - 46} ${r + 10} ${y + 2}Q${CX} ${y - 12} ${l - 10} ${y + 2}Z`, c) + [-0.46, 0, 0.46].map((k) => P(`M${n1(CX + k * w * 1.1 - 5)} ${n1(y - 14)}Q${n1(CX + k * w * 0.9)} ${t - 22} ${n1(CX + k * w * 0.8)} ${n1(t - 20 + Math.abs(k) * 12)}Q${n1(CX + k * w * 1.1 + 4)} ${t - 14} ${n1(CX + k * w * 1.1 + 6)} ${n1(y - 14)}Z`, '#22305c')).join('') + line(`M${l - 6} ${y + 2}L${l + 4} ${CY + 34}M${r + 6} ${y + 2}L${r - 4} ${CY + 34}`, '#22305c', 4);
    case 7: return P(`M${l - 8} ${y + 6}C${l - 26} ${t - 26} ${CX - 24} ${t - 42} ${CX} ${t - 40}C${CX + 24} ${t - 42} ${r + 26} ${t - 26} ${r + 8} ${y + 6}Q${CX + 26} ${y - 20} ${CX} ${y - 22}Q${CX - 26} ${y - 20} ${l - 8} ${y + 6}Z`, c) + line(`M${l - 6} ${y - 14}Q${CX + 8} ${y - 34} ${CX + 26} ${t - 34}M${r + 8} ${y - 12}Q${CX - 2} ${y - 36} ${CX - 30} ${t - 30}M${l + 2} ${t - 6}Q${CX - 6} ${t - 14} ${CX + 4} ${t - 38}`, lo, 3.6);
    default: return '';
  }
}
/** A headscarf goes all around the face, so it takes the place of the hair. */
function scarf({ w, h, jaw }, c) {
  const [l, r, t, b] = [CX - w, CX + w, CY - h, CY + h]; const lo = shade(c, 0.76);
  return [P(`M${l - 16} ${CY + 8}C${l - 24} ${t - 32} ${r + 24} ${t - 32} ${r + 16} ${CY + 8}C${r + 16} ${CY + 48} 190 184 200 226Q120 252 40 226C50 184 ${l - 16} ${CY + 48} ${l - 16} ${CY + 8}Z`, c),
    `<path fill-rule="evenodd" d="M${l - 15} ${CY + 8}C${l - 22} ${t - 30} ${r + 22} ${t - 30} ${r + 15} ${CY + 8}C${r + 15} ${b - 8} ${CX + 34} ${b + 22} ${CX} ${b + 22}C${CX - 34} ${b + 22} ${l - 15} ${b - 8} ${l - 15} ${CY + 8}ZM${l + 5} ${CY + 2}C${l + 6} ${n1(CY + h * jaw * 0.9)} ${CX - 24} ${b - 3} ${CX} ${b - 3}C${CX + 24} ${b - 3} ${r - 6} ${n1(CY + h * jaw * 0.9)} ${r - 5} ${CY + 2}C${r - 6} ${n1(CY - h * 0.82)} ${l + 6} ${n1(CY - h * 0.82)} ${l + 5} ${CY + 2}Z" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${line(`M${l - 6} ${CY + 40}Q${CX - 20} ${b + 30} ${CX + 34} ${b + 18}M${CX - 40} ${b + 24}Q${CX} ${b + 50} ${CX + 52} ${b + 26}`, lo, 3.6)}`];
}

function beard(kind, { w, h, jaw, chin }, c) {
  const y = CY + 7 + h * 0.56; const b = CY + h;
  if (kind === 1) return P(`M${CX} ${y - 10}C${CX + 10} ${y - 16} ${CX + 24} ${y - 8} ${CX + 27} ${y + 2}C${CX + 16} ${y + 1} ${CX + 8} ${y} ${CX} ${y - 3}C${CX - 8} ${y} ${CX - 16} ${y + 1} ${CX - 27} ${y + 2}C${CX - 24} ${y - 8} ${CX - 10} ${y - 16} ${CX} ${y - 10}Z`, c);
  if (kind === 2) return `<path d="M${CX - w + 2} ${CY + 14}C${CX - w + 2} ${n1(CY + h * jaw)} ${CX - chin} ${b - 2} ${CX} ${b - 2}C${CX + chin} ${b - 2} ${CX + w - 2} ${n1(CY + h * jaw)} ${CX + w - 2} ${CY + 14}C${CX + w - 12} ${y - 14} ${CX + 20} ${y - 14} ${CX} ${y - 13}C${CX - 20} ${y - 14} ${CX - w + 12} ${y - 14} ${CX - w + 2} ${CY + 14}Z" fill="${c}" opacity=".42"/>`;
  const long = kind === 4 ? 30 : 12;
  return P(`M${CX - w} ${CY + 8}C${CX - w - 4} ${n1(CY + h * jaw + 10)} ${CX - chin - 6} ${b + long} ${CX} ${b + long}C${CX + chin + 6} ${b + long} ${CX + w + 4} ${n1(CY + h * jaw + 10)} ${CX + w} ${CY + 8}C${CX + w - 8} ${y - 8} ${CX + 24} ${y - 13} ${CX} ${y - 11}C${CX - 24} ${y - 13} ${CX - w + 8} ${y - 8} ${CX - w} ${CY + 8}Z`, c) + `<path d="M${CX - 15} ${y - 2}Q${CX} ${y + 14} ${CX + 15} ${y - 2}Q${CX} ${y + 3} ${CX - 15} ${y - 2}Z" fill="#fffdf6" stroke="${INK}" stroke-width="3.400" stroke-linejoin="round"/>`;
}

function glasses(kind, { w }) {
  const x = w * 0.43; const y = CY + 8; const [a, b] = [CX - x, CX + x]; const bridge = line(`M${a + 14} ${y - 2}Q${CX} ${y - 8} ${b - 14} ${y - 2}M${a - 15} ${y - 3}L${CX - w} ${y - 6}M${b + 15} ${y - 3}L${CX + w} ${y - 6}`);
  const pane = 'fill="#fff" fill-opacity=".22"';
  if (kind === 1) return `<g ${pane} stroke="${INK}" stroke-width="4.500"><circle cx="${a}" cy="${y}" r="15"/><circle cx="${b}" cy="${y}" r="15"/></g>${bridge}`;
  if (kind === 2) return `<g ${pane} stroke="${INK}" stroke-width="5"><rect x="${a - 16}" y="${y - 12}" width="32" height="24" rx="6"/><rect x="${b - 16}" y="${y - 12}" width="32" height="24" rx="6"/></g>${bridge}`;
  if (kind === 3) return `<g ${pane} stroke="#a8462c" stroke-width="5" stroke-linejoin="round"><path d="M${a - 20} ${y - 14}Q${a} ${y - 14} ${a + 15} ${y - 8}Q${a + 14} ${y + 13} ${a} ${y + 13}Q${a - 15} ${y + 13} ${a - 20} ${y - 14}Z"/><path d="M${b + 20} ${y - 14}Q${b} ${y - 14} ${b - 15} ${y - 8}Q${b - 14} ${y + 13} ${b} ${y + 13}Q${b + 15} ${y + 13} ${b + 20} ${y - 14}Z"/></g>${bridge}`;
  if (kind === 4) return `${P(`M${a - 17} ${y - 12}H${a + 16}Q${a + 15} ${y + 14} ${a} ${y + 14}Q${a - 16} ${y + 14} ${a - 17} ${y - 12}Z`, '#22305c')}${P(`M${b + 17} ${y - 12}H${b - 16}Q${b - 15} ${y + 14} ${b} ${y + 14}Q${b + 16} ${y + 14} ${b + 17} ${y - 12}Z`, '#22305c')}${line(`M${a - 9} ${y - 5}l8 8M${b - 5} ${y - 5}l8 8`, '#7fa8d8', 3.5)}${bridge}`;
  return '';
}

function extra(kind, { w, h }, skin, c) {
  const y = CY + 7; const x = w * 0.43;
  if (kind === 1) return [-1, 1].map((d) => [[0, 18], [-7, 23], [7, 23], [1, 28]].map(([a, b]) => dot(n1(CX + d * x + a), y + b, 1.9, shade(skin, 0.6))).join('')).join('');
  if (kind === 2) return [-1, 1].map((d) => dot(CX + d * (w + 3), CY + 29, 6, '#ffc45c', `stroke="${INK}" stroke-width="3.400"`)).join('');
  if (kind === 3) return P(`M${CX + w + 3} ${CY - 6}q13 -4 13 9q0 13 -11 13q-6 0 -5 -8Z`, '#d9c2a4') + line(`M${CX + w + 3} ${CY - 4}q-8 6 -7 16`, '#fbf7ec', 3);
  if (kind === 4) return line(`M${CX - w - 9} ${CY + 2}C${CX - w - 14} ${CY - h * 1.62} ${CX + w + 14} ${CY - h * 1.62} ${CX + w + 9} ${CY + 2}`, INK, 13) + line(`M${CX - w - 9} ${CY + 2}C${CX - w - 14} ${CY - h * 1.62} ${CX + w + 14} ${CY - h * 1.62} ${CX + w + 9} ${CY + 2}`, '#a8462c', 6) + [-1, 1].map((d) => `<rect x="${CX + d * (w + 9) - 10}" y="${CY - 9}" width="20" height="36" rx="9" fill="#a8462c" stroke="${INK}" stroke-width="4"/>`).join('');
  if (kind === 5) return P('M82 166Q120 194 158 166Q170 182 156 196Q120 214 84 196Q70 182 82 166Z', c === '#a8462c' ? '#ffc45c' : '#a8462c') + P('M136 198L160 192L170 240L144 244Z', c === '#a8462c' ? '#ffc45c' : '#a8462c') + line('M150 226l16 -3M88 184q32 14 64 0', '#fbf7ec', 4);
  if (kind === 6) return `<g transform="translate(${CX - w + 4} ${n1(CY - h * 0.72)})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-10" rx="6.500" ry="9" transform="rotate(${a})" fill="#fbf7ec" stroke="${INK}" stroke-width="3"/>`).join('')}<circle r="6" fill="#ffc45c" stroke="${INK}" stroke-width="3"/></g>`;
  return '';
}

/** The whole person as a string of SVG. `title` is read out; without it the picture is decoration. */
export function drawFace(list, { title = '', ground = true } = {}) {
  const [f, s, hk, ht, ck, cc, g, hatKind, bk, ex, gr] = cleanFace(list); const face = FACES[f]; const skin = SKIN[s]; const tint = HAIR_COLOURS[ht]; const cloth = CLOTH_COLOURS[cc]; const hatTint = CLOTH_COLOURS[(cc + 1) % CLOTH_COLOURS.length];
  let [back, front] = hatKind === 3 ? scarf(face, hatTint) : hair(hk, face, tint);
  if (hatKind && hatKind !== 3) { if ([3, 10].includes(hk)) [back, front] = hair(1, face, tint); else if (hk === 5) back = hair(4, face, tint)[1]; else if (hk === 12) back = ''; }
  const neck = `<path d="M101 140H139V180Q120 194 101 180Z" fill="${skin}"/><path d="M101 150Q120 172 139 150V162Q120 180 101 162Z" fill="${shade(skin, 0.74)}" opacity=".75"/>${line('M101 146V176M139 146V176')}`;
  return `<svg class="face6" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>${ground ? `<rect width="240" height="240" fill="${GROUNDS[gr]}"/><circle cx="120" cy="96" r="104" fill="#fff" opacity=".16"/>` : ''}${back}${neck}${clothes(ck, cloth, skin)}${ex === 5 ? extra(5, face, skin, cloth) : ''}${head(face, skin)}${look(face, skin, tint)}${bk ? beard(bk, face, tint) : ''}${front}${hat(hatKind, face, hatTint)}${glasses(g, face)}${ex && ex !== 5 ? extra(ex, face, skin, cloth) : ''}</svg>`;
}

/** The same person sitting down: what the bust leaves out, a lap, two legs and shoes. On a square of 240 by 400. */
export function drawSitting(list) {
  const face = cleanFace(list); const cloth = CLOTH_COLOURS[face[5]]; const legs = face[5] === 7 ? '#6b4a2f' : '#2b3553'; const lo = shade(legs, 0.72);
  const leg = (d) => P(`M${CX + d * 14} 262C${CX + d * 12} 252 ${CX + d * 84} 246 ${CX + d * 84} 272L${CX + d * 74} 366H${CX + d * 30}L${CX + d * 28} 296Q${CX + d * 14} 292 ${CX + d * 14} 262Z`, legs) + line(`M${CX + d * 50} 300V356`, lo, 4) + P(`M${CX + d * 24} 366H${CX + d * 78}Q${CX + d * 96} 372 ${CX + d * 92} 390H${CX + d * 24}Z`, '#6e3a22');
  const hand = (d) => blob(CX + d * 58, 262, 13, SKIN[face[1]]);
  return `<svg class="face6" viewBox="0 0 240 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${leg(-1)}${leg(1)}<g>${drawFace(face, { ground: false }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>${P('M20 236Q120 250 220 236L214 262Q120 282 26 262Z', cloth, 'opacity="1"')}${hand(-1)}${hand(1)}</svg>`;
}
