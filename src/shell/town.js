// The town map: six houses along one street. It opens from the lift on every page and closes every page of the town.
import { AIR, art, piece, tile } from '../ui/art.js';
import { layer } from '../ui/city.js';
import { holdScroll } from '../ui/motion.js';
import { here, linkTo, PLACES } from './places.js';

const now = (html) => html.replaceAll('data-href=', 'href=');
const frame = (x, y, w, glass = '#8fb6cc') => `<rect class="town__glass" x="${x + w * 0.18}" y="${y + w * 0.2}" width="${w * 0.64}" height="${w * 0.98}" fill="${glass}"/><path d="M${x + w * 0.5} ${y + w * 0.2}v${w * 0.98}M${x + w * 0.18} ${y + w * 0.66}h${w * 0.64}" stroke="#f1e6cd" stroke-width="${w * 0.07}"/>${piece('w-frame', x, y, w, w * 1.376, '', 'none')}`;
const row = (n, x, y, step, w, glass) => Array.from({ length: n }, (_, i) => frame(x + i * step, y, w, glass?.[i])).join('');
const body = (x, y, w, h, fill, tint = '', shade = 0.24) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#town-${fill})"/>${tint ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tint}" opacity=".62" style="mix-blend-mode:multiply"/>` : ''}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#town-side)" opacity="${shade * 3}"/>`;
const cornice = (x, y, w, h = 12) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#town-cornice)"/><path d="M${x} ${y + h}h${w}v4H${x}z" fill="#16213a" opacity=".22"/>`;
const gable = (x, y, w, h) => `<path d="M${x} ${y}L${x + w / 2} ${y - h}L${x + w} ${y}z" fill="url(#town-tiles)" stroke="#5d2a1c" stroke-width="2"/>`;
const door = (name, x, y, w) => piece(`leaf-${name}`, x, y - w * 2.05, w, w * 2.05, '', 'none') + piece(`case-${name}`, x - w * 0.1, y - w * 2.13, w * 1.2, w * 2.15, '', 'none');
const plinth = (w, y = 296) => `<rect x="0" y="${y}" width="${w}" height="${300 - y}" fill="#6d6658"/>`;

const DEFS = `<svg class="town__defs" width="0" height="0" aria-hidden="true"><defs>${tile('town-brick', 'tex-brick', 120)}${tile('town-plaster', 't-plaster', 260)}${tile('town-cornice', 'cornice', 86, 12)}${tile('town-paper-a', 'wall-room', 90)}${tile('town-paper-b', 'wall-child', 90)}${tile('town-oak', 't-oak', 160, 58)}${tile('town-stone', 'street', 300, 24)}
  <pattern id="town-tiles" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#a8462c"/><path d="M0 9.500h14M3 0v9M10 0v9" stroke="#7c2f1c" stroke-width="1.300"/></pattern>
  <linearGradient id="town-side" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#16213a" stop-opacity="0"/><stop offset="1" stop-color="#16213a" stop-opacity=".5"/></linearGradient></defs></svg>`;

