// What stands in front of every place before you are inside: a street door, a school gate, a shop front, a big flap.
// The page you leave closes it, the page you come to opens it, so both draw it from here.
import { gsap } from 'gsap';
import { art } from '../ui/art.js';
import { PLACES } from './places.js';

const img = (name, className) => `<img class="${className}" src="${art(name)}" alt="" decoding="sync" draggable="false" />`;
const back = (name) => ` style="background-image:url(${art(name)})"`;
/** A picture on a wall starts to load only once the page has been laid out. The same picture as an image starts at once. */
const early = (...names) => names.map((name) => `<img src="${art(name)}" alt="" hidden />`).join('');
/** A window with a room behind it: what is seen of the room, a lamp's light, curtains, two leaves with glass, the frame. */
const win = (at, room, { extra = '', ajar = false, below = img('flowers-l', 'cover__pot') } = {}) => `<div class="cover__win cover__win--${at}${ajar ? ' is-ajar' : ''}"><div class="cover__room"${back(room)}>${extra}<i class="cover__warm"></i>${img('w-curtain', 'cover__curtain')}${img('w-curtain', 'cover__curtain cover__curtain--r')}${img('w-leaf', 'cover__pane')}${img('w-leaf', 'cover__pane cover__pane--r')}</div>${img('w-frame', 'cover__frame')}${below}</div>`;
/** The garden beside the house: sky, a tree, a hedge and a fence. */
const GARDEN = `<div class="cover__garden"><i class="cover__sky"></i>${img('cloud-2', 'cover__cloud')}${img('cloud-1', 'cover__cloud cover__cloud--r')}${img('sq-tree', 'cover__tree')}${img('sq-tree', 'cover__tree cover__tree--r')}<i class="cover__hedge"></i><i class="cover__fence"></i></div>`;
/** A little roof over the door. */
const hood = (tile, dark) => `<svg class="cover__hood" viewBox="0 0 400 104"><path d="M58 60l-6 40h22l10-40zM342 60l6 40h-22l-10-40z" fill="#f3e8cd" stroke="#2c2320" stroke-width="3.500" stroke-linejoin="round"/><path d="M200 5L396 62v14H4V62z" fill="${tile}" stroke="#2c2320" stroke-width="4" stroke-linejoin="round"/><path d="M200 26L318 62H82z" fill="#f3e8cd" stroke="#2c2320" stroke-width="3"/><path d="M200 38l58 18H142z" fill="${dark}" opacity=".85"/><path d="M4 66H396" stroke="#2c2320" stroke-width="2.500" opacity=".6"/><path d="M8 80H392" stroke="#2c2320" stroke-width="7" opacity=".16"/></svg>`;
const leaf = (name, side = 'l') => `<div class="cover__leaf cover__leaf--${side}">${img(`leaf-${name}`, '')}</div>`;

const FRONTS = {
  home: { wall: 'tex-brick', door: img('case-petrov', 'cover__case') + leaf('petrov'), roof: hood('#a8462c', '#2f6b57'), more: `${win('l', 'wall-room', { ajar: true, extra: img('petrov', 'cover__who') })}${win('r', 'wall-room', { extra: img('in-lamp', 'cover__bulb') })}${img('cat-sit', 'cover__cat')}${img('sq-bike', 'cover__right')}` },
  nursery: { wall: 't-plaster', door: img('case-ada', 'cover__case') + leaf('ada'), roof: hood('#6f3a55', '#d98291'), more: `${win('l', 'bg-nursery-s', { extra: img('nu-mobile', 'cover__mobile') })}${win('r', 'bg-nursery-s', { ajar: true, extra: img('ada', 'cover__who') })}${img('in-plant', 'cover__plant')}${img('in-plant', 'cover__plant cover__plant--r')}${img('nu-pram', 'cover__right')}` },
  school: { wall: 't-plaster', door: `<i class="cover__arch"></i>${leaf('mila')}${leaf('mila', 'r')}`, more: `${win('l', 'bg-classroom-s', { below: '' })}${win('r', 'bg-classroom-s', { below: '' })}${img('cl-bell', 'cover__bell')}${img('sq-dog', 'cover__right')}` },
  pharmacy: { wall: 't-blue', door: `<i class="cover__arch"></i>${leaf('elena')}`, more: `${win('l', 'bg-pharmacy-s', { below: '' })}${win('r', 'bg-pharmacy-s', { below: '' })}<i class="cover__awning"></i><svg class="cover__cross" viewBox="0 0 60 60"><path d="M21 4h18v17h17v18H39v17H21V39H4V21h17z"/></svg>` },
};
const nameOf = (id) => PLACES.find((p) => p.id === id).name;
const FLAPS = 10;
const letters = (text) => [...text.toUpperCase().padEnd(FLAPS)].slice(0, FLAPS).map((c) => `<b>${c}</b>`).join('');

