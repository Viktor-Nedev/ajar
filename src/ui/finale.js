// The street at night: a block of flats whose lit windows spell the name.
import { initLastStop, lastStop } from '../shell/footer.js';
import { seeded } from './color.js';
import { onceVisible, reduced } from './motion.js';
import { pic } from './art.js';
import { buildStars, layer } from './city.js';

const LETTERS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
};

export function initFinale() {
  document.querySelector('.night').insertAdjacentHTML('beforeend', lastStop({ joined: true })); initLastStop();
  const stars = document.querySelector('.night__stars');
  buildStars(stars, 70);
  stars.insertAdjacentHTML('afterend', pic('moon', 'night__moon'));
  const block = document.querySelector('.night__block');
  const rows = Array.from({ length: 7 }, (_, r) => `0${[...'AJAR'].map((l) => LETTERS[l][r]).join('0')}0`);
  const random = seeded(11);
  block.innerHTML = `<div class="night__city">${layer('city-mid')}${layer('city-near')}</div><div class="night__roof">${pic('antenna', 'is-antenna')}${pic('dish', 'is-dish')}<div class="night__cat"><i class="cat"></i></div></div><div class="night__grid">${rows.map((row, r) => [...row].map((on, c) => `<i class="${on === '1' ? 'on' : ''}" style="--w:${Math.round(c * 38 + r * 22 + random() * 260)}ms"></i>`).join('')).join('')}</div>`;
  const roof = block.querySelector('.night__cat'); const time = () => roof.style.setProperty('--trip', `${((1.7 * roof.offsetWidth) / (0.38 * roof.firstChild.offsetWidth)) * 0.85}s`); // as many strides as the roof is long, so that her paws do not slide
  time(); addEventListener('resize', time);
  if (reduced) { block.classList.add('is-lit'); return; }
  onceVisible(block, () => block.classList.add('is-lit'), '0px 0px -25% 0px');
}
