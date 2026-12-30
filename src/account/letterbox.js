// The letterbox: start a family or a class, or come in with a code. Then: everybody's door, and who aired what.
import '../styles/letter.css';
import { art } from '../ui/art.js';
import { drawFace } from '../avatar/draw.js';
import { DOORS, cleanFace } from '../avatar/face.js';
import { inWords, moveIn } from './cloud.js';
import { connected, PUSH_KEY } from './config.js';
import { airingsOf, cleanCode, codeOf, groupOf, joinGroup, leaveGroup, listen, loadGroups, newCode, peopleOf, ring, sayCode, startGroup } from './family.js';
import { ROOM_NAMES } from './log.js';
import { me, onMe, saveMe } from './me.js';
import { DOOR } from './mine.js';
import { nickName } from './nick.js';

const el = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };
const WORDS = {
  home: { a: 'family', start: 'Start a family', why: 'You get a code. Whoever types it in shares your door.', name: 'What is it called?', hint: 'The Millers', leave: 'Leave this family', close: 'Close this family' },
  class: { a: 'class', start: 'Start a class', why: 'You get a code for the board. Pupils are only ever a nickname, also for you.', name: 'Which class?', hint: '5B', leave: 'Leave this class', close: 'Close this class' },
};
const when = (t) => { const day = 864e5; const d = new Date(t); const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(d); const ago = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / day); return ago === 0 ? `today ${time}` : ago === 1 ? `yesterday ${time}` : `${new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(d)}, ${time}`; };
const nameOf = (p) => (p.id === me.user ? 'You' : p.name || nickName(p.nick));

