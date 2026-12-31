// The walk with Mr Petrov: a frame of light around one thing after the other, the pigeon lands on it, and he says what
// it is for. The page stays alive all the time, so everything he shows can be tried at once.
import { NEEDS, TOUR } from '../data/tour.js';
import { art } from '../ui/art.js';
import { reduced, rideTo } from '../ui/motion.js';
import { boxOf, comeAlong, freeView, hint, memory, PORTRAIT, remember } from './guide.js';
import { here, linkTo, PLACES } from './places.js';
import { hull, settle } from './spots.js';
import { DOOR } from '../account/mine.js';

const line = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const LIST = line('M9 6h11M9 12h11M9 18h11M4.500 6h.1M4.500 12h.1M4.500 18h.1'); const SHUT = line('M6 6l12 12M18 6L6 18');
const LOUD = line('M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11');
const DOOR_ICON = line('M6 21V3.500h12V21M3.500 21h17M14.500 12.500v.1M9 7h6v2.500H9z');
const phone = () => document.querySelector('.tabs5')?.checkVisibility() ?? false;
const visible = (e) => { if (!e.checkVisibility()) return false; const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8; };
const find = (stop) => stop.at.map((s) => [...document.querySelectorAll(s)].find(visible)).filter(Boolean);
const boxFor = (stop) => { const all = find(stop); return all.length ? hull(all.map(boxOf)) : null; };
const words = (stop) => (stop.phone && phone() ? stop.phone : stop.say);

/** Reads a stop aloud with a voice of the computer. */
function speak(text) {
  if (!window.speechSynthesis) return; speechSynthesis.cancel(); if (!text) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = 0.96; const en = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
  u.voice = en.find((v) => /george|daniel|ryan|david|guy|male\b/i.test(v.name) && !/female/i.test(v.name)) ?? en[0] ?? null; speechSynthesis.speak(u);
}

