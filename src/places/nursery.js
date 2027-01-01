// The nursery: a room to check, three plans, the best hour for the pram and a card for the first week.
import { deg, gap } from '../data/units.js';
import study from '../data/backtest.json';
import { AROUND, TONGUES } from '../i18n/myths.js';
import { DATES, WEEK_WORDS } from '../i18n/week.js';
import '../styles/nursery.css';
import { openPlace } from '../shell/place.js';
import { specOf, state, subscribe } from '../store.js';
import { planRooms } from '../planner-desk.js';
import { cleanSettings, encodeLink } from '../settings.js';
import { ownTongue } from '../data/claims.js';
import { qrSvg } from '../ui/qr.js';
import { nextMoves } from '../engine/week.js';
import { makeSteps } from '../engine/explain.js';
import { walkDay } from '../engine/walk.js';
import { CHECKS } from '../data/roomcheck.js';
import { pic, piece } from '../ui/art.js';
import { pad, STATE_NAMES } from '../ui/facade.js';
import { slab } from '../ui/seams.js';
import { reduced } from '../ui/motion.js';
import { $, $$, DO, eager, el, keep, paintScene, printSheet, recall, select, showRoad, SKY } from '../shell/tools.js';

const KEY = 'ajar:nursery:v1';
const kept = recall(KEY) ?? {};
const mine = { fixed: Array.isArray(kept.fixed) ? kept.fixed.filter((id) => CHECKS.some((c) => c.id === id)) : [], name: String(kept.name ?? '').slice(0, 24), tongue: TONGUES.includes(kept.tongue) ? kept.tongue : ownTongue(navigator.languages) };
const save = () => { keep(KEY, mine); dispatchEvent(new Event('ajar-pins')); };

/* ---------- The room ---------- */

