// The live town: the people who are out in the street right now. Everybody may look. To be seen somebody has to step out,
// and can go back in at any time. On the map at the end of a page they are faces, on the big map they walk (see shell/stroll.js).
import '../styles/street.css';
import { drawFace } from '../avatar/draw.js';
import { DOOR, here } from './mine.js';
import { base } from './cloud.js';
import { cleanCrowd, hears, HELLOS, HOUSES, strides } from './crowd.js';
import { isOut } from './out.js';
import { me, onMe } from './me.js';
import { nickName } from './nick.js';

const place = HOUSES.includes(here) ? here : 'home'; const heard = hears(); const strode = strides();
/** A number of its own for the street, the same in every tab, so that nobody learns the number of the account. */
function spot() { try { const old = localStorage.getItem('ajar:spot:v1'); if (old) return old; const fresh = crypto.randomUUID(); localStorage.setItem('ajar:spot:v1', fresh); return fresh; } catch { return crypto.randomUUID(); } }
const all = (s) => document.querySelectorAll(s); let line = null; let key = ''; let people = []; let state = 'off'; let last = 0; let shown = false; let walkers = null; let at = null; let kept = 0;

function join() {
  if (line || state === 'joining') return; state = 'joining';
  base().then((db) => {
    key = spot(); line = db.channel('town', { config: { presence: { key }, broadcast: { self: false } } });
    line.on('presence', { event: 'sync' }, () => { people = cleanCrowd(line.presenceState(), key); draw(); walkers?.all(people); })
      .on('broadcast', { event: 'hello' }, ({ payload }) => { const x = heard(payload); if (x) speak(x.key, x.text); })
      .on('broadcast', { event: 'walk' }, ({ payload }) => { const x = strode(payload); if (x) walkers?.goes(x.key, x.at); })
      .subscribe((status) => { if (status === 'SUBSCRIBED') { state = 'on'; step(); } else if (status !== 'CLOSED') state = 'off'; draw(); });
  }).catch(() => { state = 'off'; draw(); });
}
const out = () => Boolean(me.user && me.face && isOut());
function step() { if (!line || state !== 'on') return; if (out()) { line.track({ nick: me.nick, face: me.face, place, ...(at ? { at } : {}) }); shown = true; } else if (shown) { line.untrack(); shown = false; } }

/** The big map listens to who is there, where they go and what they say. */
export function watchCrowd(fns) { walkers = fns; fns.all(people); }
/** The visitor walks to a spot of the map. The others hear it at once, and whoever comes later finds them there. */
export function walkTo(to) { if (!to || String(to) === String(at)) return; at = to; if (!out() || state !== 'on') return; line.send({ type: 'broadcast', event: 'walk', payload: { key, at } }); clearTimeout(kept); kept = setTimeout(step, 1500); }

function speak(who, text) {
  walkers?.says(who, text);
  for (const x of all(who === 'me' ? '.stop5__cat' : `.crowd9 [data-key="${CSS.escape(who)}"]`)) { x.querySelector('q')?.remove(); const q = document.createElement('q'); q.textContent = text; x.append(q); setTimeout(() => q.remove(), 4200); }
}
function draw() {
  for (const box of all('.crowd9')) {
    const list = people.filter((p) => p.place === box.dataset.house); const names = list.map((p) => p.key + p.nick + p.face).join(); if (box.dataset.names === names) continue; box.dataset.names = names;
    box.replaceChildren(...list.slice(0, 5).map((p) => { const i = document.createElement('i'); i.dataset.key = p.key; i.innerHTML = `<span class="mini">${drawFace(p.face)}</span>`; i.title = nickName(p.nick); return i; }));
    if (list.length > 5) { const more = document.createElement('i'); more.className = 'crowd9__more'; more.textContent = `+${list.length - 5}`; box.append(more); }
  }
  const n = people.length; const seen = out(); const gone = isOut();
  for (const box of all('.street9')) {
    const big = Boolean(box.closest('.town')); const look = [state, n, seen, gone, me.user, Boolean(me.face)].join(); if (box.dataset.look === look) continue; box.dataset.look = look;
    const says = state === 'on' ? (n ? `${n} ${seen ? 'other ' : ''}${n === 1 ? 'person is' : 'people are'} out in the town right now.` : seen ? 'You are the only one out right now. Whoever opens the map can see you.' : 'Nobody else is out in the street right now.') : state === 'joining' ? 'Looking out of the window…' : 'The other people cannot be reached at the moment. You can still take a walk.';
    const note = me.user && me.face ? 'Others then see your face, your nickname and where you walk.' : `Only you see this walk. With <a href="${DOOR}">a face of your own</a> the others can meet you.`;
    const hello = seen && n ? `<div class="street9__hello" role="group" aria-label="Say something">${HELLOS.map((t, i) => `<button type="button" class="chip" data-hello="${i}">${t}</button>`).join('')}</div>` : '';
    box.innerHTML = `<p role="status"></p>${hello}${gone ? `${big ? '' : '<button type="button" class="btn" data-street="out">Walk on</button>'}<button type="button" class="street9__in" data-street="in">Go back inside</button>${seen ? '' : `<small>${note}</small>`}` : `<button type="button" class="btn" data-street="out">Step out into the street</button><small>${note}</small>`}`;
    box.querySelector('p').textContent = says;
  }
}
document.addEventListener('click', (event) => {
  const b = event.target.closest('[data-hello]'); if (!b || Date.now() - last < 3000 || !line) return;
  last = Date.now(); const n = Number(b.dataset.hello); line.send({ type: 'broadcast', event: 'hello', payload: { key, n } }); speak('me', HELLOS[n]);
});

let watched = false;
/** Called when a map comes onto the screen. People who stepped out are seen from every page. */
export function openStreet() { draw(); join(); if (watched) return; watched = true; onMe(() => { step(); draw(); }); addEventListener('ajar-out', () => { step(); draw(); }); }
