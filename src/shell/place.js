// What every place outside the building needs: the way back, the city, the lift with the places, the street at the end.
import './look.js';
import '../styles/places.css';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { begin, freshen, subscribe } from '../store.js';
import { holdScroll, initReveals, initScroll, initStillness } from '../ui/motion.js';
import { unpack } from '../ui/art.js';
import { slab } from '../ui/seams.js';
import { here, linkTo, MAP_ICON, PLACES } from './places.js';
import { openTown } from './town.js';
import { centreMap, townMap } from './map.js';
import { arrive, initTrips } from './trip.js';
import { initWhere } from './where.js';

const stop = (p) => `<a href="${linkTo(p.id)}"${p.id === here ? ' aria-current="page"' : ''}><b>${p.icon}</b><span>${p.name}</span></a>`;

/** `build` fills the page. It runs before the weather arrives and may subscribe to the store. */
export async function openPlace(build) {
  document.querySelector('.skip').insertAdjacentHTML('afterend', `<nav class="lift lift--town" aria-label="Places"><div class="lift__dial" aria-hidden="true"><i class="lift__needle" style="rotate:${-70 + 28 * PLACES.findIndex((p) => p.id === here)}deg"></i></div><ol>${PLACES.map((p) => `<li>${stop(p)}</li>`).join('')}</ol><button type="button" class="lift__town" data-town>${MAP_ICON}<span>The town map</span></button></nav>
    <button class="lift-toggle" type="button" data-town><i aria-hidden="true"></i><span>The town</span></button><div class="grain" aria-hidden="true"></div>`);
  document.querySelector('.scene').insertAdjacentHTML('afterbegin', `<div class="bar"><a class="plate bar__back" href="${linkTo('building')}" aria-label="Ajar, back to the building">Ajar</a><div class="where"></div></div>`);
  document.querySelector('.ending').innerHTML = `${slab('stone')}<div class="ending__street"><div class="ending__copy"><h2>Where next?</h2></div>${townMap()}</div>
    <div class="ending__small"><p><a href="https://github.com/Viktor-Nedev/ajar">Code on GitHub</a> <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a> <a href="https://atmosphere.copernicus.eu/">Air data: CAMS ENSEMBLE, Copernicus</a></p><p>An estimate from a model. Not a medical device and not medical advice.</p></div>`;
  document.addEventListener('click', (event) => { if (event.target.closest('[data-town]')) openTown(); });
  centreMap(document.querySelector('.ending')); initTrips();
  initScroll();
  initWhere(document.querySelector('.where'));
  build();
  unpack();
  holdScroll(false);
  initReveals();
  initStillness();
  arrive(new Promise((done) => { const off = subscribe((_, change) => { if (change === 'day') { off(); requestAnimationFrame(() => requestAnimationFrame(done)); } }); }));
  try { await begin(); } catch { /* the saved day stays */ }
  ScrollTrigger.refresh();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) freshen(); });
  addEventListener('online', freshen);
}
