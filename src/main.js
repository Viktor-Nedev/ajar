import '@fontsource-variable/sofia-sans';
import '@fontsource-variable/sofia-sans-condensed';
import '@fontsource-variable/sofia-sans-extra-condensed';
import '@fontsource-variable/caveat';
import './styles/tokens.css';
import './styles/base.css';
import './styles/scene.css';
import './styles/sections.css';
import './styles/lower.css';
import './styles/print.css';

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { begin, freshen, state, subscribe } from './store.js';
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
import { initProof } from './ui/proof.js';
import { initIntercom } from './ui/intercom.js';
import { initFinale } from './ui/finale.js';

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
initIntercom();
initFinale();

const firstPlan = new Promise((done) => { const off = subscribe((_, change) => { if (change === 'day') { off(); done(); } }); });
const started = begin();

openShutters(firstPlan).then(() => {
  holdScroll(false);
  unpack();
  initReveals();
  initStillness();
  ScrollTrigger.refresh();
  if (!reduced && scrollY < 80) startTour();
});

started.then(({ guessed, offline }) => {
  setGuessed(Boolean(guessed));
  if (offline) document.querySelector('.hero__status').textContent = `No connection to the weather service, so here is a real day from the archive: ${state.place.name}, 30 January 2026.`;
}).catch(() => { document.querySelector('.hero__status').textContent = 'The page did not load completely. Please check the connection and reload.'; });

document.addEventListener('visibilitychange', () => { if (!document.hidden) freshen(); });
// A shared link pasted into an open page changes only the part after the #.
addEventListener('hashchange', () => { if (/[#&](at|day)=/.test(location.hash)) location.reload(); });