const ROOM = eager(`<svg class="kid" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice"><defs>
    <radialGradient id="n-light"><stop offset="0" stop-color="#fff3cf" stop-opacity=".9"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>
  <radialGradient id="n-fire"><stop offset="0" stop-color="#ffd37a"/><stop offset=".5" stop-color="#f08a2e"/><stop offset="1" stop-color="#8f3214"/></radialGradient>
  <linearGradient id="n-enamel" x1="0" x2="1"><stop offset="0" stop-color="#5d8a8e"/><stop offset=".45" stop-color="#4a757b"/><stop offset="1" stop-color="#345a61"/></linearGradient><linearGradient id="n-pipe" x1="0" x2="1"><stop offset="0" stop-color="#7b8390"/><stop offset=".4" stop-color="#5a6270"/><stop offset="1" stop-color="#3c4350"/></linearGradient>
  <clipPath id="n-hole"><rect x="688" y="150" width="172" height="248"/></clipPath></defs>
  ${piece('bg-nursery', 0, 0, 1600, 900, '', 'none')}
  <g clip-path="url(#n-hole)"><rect class="kid__sky" x="688" y="150" width="172" height="248"/>${piece('sun', 782, 178, 54, 54, 'kid__sun')}${piece('city-mid', 496, 300, 620, 116, 'kid__town', 'xMidYMax slice')}</g>
  <g class="kid__window">${piece('w-leaf', 688, 150, 86, 248, 'kid__leaf kid__leaf--l', 'none')}${piece('w-leaf', 774, 150, 86, 248, 'kid__leaf kid__leaf--r', 'none')}${piece('w-frame', 650, 98, 248, 342, '', 'none')}</g>
  <g class="fix fix--window is-hidden">${piece('nu-catch', 742, 276, 64, 52)}</g>
  <path d="M642 96h264v26H642z" fill="#f7f0dd" stroke="#8c7548" stroke-width="3"/><g fill="#e4b04a" stroke="#8c7548" stroke-width="2.500">${Array.from({ length: 6 }, (_, i) => `<path d="M${646 + i * 43} 122h41v${i % 2 ? 22 : 26}q-20 12-41 0z" ${i % 2 ? 'fill="#fbf7ec"' : ''}/>`).join('')}</g>
  <g class="fix fix--cord is-hidden">${piece('nu-cord', 884, 116, 38, 121)}</g>
  <g class="tall5" transform="translate(362 0)"><path d="M172 318h58v378h-58z" fill="#3b2208" opacity=".16" transform="translate(5 6)"/><rect x="172" y="318" width="58" height="378" rx="6" fill="#e9c98f" stroke="#5b3a1c" stroke-width="3"/><path d="M180 322v370" stroke="#fff3d4" stroke-width="3" opacity=".6"/>${Array.from({ length: 13 }, (_, i) => `<path d="M230 ${342 + i * 27}h${i % 3 ? -13 : -26}" stroke="#5b3a1c" stroke-width="${i % 3 ? 2 : 3}"/>`).join('')}${[['120', 342], ['90', 423], ['60', 504], ['30', 585]].map(([t, y]) => `<text x="190" y="${y + 7}" class="tall5__n" text-anchor="middle">${t}</text>`).join('')}<path d="M201 366l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#d9963a" stroke="#5b3a1c" stroke-width="2" stroke-linejoin="round"/><path d="M188 658c-6-14 5-22 13-13 8-9 19-1 13 13-3 7-13 14-13 14s-10-7-13-14z" fill="#c4523c" stroke="#5b3a1c" stroke-width="2" stroke-linejoin="round"/></g>
  <ellipse cx="760" cy="722" rx="140" ry="7" fill="#3b2208" opacity=".16"/>${piece('radiator', 624, 556, 270, 166, '', 'xMidYMax meet')}
  <g class="hang5">${piece('nu-mobile', 958, 62, 150, 192)}</g>${piece('shelf', 1180, 262, 202, 108)}
  <g class="bad bad--damp"><g transform="translate(1512 138) scale(1 -1)">${piece('nu-mould', -122, -190, 272, 292, 'mould5')}</g></g>
  <g class="fix fix--damp is-hidden"><g transform="rotate(-2 1434 196)">${piece('kid-drawing', 1398, 148, 74, 94)}${piece('tape', 1416, 138, 38, 18)}</g></g>
  <g class="fix fix--warm is-hidden">${piece('nu-thermo', 1122, 396, 74, 74)}</g>
  <g class="fix fix--co is-hidden">${piece('nu-alarm', 1408, 288, 84, 69)}<circle class="blink" cx="1450" cy="318" r="4" fill="#2f9e5b"/></g>
  <g class="stove"><ellipse cx="1452" cy="726" rx="84" ry="8" fill="#3b2208" opacity=".22"/><path d="M1440 520V430q0-24 24-24h62v24h-52q-10 0-10 10v80z" fill="url(#n-pipe)" stroke="#20242f" stroke-width="3"/><path d="M1435 484h34v12h-34z" fill="#6c7482" stroke="#20242f" stroke-width="3"/><ellipse cx="1526" cy="418" rx="7" ry="22" fill="#6c7482" stroke="#20242f" stroke-width="3"/><path d="M1398 696l-6 28h16l6-28M1506 696l6 28h-16l-6-28" fill="#20242f"/><rect x="1390" y="526" width="124" height="174" rx="10" fill="url(#n-enamel)" stroke="#20242f" stroke-width="4"/><path d="M1380 514h144a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6h-144a6 6 0 0 1-6-6v-8a6 6 0 0 1 6-6z" fill="#6f9a9c" stroke="#20242f" stroke-width="4"/><rect x="1406" y="548" width="92" height="88" rx="12" fill="#120c0a" stroke="#2a2f3a" stroke-width="7"/><circle class="stove__fire" cx="1452" cy="606" r="38" fill="url(#n-fire)" opacity=".85" clip-path="url(#n-door)"/><path d="M1452 550v84M1408 592h88" stroke="#2a2f3a" stroke-width="4"/><circle cx="1506" cy="592" r="5" fill="#d9b45a" stroke="#20242f" stroke-width="2"/><path d="M1412 654h80M1412 666h80M1412 678h80" stroke="#20242f" stroke-width="4" stroke-linecap="round" opacity=".75"/><path d="M1398 536v154" stroke="#fff" stroke-width="3" opacity=".18"/></g><clipPath id="n-door"><rect x="1409" y="551" width="86" height="82" rx="9"/></clipPath>
  <g class="chest"><ellipse cx="1281" cy="724" rx="106" ry="8" fill="#3b2208" opacity=".2"/>${piece('nu-dresser', 1184, 534, 194, 192)}</g>
  <g class="bad bad--scent"><g transform="translate(-196 30)"><path d="M1420 486h20v34h-20z" fill="#f6ecd2" stroke="#b99f6a" stroke-width="2.500"/><path class="flame5" d="M1430 456c10 12 10 26 0 26s-10-14 0-26z" fill="#ffb53a" stroke="#b5611d" stroke-width="2"/><path d="M1462 484q0-16 14-16t14 16v36h-28z" fill="#b7d3c7" stroke="#3f6c5c" stroke-width="3"/><path d="M1470 468l-8-34M1476 468v-40M1482 468l9-33" stroke="#8a5a2c" stroke-width="3.500"/><ellipse cx="1529" cy="514" rx="30" ry="8" fill="#8f98a8" stroke="#4a5060" stroke-width="3"/><path d="M1529 508l26-12" stroke="#f7f0dd" stroke-width="7"/><path d="M1550 499l7-3" stroke="#c9713a" stroke-width="7"/><g class="wisps">${piece('smoke-2', 1522, 424, 62, 58, 'wisp')}${piece('smoke-1', 1448, 380, 52, 52, 'wisp wisp--2')}</g></g></g>
  <g class="fix fix--scent is-hidden">${piece('in-plant', 1206, 474, 56, 78)}${piece('in-tulips', 1296, 480, 56, 74)}</g>
  <g class="seat5"><ellipse cx="1098" cy="808" rx="92" ry="9" fill="#3b2208" opacity=".2"/><g class="rock5">${piece('nu-rocker', 1010, 588, 180, 225)}</g></g>
  <g class="cot"><ellipse cx="860" cy="738" rx="152" ry="11" fill="#3b2208" opacity=".22"/><g class="fix fix--pillow is-hidden">${piece('nu-cot', 715, 524, 290, 216)}</g><g class="bad bad--pillow">${piece('nu-cot-baby', 715, 524, 290, 216)}</g></g>
  <g class="bad bad--cord"><path d="M900 122V330" stroke="#6f5a3a" stroke-width="5"/><path d="M900 122V330" stroke="#e6d6b2" stroke-width="2.500"/>${piece('nu-cord', 855, 326, 70, 224)}</g>
  <g class="bad bad--paint"><ellipse cx="1262" cy="812" rx="62" ry="8" fill="#3b2208" opacity=".24"/>${piece('nu-paint', 1198, 694, 118, 122)}<g class="wisps">${piece('smoke-2', 1226, 616, 60, 56, 'wisp')}</g></g>
  <g class="fix fix--paint is-hidden">${[['A', 1206, -4, '#c4523c'], ['J', 1246, 3, '#2f6fae'], ['A', 1287, -2, '#d99a2b'], ['R', 1328, 6, '#3f8a5f']].map(([l, x, r, c]) => `<g transform="translate(${x} 772) rotate(${r} 18 18)"><ellipse cx="20" cy="38" rx="22" ry="4" fill="#3b2208" opacity=".22"/><path d="M0 0l7-7h36l-7 7zM36 0l7-7v36l-7 7z" fill="#c99a5b" stroke="#4a2f17" stroke-width="2" stroke-linejoin="round"/><rect width="36" height="36" rx="3" fill="#f0d3a0" stroke="#4a2f17" stroke-width="2"/><rect x="4" y="4" width="28" height="28" rx="2" fill="none" stroke="${c}" stroke-width="2"/><text x="18" y="27" text-anchor="middle" class="block5" fill="${c}">${l}</text></g>`).join('')}</g>
  <rect class="kid__dark" width="1600" height="900"/><circle class="kid__glow" cx="840" cy="430" r="520" fill="url(#n-light)"/>
  <g class="spots">${CHECKS.map((c, i) => `<g class="spot" role="button" tabindex="0" data-check="${c.id}" aria-label="Check ${i + 1}: ${c.name}" style="--x: ${c.x}px; --y: ${c.y}px; --a: ${c.ok[0]}px; --b: ${c.ok[1]}px"><circle class="spot__ring" r="34"/><circle class="spot__dot" r="25"/><text class="spot__n" y="9" font-size="28" text-anchor="middle">${i + 1}</text><path class="spot__ok" d="M-10 1l7 8l14-17"/></g>`).join('')}</g></svg>`);

