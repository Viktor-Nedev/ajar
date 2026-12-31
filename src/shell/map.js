// The painted map of the town. Every spot is measured in the picture, which is 2000 by 1125.
import { art, pic } from '../ui/art.js';
import { here, linkTo, PLACES } from './places.js';
import { connected } from '../account/config.js';

export const MAP = { w: 2000, h: 1125 };
/** `house` is what can be clicked: x, y, width, height. `door` is where the camera goes in, `sign` where the name hangs, `cat` where a cat can sit, `step` the spot of the street in front. */
export const SPOTS = {
  building: { house: [470, 90, 372, 482], door: [727, 468], sign: [656, 560], cat: [585, 164], step: [735, 530] },
  school: { house: [1150, 120, 440, 470], door: [1303, 385], sign: [1372, 556], cat: [1372, 205], step: [1226, 512] },
  square: { house: [840, 530, 324, 236], door: [1000, 640], sign: [1002, 752], cat: [1062, 628], step: [1000, 772] },
  nursery: { house: [1612, 415, 256, 330], door: [1688, 664], sign: [1738, 738], cat: [1650, 436], step: [1672, 712] },
  home: { house: [430, 615, 322, 390], door: [482, 918], sign: [594, 985], cat: [505, 660], step: [566, 1040] },
  pharmacy: { house: [1230, 645, 442, 376], door: [1407, 945], sign: [1408, 1012], cat: [1262, 664], step: [1410, 1046] },
};
const share = (n, of) => `${((100 * n) / of).toFixed(2)}%`;

/** The house the visitor starts from. Their own door is in the same house as their home. */
export const START = here in SPOTS ? here : 'home';

/** The map as a list of links. The visitor sits on the house they are in, or a cat until they have a face. */
export function townMap(current = here) {
  const seat = current in SPOTS ? current : START;
  const stops = PLACES.map((p) => {
    const { house: [x, y, w, h], sign, cat } = SPOTS[p.id]; const is = p.id === current;
    return `<li class="stop5${is ? ' is-here' : ''}" style="left:${share(x, MAP.w)};top:${share(y, MAP.h)};width:${share(w, MAP.w)};height:${share(h, MAP.h)}"><a href="${linkTo(p.id)}" data-to="${p.id}"${is ? ' aria-current="page"' : ''}>${p.id === seat ? `<i class="stop5__cat stop5__cat--${p.id}" data-me="cat" style="left:${share(cat[0] - x, w)};bottom:${share(y + h - cat[1], h)};width:${share(34, w)}"></i>` : ''}${connected ? `<span class="crowd9" data-house="${p.id}" aria-hidden="true" style="left:${share(sign[0] - x, w)};bottom:${share(y + h - sign[1], h)}"></span>` : ''}<span class="stop5__sign" style="left:${share(sign[0] - x, w)};top:${share(sign[1] - y, h)}"><i>${p.icon}</i><b>${p.name}</b><span>${is ? 'You are here' : p.what}</span></span></a></li>`;
  }).join('');
  return `<div class="townmap" tabindex="-1"><div class="townmap__sheet"><img class="townmap__map" src="${art('bg-town-map')}" srcset="${art('bg-town-map-s')} 1000w, ${art('bg-town-map')} 2000w" sizes="(max-width: 860px) 900px, 100vw" width="2000" height="1125" alt="" loading="lazy" decoding="async" draggable="false" /><div class="townmap__life"></div>
    <div class="townmap__sky" aria-hidden="true">${pic('cloud-2', 'townmap__cloud townmap__cloud--1')}${pic('cloud-1', 'townmap__cloud townmap__cloud--2')}</div><ul class="townmap__spots">${stops}</ul></div></div>`;
}

/** The way out into the street. Until the live town has answered only the button stands there. */
export const streetBox = () => `<div class="street9"><button type="button" class="btn" data-street="out">Step out into the street</button><button type="button" class="street9__in" data-street="in">Go back inside</button><small>Walk through the town with your own two feet.</small></div>`;

/** On a phone the sheet is wider than the screen: start with the house of the visitor in the middle. */
export function centreMap(box, id = START) {
  const pane = box.querySelector('.townmap'); const { house: [x, , w] } = SPOTS[id];
  pane.scrollLeft = ((x + w / 2) / MAP.w) * pane.scrollWidth - pane.clientWidth / 2;
}
