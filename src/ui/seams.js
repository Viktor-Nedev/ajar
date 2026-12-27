// What connects one floor to the next: the building cut open between them (boards, beams, the cornice
// of the room below), a heating pipe that runs down to the boiler, and a few things that stand by the walls.
import { pic } from './art.js';

const slab = (kind) => `<div class="slab slab--${kind}" aria-hidden="true"><i class="slab__deck"></i><div class="slab__core"><i class="slab__beams"></i></div><i class="slab__cornice"></i></div>`;
const curtains = '<div class="drapes" aria-hidden="true"><i class="drapes__rod"></i><i class="drapes__l"></i><i class="drapes__r"></i></div>';
const things = (list) => `<div class="things" aria-hidden="true">${list.map(([name, where]) => pic(name, `thing thing--${where}`)).join('')}</div>`;

const FLOORS = {
  window: { top: slab('attic') + curtains },
  neighbours: { top: slab('pipes'), things: [['radiator', 'heat'], ['plant', 'plant']] },
  flat: { top: slab('beams') },
  card: { top: slab('pipes') },
  proof: { top: slab('beams'), things: [['pendant', 'light-l'], ['pendant', 'light-r'], ['radiator', 'heat'], ['cat-sit', 'cat'], ['plant', 'plant']] },
  boiler: { top: slab('pipes') },
  ask: { top: slab('stone'), things: [['ivy', 'ivy-l'], ['ivy', 'ivy-r']] },
};

export function initSeams() {
  for (const [id, floor] of Object.entries(FLOORS)) {
    const box = document.getElementById(id);
    box.insertAdjacentHTML('afterbegin', floor.top + (floor.things ? things(floor.things) : ''));
    if (['neighbours', 'flat', 'card', 'proof'].includes(id)) box.insertAdjacentHTML('beforeend', '<i class="riser" aria-hidden="true"></i>');
    if (['window', 'flat', 'card'].includes(id)) box.insertAdjacentHTML('beforeend', '<i class="skirt" aria-hidden="true"></i>');
  }
  document.querySelector('.ask__window').insertAdjacentHTML('afterend', pic('flowers-l', 'ask__flowers'));
  document.querySelector('.night').insertAdjacentHTML('afterbegin', '<div class="awning" aria-hidden="true"></div>');
}