export function cover(id) {
  if (id === 'building') return `<div class="cover cover--building" aria-hidden="true"><i class="cover__shutters"${back('shutters')}></i><div class="plate preloader__plate"><b>00</b><span>:00</span></div></div>`;
  if (id === 'square') { const half = `<div class="flap__word">${letters(nameOf(id))}</div>`; return `<div class="cover cover--square" aria-hidden="true"><div class="flap flap--low">${half}</div><div class="flap flap--top">${half}</div><i class="flap__axle"></i></div>`; }
  const f = FRONTS[id];
  return `<div class="cover cover--${id}" aria-hidden="true"><div class="cover__front">${early(f.wall, 'street')}${GARDEN}<div class="cover__wall"${back(f.wall)}></div><i class="cover__eaves"></i><i class="cover__road"${back('street')}></i><i class="cover__step"></i>${f.more}<div class="cover__door">${f.door}</div>${f.roof ?? ''}<div class="cover__sign">${nameOf(id)}</div></div></div>`;
}

/** Letters run through the alphabet before they stand still, as on the board of a station. */
export function rattle(box, seconds) {
  const words = [...box.querySelectorAll('.flap__word')]; if (!words.length) return null;
  const last = [...words[0].children].map((b) => b.textContent); const at = { t: 0 };
  return gsap.to(at, { t: 1, duration: seconds, ease: 'none', onUpdate: () => words.forEach((w) => [...w.children].forEach((b, i) => {
    b.textContent = at.t > 0.45 + (0.5 * i) / FLAPS ? last[i] : String.fromCharCode(65 + ((i * 7 + Math.floor(at.t * 26)) % 26));
  })) });
}

/** Opens what the page before has closed. */
export function openCover(box) {
  const id = [...box.classList].find((c) => c.startsWith('cover--')).slice(7); const $ = (s) => box.querySelector(s);
  const t = gsap.timeline({ onComplete: () => box.remove() });
  box.style.pointerEvents = 'none';
  if (id === 'square') {
    return t.to($('.flap--top'), { rotateX: -92, filter: 'brightness(0.35)', duration: 0.5, ease: 'power2.in' })
      .set($('.flap--top'), { autoAlpha: 0 }).to($('.flap--low'), { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.38, ease: 'bounce.out' }).to($('.flap__axle'), { scaleX: 0, duration: 0.3, ease: 'power2.in' }, '-=0.3');
  }
  const front = $('.cover__front'); const hole = $('.cover__door').getBoundingClientRect();
  gsap.set(front, { transformOrigin: `${hole.left + hole.width / 2}px ${hole.top + hole.height * 0.52}px` });
  const inside = 1.35 * Math.max(innerWidth / (hole.width * 0.8), innerHeight / (hole.height * 0.9));
  t.to($('.cover__leaf--l'), { rotateY: -104, duration: 0.65, ease: 'power2.inOut' }, 0);
  if ($('.cover__leaf--r')) t.to($('.cover__leaf--r'), { rotateY: 104, duration: 0.65, ease: 'power2.inOut' }, 0);
  if ($('.cover__bell')) t.to($('.cover__bell'), { keyframes: { rotate: [0, 26, -22, 16, -10, 0] }, duration: 0.8, ease: 'sine.inOut' }, 0);
  return t.to(front, { scale: inside, duration: 0.8, ease: 'power2.in' }, 0.22).to(box, { autoAlpha: 0, duration: 0.16 }, 0.87);
}
