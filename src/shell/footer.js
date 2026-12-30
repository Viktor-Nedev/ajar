// The last stop. Every page ends at the same tram stop: the line is the map of the site, the board shows the visitor's
// next airing, and what usually hides in the small print runs through the pipes under the street.
import '../styles/last.css';
import { isFahrenheit, setFahrenheit } from '../data/units.js';
import { nextOpening } from '../engine/best.js';
import { state, subscribe } from '../store.js';
import { connected } from '../account/config.js';
import { DOOR } from '../account/mine.js';
import { doneButton } from '../account/done.js';
import { pic } from '../ui/art.js';
import { buildStars, layer } from '../ui/city.js';
import { here, linkTo, PLACES } from './places.js';
import { seg } from './tools.js';

const HOUSE = '<svg viewBox="0 0 24 24"><path d="M4 21V3.500h12V21M2 21h20M12.500 12.500h.010" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; // my own door is no stop of the line
const out = (href, text) => `<li><a href="${href}">${text}</a></li>`;
const PLATES = [
  ['Where the air comes from', `<ul>${out('https://open-meteo.com/', 'Weather data by Open-Meteo.com')}${out('https://atmosphere.copernicus.eu/', 'Air: CAMS ENSEMBLE, Copernicus')}${out('https://sensor.community/', 'Streets: Sensor.Community')}</ul>`],
  ['Look inside', `<ul>${out(linkTo('building', '#boiler'), 'How the building works')}${out(linkTo('building', '#proof'), 'Would it have helped?')}${out('https://github.com/Viktor-Nedev/ajar', 'Code on GitHub')}</ul>`],
  ['What it knows about you', `<p data-privacy>Your answers stay in this browser. Only the name and the position of your city leave it, to fetch the forecast.${connected ? ` Who moves in also keeps a name, a face and the airings with us, <a href="${DOOR}">and can delete them</a>.` : ''}</p>`],
  ['Not a doctor', '<p>An estimate from a model. Not a medical device and not medical advice. In an emergency call 911, 112 or your local number.</p>'],
];

/** `joined`: the page above already has a night sky, so the stop only gets a wall behind it. */
export const lastStop = ({ joined = false } = {}) => `<div class="last${joined ? ' last--joined' : ''}">
  <div class="last__scene">
    <div class="last__back" aria-hidden="true">${joined ? '' : `<div class="last__stars"></div>${pic('moon', 'last__moon')}${layer('city-mid')}${layer('city-near')}`}</div>
    <i class="last__wire" aria-hidden="true"></i>
    <div class="wrap last__wrap">
      <nav class="route6" aria-label="Every stop in the town"><ol>${PLACES.map((p) => `<li><a href="${linkTo(p.id)}"${p.id === here ? ' aria-current="page"' : ''}><i aria-hidden="true">${p.icon}</i><b>${p.name}</b></a></li>`).join('')}</ol></nav>
      <div class="shelter6">
        ${pic('st-shelter', 'shelter6__pic')}
        <div class="led6"><p class="led6__top"></p><p class="led6__big"></p><p class="led6__say"></p></div>
        ${pic('st-bench', 'shelter6__bench')}<div class="shelter6__seat" data-me="seat"></div>
      </div>
      ${pic('st-lamp', 'last__lamp')}<i class="last__glow" aria-hidden="true"></i>${pic('st-pile', 'last__pile')}
      <div class="last__pole" aria-hidden="true">${pic('st-pole')}<i>${PLACES.find((p) => p.id === here)?.icon ?? HOUSE}</i></div>
      <div class="ticket8"><b>Did you just open a window?</b><div data-done></div></div>
      <div class="last__wind">${pic('st-board')}<p></p></div>${pic('st-mole', 'last__mole')}${pic('sq-dog', 'last__dog')}
    </div>
    <div class="last__road" aria-hidden="true">${pic('st-lid', 'last__lid')}${pic('tram', 'last__tram')}</div>
    <div class="last__leaves" aria-hidden="true">${'<i></i>'.repeat(12)}</div>
  </div>
  <div class="last__under">
    ${pic('un-kerb', 'un7__kerb')}
    <div class="un7__soil">${pic('un-soil', 'un7__back')}<i class="main6" aria-hidden="true"></i><div class="wrap under6">${PLATES.map(([title, body]) => `<section class="plate6"><div><h3>${title}</h3>${body}</div>${pic('tee', 'plate6__tee')}</section>`).join('')}</div></div>
    <div class="un7__pipes">${pic('un-pipes', 'un7__back')}<i class="un7__flow" aria-hidden="true"></i><div class="wrap under6__foot"><p>Ajar was made for HackTheCure 2026, Environmental Development.</p>${seg('unit6', 'Temperatures', [['c', '°C'], ['f', '°F']], isFahrenheit() ? 'f' : 'c')}</div></div>
  </div>
</div>`;

const DO = { open: 'Open it wide', ajar: 'Leave it ajar', burst: 'Air for 10 minutes' };

export function initLastStop() {
  const root = document.querySelector('.last'); const $ = (s) => root.querySelector(s);
  const stars = $('.last__stars'); if (stars) buildStars(stars, 46);

  // The tram goes to the stop somebody points at, and waits at the one they are standing at.
  const scene = $('.last__scene'); const tram = $('.last__tram');
  const drive = (link) => { if (!link) return; const a = link.querySelector('i').getBoundingClientRect(); const b = scene.getBoundingClientRect(); tram.style.setProperty('--x', `${Math.round(a.left + a.width / 2 - b.left)}px`); };
  const home = () => drive($('.route6 [aria-current]') ?? $('.route6 a'));
  const route = $('.route6');
  route.addEventListener('pointerover', (event) => drive(event.target.closest('a'))); route.addEventListener('focusin', (event) => drive(event.target.closest('a')));
  route.addEventListener('pointerleave', home); route.addEventListener('focusout', home);
  new ResizeObserver(home).observe(scene);

  root.addEventListener('change', (event) => { if (event.target.name === 'unit6') { setFahrenheit(event.target.value === 'f'); location.reload(); } });

  let next = null; const again = doneButton($('[data-done]'), () => ({ room: 'bedroom', what: next?.position, on: Boolean(state.live && next?.from === 0) }));
  const show = () => {
    if (!state.plan) return;
    next = nextOpening(state.steps); again(); const h = state.series[state.start]; const now = next?.from === 0;
    $('.led6__top').textContent = `${state.live ? 'Next air' : 'From the archive'} · ${state.place.name}`;
    $('.led6__big').textContent = !next ? 'Shut' : now && state.live ? 'Now' : next.start;
    $('.led6__say').textContent = next ? `${DO[next.position]}${next.position === 'burst' ? ', then shut' : `, until ${next.end}`}` : 'Keep the window shut today';
    root.style.setProperty('--gust', `${Math.min(26, Math.max(5, 34 / (h.wind + 0.8))).toFixed(1)}s`);
    root.classList.toggle('is-calm', h.wind < 0.6);
    $('.last__wind p').innerHTML = `<span>Wind </span>${isFahrenheit() ? `${Math.round(h.wind * 2.237)} mph` : `${Math.round(h.wind)} m/s`}`;
  };
  subscribe((_, change) => { if (change !== 'hour' && change !== 'loading') show(); }); show();
}