const SCENE = `<div class="kid__box" tabindex="-1">${ROOM}</div>
  <div class="wrap kid__side"><article class="check5" aria-live="polite">${pic('ada', 'check5__ada')}<p class="check5__n"></p><h2></h2><p class="check5__why"></p><p class="check5__fix"></p><p class="check5__src"></p><div class="check5__do"><button type="button" class="btn" data-fix>Fix it</button><button type="button" class="btn btn--line" data-next>Next</button></div><div class="check5__bar" role="img"><i></i></div></article></div>`;

/* ---------- Three people, three plans ---------- */

const WHO = [
  { id: 'pregnant', name: 'Expecting', pic: 'iva', room: { profile: 'pregnant', people: 2, bed: 22, wake: 7, away: true, awayFrom: 8, awayTo: 17 },
    why: 'Heat and fine dust matter twice now. The plan is stricter on ozone, on dust and on hot nights.',
    facts: [['19 of 24', 'American studies found more early births where there was more fine dust or ozone, 25 of 29 found lower birth weight.', 'Bekkar and others, JAMA Network Open 2020', 'https://doi.org/10.1001/jamanetworkopen.2020.8243'], ['Hot days', 'Pregnant women are on the official list of people at higher risk in the heat.', 'UK government, keep cool at home', 'https://www.gov.uk/government/publications/beat-the-heat-resources-for-hot-weather/beat-the-heat-keep-cool-at-home-checklist']],
    ask: 'Ask your midwife or doctor what is right for you, above all if you have asthma, high blood pressure or feel unwell in the heat.' },
  { id: 'baby', name: 'A newborn', pic: 'ada-2', room: { profile: 'baby', people: 3, bed: 21, wake: 6, away: false },
    why: 'A newborn is home all day and cannot say that it is too warm or too cold. The plan watches both more closely, and the dust as well.',
    facts: [[`${deg(16)} to ${deg(20)}`, 'is where a baby sleeps best. Overheating raises the risk of sudden infant death.', 'NHS, safer sleep', 'https://www.nhs.uk/conditions/baby/caring-for-a-newborn/reduce-the-risk-of-sudden-infant-death-syndrome/'], ['309,000', 'children under five died in one year from smoke of open fires and simple stoves at home.', 'WHO, household air pollution', 'https://www.who.int/news-room/fact-sheets/detail/household-air-pollution-and-health']],
    ask: 'Blue lips, pauses in breathing or a baby that cannot be woken are an emergency. Call 911, 112 or your local number.' },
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

const WALK = `<section class="floor walk" id="walk">${slab('stone')}
  <div class="walk__stage"><div class="walk__sky">${SKY}</div>
    <div class="wrap walk__copy"><article class="walk__board"><h2>The best hour for the pram</h2><p class="walk__best"></p><p class="walk__why"></p><div class="walk__days" role="group" aria-label="Which day"></div></article></div>
    <div class="walk__trees" aria-hidden="true">${pic('tree')}${pic('lamp')}${pic('tree')}${pic('lamp')}</div>
    <div class="walk__path"><div class="walk__in"><div class="walk__pram">${pic('nu-pram')}</div><div class="walk__stones" role="radiogroup" aria-label="Hour of the walk"></div></div></div>
  </div>
  <div class="wrap walk__tips"><p><b>Take the back street.</b> On 89 school runs in one English town, babies in prams could breathe 44% more harmful pollutants than their parents. <a href="https://doi.org/10.1016/j.envint.2020.105671">Sharma and Kumar 2020</a></p><p><b>Never a blanket over the pram.</b> It can overheat the baby. Clip on a parasol instead. <a href="https://www.nhs.uk/conditions/baby/first-aid-and-safety/safety/safety-in-the-sun/">NHS</a></p><p><b>Under six months, no direct sun.</b> Go before 11:00 or after 15:00 in summer. <a href="https://www.nhs.uk/conditions/baby/first-aid-and-safety/safety/safety-in-the-sun/">NHS</a></p></div></section>`;

const WEEK = `<section class="floor week5" id="week">${slab('beams')}<div class="wrap week5__grid">
  <header class="head5"><h2>The first week at home</h2><p>One page for the door of the baby’s room. The hours come from the newborn’s plan, the list from the check at the top.</p>
    <div class="week5__tongues" role="group" aria-label="Language of the page">${TONGUES.map((t) => `<button type="button" lang="${t}" data-tongue="${t}">${AROUND[t].name}</button>`).join('')}</div>
    <label class="field week5__name"><span>Name on the card, if you like</span><input name="baby" maxlength="24" autocomplete="off" placeholder="Our baby" /></label>
    <div class="week5__print"><button type="button" class="btn btn--lamp" data-week>Print the page</button>${select('copies', 'Copies', [[1, 'One, for us'], [10, '10 for a midwife'], [30, '30 for a ward']])}</div><p class="week5__local">The name stays in this browser. Copies for others leave a line for the name, and a code instead of today’s hours.</p></header><div class="week5__iva" aria-hidden="true">${pic('iva-2')}</div>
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
    const ok = mine.fixed.includes(x.id); svg.classList.toggle(`ok-${x.id}`, ok); if (x.id === 'pillow') $('.check5').classList.toggle('has-ada', ok);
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

/** What our study says for this person, also where a simple habit does better. */
const studied = (id) => {
  const p = study.people[id]; const best = p.dust.plan > p.dust.routine;
  return `<b>In our model, in ${study.cities} cities:</b> on hot nights the room was ${gap(p.cooler)} cooler than behind a shut window. On dusty days it let in ${p.vsAjar}% less dust than a window left ajar${best ? ', but airing only in the morning and evening let in less still' : ''}. <a href="https://github.com/Viktor-Nedev/ajar/blob/main/docs/backtest.md">The study</a>`;
};
function drawTrio() {
  const w = WHO.find((x) => x.id === view.who); const plan = view.plans[w.id];
  $$('[data-who]').forEach((b) => { const on = b.dataset.who === w.id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  $('.trio__panel').setAttribute('aria-labelledby', `t-${w.id}`);
  $('.trio__why').textContent = w.why;
  $('.trio__facts').innerHTML = `${w.facts.map(([big, text, name, url]) => `<p><b>${big}</b> ${text} <a href="${url}">${name}</a></p>`).join('')}<p class="trio__study">${studied(w.id)}</p><p class="note5 note5--care"><b>More than air</b> ${w.ask}</p>`;
  if (!plan) return;
  $('.ring').innerHTML = ring(plan);
  $('.trio__steps ol').replaceChildren(...makeSteps(plan).map((x) => { const li = el('li'); li.dataset.state = x.position; const text = el('span'); text.append(el('strong', '', STATE_NAMES[x.position]), ` ${x.text}`); li.append(el('b', '', x.hours === 24 ? 'All day' : x.position === 'burst' ? x.start : `${x.start} to ${x.end}`), text); return li; }));
}

/** The code on the page leads to this page with the same town, so that tomorrow's hours are one look away. */
const weekLink = () => `https://viktor-nedev.github.io/ajar/nursery/#${encodeLink({ live: true, place: state.place, settings: cleanSettings(WHO.find((w) => w.id === 'baby').room) })}`;
function drawWeek() {
  const plan = view.plans.baby; const box = $('.weekcard'); if (!box) return; const t = mine.tongue; const words = WEEK_WORDS[t]; box.lang = t;
  const moves = plan ? nextMoves([{ room: null, plans: [plan] }], 0) : [];
  const seen = new Set(); const hours = moves.filter((m) => { const k = `${m.clock}${m.position}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5);
  const list = el('ul', 'weekcard__list'); list.append(...CHECKS.map((c) => { const li = el('li', mine.fixed.includes(c.id) ? 'is-ok' : ''); li.append(el('i'), el('span', '', words.list[c.id])); return li; }));
  const air = el('ol', 'weekcard__air'); air.append(...(hours.length ? hours.map((m) => { const li = el('li'); li.append(el('b', '', `${pad(m.clock)}:00`), el('span', '', words.act[m.position])); return li; }) : [el('li', '', plan ? words.same : words.wait)]));
  const when = plan ? new Intl.DateTimeFormat(DATES[t], { timeZone: state.zone, weekday: 'long', day: 'numeric', month: 'long' }).format(plan.day.hours[0].t * 1000) : '';
  const code = el('div', 'weekcard__code'); if (plan) code.innerHTML = qrSvg(weekLink(), { level: 'L' }); const scan = el('div', 'weekcard__scan'); scan.append(code, el('p', 'weekcard__small', words.small));
  box.replaceChildren(el('p', 'weekcard__hi', words.hi), el('h3', '', mine.name || words.baby), el('p', 'weekcard__when', plan ? `${state.place.name}, ${when}` : ''), el('h4', '', words.air), air, scan, el('h4', '', words.daily), list, el('p', 'weekcard__sos', words.sos));
  if (AROUND[t].lead) box.append(el('p', 'weekcard__lead', AROUND[t].lead));
  $$('.week5 [data-tongue]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tongue === t))); $('[name=baby]').placeholder = words.baby;
}
/** One page for this family, or a pile for a ward: then nobody's name and ticks are on it, and no hours of a day that will be over. */
function printWeek() {
  const many = Number($('[name=copies]').value); const sheet = $('.weekcard').cloneNode(true); sheet.classList.add('weekcard--print');
  if (many > 1) { $('h3', sheet).replaceChildren(el('i', 'weekcard__line')); $$('.is-ok', sheet).forEach((li) => li.classList.remove('is-ok')); $('.weekcard__air', sheet).remove(); $('.weekcard__when', sheet).textContent = state.place.name; sheet.classList.add('weekcard--many'); }
  printSheet(Array.from({ length: many }, () => sheet.cloneNode(true)));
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
  const n = day.list.indexOf(x); $('.walk__in').style.setProperty('--n', day.list.length);
  $('.walk__pram').style.left = `${(100 * (n + 0.5)) / day.list.length}%`;
  const box = $('.walk__path'); if (box.scrollWidth > box.clientWidth + 4) box.scrollTo({ left: (box.scrollWidth * (n + 0.5)) / day.list.length - box.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
  paintScene($('.walk__stage'), x.h);
  $('.walk__best').textContent = `${pad(x.h.clock)}:00`;
  const facts = `${deg(x.h.temp)}, fine dust ${Math.round(x.h.pm25)}`;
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
  $('[data-week]').addEventListener('click', printWeek);
  $('.week5__tongues').addEventListener('click', (e) => { const t = e.target.closest('[data-tongue]')?.dataset.tongue; if (!t) return; mine.tongue = t; save(); drawWeek(); });

  drawCheck(); drawTrio();
  subscribe((_, change) => { if (change === 'day') newWeather(); });
});
