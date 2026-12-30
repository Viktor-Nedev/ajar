// The live town: the faces of the people who are out in the street right now, standing in front of the house they are in.
// Everybody may look. To be seen somebody has to step out, and can go back in at any time.
import '../styles/street.css';
import { drawFace } from '../avatar/draw.js';
import { DOOR, here } from './mine.js';
import { base } from './cloud.js';
import { cleanCrowd, hears, HELLOS, HOUSES } from './crowd.js';
import { me, onMe } from './me.js';
import { nickName } from './nick.js';

const KEY = 'ajar:street:v1'; const wants = () => { try { return localStorage.getItem(KEY) === 'out'; } catch { return false; } };
const place = HOUSES.includes(here) ? here : 'home'; const heard = hears();
/** A number of its own for the street, the same in every tab, so that nobody learns the number of the account. */
function spot() { try { const old = localStorage.getItem('ajar:spot:v1'); if (old) return old; const fresh = crypto.randomUUID(); localStorage.setItem('ajar:spot:v1', fresh); return fresh; } catch { return crypto.randomUUID(); } }
const all = (s) => document.querySelectorAll(s); let line = null; let key = ''; let people = []; let state = 'off'; let last = 0; let shown = false;

function join() {
  if (line || state === 'joining') return; state = 'joining';
  base().then((db) => {
    key = spot(); line = db.channel('town', { config: { presence: { key }, broadcast: { self: false } } });
    line.on('presence', { event: 'sync' }, () => { people = cleanCrowd(line.presenceState(), key); draw(); })
      .on('broadcast', { event: 'hello' }, ({ payload }) => { const x = heard(payload); if (x) speak(x.key, x.text); })
      .subscribe((status) => { if (status === 'SUBSCRIBED') { state = 'on'; step(); } else if (status !== 'CLOSED') state = 'off'; draw(); });
  }).catch(() => { state = 'off'; draw(); });
}
const out = () => Boolean(me.user && me.face && wants());
function step() { if (!line || state !== 'on') return; if (out()) { line.track({ nick: me.nick, face: me.face, place }); shown = true; } else if (shown) { line.untrack(); shown = false; } }
const go = (yes) => { try { localStorage.setItem(KEY, yes ? 'out' : 'in'); } catch { /* private mode */ } step(); draw(); };

function speak(who, text) {
  for (const x of all(who === 'me' ? '.stop5__cat' : `.crowd9 [data-key="${CSS.escape(who)}"]`)) { x.querySelector('q')?.remove(); const q = document.createElement('q'); q.textContent = text; x.append(q); setTimeout(() => q.remove(), 4200); }
}
function draw() {
  for (const box of all('.crowd9')) {
    const list = people.filter((p) => p.place === box.dataset.house); const names = list.map((p) => p.key + p.nick + p.face).join(); if (box.dataset.names === names) continue; box.dataset.names = names;
    box.replaceChildren(...list.slice(0, 5).map((p) => { const i = document.createElement('i'); i.dataset.key = p.key; i.innerHTML = `<span class="mini">${drawFace(p.face)}</span>`; i.title = nickName(p.nick); return i; }));
    if (list.length > 5) { const more = document.createElement('i'); more.className = 'crowd9__more'; more.textContent = `+${list.length - 5}`; box.append(more); }
  }
  const n = people.length; const seen = out();
  for (const box of all('.street9')) {
    const look = [state, n, seen, me.user, Boolean(me.face)].join(); if (box.dataset.look === look) continue; box.dataset.look = look;
    const says = state === 'on' ? (n ? `${n} ${seen ? 'other ' : ''}${n === 1 ? 'person is' : 'people are'} out in the town right now.` : seen ? 'You are the only one out right now. Whoever opens the map can see you.' : 'Nobody is out in the street right now.') : state === 'joining' ? 'Looking out of the window…' : 'The street cannot be reached at the moment.';
    box.innerHTML = `<p role="status"></p>${state !== 'on' ? '' : !me.user ? `<a class="btn" href="${DOOR}">Get a face and go out</a>` : seen ? `${n ? `<div class="street9__hello" role="group" aria-label="Say something">${HELLOS.map((t, i) => `<button type="button" class="chip" data-hello="${i}">${t}</button>`).join('')}</div>` : ''}<button type="button" class="street9__in" data-street="in">Go back inside</button>` : '<button type="button" class="btn" data-street="out">Step out into the street</button><small>Others then see your face, your nickname and the house you are in.</small>'}`;
    box.querySelector('p').textContent = says;
  }
}
document.addEventListener('click', (event) => {
  const b = event.target.closest('[data-street], [data-hello]'); if (!b) return;
  if (b.dataset.street) { go(b.dataset.street === 'out'); return; }
  if (Date.now() - last < 3000 || !line) return; last = Date.now(); const n = Number(b.dataset.hello); line.send({ type: 'broadcast', event: 'hello', payload: { key, n } }); speak('me', HELLOS[n]);
});

let watched = false;
/** Called when a map comes onto the screen. People who stepped out are seen from every page. */
export function openStreet() { draw(); join(); if (watched) return; watched = true; onMe(() => { step(); draw(); }); }
export const isOut = wants;
