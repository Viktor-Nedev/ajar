// The nursery: a room to check, three plans, the best hour for the pram and a card for the first week.
import '../styles/nursery.css';
import { openPlace } from '../shell/place.js';
import { specOf, state, subscribe } from '../store.js';
import { planRooms } from '../planner-desk.js';
import { cleanSettings } from '../settings.js';
import { nextMoves } from '../engine/week.js';
import { makeSteps } from '../engine/explain.js';
import { walkDay } from '../engine/walk.js';
import { CHECKS } from '../data/roomcheck.js';
import { pic, piece, tile } from '../ui/art.js';
import { pad, STATE_NAMES } from '../ui/facade.js';
import { slab } from '../ui/seams.js';
import { reduced } from '../ui/motion.js';
import { $, $$, DO, eager, el, keep, paintScene, printSheet, recall, showRoad, SKY } from '../shell/tools.js';

const KEY = 'ajar:nursery:v1';
const kept = recall(KEY) ?? {};
const mine = { fixed: Array.isArray(kept.fixed) ? kept.fixed.filter((id) => CHECKS.some((c) => c.id === id)) : [], name: String(kept.name ?? '').slice(0, 24) };
const save = () => keep(KEY, mine);

/* ---------- The room ---------- */

const bars = Array.from({ length: 9 }, (_, i) => `<path d="M${22 + i * 27} 34v104" />`).join('');
const ROOM = eager(`<svg class="kid" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice"><defs>
  ${tile('n-wall', 'wall-child', 330)}${tile('n-oak', 't-oak', 520, 188)}${tile('n-brass', 't-brass', 200)}
  <linearGradient id="n-shade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3b2208" stop-opacity=".3"/><stop offset=".14" stop-color="#3b2208" stop-opacity="0"/></linearGradient>
  <radialGradient id="n-light"><stop offset="0" stop-color="#fff3cf" stop-opacity=".9"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>
  <radialGradient id="n-fire"><stop offset="0" stop-color="#ffd37a"/><stop offset=".5" stop-color="#f08a2e"/><stop offset="1" stop-color="#8f3214"/></radialGradient>
  <clipPath id="n-hole"><rect x="752" y="150" width="172" height="248"/></clipPath></defs>
  <rect width="1600" height="720" fill="url(#n-wall)"/><rect width="1600" height="720" fill="url(#n-shade)"/>
  <rect y="672" width="1600" height="52" fill="#f3ead4"/><path d="M0 672h1600" stroke="#b69a65" stroke-width="5"/><path d="M0 690h1600" stroke="#d8c79e" stroke-width="3"/>
  <rect y="724" width="1600" height="176" fill="url(#n-oak)"/><path d="M0 724h1600v16H0z" fill="#3b2208" opacity=".3"/>
  <g clip-path="url(#n-hole)"><rect class="kid__sky" x="752" y="150" width="172" height="248"/>${piece('sun', 846, 178, 54, 54, 'kid__sun')}${piece('city-mid', 560, 300, 620, 116, 'kid__town', 'xMidYMax slice')}</g>
  <g class="kid__window">${piece('w-leaf', 752, 150, 86, 248, 'kid__leaf kid__leaf--l', 'none')}${piece('w-leaf', 838, 150, 86, 248, 'kid__leaf kid__leaf--r', 'none')}${piece('w-frame', 714, 98, 248, 342, '', 'none')}</g>
  <g class="fix fix--window is-hidden"><rect x="826" y="286" width="24" height="42" rx="5" fill="url(#n-brass)" stroke="#5e4413" stroke-width="3"/><path d="M838 294v26" stroke="#5e4413" stroke-width="4"/></g>
  <path d="M706 96h264v26H706z" fill="#f7f0dd" stroke="#8c7548" stroke-width="3"/><g fill="#e4b04a" stroke="#8c7548" stroke-width="2.500">${Array.from({ length: 6 }, (_, i) => `<path d="M${710 + i * 43} 122h41v${i % 2 ? 22 : 26}q-20 12-41 0z" ${i % 2 ? 'fill="#fbf7ec"' : ''}/>`).join('')}</g>
  <g class="bad bad--cord"><path d="M958 118C966 260 940 380 962 520c8 44-30 44-22 0" fill="none" stroke="#f7f0dd" stroke-width="7"/><path d="M958 118C966 260 940 380 962 520c8 44-30 44-22 0" fill="none" stroke="#7c6a4a" stroke-width="2.500"/></g>
  <g class="fix fix--cord is-hidden"><path d="M958 118c6 30 3 46 2 60" fill="none" stroke="#7c6a4a" stroke-width="6"/><path d="M948 178q12-16 24 0q-12 40-24 0z" fill="#f7f0dd" stroke="#7c6a4a" stroke-width="3"/><circle cx="960" cy="176" r="6" fill="#c9a24a" stroke="#5e4413" stroke-width="2"/></g>
  ${piece('radiator', 700, 520, 270, 166, '', 'xMidYMax meet')}
  ${piece('shelf', 1010, 170, 220, 118)}
  <g class="mould bad bad--damp"><g fill="#2f3b2c">${[[1600, 0, 92], [1560, 30, 40], [1508, 14, 22], [1590, 118, 38], [1548, 98, 20], [1520, 62, 12], [1576, 176, 16], [1488, 44, 8], [1540, 140, 9]].map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" opacity="${0.3 + (i % 3) * 0.12}"/>`).join('')}</g></g>
  <g class="stove"><path d="M1226 0h38v452h-38z" fill="#3a3f4c"/><path d="M1226 0h9v452h-9z" fill="#5a6070"/><path d="M1216 300h58v16h-58z" fill="#4a5060"/><rect x="1172" y="450" width="146" height="224" rx="12" fill="#2c313d" stroke="#171b26" stroke-width="5"/><rect x="1160" y="440" width="170" height="20" rx="6" fill="#444b5b" stroke="#171b26" stroke-width="4"/><rect x="1192" y="484" width="106" height="98" rx="10" fill="#120c0a" stroke="#5a6070" stroke-width="6"/><circle class="stove__fire" cx="1245" cy="552" r="46" fill="url(#n-fire)" opacity=".85" clip-path="url(#n-door)"/><path d="M1192 610h106" stroke="#5a6070" stroke-width="6"/><circle cx="1284" cy="536" r="6" fill="#c9a24a"/><path d="M1186 674v18M1304 674v18" stroke="#171b26" stroke-width="12"/></g><clipPath id="n-door"><rect x="1195" y="487" width="100" height="92" rx="8"/></clipPath>
  <g class="fix fix--co is-hidden"><rect x="1290" y="330" width="86" height="62" rx="14" fill="#fbf7ec" stroke="#16213a" stroke-width="4"/><circle cx="1318" cy="361" r="13" fill="none" stroke="#9aa3b5" stroke-width="4"/><circle cx="1318" cy="361" r="5" fill="#9aa3b5"/><circle class="blink" cx="1354" cy="361" r="7" fill="#2f9e5b"/></g>
  <g class="fix fix--warm is-hidden"><rect x="1110" y="318" width="60" height="112" rx="14" fill="#fbf7ec" stroke="#16213a" stroke-width="4"/><path d="M1140 334v62" stroke="#c9d2e6" stroke-width="10" stroke-linecap="round"/><path d="M1140 366v32" stroke="#a8321c" stroke-width="6" stroke-linecap="round"/><circle cx="1140" cy="406" r="11" fill="#a8321c"/><path d="M1152 350h9M1152 364h9M1152 378h9" stroke="#16213a" stroke-width="3"/></g>
  <g class="chest"><path d="M1392 534h190v170h-190z" fill="url(#n-oak)" stroke="#5e3a17" stroke-width="5"/><path d="M1380 520h214v20h-214z" fill="#a86d33" stroke="#5e3a17" stroke-width="4"/><path d="M1400 594h174M1400 650h174" stroke="#5e3a17" stroke-width="4"/><g fill="#c9a24a" stroke="#5e4413" stroke-width="2">${[568, 622, 678].map((y) => `<circle cx="1450" cy="${y}" r="7"/><circle cx="1524" cy="${y}" r="7"/>`).join('')}</g><path d="M1404 704v16M1570 704v16" stroke="#5e3a17" stroke-width="12"/></g>
  <g class="bad bad--scent"><path d="M1420 486h20v34h-20z" fill="#f6ecd2" stroke="#b99f6a" stroke-width="2.500"/><path class="flame5" d="M1430 456c10 12 10 26 0 26s-10-14 0-26z" fill="#ffb53a" stroke="#b5611d" stroke-width="2"/><path d="M1462 484q0-16 14-16t14 16v36h-28z" fill="#b7d3c7" stroke="#3f6c5c" stroke-width="3"/><path d="M1470 468l-8-34M1476 468v-40M1482 468l9-33" stroke="#8a5a2c" stroke-width="3.500"/><ellipse cx="1540" cy="514" rx="34" ry="9" fill="#8f98a8" stroke="#4a5060" stroke-width="3"/><path d="M1540 508l30-13" stroke="#f7f0dd" stroke-width="8"/><path d="M1564 498l8-3.500" stroke="#c9713a" stroke-width="8"/><g class="wisps">${piece('smoke-2', 1540, 420, 70, 66, 'wisp')}${piece('smoke-1', 1452, 370, 60, 60, 'wisp wisp--2')}</g></g>
  <g class="fix fix--scent is-hidden">${piece('in-plant', 1410, 436, 62, 88)}${piece('in-tulips', 1500, 440, 62, 82)}</g>
  <g transform="translate(800 548)"><g class="cot"><ellipse cx="130" cy="196" rx="142" ry="12" fill="#3b2208" opacity=".25"/><path d="M8 4h16v190H8zM236 4h16v190h-16z" fill="url(#n-oak)" stroke="#5e3a17" stroke-width="4"/><path d="M24 118h212v44H24z" fill="#fbf7ec" stroke="#b9ad90" stroke-width="3"/><path d="M96 104q70-20 140 4v28H96z" fill="#8fb7a5" stroke="#3f6c5c" stroke-width="3"/><ellipse cx="60" cy="106" rx="25" ry="18" fill="#c98f66" stroke="#7a4a2c" stroke-width="3"/><path d="M40 98q18-22 40-3q-20-6-40 3z" fill="#3a241a"/><path d="M52 108q4 3 8 0M66 108q4 3 8 0" stroke="#4a2a1a" stroke-width="2.500" fill="none"/><g stroke="#5e3a17" stroke-width="11">${bars}</g><g stroke="#c98f4e" stroke-width="6">${bars}</g><path d="M14 22h232v16H14zM14 138h232v26H14z" fill="url(#n-oak)" stroke="#5e3a17" stroke-width="4"/></g></g>
  ${piece('rug', 900, 770, 470, 92, '', 'none')}
  ${piece('ada', 1368, 600, 224, 312, 'kid__ada', 'xMidYMax meet')}
  <g class="bad bad--paint"><path d="M640 838q90 26 200-2l-16 34q-100 18-196 0z" fill="#d9d2bd" stroke="#8c8468" stroke-width="3"/><path d="M664 768h82l-6 80q-35 10-70 0z" fill="#b9c4d6" stroke="#46516b" stroke-width="4"/><ellipse cx="705" cy="768" rx="41" ry="12" fill="#e6a8a0" stroke="#46516b" stroke-width="4"/><path d="M664 768q41 40 82 0q-1 24-12 28q-6 22-14 2q-14 10-22-2q-10 26-18-2q-14 0-16-26z" fill="#e6a8a0"/><path d="M760 838l66-30 6 12-64 30z" fill="#a86d33" stroke="#5e3a17" stroke-width="3"/><path d="M738 850l26-14 8 16-28 12z" fill="#e6a8a0" stroke="#8a5650" stroke-width="3"/><g class="wisps">${piece('smoke-2', 690, 690, 66, 62, 'wisp')}</g></g>
  <g class="fix fix--paint is-hidden">${piece('box-1', 640, 770, 120, 92, '', 'xMidYMax meet')}${piece('cat-sit', 770, 764, 62, 96, '', 'xMidYMax meet')}</g>
  <rect class="kid__dark" width="1600" height="900"/><circle class="kid__glow" cx="840" cy="430" r="520" fill="url(#n-light)"/>
  <g class="spots">${CHECKS.map((c, i) => `<g class="spot" role="button" tabindex="0" data-check="${c.id}" aria-label="Check ${i + 1}: ${c.name}" transform="translate(${c.x} ${c.y})"><circle class="spot__ring" r="34"/><circle class="spot__dot" r="25"/><text class="spot__n" y="9" font-size="28" text-anchor="middle">${i + 1}</text><path class="spot__ok" d="M-10 1l7 8l14-17"/></g>`).join('')}</g></svg>`);

const SCENE = `<div class="kid__box" tabindex="-1">${ROOM}</div>
  <div class="wrap kid__side"><article class="check5" aria-live="polite"><p class="check5__n"></p><h2></h2><p class="check5__why"></p><p class="check5__fix"></p><p class="check5__src"></p><div class="check5__do"><button type="button" class="btn" data-fix>Fix it</button><button type="button" class="btn btn--line" data-next>Next</button></div><div class="check5__bar" role="img"><i></i></div></article></div>`;

/* ---------- Three people, three plans ---------- */

const WHO = [
  { id: 'pregnant', name: 'Expecting', pic: 'bed-awake', room: { profile: 'pregnant', people: 2, bed: 22, wake: 7, away: true, awayFrom: 8, awayTo: 17 },
    why: 'Heat and fine dust matter twice now. The plan is stricter on ozone, on dust and on hot nights.',
    facts: [['19 of 24', 'American studies found more early births where there was more fine dust or ozone, 25 of 29 found lower birth weight.', 'Bekkar and others, JAMA Network Open 2020', 'https://doi.org/10.1001/jamanetworkopen.2020.8243'], ['Hot days', 'Pregnant women are on the official list of people at higher risk in the heat.', 'UK government, keep cool at home', 'https://www.gov.uk/government/publications/beat-the-heat-resources-for-hot-weather/beat-the-heat-keep-cool-at-home-checklist']],
    ask: 'Ask your midwife or doctor what is right for you, above all if you have asthma, high blood pressure or feel unwell in the heat.' },
  { id: 'baby', name: 'A newborn', pic: 'ada-2', room: { profile: 'baby', people: 3, bed: 21, wake: 6, away: false },
    why: 'A newborn is home all day and cannot say that it is too warm or too cold. The plan watches both more closely, and the dust as well.',
    facts: [['16 to 20°', 'is where a baby sleeps best. Overheating raises the risk of sudden infant death.', 'NHS, safer sleep', 'https://www.nhs.uk/conditions/baby/caring-for-a-newborn/reduce-the-risk-of-sudden-infant-death-syndrome/'], ['309,000', 'children under five died in one year from smoke of open fires and simple stoves at home.', 'WHO, household air pollution', 'https://www.who.int/news-room/fact-sheets/detail/household-air-pollution-and-health']],
    ask: 'Blue lips, pauses in breathing or a baby that cannot be woken are an emergency. Call 112 or your local number.' },
  { id: 'asthma', name: 'A child with asthma', pic: 'mila', room: { profile: 'asthma', people: 1, bed: 21, wake: 7, away: true, awayFrom: 8, awayTo: 14 },
    why: 'Dust, nitrogen dioxide and damp count more than usual here, and cold air should come in short bursts.',
    facts: [['Triggers', 'include polluted air, cold air, pollen, dust, mould and animals. They differ from child to child.', 'NHS, asthma', 'https://www.nhs.uk/conditions/asthma/'], ['Damp', 'rooms go with more breathing trouble, allergies and asthma.', 'WHO, dampness and mould', 'https://www.who.int/publications/i/item/9789289041683']],
    ask: 'Keep the reliever inhaler where everybody can find it, and follow the written plan from the doctor before any plan from a website.' },
];
const view = { who: 'baby', plans: {}, day: 0, walk: null, walkDays: [] };

const PLANS = `<section class="floor trio" id="plans">${slab('beams')}<div class="wrap">
  <header class="head5"><h2>Who is this air for?</h2><p>The same weather, the same window, three different days.</p></header>
  <div class="trio__tabs" role="tablist" aria-label="Who is it for">${WHO.map((w) => `<button type="button" role="tab" id="t-${w.id}" data-who="${w.id}" aria-controls="trio-panel"><span>${pic(w.pic)}</span><b>${w.name}</b></button>`).join('')}</div>
  <div class="trio__panel" id="trio-panel" role="tabpanel"><div class="ring"></div><div class="trio__steps"><p class="trio__why"></p><ol></ol></div><div class="trio__facts"></div></div>