/** `kind` is home or class. `onNews` gets the airings of the group whenever there are new ones. */
export function letterbox(box, { kind, onNews = () => {} }) {
  if (!connected) { box.hidden = true; return; }
  const w = WORDS[kind]; let stop = null; let shown = ''; let people = [];
  const say = (text) => { const p = box.querySelector('.post9__says'); if (p) p.textContent = text; };
  const busy = async (button, job) => { button.disabled = true; say(''); try { await job(); } catch (error) { say(inWords(error)); } if (button.isConnected) button.disabled = false; };

  function outside() {
    const code = cleanCode(new URLSearchParams(location.hash.slice(1)).get('join')); const ask = me.name || kind === 'class' ? '' : '<label class="field"><span>Your name, for the family</span><input name="who" maxlength="24" required autocomplete="off" /></label>';
    box.innerHTML = `<div class="post9__two"><form class="slip9" data-do="start"><h3>${w.start}</h3><p>${w.why}</p>${ask}<label class="field"><span>${w.name}</span><input name="name" maxlength="30" required placeholder="${w.hint}" autocomplete="off" /></label><button class="btn" type="submit">${w.start}</button></form>
      <form class="slip9" data-do="join"><h3>I have a code</h3><p>Eight letters and numbers, from somebody of your ${w.a}.</p>${ask}<label class="field"><span>The code</span><input class="slip9__code" name="code" maxlength="12" required placeholder="ABCD EFGH" autocapitalize="characters" autocomplete="off" spellcheck="false" /></label><button class="btn" type="submit">Come in</button></form></div><p class="post9__says" role="status"></p>`;
    if (code) { box.querySelector('[name=code]').value = sayCode(code); say('You have an invitation. Press "Come in".'); setTimeout(() => box.scrollIntoView({ block: 'center' }), 900); }
  }

  function inside(g) {
    const boss = g.owner === me.user;
    box.innerHTML = `<div class="in9"><div class="in9__who"><header class="post9__head"><h3></h3><p class="post9__count"></p></header><ul class="row9 row9--${kind}"></ul></div><div class="in9__side"><div class="slip9"><h4>Lately</h4><ul class="feed9"><li>Looking…</li></ul></div>
      <div class="slip9 slip9--code">${boss ? `<h4>${kind === 'home' ? 'Let somebody in' : 'The code for the board'}</h4><p class="slip9__big">…</p><p class="slip9__till"></p><div class="slip9__do"><button type="button" class="btn" data-do="copy">Copy the invitation</button><button type="button" class="btn btn--line" data-do="new">New code</button></div>` : `<h4>In and out</h4><p>${kind === 'home' ? 'Only the owner of the family can let somebody in.' : 'Your teacher sees your nickname, your face and when you aired. Nothing else.'}</p>`}<button type="button" class="slip9__leave" data-do="leave">${boss ? w.close : w.leave}</button></div></div></div><p class="post9__says" role="status"></p>`;
    box.querySelector('h3').textContent = g.name; if (boss) code(g).catch((error) => say(inWords(error)));
  }
  async function code(g, fresh = false) {
    const got = (fresh ? await newCode(g.id) : await codeOf(g.id)) ?? (await newCode(g.id)); const big = box.querySelector('.slip9__big'); if (!big || !got?.code) return;
    big.textContent = sayCode(got.code); box.querySelector('.slip9__till').textContent = `Good until ${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(got.code_until))}.`;
  }

  async function news(g) {
    const [who, list] = await Promise.all([peopleOf(g.id), airingsOf(g.id)]); if (groupOf(kind)?.id !== g.id || !box.querySelector('.row9')) return; people = who.map((p) => ({ ...p, face: cleanFace(p.avatar) }));
    const last = new Map(); list.forEach((x) => { if (!last.has(x.user_id)) last.set(x.user_id, x); });
    box.querySelector('.post9__count').textContent = `${people.length} ${people.length === 1 ? (kind === 'home' ? 'door' : 'person') : kind === 'home' ? 'doors' : 'people'}`;
    box.querySelector('.row9').replaceChildren(...people.map((p) => {
      const li = el('li', 'door9'); li.dataset.who = p.id; const x = last.get(p.id); const fresh = x && Date.now() - x.at < 36e5;
      li.innerHTML = `<span class="door9__leaf${fresh ? ' is-fresh' : ''}"${kind === 'home' ? ` style="background-image:url(${art(`hall-${DOORS[p.face[11]][0]}`)})"` : ''}><i class="mini">${p.avatar.length ? drawFace(p.face) : ''}</i></span>`;
      li.append(el('b', '', nameOf(p)), el('small', '', x ? `${kind === 'home' ? `${ROOM_NAMES[x.room]}, ` : ''}${when(x.at)}` : 'no window yet'));
      if (PUSH_KEY && p.id !== me.user && kind === 'home') { const b = el('button', 'door9__ring', 'Ring'); b.type = 'button'; b.dataset.do = 'ring'; b.setAttribute('aria-label', `Ring at ${nameOf(p)}`); li.append(b); }
      if (p.id !== me.user && g.owner === me.user) { const b = el('button', 'door9__out', 'Send away'); b.type = 'button'; b.dataset.do = 'out'; b.setAttribute('aria-label', `Send ${nameOf(p)} away`); li.append(b); }
      return li;
    }));
    const named = new Map(people.map((p) => [p.id, nameOf(p)]));
    box.querySelector('.feed9').replaceChildren(...(list.length ? list.slice(0, 6).map((x) => { const li = el('li'); li.append(el('b', '', named.get(x.user_id) ?? 'Somebody'), ` aired the ${ROOM_NAMES[x.room].toLowerCase()}${x.co2 ? ` at ${new Intl.NumberFormat('en-GB').format(x.co2)} ppm` : ''}`, el('small', '', when(x.at))); return li; }) : [el('li', '', 'Nobody has opened a window yet. Be the first.')]));
    onNews(list, named); if (kind === 'home' && people.length > 1) dispatchEvent(new CustomEvent('ajar-pins', { detail: { family: true } }));
  }

  async function draw(force = false) {
    const g = groupOf(kind); const key = `${g?.id ?? 'none'}${me.user}${me.name}`; if (key === shown && !force) return; shown = key;
    stop?.(); stop = null;
    if (!g) { outside(); onNews(null); return; }
    inside(g); const again = () => news(g).catch((error) => say(inWords(error))); again(); const end = await listen(g.id, again).catch(() => () => {}); if (shown === key) stop = end; else end();
  }

  box.addEventListener('submit', (event) => {
    event.preventDefault(); const f = event.target; const button = f.querySelector('button'); const { who, name, code: typed } = Object.fromEntries(new FormData(f));
    busy(button, async () => {
      if (who) saveMe({ name: who }); if (!me.user) await moveIn();
      if (f.dataset.do === 'start') await startGroup(kind, name.trim());
      else { const got = await joinGroup(typed); if (!got) { say('This code opens nothing. Codes are good for seven days, so ask for a new one.'); return; } if (location.hash.includes('join=')) history.replaceState(null, '', location.pathname); if (got.kind !== kind) { say(got.kind === 'class' ? `You are in the class ${got.name}. You find it at the school.` : `You are in the family ${got.name}. You find it behind your door.`); return; } }
      await draw();
    });
  });
  box.addEventListener('click', (event) => {
    const b = event.target.closest('button[data-do]'); const g = groupOf(kind); if (!b || !g) return; const who = b.closest('.door9')?.dataset.who; const p = people.find((x) => x.id === who);
    const sure = (text) => { if (b.dataset.sure) return true; b.dataset.sure = '1'; const was = b.textContent; b.textContent = text; setTimeout(() => { delete b.dataset.sure; if (b.isConnected) b.textContent = was; }, 4000); return false; };
    if (b.dataset.do === 'copy') busy(b, async () => { const got = await codeOf(g.id); const text = `${kind === 'home' ? `Come and share our door on Ajar. We see who opened a window, and can ring each other.` : `Our class ${g.name} on Ajar.`} ${new URL(DOOR, location.href).href}#join=${got.code}`; try { await navigator.clipboard.writeText(text); say('Copied. Paste it into a message.'); } catch { say(text); } });
    if (b.dataset.do === 'new') busy(b, async () => { await code(g, true); say('The old code opens nothing any more.'); });
    if (b.dataset.do === 'ring') busy(b, async () => { say(await ring(who, g.id) ? `The bell rang at ${nameOf(p)}. The phone shows it if the bell is switched on there.` : `You rang at ${nameOf(p)} a moment ago. Give it ten minutes.`); });
    if (b.dataset.do === 'out' && sure('Sure?')) busy(b, async () => { await leaveGroup(g.id, who); await news(g); });
    if (b.dataset.do === 'leave' && sure(g.owner === me.user ? 'Close it for everybody?' : 'Sure?')) busy(b, async () => { await leaveGroup(g.id); await draw(true); });
  });
  onMe(() => draw()); addEventListener('ajar-groups', () => draw()); draw();
  if (me.user) loadGroups().then(() => draw(), () => { /* offline */ });
}
