// A walk through the painted town. The visitor comes out of the house they are in, as the person they have drawn, and goes where they like.
import { gsap } from 'gsap';
import '../styles/stroll.css';
import { art, pic } from '../ui/art.js';
import { reduced } from '../ui/motion.js';
import { anybody } from '../avatar/face.js';
import { drawWalking } from '../avatar/draw.js';
import { connected } from '../account/config.js';
import { me, onMe } from '../account/me.js';
import { setOut } from '../account/out.js';
import { nickName } from '../account/nick.js';
import { MAP, SPOTS, START } from './map.js';
import { here, PLACES } from './places.js';
import { FINDS } from './finds.js';
import { farOf, nearest, route, step } from './walk.js';

const PACE = 165; const KEY = 'ajar:finds:v1'; const nameOf = (id) => PLACES.find((p) => p.id === id).name;
const recall = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(x) ? FINDS.map((f) => f.id).filter((id) => x.includes(id)) : []; } catch { return []; } };

/* What stands in front of people who walk behind it: cut out of the map itself, or the same little picture once more. */
const lamp = (x, top, foot) => [foot, [[x - 11, top], [x + 11, top], [x + 11, top + 24], [x + 4, top + 34], [x + 4, foot - 40], [x + 9, foot], [x - 9, foot], [x - 4, foot - 40], [x - 4, top + 34], [x - 11, top + 24]]];
const stall = (x, y) => [y, [[x - 33, y - 88], [x + 33, y - 88], [x + 42, y - 62], [x + 42, y - 56], [x + 36, y - 56], [x + 36, y], [x - 36, y], [x - 36, y - 56], [x - 42, y - 56], [x - 42, y - 62]]];
const CUTS = [lamp(596, 468, 588), lamp(1057, 328, 431), lamp(1376, 478, 590), lamp(777, 792, 921), lamp(1185, 792, 921), stall(884, 884), stall(990, 896), stall(1096, 884),
  [655, [[1126, 545], [1133, 545], [1133, 612], [1138, 656], [1121, 656], [1126, 612]]],
  [700, [[975, 548], [1000, 535], [1025, 548], [1022, 565], [1036, 590], [1030, 606], [1015, 612], [1060, 598], [1095, 625], [1101, 655], [1095, 690], [1050, 712], [950, 712], [905, 690], [899, 655], [905, 625], [940, 598], [985, 612], [968, 605], [963, 590], [978, 565]]],
  [760, [[250, 451], [318, 483], [387, 457], [443, 538], [441, 660], [330, 716], [180, 760], [118, 680], [118, 480], [222, 417]]],
  [400, [[1156, 222], [1203, 176], [1203, 133], [1230, 130], [1230, 158], [1310, 180], [1313, 155], [1347, 100], [1378, 155], [1380, 180], [1400, 190], [1400, 300], [1165, 300]]]];
const STANDS = [['sq-tree', 700, 704, 'h', 112], ['sq-tree', 1244, 706, 'h', 112], ['sq-column', 1500, 588, 'h', 66], ['sq-bench', 1330, 596, 'w', 52], ['sq-bench', 700, 548, 'w', 50], ['sq-bike', 1530, 1000, 'w', 50], ['sq-dog', 1500, 1034, 'h', 32], ...[[896, 712], [1106, 712], [944, 744], [1058, 744], [880, 604], [1122, 604]].map(([x, y]) => ['flowers', x, y, 'w', 44])];
const cut = ([foot, points]) => { const xs = points.map((p) => p[0]); const ys = points.map((p) => p[1]); const [x, y] = [Math.min(...xs), Math.min(...ys)]; return `<i class="cut9" style="z-index:${foot};left:${x}px;top:${y}px;width:${Math.max(...xs) - x}px;height:${Math.max(...ys) - y}px;background-position:${-x}px ${-y}px;background-size:${MAP.w}px ${MAP.h}px;clip-path:polygon(${points.map(([a, b]) => `${a - x}px ${b - y}px`).join(',')})"></i>`; };
const stand = ([name, x, y, by, size]) => `<img class="stand9" src="${art(name)}" alt="" draggable="false" style="z-index:${y};left:${x}px;top:${y}px;${by === 'h' ? 'height' : 'width'}:${size}px" />`;
const SMOKE = [[755, 92], [546, 160], [515, 616], [1668, 414], [1485, 646]];

