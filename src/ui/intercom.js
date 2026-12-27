// The intercom by the street door. Ring a name, get an answer.
import { pic } from './art.js';
import { NEIGHBOURS } from './doors.js';

const LINES = [
  ['How sure are you about my room?', 'The recipe is solid, your room is a guess. The physics is published and tested, but we only know what you told us. Real rooms leak more or less, and forecasts miss. Trust the timing more than the exact numbers.'],
  ['We heat with a stove or gas', 'Then fresh air comes first. Never block vents or seal the room while something burns, and fit a carbon monoxide alarm. If it sounds, or several people get a headache together, open everything and go outside. No plan here is worth more than that.'],
  ['We live on a busy road', 'The forecast sees your town, not your street. Next to heavy traffic the air is worse than we say, most of all in rush hour. If you can, air through a window on the quiet side of the building, and skip the hours when the traffic is thick.'],
  ['Does a shut window not mean mould?', 'It can. Cooking, showers and sleeping people all leave water in the air. If your panes are wet in the morning, air the room for ten minutes, even on a dusty day, and heat it evenly. Every plan here airs the room at least once a day, unless there is thick smoke outside.'],
  ['Would an air cleaner be better?', 'On a bad smog day, yes. No window can do what a good filter does. Tell Ajar how strong yours is and the plan changes: it can afford more fresh air. A box fan with filters taped to it also works.'],
  ['What do you know about me?', 'Nothing. There is no account, no tracking and no server of ours. Your browser asks Open-Meteo for the weather at your city, and the rest is worked out on your device. Your answers stay in this browser.'],
  ['Are there other apps like this?', 'Yes, and some are good. Most of them tell you when the air outside is fine, or need a sensor at home. Ajar follows what happens inside the room over a whole day, for the person in it, and prints a card for people who do not use apps.'],
  ['Has this been tested on people?', 'No. We tested the plan on past weather, in a model. Nobody has yet run a trial of timed window opening alone, so we do not promise fewer asthma attacks. The next step would be sensors in thirty real bedrooms.'],
];

export function initIntercom() {
  const box = document.querySelector('.intercom');
  box.innerHTML = `<div class="intercom__speaker" aria-hidden="true">${pic('grille')}</div><ul>${LINES.map(([q, a], i) => `<li><h3><button type="button" aria-expanded="${i === 0}" aria-controls="line-${i}" id="ring-${i}"><i aria-hidden="true"></i><span>${q}</span></button></h3><div class="intercom__answer" id="line-${i}" role="region" aria-labelledby="ring-${i}"${i ? ' hidden' : ''}><p>${a}</p></div></li>`).join('')}</ul>`;
  // Whoever answers comes to the window.
  const pane = document.querySelector('.ask__window');
  const come = (i) => { const { id } = NEIGHBOURS[i % NEIGHBOURS.length]; pane.innerHTML = `<span>${pic(id)}${pic(`${id}-2`)}</span>`; };
  come(1);
  const buttons = [...box.querySelectorAll('button')];
  box.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const open = button.getAttribute('aria-expanded') !== 'true';
    buttons.forEach((b) => { const on = b === button && open; b.setAttribute('aria-expanded', String(on)); document.getElementById(b.getAttribute('aria-controls')).hidden = !on; });
    box.classList.remove('is-ringing'); void box.offsetWidth; if (open) { box.classList.add('is-ringing'); come(buttons.indexOf(button) + 1); }
  });
}
