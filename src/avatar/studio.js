// The wardrobe next to the mirror: whatever is picked is tried on at once. Every little picture shows your own face with that one thing changed.
import { art } from '../ui/art.js';
import { anybody, cleanFace, DOORS, drawFace, PARTS } from './face.js';

const at = (id) => PARTS.findIndex((p) => p.id === id);
const TABS = [['Face', ['skin', 'face']], ['Hair', ['tint', 'hair']], ['Clothes', ['cloth', 'clothes']], ['Glasses', ['glasses']], ['Hats', ['hat']], ['Beard', ['beard']], ['More', ['ground', 'extra']], ['Door', ['door']]];
const NAMES = {
  face: ['Child', 'Teenager', 'Young', 'Grown up', 'Long face', 'Strong chin', 'Grandparent', 'Bushy brows'],
  hair: ['None', 'Short', 'Parted', 'Quiff', 'Curls', 'Afro', 'Bob', 'Long and straight', 'Long and wavy', 'Ponytail', 'Bun', 'Plaits', 'Two puffs', 'Braids', 'On the sides'],
  clothes: ['Jumper', 'Stripes', 'Shirt', 'Hoodie', 'Roll neck', 'Dungarees', 'Cardigan', 'Flowers', 'Jacket', 'White coat'],
  glasses: ['None', 'Round', 'Square', 'Cat eye', 'Sunglasses'], hat: ['None', 'Woolly hat', 'Cap', 'Headscarf', 'Straw hat', 'Beret', 'Bike helmet', 'Turban'],
  beard: ['None', 'Moustache', 'Stubble', 'Beard', 'Long beard'], extra: ['Nothing', 'Freckles', 'Earrings', 'Hearing aid', 'Headphones', 'Scarf', 'Flower'],
};
const COLOURS = {
  skin: ['Skin 1, lightest', 'Skin 2', 'Skin 3', 'Skin 4', 'Skin 5', 'Skin 6', 'Skin 7', 'Skin 8, darkest'], tint: ['Black', 'Dark brown', 'Brown', 'Auburn', 'Ginger', 'Blond', 'Grey', 'White', 'Blue', 'Pink'],
  cloth: ['Blue', 'Brick red', 'Green', 'Yellow', 'Plum', 'Sky blue', 'Cream', 'Navy', 'Teal', 'Pink'], ground: ['Morning sky', 'Lamp light', 'Sunset', 'Garden', 'Evening', 'Straw', 'Night', 'Paper'],
};

/** `get` and `set` hold the list of numbers. Returns a function that draws the wardrobe again after a change from outside. */
export function openStudio(box, { get, set }) {
  let tab = 0;
  const swatch = (id, v, on) => `<button type="button" class="dab7" data-part="${id}" data-v="${v}" aria-pressed="${on}" aria-label="${COLOURS[id][v]}" title="${COLOURS[id][v]}"><i style="background:${PARTS[at(id)].colours[v]}"></i></button>`;
  const look = (id, v, face, on) => {
    const name = id === 'door' ? DOORS[v][1] : NAMES[id][v];
    const inside = id === 'door' ? `<img src="${art(`leaf-${DOORS[v][0]}`)}" alt="" />` : drawFace(face.map((x, i) => (i === at(id) ? v : x)));
    return `<button type="button" class="try7${id === 'door' ? ' try7--door' : ''}" data-part="${id}" data-v="${v}" aria-pressed="${on}">${inside}<span>${name}</span></button>`;
  };
  const group = (id, face) => {
    const { size, name, colours } = PARTS[at(id)]; const now = face[at(id)]; const all = Array.from({ length: size }, (_, v) => v);
    return colours ? `<div class="dabs7" role="group" aria-label="${name}"><b>${name}</b>${all.map((v) => swatch(id, v, v === now)).join('')}</div>` : `<div class="tries7" role="group" aria-label="${name}">${all.map((v) => look(id, v, face, v === now)).join('')}</div>`;
  };
  box.innerHTML = `<div class="ward7__tabs" role="tablist" aria-label="The wardrobe">${TABS.map(([name], i) => `<button type="button" role="tab" id="w7-${i}" aria-controls="w7" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${name}</button>`).join('')}</div><div class="ward7__in" role="tabpanel" id="w7" tabindex="-1"></div>`;
  const pane = box.querySelector('.ward7__in'); const tabs = [...box.querySelectorAll('[role=tab]')];
  const draw = () => {
    const face = cleanFace(get()); const held = document.activeElement?.closest?.('.ward7__in [data-part]'); const key = held && `[data-part="${held.dataset.part}"][data-v="${held.dataset.v}"]`; const { scrollTop } = pane;
    pane.setAttribute('aria-labelledby', `w7-${tab}`); pane.innerHTML = TABS[tab][1].map((id) => group(id, face)).join(''); pane.scrollTop = scrollTop;
    if (key) pane.querySelector(key)?.focus({ preventScroll: true });
  };
  const open = (i, focus) => { tab = (i + tabs.length) % tabs.length; tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === tab)); t.tabIndex = j === tab ? 0 : -1; }); pane.scrollTop = 0; draw(); if (focus) tabs[tab].focus(); };
  tabs.forEach((t, i) => t.addEventListener('click', () => open(i)));
  box.querySelector('[role=tablist]').addEventListener('keydown', (event) => { const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (step) { event.preventDefault(); open(tab + step, true); } });
  pane.addEventListener('click', (event) => {
    const b = event.target.closest('[data-part]'); if (!b) return;
    const next = cleanFace(get()); next[at(b.dataset.part)] = Number(b.dataset.v);
    // A headscarf covers the hair, and a beard under it would only get in the way of the picture.
    if (b.dataset.part === 'hat' && next[at('hat')] === 3) next[at('beard')] = 0;
    set(next);
  });
  draw(); return draw;
}
export { anybody };
