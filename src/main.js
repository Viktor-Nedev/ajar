import './shell/look.js';

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { deg } from './data/units.js';
import { begin, freshen, pastDate, state, subscribe } from './store.js';
import { holdScroll, initReveals, initScroll, initStillness, openShutters, reduced } from './ui/motion.js';
import { unpack } from './ui/art.js';
import { initHero, setGuessed } from './ui/hero.js';
import { startTour } from './ui/facade.js';
import { initSeams } from './ui/seams.js';
import { initLift } from './ui/lift.js';
import { initSash } from './ui/sash.js';
import { initDoors } from './ui/doors.js';
import { initFlat } from './ui/flat.js';
import { initCard } from './ui/card.js';
import { initBoiler } from './ui/boiler.js';
import { initProof } from './ui/proof.js';
import { initIntercom } from './ui/intercom.js';
import { initFinale } from './ui/finale.js';
import { openTown } from './shell/town.js';
import { initMine } from './account/mine.js';
import { arrive, arriving, initTrips } from './shell/trip.js';

history.scrollRestoration = 'manual';
initScroll();
initHero({ reduced });
initSeams();
initLift();
initSash();
initDoors();
initFlat();
initCard();
initProof();
initBoiler();
initIntercom();
initFinale();
initMine();
document.addEventListener('click', (event) => { if (event.target.closest('[data-town]')) openTown(); });
initTrips();

const firstPlan = new Promise((done) => { const off = subscribe((_, change) => { if (change === 'day') { off(); done(); } }); });
const started = begin();

const flown = arriving(); arrive();
openShutters(firstPlan, flown).then(() => {
  holdScroll(false);
  unpack();
  initReveals();
  initStillness();
  ScrollTrigger.refresh();
  if (!reduced && scrollY < 80) startTour();
});

started.then(({ guessed, offline }) => {
  setGuessed(Boolean(guessed));
  if (offline) document.querySelector('.hero__status').textContent = `No connection to the weather service, so here is a real day from the archive: ${state.place.name}, ${pastDate()}.`;
}).catch(() => { document.querySelector('.hero__status').textContent = 'The page did not load completely. Please check the connection and reload.'; });

document.querySelectorAll('[data-deg]').forEach((el) => { el.textContent = deg(Number(el.dataset.deg)); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) freshen(); });
addEventListener('online', freshen);
// A shared link pasted into an open page changes only the part after the #.
addEventListener('hashchange', () => { if (/[#&](at|day)=/.test(location.hash)) location.reload(); });
