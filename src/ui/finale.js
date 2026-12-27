// The street at night: a block of flats whose lit windows spell the name.
import { seeded } from './color.js';
import { onceVisible, reduced } from './motion.js';
import { buildStars } from './city.js';

const LETTERS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
};

export function initFinale() {
  buildStars(document.querySelector('.night__stars'), 70);
  const block = document.querySelector('.night__block');
  const rows = Array.from({ length: 7 }, (_, r) => `0${[...'AJAR'].map((l) => LETTERS[l][r]).join('0')}0`);
  const random = seeded(11);
  block.innerHTML = `<div class="night__roof"><i></i><i></i><i></i><svg viewBox="0 0 70 70"><g fill="#080c1e"><path d="M12 70c-4-22 4-34 14-34s18 12 14 34z"/><circle cx="26" cy="30" r="11"/><path d="M16 24l1-13 9 8zM36 24l-1-13-9 8z"/></g><path class="tail" d="M38 66c18 2 20-12 14-24" fill="none" stroke="#080c1e" stroke-width="6" stroke-linecap="round"/><circle cx="22" cy="29" r="1.800" fill="#ffd257"/><circle cx="30" cy="29" r="1.800" fill="#ffd257"/></svg></div><div class="night__grid">${rows.map((row, r) => [...row].map((on, c) => `<i class="${on === '1' ? 'on' : ''}" style="--w:${Math.round(c * 38 + r * 22 + random() * 260)}ms"></i>`).join('')).join('')}</div>`;
  if (reduced) { block.classList.add('is-lit'); return; }
  onceVisible(block, () => block.classList.add('is-lit'), '0px 0px -25% 0px');
}