export function openTour({ from, opener, onClose }) {
  const { name, stops: all } = TOUR[here]; const stops = all.filter((s) => find(s).length); const root = document.documentElement;
  document.body.insertAdjacentHTML('beforeend', `<div class="guide" data-mode="walk"><i class="guide__light"></i><div class="guide__bird" aria-hidden="true"><img src="${art('fly-up')}" alt="" /><img src="${art('fly-down')}" alt="" /><img src="${art('pigeon')}" alt="" /></div>
    <aside class="guide__card" role="dialog" aria-labelledby="guide-h" aria-describedby="guide-say">${PORTRAIT(true)}${PORTRAIT()}
      <div class="guide__top"><p class="guide__n"></p><button type="button" data-g-list aria-expanded="false" aria-label="Everything on this page">${LIST}</button>${window.speechSynthesis ? `<button type="button" data-g-voice aria-pressed="false" aria-label="Read it to me">${LOUD}</button>` : ''}<button type="button" data-g-stop aria-label="Stop the tour">${SHUT}</button></div>
      <div class="guide__words" aria-live="polite"><h2 id="guide-h"></h2><p class="guide__say" id="guide-say"></p><p class="guide__todo"></p></div><ol class="guide__list" hidden></ol><div class="guide__where" hidden></div>
      <div class="guide__do"><button type="button" class="btn btn--line" data-g-back>Back</button><button type="button" class="btn btn--lamp" data-g-next>Next</button></div><i class="guide__bar" aria-hidden="true"></i></aside></div>`);
  const box = document.querySelector('.guide'); const $ = (s) => box.querySelector(s); const [light, bird, card] = ['.guide__light', '.guide__bird', '.guide__card'].map($); const [up, down, sits] = bird.children;
  root.classList.add('has-guide');
  let at = -1; let gone = false; let trip = 0; let voice = Boolean(memory().voice && window.speechSynthesis); let spot = [0, 0];
  const list = $('.guide__list'); list.innerHTML = stops.map((s, i) => `<li><button type="button" data-g-go="${i}">${s.name}</button></li>`).join('');

  /* ---------- The light and the pigeon follow the thing itself, 60 times a second ---------- */
  let slip = null; let last = ''; // how far the light still is from where it belongs, right after a new stop
  const ease = (t) => 1 - (1 - t) ** 3;
  const frameOf = () => {
    const b = boxFor(stops[at]); if (!b) return null; const v = freeView(12); const floor = stops[at].fixed ? innerHeight - 4 : phone() ? Math.min(v[3], card.getBoundingClientRect().top - 14) : innerHeight - 10;
    const x = [Math.max(10, b[0] - 10), Math.min(innerWidth - 10, b[2] + 10)]; const y = [Math.max(10, b[1] - 10), Math.min(floor, b[3] + 10)]; return [x[0], Math.min(y[0], y[1] - 20), x[1], y[1]];
  };
  const perch = (f) => { // on the frame, or on the card when there is no room above it
    const c = boxOf(card); const w = bird.offsetWidth; const spots = [f[2] - w * 1.6, f[0] + w * 0.8].map((x) => [x, f[1]]);
    return spots.find(([x, y]) => y > w * 0.86 && y < innerHeight && !(x + w > c[0] - 6 && x < c[2] + 6 && y > c[1] - 50 && y - w < c[3])) ?? [c[2] - w * 1.7, c[1]];
  };
  const draw = (now) => {
    if (gone) return; requestAnimationFrame(draw); if (box.dataset.mode !== 'walk' || at < 0) return;
    const f = frameOf(); if (!f) return; const p = perch(f); let k = 0; let t = 1;
    if (slip) { t = Math.min(1, (now - slip.at) / 950); k = 1 - ease(t); if (!slip.f) { slip.f = slip.was ? slip.was.map((v, i) => v - f[i]) : [0, 0, 0, 0]; slip.p = [slip.bird[0] - p[0], slip.bird[1] - p[1]]; } }
    const g = slip ? f.map((v, i) => v + slip.f[i] * k) : f; const flying = t < 1; const wing = flying && Math.floor(now / 70) % 2;
    const q = slip ? [p[0] + slip.p[0] * k, p[1] + slip.p[1] * k - Math.sin(Math.PI * t) * 70] : p;
    const next = `${g.map((v) => v.toFixed(1))}|${q.map((v) => v.toFixed(1))}|${flying}${wing}`; if (next === last) return; last = next;
    light.style.transform = `translate(${g[0]}px, ${g[1]}px)`; light.style.width = `${Math.max(0, g[2] - g[0])}px`; light.style.height = `${Math.max(0, g[3] - g[1])}px`;
    const right = slip && slip.p[0] < 0; bird.style.transform = `translate(${q[0]}px, ${q[1]}px)`; bird.style.setProperty('--turn', flying && right ? -1 : 1);
    up.style.opacity = flying && wing ? 1 : 0; down.style.opacity = flying && !wing ? 1 : 0; sits.style.opacity = flying ? 0 : 1; light.now = g; bird.now = q; if (!flying) slip = null;
  };

  /* ---------- Where the page and the card go ---------- */
  const put = ([x, y]) => { spot = [x, y]; card.style.transform = phone() ? '' : `translate(${Math.round(x)}px, ${Math.round(y)}px)`; };
  function plan() {
    const stop = stops[at]; const b = boxFor(stop); if (!b) return null; const small = phone(); const size = [card.offsetWidth, card.offsetHeight]; const v = freeView();
    const end = root.scrollHeight - innerHeight; const still = stop.fixed; const start = stop.top && !small ? scrollY : 0; const view = small ? [v[0], 0, v[2], v[3] - size[1] - 6] : v;
    const box0 = still ? b : [b[0], b[1] + start, b[2], b[3] + start]; const keep = (stop.off ?? []).flatMap((s) => [...document.querySelectorAll(s)]).filter(visible).map(boxOf);
    const how = stop.top && !small || still ? { up: 0, down: 0 } : { up: scrollY, down: end - scrollY };
    const s = settle({ box: box0, size: small ? [1, 1] : size, view, keep, right: stop.right, ...how }); return { to: still ? scrollY : stop.top && !small ? 0 : scrollY + s.by, spot: [s.x, s.y] };
  }
  async function show(i, focus = true) {
    if (gone) return; const stop = stops[i]; const mine = trip += 1; const first = at < 0; at = i; box.dataset.mode = 'walk'; open(false);
    $('.guide__n').innerHTML = `<b>${i + 1}</b> of ${stops.length}`; $('#guide-h').textContent = stop.name; $('.guide__say').textContent = words(stop); $('.guide__todo').textContent = stop.todo ?? '';
    card.classList.toggle('is-hello', i === 0); $('[data-g-back]').disabled = i === 0; $('[data-g-next]').textContent = i === stops.length - 1 ? 'Where next?' : 'Next'; $('.guide__bar').style.setProperty('--n', (i + 1) / stops.length);
    list.querySelectorAll('button').forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    if (voice) speak(`${stop.name}. ${words(stop)} ${stop.todo ?? ''}`); if (focus) $('[data-g-next]').focus({ preventScroll: true });
    if (!reduced) slip = { at: performance.now(), was: first ? null : light.now, bird: first ? [innerWidth + 60, innerHeight * 0.2] : bird.now ?? spot };
    const goal = plan(); if (!goal) return; put(goal.spot); box.classList.add('is-here'); const far = Math.abs(goal.to - scrollY); await rideTo(goal.to, far > innerHeight * 4 ? 1.5 : 1);
    // Floors on the way fill up while we pass them and push everything down: look again until it stands.
    for (let n = 0; n < 4 && !gone && trip === mine; n += 1) { await new Promise((r) => { setTimeout(r, n ? 260 : 80); }); if (gone || trip !== mine) return; const again = plan(); if (!again) return; put(again.spot); if (Math.abs(again.to - scrollY) > 6) await rideTo(again.to, 0.45); else if (n) break; }
  }

  /* ---------- The end: which house fits you? ---------- */
  function finish() {
    trip += 1; box.dataset.mode = 'end'; open(false); at = stops.length; const been = [...new Set([...(memory().been ?? []), here])]; remember({ been }); card.style.transform = '';
    $('#guide-h').textContent = `That was ${name}.`; $('.guide__say').textContent = 'What brings you here? I will walk you to the right house.'; $('.guide__todo').textContent = ''; $('.guide__n').textContent = ''; card.classList.add('is-hello');
    $('.guide__where').innerHTML = NEEDS.filter(([id]) => id !== here).map(([id, need]) => { const p = PLACES.find((x) => x.id === id); return `<a href="${p ? linkTo(id) : DOOR}" data-to="${id}">${p ? p.icon : DOOR_ICON}<span><b>${need}</b>${p ? p.name : 'My door'}${been.includes(id) ? ', seen' : ''}</span></a>`; }).join('');
    $('[data-g-next]').textContent = 'I am fine, thanks'; $('[data-g-back]').disabled = false; $('.guide__bar').style.setProperty('--n', 1); if (voice) speak(`That was ${name}. What brings you here?`); $('.guide__where a').focus({ preventScroll: true });
  }
  function open(yes) {
    const end = box.dataset.mode === 'end'; list.hidden = !yes; $('.guide__words').hidden = yes; $('.guide__where').hidden = yes || !end; $('[data-g-list]').setAttribute('aria-expanded', String(yes)); card.classList.toggle('is-list', yes); if (yes) (list.querySelector('[aria-current]') ?? list.querySelector('button')).focus({ preventScroll: true });
  }
  function close() {
    if (gone) return; gone = true; speak(''); root.classList.remove('has-guide'); removeEventListener('keydown', keys); removeEventListener('resize', again); removeEventListener('pagehide', close);
    box.classList.add('is-gone'); box.inert = true; setTimeout(() => box.remove(), 420); onClose(); hint(); if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
  }
  const step = (by) => { const to = at + by; if (to >= stops.length) finish(); else if (to >= 0) show(to); };
  function keys(event) {
    if (document.querySelector('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') { event.preventDefault(); if (list.hidden) close(); else open(false); } else if (card.contains(document.activeElement) && list.hidden && box.dataset.mode === 'walk') { if (event.key === 'ArrowRight') step(1); if (event.key === 'ArrowLeft') step(-1); }
  }
  let wait = 0; const again = () => { clearTimeout(wait); wait = setTimeout(() => { if (box.dataset.mode === 'walk') show(at, false); }, 200); };
  card.addEventListener('click', (event) => {
    const b = event.target.closest('button, a'); if (!b) return;
    if (b.dataset.to) { comeAlong(b.dataset.to); return; } // the link itself flies there
    if ('gStop' in b.dataset) close(); else if ('gList' in b.dataset) open(list.hidden); else if (b.dataset.gGo) show(Number(b.dataset.gGo));
    else if ('gVoice' in b.dataset) { voice = !voice; b.setAttribute('aria-pressed', String(voice)); remember({ voice }); speak(voice ? `${$('#guide-h').textContent}. ${$('.guide__say').textContent}` : ''); }
    else if ('gNext' in b.dataset) { if (box.dataset.mode === 'end') close(); else step(1); } else if ('gBack' in b.dataset) { if (list.hidden) step(-1); else open(false); }
  });
  $('[data-g-voice]')?.setAttribute('aria-pressed', String(voice)); addEventListener('keydown', keys); addEventListener('resize', again); addEventListener('pagehide', close);
  // Called in the middle of a page he begins with what is on the screen.
  const near = () => { if (scrollY < innerHeight * 0.35) return 0; const mid = innerHeight / 2; const far = stops.map((s) => { if (s.fixed) return Infinity; const b = boxFor(s); return b[1] <= mid && b[3] >= mid ? 0 : Math.min(Math.abs(b[1] - mid), Math.abs(b[3] - mid)); }); return far.indexOf(Math.min(...far)); };
  show(from ?? near()); requestAnimationFrame(draw);
}