const HOUSES = {
  school: { w: 340, h: 300, top: 40, art: `${gable(108, 92, 124, 62)}${body(10, 90, 320, 206, 'brick')}${body(108, 88, 124, 208, 'brick', '#c98f5a')}${cornice(4, 84, 332)}${piece('clock', 146, 100, 48, 48)}${row(2, 20, 112, 42, 38)}${row(2, 238, 112, 42, 38)}${row(2, 20, 196, 42, 38)}${row(2, 238, 196, 42, 38)}${cornice(4, 178, 104, 8)}${cornice(232, 178, 104, 8)}${door('petrov', 143, 296, 27)}${door('petrov', 172, 296, 27)}<path d="M170 30V-22" stroke="#4a3a28" stroke-width="3"/><path class="town__flag" d="M171-22c14-7 22 7 38 0v24c-16 7-24-7-38 0z" fill="#1e4fa3"/>${plinth(340)}` },
  nursery: { w: 230, h: 300, top: 0, art: `${gable(4, 130, 222, 92)}${body(18, 128, 194, 168, 'plaster', '#a9cfc3')}${cornice(8, 124, 214)}${frame(91, 66, 48, '#ffd98a')}${row(2, 32, 148, 118, 48)}${piece('flowers', 28, 200, 56, 34)}${piece('flowers', 146, 200, 56, 34)}${door('ada', 95, 296, 40)}${piece('wash-6', 34, 246, 32, 40)}${piece('wash-4', 160, 250, 40, 34)}<path d="M22 246q36 9 70 0M140 248q36 9 68-1" stroke="#f3ead2" stroke-width="2" fill="none"/>${plinth(230)}` },
  building: { w: 280, h: 400, top: 0, art: `${body(22, 74, 236, 248, 'plaster')}${piece('roof', 2, 14, 276, 66, '', 'none')}${[0, 1, 2, 3].map((r) => row(6, 28, 84 + r * 58, 38, 32, ['#8fb6cc', '#ffd98a', '#8fb6cc', '#ffd98a', '#24335c', '#8fb6cc'].map((_, i, a) => a[(i + r * 2) % 6]))).join('')}${piece('ground', 14, 320, 252, 78, '', 'none')}${piece('cat-sit', 196, 0, 15, 24)}` },
  home: { w: 270, h: 300, top: 0, art: `<path d="M6 116L135 18L264 116z" fill="url(#town-tiles)" stroke="#5d2a1c" stroke-width="2"/><path d="M58 112L135 53L212 112z" fill="#f0e2c0"/>${piece('in-books', 112, 84, 46, 28)}<rect x="18" y="114" width="234" height="182" fill="#8a4a30"/><rect x="26" y="122" width="106" height="80" fill="url(#town-paper-a)"/><rect x="138" y="122" width="106" height="80" fill="url(#town-paper-b)"/><rect x="26" y="210" width="106" height="80" fill="#dfe8df"/><rect x="138" y="210" width="106" height="80" fill="#f3dfb9"/><path d="M26 196h106v6H26zM138 196h106v6H138zM26 284h106v6H26zM138 284h106v6H138z" fill="url(#town-oak)"/>${piece('bed-asleep', 34, 154, 78, 43)}${piece('bed-child', 160, 158, 74, 40)}${frame(104, 128, 24, '#24335c')}${frame(146, 126, 24, '#24335c')}${piece('radiator', 34, 256, 46, 26)}${frame(88, 216, 34, '#8fb6cc')}${piece('in-tulips', 150, 248, 32, 38)}${piece('pendant', 192, 210, 20, 38)}${piece('cat-sit', 212, 260, 17, 26)}${plinth(270)}` },
  pharmacy: { w: 230, h: 330, top: 0, art: `${gable(6, 84, 218, 62)}${body(16, 82, 198, 246, 'brick', '#e6c79a')}${cornice(8, 76, 214)}${row(3, 28, 96, 60, 44)}<rect x="16" y="186" width="198" height="142" fill="url(#town-oak)"/><rect x="16" y="186" width="198" height="142" fill="#2f6b57" opacity=".8"/><rect x="26" y="222" width="82" height="86" fill="#ffd98a"/><rect x="164" y="222" width="42" height="86" fill="#ffd98a"/><path d="M26 252h82M26 280h82M164 252h42M164 280h42" stroke="#8a5a2c" stroke-width="4"/><g fill="#fbf7ec" stroke="#8a5a2c" stroke-width="1"><path d="M34 238h9v14h-9zM48 234h7v18h-7zM62 240h12v12H62zM82 236h8v16h-8zM34 266h12v14H34zM54 262h7v18h-7zM70 266h10v14H70zM88 264h9v16h-9zM170 238h9v14h-9zM186 234h8v18h-8zM170 264h12v16h-12z"/></g>${door('petrov', 118, 328, 36)}<path d="M14 190h202l10 26H4z" fill="#fbf7ec"/><path d="M14 190h20l-6 26H4zM54 190h20l-4 26H50zM94 190h21v26H94zM135 190h20l4 26h-21zM176 190h20l8 26h-22z" fill="#2f6b57"/><g class="town__cross"><path d="M196 118h16v16h16v16h-16v16h-16v-16h-16v-16h16z" fill="#2f9e6b" stroke="#fbf7ec" stroke-width="3"/></g>` },
  square: { w: 300, h: 300, top: 0, art: `${piece('tree', 210, 40, 92, 256, '', 'xMidYMax meet')}${piece('tree', -14, 90, 74, 206, '', 'xMidYMax meet')}<path d="M88 122h8v174h-8zM196 122h8v174h-8z" fill="#22304d"/><rect x="66" y="96" width="160" height="84" rx="6" fill="#101a35" stroke="#c9a24a" stroke-width="4"/><g fill="#26345a">${[0, 1, 2].map((r) => Array.from({ length: 9 }, (_, i) => `<rect x="${74 + i * 16.400}" y="${106 + r * 23}" width="14" height="19" rx="2"/>`).join('')).join('')}</g><g fill="#ffd98a" font-family="var(--sign)" font-weight="800" font-size="16" text-anchor="middle">${['SOFIA  14', 'DELHI  16', 'LIMA   09'].map((t, r) => [...t].map((c, i) => `<text x="${81 + i * 16.400}" y="${121 + r * 23}">${c}</text>`).join('')).join('')}</g><path d="M143 60h6v38h-6z" fill="#22304d"/>${piece('clock', 116, 14, 60, 60)}${piece('tram', 60, 200, 186, 100, '', 'xMidYMax meet')}${piece('pigeon', 30, 278, 20, 18)}` },
};

/** The street with all the houses. `current` is where the visitor stands. */
export function townStreet(current = here) {
  return `<div class="town__sky" aria-hidden="true">${AIR}${layer('city-far')}${layer('city-mid')}</div>${now(DEFS)}
  <ul class="town__row">${PLACES.map((p) => {
    const h = HOUSES[p.id]; const is = p.id === current;
    return `<li class="town__stop town__stop--${p.id}" style="--w:${h.w};--h:${h.h + h.top}"><a href="${linkTo(p.id)}"${is ? ' aria-current="page"' : ''}><svg viewBox="0 ${-h.top} ${h.w} ${h.h + h.top}" aria-hidden="true">${now(h.art)}</svg><span class="town__sign"><b>${p.name}</b><span>${is ? 'You are here' : p.what}</span></span></a></li>`;
  }).join('')}</ul><i class="town__road" aria-hidden="true" style="background-image:url(${art('street')})"></i>`;
}

let dialog = null;
export function openTown() {
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'town'; dialog.setAttribute('aria-labelledby', 'town-h');
    dialog.innerHTML = `<header class="town__head"><h2 id="town-h">The town</h2><p>One building was not enough. Every house here answers one question about air.</p><button type="button" class="btn town__close">Close the map</button></header>${townStreet()}`;
    document.body.append(dialog);
    dialog.querySelector('.town__close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target.closest('a[aria-current]')) { event.preventDefault(); dialog.close(); } });
    dialog.addEventListener('close', () => holdScroll(false));
  }
  holdScroll(true);
  dialog.showModal();
}