</div></section>`;

/* ---------- The pram ---------- */

const wheel = (x) => `<g class="pram__wheel" style="transform-origin:${x}px 150px"><circle cx="${x}" cy="150" r="27" fill="none" stroke="#24304c" stroke-width="9"/><g stroke="#c9a24a" stroke-width="3.500">${[0, 60, 120].map((a) => `<path d="M${x - 23} 150h46" transform="rotate(${a} ${x} 150)"/>`).join('')}</g><circle cx="${x}" cy="150" r="6" fill="#c9a24a" stroke="#5e4413" stroke-width="2"/></g>`;
const PRAM = `<svg class="pram" viewBox="0 0 230 184" aria-hidden="true"><path d="M186 86L222 30" stroke="#24304c" stroke-width="8" stroke-linecap="round"/><path d="M212 26q12 0 14 12" stroke="#8a5a2c" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M58 128L170 150M170 126L58 150" stroke="#24304c" stroke-width="7"/><path d="M16 74h172q-6 60-62 60H74q-54 0-58-60z" fill="#1e4fa3" stroke="#122f66" stroke-width="5"/><path d="M16 74q2-62 74-66v66z" fill="#2f66c4" stroke="#122f66" stroke-width="5"/><path d="M90 8L52 74M90 8L26 44" stroke="#122f66" stroke-width="3.500" fill="none"/><path d="M12 70h180v12H12z" fill="#fbf7ec" stroke="#122f66" stroke-width="4"/><ellipse cx="112" cy="64" rx="17" ry="15" fill="#c98f66" stroke="#7a4a2c" stroke-width="3"/><path d="M98 58q14-20 29 0z" fill="#c9713a" stroke="#7a4a2c" stroke-width="3"/><path d="M106 66q3 3 6 0M118 66q3 3 6 0" stroke="#4a2a1a" stroke-width="2.500" fill="none"/>${wheel(58)}${wheel(170)}</svg>`;
const WALK = `<section class="floor walk" id="walk">${slab('stone')}
  <div class="walk__stage"><div class="walk__sky">${SKY}</div>
    <div class="wrap walk__copy"><article class="walk__board"><h2>The best hour for the pram</h2><p class="walk__best"></p><p class="walk__why"></p><div class="walk__days" role="group" aria-label="Which day"></div></article></div>
    <div class="walk__trees" aria-hidden="true">${pic('tree')}${pic('lamp')}${pic('tree')}${pic('lamp')}</div>
    <div class="walk__path"><div class="walk__in"><div class="walk__pram">${PRAM}</div><div class="walk__stones" role="radiogroup" aria-label="Hour of the walk"></div></div></div>
  </div>
  <div class="wrap walk__tips"><p><b>Take the back street.</b> On 89 school runs in one English town, babies in prams could breathe 44% more harmful pollutants than their parents. <a href="https://doi.org/10.1016/j.envint.2020.105671">Sharma and Kumar 2020</a></p><p><b>Never a blanket over the pram.</b> It can overheat the baby. Clip on a parasol instead. <a href="https://www.nhs.uk/conditions/baby/first-aid-and-safety/safety/safety-in-the-sun/">NHS</a></p><p><b>Under six months, no direct sun.</b> Go before 11:00 or after 15:00 in summer. <a href="https://www.nhs.uk/conditions/baby/first-aid-and-safety/safety/safety-in-the-sun/">NHS</a></p></div></section>`;

