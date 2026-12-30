// A person out of a few small numbers. The numbers are all that is kept and all that travels, never a photo.
// This file knows the rules: what there is to choose from, and which painted parts lie over each other. draw.js makes the picture.
export const SKIN = ['#f8dfc9', '#f1c9a5', '#e2ad82', '#cd9264', '#b17647', '#8e5a36', '#734830', '#583828'];
export const HAIR_COLOURS = ['#231e25', '#3f281c', '#6d4326', '#96431f', '#cd6b2c', '#e3b762', '#9ba1a8', '#ece8df', '#2d6cb0', '#a8456f'];
export const CLOTH_COLOURS = ['#1e4fa3', '#a8462c', '#2f6b57', '#e0a53a', '#6f3a63', '#6da7c9', '#f0e6cf', '#2b3553', '#3a9a94', '#d98291'];
export const GROUNDS = ['#a9cfe4', '#ffc45c', '#e08d6a', '#8fbf9f', '#c9b2d6', '#dcae5e', '#22305c', '#f0e6cf'];

/** In the order in which they are kept. `size` is how many there are to choose from; `free` parts may be left out, which is number 0. */
export const PARTS = [
  { id: 'face', name: 'Face', size: 8 }, { id: 'skin', name: 'Skin', size: SKIN.length, colours: SKIN },
  { id: 'hair', name: 'Hair', size: 16, free: true }, { id: 'tint', name: 'Hair colour', size: HAIR_COLOURS.length, colours: HAIR_COLOURS },
  { id: 'clothes', name: 'Clothes', size: 10 }, { id: 'cloth', name: 'Colour', size: CLOTH_COLOURS.length, colours: CLOTH_COLOURS },
  { id: 'glasses', name: 'Glasses', size: 4, free: true }, { id: 'hat', name: 'On the head', size: 7, free: true },
  { id: 'beard', name: 'Beard', size: 3, free: true }, { id: 'extra', name: 'Something more', size: 5, free: true },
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
  const old = f[0] >= 6; const men = [2, 4, 7].includes(f[0]); const cuts = old ? (men ? [1, 3, 15] : [6, 10, 14]) : men ? [1, 2, 3, 4, 5, 12] : [2, 4, 6, 7, 8, 9, 10, 11, 12, 13];
  f[2] = cuts[pickOf(random, cuts.length)]; f[3] = old ? 6 + pickOf(random, 2) : pickOf(random, 6); if (f[1] > 3 && !old) f[3] = pickOf(random, 3);
  rare(6, 0.32); rare(7, 0.22); rare(9, 0.36); if (men && f[7] !== 3) rare(8, 0.5); else f[8] = 0;
  return f;
}

/* ---------- What lies over what ---------- */

/** Behind the neck of long hair it is dark: how wide, from where, down to where, and how round. */
const BEHIND = { 4: [60, 60, 162, 46], 6: [40, 70, 158], 7: [42, 70, 176], 8: [42, 70, 168], 11: [44, 70, 172], 12: [44, 70, 174], 14: [46, 104, 158, 30] };
/** Under a hat only the hair below its rim is seen: how high the rim is on the left and on the right, and how far out it goes. A headscarf (3) leaves none. */
const RIM = { 1: [80, 80, 50], 2: [70, 70, 46], 4: [77, 77, 44], 5: [86, 70, 46], 6: [82, 82, 50] };
/** Where the collar of each piece of clothing begins. Between it and the neck its inside is seen, never what is behind the person. */
const COLLAR = [165, 144, 156, 146, 163, 163, 156, 153, 150, 148];
const TAIL = [12, 13]; // locs and a ponytail come out from behind a hat, so they are cut in a steep bow
const CHILD = 7; // a child is a head shorter, or nearly

/** The painted parts of a person from back to front: `part` is a picture, `paint` what colours it, `down` moves it, `rim` cuts off what a hat covers. */
export function layers(list) {
  const [face, , hair, , clothes, , glasses, hat, beard, extra] = cleanFace(list); const down = face === 0 ? CHILD : 0; const all = []; const put = (part, paint, more = {}) => all.push({ part, paint, down, ...more });
  const still = { down: 0 }; const tail = TAIL.includes(hair) && hat !== 4;
  if (hat && hat !== 2 && hat !== 3) put(`hat${hat}b`);
  if (BEHIND[hair] && hat !== 3) all.push({ behind: BEHIND[hair], down, rim: RIM[hat] });
  const scarf = extra === 2 && hat !== 3; const dress = () => { put(`c${clothes + 1}`, 'cloth', still); if ([5, 6, 7, 9].includes(clothes)) put(`w${clothes + 1}`, undefined, still); };
  if (scarf) { dress(); all.push({ scarf: true, down: 0 }, { neck: true, down }); } else { all.push({ collar: COLLAR[clothes], down: 0 }, { neck: true, down }); dress(); }
  if (hat === 3) all.push({ lining: true, down: 0 }); put(`f${face + 1}`, 'skin'); put(`e${face + 1}`);
  if (scarf) put('more2', undefined, still);
  if (beard) put(`beard${beard}`, 'hair', { down: down && 1 });
  if (hat === 3) put('hat3', 'hat'); else if (hair) put(`h${hair}`, 'hair', { rim: RIM[hat], tail });
  const band = extra === 4 && [2, 4, 5, 6].includes(hat); if (band) put('more4', undefined, { rim: RIM[hat], tail }); // the hat goes over the headphones, only wool goes under them
  if (hat && hat !== 3) put(`hat${hat}`);
  if (glasses) put(`glasses${glasses}`);
  if (extra && extra !== 2 && !band) put(`more${extra}`);
  return all;
}