let town = null; // one town a page
export function openStroll(dialog, eye) { town ??= makeTown(dialog, eye); town.wake(); return town; }
/** Back through the own door, the map stays open. */
export function goInside() { town?.stop(); }

function makeTown(dialog, eye) {
  const $ = (s) => dialog.querySelector(s); const sheet = $('.townmap__sheet'); const life = $('.townmap__life'); const pane = $('.townmap');
  life.style.backgroundImage = 'none';
  life.innerHTML = `${CUTS.map(cut).join('')}${STANDS.map(stand).join('')}<img class="tram9" src="${art('map-tram')}" alt="" draggable="false" />${SMOKE.map(([x, y], i) => `<i class="smoke9" style="left:${x}px;top:${y}px;animation-delay:${-i * 1.7}s;background-image:url(${art(i % 2 ? 'smoke-2' : 'smoke-1')})"></i>`).join('')}<img class="cat9" src="${art('cat-walk')}" alt="" draggable="false" />`;
  life.querySelectorAll('.cut9').forEach((x) => { x.style.setProperty('--map', `url(${art('bg-town-map')})`); x.style.setProperty('--lit', `url(${art('bg-town-lit')})`); });
  dialog.insertAdjacentHTML('beforeend', '<div class="found9" role="status" hidden></div><button type="button" class="btn enter9" hidden></button>');
  const card = $('.found9'); const enter = $('.enter9'); let found = recall(); let near = null; let mine = null; let raf = 0; let last = 0; let walking = false; let street = null; const others = new Map(); const keys = new Set(); let said = 0;

  /* ---------- People ---------- */
  const face = () => me.face ?? (mine?.face ?? anybody());
  function person(look, [x, y], name) {
    const box = document.createElement('div'); box.className = 'walker'; box.innerHTML = `<i class="walker__shade"></i>${drawWalking(look)}<b class="walker__name"></b>`; box.querySelector('b').textContent = name; life.append(box);
    const one = { box, face: look, at: [x, y], way: [], done: null }; place(one); return one;
  }
  const place = (p) => { p.box.style.transform = `translate(${p.at[0].toFixed(1)}px, ${p.at[1].toFixed(1)}px)`; p.box.style.zIndex = Math.round(p.at[1]); };
  const send = (p, to, done = null) => { p.way = route(p.at, to); p.done = done; if (!p.way.length) arrive(p); };
  const arrive = (p) => { p.box.classList.remove('is-walking'); const { done } = p; p.done = null; done?.(); };
  function move(p, dt) {
    if (!p.way.length) return false; let left = PACE * dt; const from = p.at;
    while (left > 0 && p.way.length) { const d = farOf(p.at, p.way[0]); if (d <= left) { p.at = p.way.shift(); left -= d; } else { const t = left / d; p.at = [p.at[0] + (p.way[0][0] - p.at[0]) * t, p.at[1] + (p.way[0][1] - p.at[1]) * t]; left = 0; } }
    lean(p, p.at[0] - from[0]); place(p); if (!p.way.length) arrive(p); return true;
  }
  const lean = (p, dx) => { p.box.classList.add('is-walking'); if (Math.abs(dx) > 0.05) p.box.style.setProperty('--way', dx > 0 ? 1 : -1); };

  /* ---------- The visitor ---------- */
  function start() {
    if (walking) return; walking = true; const from = nearest(SPOTS[START].step); mine = person(face(), from, me.face ? nickName(me.nick) : 'You'); mine.box.classList.add('is-me');
    dialog.classList.add('is-walking'); eye.measure(); if (!reduced) gsap.from(mine.box.querySelector('svg'), { scale: 0.3, opacity: 0, y: -30, duration: 0.7, ease: 'back.out(1.6)', transformOrigin: '50% 100%' });
    eye.fly(from[0], from[1] - 30, closer(), 1.1); marks(); setOut(true); share(true); wake(); pane.focus({ preventScroll: true });
  }
  function stop() {
    if (!walking) return; walking = false; mine.box.remove(); mine = null; near = null; clear(-999, 0); card.hidden = true; enter.hidden = true; keys.clear(); dialog.classList.remove('is-walking'); life.querySelectorAll('.mark9').forEach((x) => x.remove()); eye.measure(); eye.fly(MAP.w / 2, MAP.h, 1.12, 0.9);
  }
  const closer = () => Math.min(2.2, Math.max(1.25, 1.55 / (eye.scale / eye.eye.z)));
  const share = (now) => { if (!mine || !street) return; if (now || Date.now() - said > 350) { said = Date.now(); street.walkTo((mine.way.at(-1) ?? mine.at).map(Math.round)); } };

  /* ---------- Things to find, and doors ---------- */
  function marks() {
    life.querySelectorAll('.mark9').forEach((x) => x.remove());
    for (const f of FINDS) { const b = document.createElement('button'); b.type = 'button'; b.className = `mark9${found.includes(f.id) ? ' is-found' : ''}`; b.dataset.find = f.id; b.style.left = `${f.at[0]}px`; b.style.top = `${f.at[1]}px`; b.style.zIndex = Math.round(f.at[1]) - (found.includes(f.id) ? 60 : 0); b.setAttribute('aria-label', `Walk to ${f.name.toLowerCase()}`); b.innerHTML = found.includes(f.id) ? '<svg viewBox="0 0 24 24"><path d="M5 12.500l5 5 9-11"/></svg>' : '<b>!</b>'; life.append(b); }
  }
  function show(f) {
    const fresh = !found.includes(f.id); if (fresh) { found = [...found, f.id]; try { localStorage.setItem(KEY, JSON.stringify(found)); } catch { /* private mode */ } marks(); }
    card.innerHTML = `${pic(f.pic, 'found9__who', { eager: true })}<div><p class="found9__n">${found.length} of ${FINDS.length} found</p><h3>${f.name}</h3><p class="found9__say"></p>${found.length === FINDS.length && fresh ? '<p class="found9__all">That was the last one. You know this town now.</p>' : ''}</div><button type="button" class="found9__x" aria-label="Close">×</button>`;
    card.querySelector('.found9__say').textContent = f.say(); card.hidden = false; card.dataset.id = f.id;
  }
  const signs = PLACES.filter((p) => SPOTS[p.id]).map((p) => ({ at: SPOTS[p.id].sign, li: dialog.querySelector(p.id === here ? '.stop5.is-here' : `.stop5:has([data-to="${p.id}"])`) }));
  const clear = (x, y) => { for (const s of signs) s.li?.classList.toggle('is-near', Math.abs(x - s.at[0]) < 82 && y > s.at[1] - 4 && y < s.at[1] + 104); }; // no name in front of the visitor
  function look() { // what is within reach
    if (!mine) return; clear(...mine.at);
    const f = FINDS.find((x) => farOf(x.at, mine.at) < 46); if (f && card.dataset.id !== f.id) show(f); if (!f && !card.hidden && FINDS.every((x) => x.id !== card.dataset.id || farOf(x.at, mine.at) > 150)) { card.hidden = true; card.dataset.id = ''; }
    const door = PLACES.find((p) => farOf(SPOTS[p.id].step, mine.at) < 62)?.id ?? null; if (door === near) return; near = door; enter.hidden = !door;
    if (door) { enter.dataset.door = door; enter.innerHTML = `<b>${nameOf(door)}</b><span>${door === here ? 'Back inside' : 'Go in'}</span>`; }
  }
  const linkOf = (id) => dialog.querySelector(`.stop5 a[href]:has(.stop5__sign)${id === here ? '[aria-current]' : `[data-to="${id}"]`}`);
  function goIn(id) { if (id === here) { dialog.close(); return; } const a = linkOf(id); a.dataset.arrived = '1'; a.dataset.walked = '1'; a.click(); }

  /* ---------- Hands ---------- */
  pane.addEventListener('click', (e) => {
    if (!walking) return; const mark = e.target.closest('[data-find]'); if (mark) { const f = FINDS.find((x) => x.id === mark.dataset.find); card.dataset.id = ''; send(mine, f.at, () => show(f)); share(); return; }
    const a = e.target.closest('.stop5 a'); if (a?.dataset.arrived) { delete a.dataset.arrived; return; }
    const [mx, my] = eye.toMap(e.clientX, e.clientY); const id = a?.dataset.to ?? Object.keys(SPOTS).find((k) => { const [x, y, w, h] = SPOTS[k].house; return k !== 'square' && mx > x && mx < x + w && my > y && my < y + h && farOf(nearest([mx, my]), [mx, my]) > 26; });
    if (id) { e.preventDefault(); e.stopPropagation(); send(mine, SPOTS[id].step, () => { look(); if (id !== here) goIn(id); }); share(); return; }
    const spot = nearest([mx, my]); send(mine, spot); share(); const ring = document.createElement('i'); ring.className = 'goal9'; ring.style.left = `${spot[0]}px`; ring.style.top = `${spot[1]}px`; life.append(ring); setTimeout(() => ring.remove(), 900);
  });
  enter.addEventListener('click', () => goIn(enter.dataset.door)); card.addEventListener('click', (e) => { if (e.target.closest('.found9__x')) card.hidden = true; });
  const WAY = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  dialog.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === '+' || e.key === '=') { eye.zoomAt(eye.eye.z * 1.25); return; } if (e.key === '-') { eye.zoomAt(eye.eye.z / 1.25); return; }
    if (e.key === 'Enter' && near && walking && !e.target.closest('a, button')) { e.preventDefault(); goIn(near); return; }
    if (!WAY[e.code]) return; e.preventDefault(); if (!walking) { const [dx, dy] = WAY[e.code]; eye.fly(eye.eye.x + dx * 140, eye.eye.y + dy * 110, eye.eye.z, 0.25); return; } keys.add(e.code); eye.dragged = 0;
  });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

  /* ---------- Pigeons, a cat, the tram ---------- */
  const flock = [[868, 772], [905, 790], [1120, 778], [1085, 800], [1012, 470], [1050, 505]].map(([x, y], i) => { const b = document.createElement('i'); b.className = 'dove9'; b.innerHTML = `<img src="${art(i % 2 ? 'pigeon' : 'pigeon-peck')}" alt="" draggable="false" />`; b.style.cssText = `left:${x}px;top:${y}px;z-index:${y};--d:${-i * 0.7}s;--s:${i % 3 ? 1 : -1}`; life.append(b); return { b, at: [x, y], gone: 0 }; });
  function scare(now) { for (const d of flock) { if (d.gone) { if (now > d.gone && !(mine && farOf(mine.at, d.at) < 130)) { d.gone = 0; d.b.classList.remove('is-gone'); } continue; } if (mine && farOf(mine.at, d.at) < 62) { d.gone = now + 7000 + Math.random() * 5000; d.b.classList.add('is-gone'); } } }
  const cat = { box: life.querySelector('.cat9'), at: [560, 640], way: [], rest: 0 }; const CATS = [[560, 640], [330, 800], [120, 890], [800, 700], [760, 1000], [620, 660]];
  const tram = { box: life.querySelector('.tram9'), t: 0 };
  function ambient(now, dt) {
    if (reduced) { cat.box.style.transform = 'translate(560px, 640px)'; tram.box.style.transform = 'translate(1085px, 288px)'; return; }
    if (cat.way.length) { const from = cat.at; let left = 62 * dt; while (left > 0 && cat.way.length) { const d = farOf(cat.at, cat.way[0]); if (d <= left) { cat.at = cat.way.shift(); left -= d; } else { cat.at = cat.at.map((v, i) => v + ((cat.way[0][i] - v) * left) / d); left = 0; } } if (Math.abs(cat.at[0] - from[0]) > 0.02) cat.side = cat.at[0] > from[0] ? -1 : 1; if (!cat.way.length) cat.rest = now + 2500; } else if (now > cat.rest) cat.way = route(cat.at, CATS[Math.floor(Math.random() * CATS.length)]);
    cat.box.style.transform = `translate(${cat.at[0].toFixed(1)}px, ${cat.at[1].toFixed(1)}px) scaleX(${cat.side ?? 1})`; cat.box.style.zIndex = Math.round(cat.at[1]); cat.box.classList.toggle('is-walking', cat.way.length > 0);
    // The tram comes down behind the school, waits at its stop and goes back up.
    tram.t = (tram.t + dt) % 34; const u = tram.t < 9 ? 1 - ease(tram.t / 9) : tram.t < 17 ? 0 : tram.t < 26 ? ease((tram.t - 17) / 9) : 1; tram.box.style.transform = `translate(${(1085 + 520 * u).toFixed(1)}px, ${(288 - 236 * u).toFixed(1)}px)`; tram.box.style.zIndex = 285;
  }
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

  /* ---------- Everybody else who is out ---------- */
  function crowd(list) {
    const seen = new Set();
    for (const p of list) {
      seen.add(p.key); const at = p.at ?? doorstep(p); let one = others.get(p.key);
      if (!one || one.face.join() !== p.face.join()) { one?.box.remove(); one = person(p.face, at, nickName(p.nick)); others.set(p.key, one); } else if (one.known !== String(at)) send(one, at); one.known = String(at);
    }
    for (const [key, one] of others) if (!seen.has(key)) { one.box.remove(); others.delete(key); }
  }
  const doorstep = (p) => { const [x, y] = SPOTS[p.place].step; const n = [...p.key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 97, 7); return nearest([x + (n % 9) * 14 - 56, y + (n % 4) * 9]); };
  const talk = (one, text) => { one.box.querySelector('q')?.remove(); const q = document.createElement('q'); q.textContent = text; one.box.append(q); setTimeout(() => q.remove(), 4200); };
  if (connected) import('../account/street.js').then((m) => { street = m; m.watchCrowd({ all: crowd, goes: (key, at) => { const one = others.get(key); if (one) send(one, at); }, says: (key, text) => { const one = key === 'me' ? mine : others.get(key); if (one) talk(one, text); } }); if (walking) share(true); }).catch(() => { /* offline: the walk goes on alone */ });
  onMe(() => { if (mine && me.face && mine.face.join() !== me.face.join()) { const { at } = mine; mine.box.remove(); mine = person(me.face, at, nickName(me.nick)); mine.box.classList.add('is-me'); } });

  /* ---------- The clock of it all, only while somebody looks ---------- */
  function tick(now) {
    raf = 0; if (!dialog.open) { last = 0; return; } const dt = Math.min(0.12, last ? (now - last) / 1000 : 0.016); last = now;
    if (mine) {
      if (keys.size) { const [dx, dy] = [...keys].reduce(([a, b], k) => [a + WAY[k][0], b + WAY[k][1]], [0, 0]); mine.way = []; mine.done = null; const at = step(mine.at, [dx, dy], PACE * dt); lean(mine, at[0] - mine.at[0]); if (at[0] === mine.at[0] && at[1] === mine.at[1]) mine.box.classList.remove('is-walking'); mine.at = at; place(mine); share(); } else if (!move(mine, dt) && mine.box.classList.contains('is-walking')) { mine.box.classList.remove('is-walking'); share(true); }
      const moving = keys.size || mine.way.length; if (moving && now - eye.dragged > 1600) { const k = 1 - Math.exp(-dt * 3.4); const { x, y, z } = eye.eye; if (!gsap.isTweening(eye.eye)) eye.look(x + (mine.at[0] - x) * k, y + (mine.at[1] - 34 - y) * k, z); }
      look();
    }
    for (const one of others.values()) move(one, dt); scare(now); ambient(now, dt); raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  dialog.addEventListener('close', stop);
  return { start, stop, wake, get walking() { return walking; } };
}