const WEEK = `<section class="floor week5" id="week">${slab('beams')}<div class="wrap week5__grid">
  <header class="head5"><h2>The first week at home</h2><p>One page for the door of the baby’s room. The hours come from the newborn’s plan, the list from the check at the top.</p>
    <label class="field week5__name"><span>Name on the card, if you like</span><input maxlength="24" autocomplete="off" placeholder="Our baby" /></label><button type="button" class="btn" data-week>Print the page</button><p class="week5__local">The name stays in this browser.</p></header>
  <article class="weekcard" aria-label="Preview of the page"></article>
</div></section>`;

/* ---------- The room check ---------- */

let at = 0;
function drawCheck() {
  const c = CHECKS[at]; const fixed = mine.fixed.includes(c.id); const all = mine.fixed.length === CHECKS.length;
  $('.check5__n').textContent = `${mine.fixed.length} of ${CHECKS.length} put right`;
  $('.check5 h2').textContent = fixed ? c.done : c.name;
  $('.check5__why').textContent = c.why; $('.check5__fix').textContent = c.fix;
  $('.check5__src').innerHTML = [c.source, c.also].filter(Boolean).map(([name, url]) => `<a href="${url}">${name}</a>`).join(', ');
  const fix = $('[data-fix]'); fix.textContent = fixed ? 'Put it back' : 'Fix it'; fix.classList.toggle('btn--line', fixed);
  $('[data-next]').textContent = all ? 'To the page for the door' : 'Next';
  $('.check5__bar i').style.width = `${(100 * mine.fixed.length) / CHECKS.length}%`; $('.check5__bar').setAttribute('aria-label', $('.check5__n').textContent);
  const svg = $('.kid');
  for (const x of CHECKS) {
    const ok = mine.fixed.includes(x.id); svg.classList.toggle(`ok-${x.id}`, ok);
    $(`.bad--${x.id}`, svg)?.classList.toggle('is-hidden', ok); $(`.fix--${x.id}`, svg)?.classList.toggle('is-hidden', !ok);
    const spot = $(`[data-check="${x.id}"]`); spot.classList.toggle('is-ok', ok); spot.classList.toggle('is-here', x === c);
    spot.setAttribute('aria-label', `Check ${CHECKS.indexOf(x) + 1}: ${ok ? `${x.done}, done` : x.name}`);
  }
  svg.classList.toggle('ok-all', all);
  drawWeek();
}
const goCheck = (i) => { at = (i + CHECKS.length) % CHECKS.length; drawCheck(); const box = $('.kid__box'); if (box.scrollWidth > box.clientWidth + 4) { const s = $(`[data-check="${CHECKS[at].id}"]`).getBoundingClientRect(); box.scrollBy({ left: s.left + s.width / 2 - box.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' }); } };

/* ---------- Drawing the plans ---------- */

const RING = { closed: ['#9fb0cf', 118], ajar: ['#6fae93', 134], open: ['#2f6b57', 152], burst: ['#d98a14', 152] };
function ring(plan) {
  const p = (r, a) => [200 + r * Math.sin(a), 200 - r * Math.cos(a)].map((x) => x.toFixed(1)).join(' ');
  const hour = plan.day.hours; const parts = plan.positions.map((pos, i) => { const c = hour[i].clock; const wide = pos === 'burst' ? 0.42 : 0.96; const [a, b] = [(c / 24) * 2 * Math.PI, ((c + wide) / 24) * 2 * Math.PI]; const [color, r] = RING[pos]; return `<path d="M${p(92, a)}L${p(r, a)}A${r} ${r} 0 0 1 ${p(r, b)}L${p(92, b)}A92 92 0 0 0 ${p(92, a)}z" fill="${color}"/>`; }).join('');
  const marks = [0, 3, 6, 9, 12, 15, 18, 21].map((c) => { const a = (c / 24) * 2 * Math.PI; return `<text font-size="20" x="${(200 + 178 * Math.sin(a)).toFixed(1)}" y="${(200 - 178 * Math.cos(a) + 8).toFixed(1)}" text-anchor="middle">${pad(c)}</text>`; }).join('');
  const sleep = plan.day.who.map((w, i) => { if (!w.asleep) return ''; const c = hour[i].clock; const [a, b] = [(c / 24) * 2 * Math.PI, ((c + 1.03) / 24) * 2 * Math.PI]; return `<path d="M${p(80, a)}A80 80 0 0 1 ${p(80, b)}" stroke="#24304c" stroke-width="12" fill="none"/>`; }).join('');
  const moves = nextMoves([{ room: null, plans: [plan] }], 0).length;
  return `<svg viewBox="0 0 400 400" role="img" aria-label="The day as a clock of 24 hours. The steps are listed next to it."><circle cx="200" cy="200" r="196" fill="#fbf7ec" stroke="#16213a" stroke-width="5"/><circle cx="200" cy="200" r="158" fill="#efe5cb"/>${parts}${sleep}${marks}<text class="ring__big" font-size="82" x="200" y="204" text-anchor="middle">${moves}</text><text font-size="20" x="200" y="230" text-anchor="middle">${moves === 1 ? 'touch' : 'touches'} a day</text></svg>
    <ul class="ring__key"><li style="--c:#9fb0cf">Shut</li><li style="--c:#6fae93">Ajar</li><li style="--c:#2f6b57">Wide open</li><li style="--c:#d98a14">10 minutes</li><li style="--c:#24304c">Asleep</li></ul>`;
}

function drawTrio() {
  const w = WHO.find((x) => x.id === view.who); const plan = view.plans[w.id];
  $$('[data-who]').forEach((b) => { const on = b.dataset.who === w.id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  $('.trio__panel').setAttribute('aria-labelledby', `t-${w.id}`);
  $('.trio__why').textContent = w.why;
  $('.trio__facts').innerHTML = `${w.facts.map(([big, text, name, url]) => `<p><b>${big}</b> ${text} <a href="${url}">${name}</a></p>`).join('')}<p class="note5 note5--care"><b>More than air</b> ${w.ask}</p>`;
  if (!plan) return;
  $('.ring').innerHTML = ring(plan);
  $('.trio__steps ol').replaceChildren(...makeSteps(plan).map((x) => { const li = el('li'); li.dataset.state = x.position; const text = el('span'); text.append(el('strong', '', STATE_NAMES[x.position]), ` ${x.text}`); li.append(el('b', '', x.hours === 24 ? 'All day' : x.position === 'burst' ? x.start : `${x.start} to ${x.end}`), text); return li; }));
}

function drawWeek() {
  const plan = view.plans.baby; const box = $('.weekcard'); if (!box) return;
  const moves = plan ? nextMoves([{ room: null, plans: [plan] }], 0) : [];
  const seen = new Set(); const hours = moves.filter((m) => { const k = `${m.clock}${m.position}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5);
  const list = el('ul', 'weekcard__list'); list.append(...CHECKS.map((c) => { const li = el('li', mine.fixed.includes(c.id) ? 'is-ok' : ''); li.append(el('i'), el('span', '', c.card)); return li; }));
  const air = el('ol', 'weekcard__air'); air.append(...(hours.length ? hours.map((m) => { const li = el('li'); li.append(el('b', '', `${pad(m.clock)}:00`), el('span', '', DO[m.position])); return li; }) : [el('li', '', plan ? 'Keep the window as it is today.' : 'Working out the hours…')]));
  const when = plan ? new Intl.DateTimeFormat('en-GB', { timeZone: state.zone, weekday: 'long', day: 'numeric', month: 'long' }).format(plan.day.hours[0].t * 1000) : '';
  box.replaceChildren(el('p', 'weekcard__hi', 'Welcome home'), el('h3', '', mine.name || 'Our baby'), el('p', 'weekcard__when', plan ? `${state.place.name}, ${when}` : ''), el('h4', '', 'Air the room'), air, el('p', 'weekcard__small', 'The hours change with the weather. Look again tomorrow.'), el('h4', '', 'Every day'), list, el('p', 'weekcard__sos', 'Blue lips, pauses in breathing, or a baby that cannot be woken: call 112 or your local emergency number.'));
}

/* ---------- The walk ---------- */

const SAY = { go: 'A fine hour', short: 'Short is fine', stay: 'Better stay in' };
function drawWalk() {
  const day = view.walkDays[view.day]; if (!day) return;
  const x = day.list.find((i) => i.h.clock === view.walk) ?? day.best;
  const stones = $('.walk__stones');
  if (stones.childElementCount !== day.list.length || stones.dataset.day !== String(view.day)) {
    stones.dataset.day = view.day;
    stones.replaceChildren(...day.list.map((i) => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.verdict = i.verdict; b.append(el('b', '', pad(i.h.clock)), el('span', '', i === day.best ? 'best' : { go: 'go', short: 'short', stay: 'stay in' }[i.verdict])); b.addEventListener('click', () => { view.walk = i.h.clock; drawWalk(); }); return b; }));
  }
  $$('button', stones).forEach((b, i) => { const on = day.list[i] === x; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  const n = day.list.indexOf(x);
  $('.walk__pram').style.left = `${(100 * (n + 0.5)) / day.list.length}%`;
  const box = $('.walk__path'); if (box.scrollWidth > box.clientWidth + 4) box.scrollTo({ left: (box.scrollWidth * (n + 0.5)) / day.list.length - box.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
  paintScene($('.walk__stage'), x.h);
  $('.walk__best').textContent = `${pad(x.h.clock)}:00`;
  const facts = `${Math.round(x.h.temp)}°, fine dust ${Math.round(x.h.pm25)}`;
  $('.walk__why').textContent = `${x === day.best && x.verdict !== 'stay' ? 'The best hour of the day' : SAY[x.verdict]}. ${facts}${x.reasons.length ? `. Against it: ${x.reasons.join(', ')}` : ', dry and calm'}.${x === day.best && x.verdict === 'stay' ? ' No hour is good today.' : ''}`;
  $('.walk__days').replaceChildren(...view.walkDays.map((d, i) => { const b = el('button', 'chip', i === 0 ? (state.live ? 'Today' : 'This day') : new Intl.DateTimeFormat('en-GB', { timeZone: state.zone, weekday: 'long' }).format(d.list[0].h.t * 1000)); b.type = 'button'; b.setAttribute('aria-pressed', String(i === view.day)); b.addEventListener('click', () => { view.day = i; view.walk = null; drawWalk(); $$('.walk__days button')[i].focus(); }); return b; }));
}

function newWeather() {
  const { series, start } = state;
  view.plans = {}; view.day = 0; view.walk = null; view.walkDays = [];
  // Calendar days: what is left of today, then the days after it.
  let from = start;
  for (let d = 0; d < 4 && from < series.length; d++) { let to = from; while (to < series.length && (to === from || series[to].clock !== 0)) to++; const day = walkDay(series.slice(from, to)); if (day.list.length > (d ? 6 : 1)) view.walkDays.push(day); from = to; }
  drawWalk();
  paintScene($('.scene'), series[start]);
  const base = state.settings;
  planRooms('nursery', { series, start }, [...WHO].sort((a, b) => (b.id === view.who) - (a.id === view.who)).map((w) => ({ key: w.id, days: 1, ...specOf(cleanSettings({ ...base, cleaner: 0, leak: 0, ...w.room })) })), (key, [plan]) => { if (series !== state.series) return; view.plans[key] = plan; drawTrio(); drawWeek(); });
}

openPlace(() => {
  $('.scene').insertAdjacentHTML('beforeend', SCENE);
  $('.kid__side').prepend($('.scene h1'));
  $('#main').insertAdjacentHTML('beforeend', PLANS + WALK + WEEK);
  $('.walk__stage').insertAdjacentHTML('beforeend', '<i class="scene__road" aria-hidden="true"></i>'); showRoad();

  const spots = $('.spots');
  const press = (e) => { const s = e.target.closest?.('.spot'); if (!s) return; if (e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; e.preventDefault(); goCheck(CHECKS.findIndex((c) => c.id === s.dataset.check)); };
  spots.addEventListener('click', press); spots.addEventListener('keydown', press);
  $('[data-fix]').addEventListener('click', () => { const { id } = CHECKS[at]; mine.fixed = mine.fixed.includes(id) ? mine.fixed.filter((x) => x !== id) : [...mine.fixed, id]; save(); drawCheck(); });
  $('[data-next]').addEventListener('click', () => {
    if (mine.fixed.length === CHECKS.length) { $('#week').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); return; }
    for (let i = 1; i <= CHECKS.length; i++) if (!mine.fixed.includes(CHECKS[(at + i) % CHECKS.length].id)) { goCheck(at + i); return; }
  });

  const tabs = $('.trio__tabs');
  tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; view.who = b.dataset.who; drawTrio(); });
  tabs.addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return; e.preventDefault(); const i = (WHO.findIndex((w) => w.id === view.who) + step + WHO.length) % WHO.length; view.who = WHO[i].id; drawTrio(); $(`[data-who="${view.who}"]`).focus(); });
  $('.walk__stones').addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; const list = $$('.walk__stones button'); if (!step) return; e.preventDefault(); const i = Math.min(list.length - 1, Math.max(0, list.findIndex((b) => b.getAttribute('aria-checked') === 'true') + step)); list[i].click(); list[i].focus(); });

  const name = $('.week5__name input'); name.value = mine.name;
  name.addEventListener('input', () => { mine.name = name.value.trim().slice(0, 24); save(); drawWeek(); });
  $('[data-week]').addEventListener('click', () => { const sheet = $('.weekcard').cloneNode(true); sheet.classList.add('weekcard--print'); printSheet(sheet); });

  drawCheck(); drawTrio();
  subscribe((_, change) => { if (change === 'day') newWeather(); });
});
