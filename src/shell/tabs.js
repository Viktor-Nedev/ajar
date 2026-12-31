// The bar at the bottom of a phone: the way around the town and somebody to ask, always in the same spot and never over the page.
import { atDoor, DOOR } from '../account/mine.js';
import { guideTab } from './guide.js';
import { here, linkTo, MAP_ICON, PLACES } from './places.js';

const SHORT = { building: 'Building', home: 'My home', school: 'School', nursery: 'Nursery', pharmacy: 'Pharmacy', square: 'Square' };
const place = (id) => { const p = PLACES.find((x) => x.id === id); return `<a href="${linkTo(id)}"${id === here ? ' aria-current="page"' : ''}>${p.icon}<span>${SHORT[id]}</span></a>`; };

/** `floors` is a button for the page that has a menu of its own. */
export const tabsBar = (floors = '') => `<nav class="tabs5" aria-label="The town">${floors || place('building')}${place('home')}<button type="button" class="tabs5__town" data-town>${MAP_ICON}<span>Town</span></button>${guideTab}<a href="${DOOR}"${atDoor ? ' aria-current="page"' : ''}><i data-me></i><span>My door</span></a></nav>`;
