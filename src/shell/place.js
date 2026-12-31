// What every place outside the building needs: the way back, the city, the lift with the places, the street at the end.
import './look.js';
import '../styles/places.css';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { begin, freshen, subscribe } from '../store.js';
import { holdScroll, initReveals, initScroll, initStillness } from '../ui/motion.js';
import { unpack } from '../ui/art.js';
import { slab } from '../ui/seams.js';
import { here, linkTo, MAP_ICON, PLACES } from './places.js';
import { initTown } from './town.js';
import { centreMap, streetBox, townMap } from './map.js';
import { arrive, initTrips } from './trip.js';
import { initLastStop, lastStop } from './footer.js';
import { tabsBar } from './tabs.js';
import { initWhere } from './where.js';
import { initMine } from '../account/mine.js';
import { greet, initGuide } from './guide.js';

const stop = (p) => `<a href="${linkTo(p.id)}"${p.id === here ? ' aria-current="page"' : ''}><b>${p.icon}</b><span>${p.name}</span></a>`;

/** `build` fills the page. It runs before the weather arrives and may subscribe to the store. */
export async function openPlace(build) {
  document.querySelector('.skip').insertAdjacentHTML('afterend', `<nav class="lift lift--town" aria-label="Places"><div class="lift__dial" aria-hidden="true"><i class="lift__needle" style="rotate:${-70 + 28 * Math.max(0, PLACES.findIndex((p) => p.id === here))}deg"></i></div><ol>${PLACES.map((p) => `<li>${stop(p)}</li>`).join('')}</ol><button type="button" class="lift__town" data-town>${MAP_ICON}<span>The town map</span></button></nav>
    ${tabsBar()}<div class="grain" aria-hidden="true"></div>`);
  document.querySelector('.scene').insertAdjacentHTML('afterbegin', `<div class="bar"><a class="plate bar__back" href="${linkTo('building')}" aria-label="Ajar, back to the building">Ajar</a><div class="where"></div></div>`);
  document.querySelector('.ending').innerHTML = `${slab('stone')}<div class="ending__street"><div class="ending__copy"><h2>Where next?</h2></div>${townMap()}${streetBox()}</div>${lastStop()}`;
  initLastStop();
  initTown(); centreMap(document.querySelector('.ending')); initTrips();
  initScroll();
  initWhere(document.querySelector('.where'));
  build();
  initMine();
  initGuide();
  unpack();
  holdScroll(false);
  initReveals();
  initStillness();
  const landed = arrive(new Promise((done) => { const off = subscribe((_, change) => { if (change === 'day') { off(); requestAnimationFrame(() => requestAnimationFrame(done)); } }); }));
  landed.then(() => greet());
  try { await begin(); } catch { /* the saved day stays */ }
  ScrollTrigger.refresh();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) freshen(); });
  addEventListener('online', freshen);
}
