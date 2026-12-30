// My door: the hall behind it. The mirror is the avatar, the plate the name, the keys the way in from another device,
// and the doormat the way out, with everything or without a trace.
import '../styles/door.css';
import { openPlace } from '../shell/place.js';
import { $, el } from '../shell/tools.js';
import { art, pic } from '../ui/art.js';
import { slab } from '../ui/seams.js';
import { LEAVES, PANES } from '../ui/facade.js';
import { drawFace } from '../avatar/draw.js';
import { DOORS, GROUNDS } from '../avatar/face.js';
import { anybody, openStudio } from '../avatar/studio.js';
import { connected, PUSH_KEY } from '../account/config.js';
import { allKept, forgetAll, me, onMe, saveMe, today } from '../account/me.js';
import { doneButton } from '../account/done.js';
import { bellCan, switchOff } from '../account/bell.js';
import { BELL, bellBox } from '../account/bellbox.js';
import { letterbox } from '../account/letterbox.js';
import { byDay, calendar, log, longest, onLog, ROOM_NAMES, streak } from '../account/log.js';
import { canBeEarned } from '../account/mine.js';
import { freshNick, nickName } from '../account/nick.js';
import { allStored, comeIn, deleteMe, inWords, makeKey, moveIn, session, setCarry, signOut } from '../account/cloud.js';

const guest = anybody(); // somebody has to stand in front of the mirror before you
const now = () => me.face ?? guest;

/* The hall is one painting. What changes hangs over it, in parts of the painting, so that it stays in its place on every screen. */
const SCENE = `<div class="hall7" aria-hidden="true"><div class="hall7__all">${pic('bg-hall', 'hall7__wall', { eager: true })}${pic('bg-hall', 'hall7__wall hall7__wall--on', { eager: true })}
    <i class="hall7__leaf"></i><p class="hall7__plate"><span></span></p>${pic('ha-mat', 'hall7__mat', { eager: true })}<b class="hall7__come">COME IN</b>
    ${pic('ha-boxes', 'hall7__boxes', { eager: true })}<span class="hall7__home">${pic('ha-coats', 'hall7__coats')}${pic('ha-table', 'hall7__table')}<i class="hall7__glow"></i></span></div>${pic('pendant', 'hall7__lamp', { eager: true })}</div>
  <a class="ring7" href="#bell" aria-label="To the bell">${pic('ha-bell', '', { eager: true })}</a>
  <div class="in7">
    <div class="mirror7"><div class="mirror7__glass"><div class="mirror7__face"></div>${pic('ha-mirror', 'mirror7__frame', { eager: true })}</div>
      <form class="plate7" autocomplete="off"><label for="name7">Your name on the door</label><div><input id="name7" name="name" maxlength="24" placeholder="Maya" autocomplete="off" /><button class="btn btn--lamp" type="submit">Move in</button></div><p class="plate7__nick"></p><p class="plate7__says" role="status"></p></form></div>
    <div class="right7"><div class="ward7"><div class="ward7__top"><h2>Who is in the mirror?</h2><button type="button" class="ward7__any" data-any>${pic('ha-robe', '', { eager: true })}<span class="chip">Surprise me</span></button></div><div class="ward7__box"></div></div></div>
  </div>`;

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CALENDAR = `<section class="floor cal8" id="windows">${slab('beams')}<div class="wrap cal8__grid">
  <div class="cal8__house"><i class="cal8__cornice" aria-hidden="true"></i><ol class="cal8__week" aria-hidden="true">${WEEK.map((d) => `<li>${d}</li>`).join('')}</ol><ol class="cal8__days"></ol></div>
  <div class="cal8__side"><h2>Your windows</h2><p class="cal8__lead"></p>
    <div class="cal8__now"><p class="cal8__count">${pic('ha-pages')}<b></b><span></span></p><div><label class="field"><span>Which room did you air?</span><select name="room8">${Object.entries(ROOM_NAMES).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select></label><div class="cal8__done"></div></div></div>
    <h3>Pins</h3><ul class="cal8__pins"></ul></div></div></section>`;

/** Four weeks as the front of a house: a window with light in it is a day on which somebody aired. */
function drawCalendar() {
  const long = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); const day = today(); const [row, best] = [streak(log), longest(log)];
  $('.cal8__days').innerHTML = calendar(log).map(({ day: d, list, future }, i) => `<li class="${d === day ? 'is-today' : future ? 'is-future' : ''}"><span class="win" data-state="${list.length ? 'open' : 'closed'}" data-light="${list.length ? 'lamp' : 'dark'}" style="--i:${i % 7}" aria-hidden="true"><span class="win__hole">${PANES}</span>${LEAVES}<span class="win__plate">${Number(d.slice(8))}</span></span><span class="sr">${long.format(new Date(`${d}T12:00:00`))}: ${future ? 'still to come' : list.length ? `aired ${list.length} ${list.length === 1 ? 'time' : 'times'}` : 'no window opened'}</span></li>`).join('');
  $('.cal8__count b').textContent = row; $('.cal8__count span').textContent = row === 1 ? 'day in a row' : 'days in a row';
  const days = byDay(log).size; const asked = log.filter((x) => x.on).length;
  $('.cal8__lead').textContent = log.length ? `${log.length} ${log.length === 1 ? 'airing' : 'airings'} on ${days} ${days === 1 ? 'day' : 'days'}${asked ? `, ${asked} of them in the very hour of the plan` : ''}. ${best > row ? `Your longest row was ${best} days.` : row > 1 ? 'This is your longest row so far.' : ''}` : 'Say "I did it" after you have opened one, here or on any other page. Every day with fresh air lights a window in this house.';
  $('.cal8__pins').replaceChildren(...canBeEarned().map((p) => { const li = el('li', me.pins.includes(p.id) ? 'is-mine' : ''); li.innerHTML = pic(`pin-${p.id}`, 'pin8'); const text = el('span'); text.append(el('b', '', p.name), me.pins.includes(p.id) ? 'Yours.' : p.how); li.append(text); return li; }));
}
const FAMILY = `<section class="floor kin9" id="family">${slab('pipes')}<div class="wrap"><header class="head9 head9--post"><div><h2>The people behind your door</h2><p>One family, one landing. Everybody sees who opened a window and when${PUSH_KEY ? ', and can ring at each other: "Granny, it is time."' : '.'}</p></div>${pic('ha-post')}</header><div class="post9"></div></div></section>`;
const PAGE = `<section class="floor keys7" id="keys">${slab('beams')}<div class="wrap keys7__grid">
  <article class="hooks7" hidden><header class="wall7"><h2>Your key</h2><span class="board7" aria-hidden="true">${pic('ha-hooks')}${pic('ha-key', 'board7__key')}</span></header><div class="hooks7__in"></div></article>
  <article class="mat7"><header class="wall7"><h2>On the way out</h2>${pic('ha-coats', 'wall7__coats')}</header><p>What Ajar knows about you is yours. Take it along, or leave without a trace.</p>
    <div class="mat7__do"><button type="button" class="btn" data-out="take">Save my things as a file</button><button type="button" class="btn btn--line" data-out="leave">Clear this browser</button><button type="button" class="btn btn--line mat7__del" data-out="delete">Delete everything</button></div><p class="mat7__says" role="status"></p>
    <dl class="knows7"></dl></article></div></section>
  <dialog class="sure7" aria-labelledby="sure7-h"><h2 id="sure7-h"></h2><p></p><form method="dialog"><button class="btn btn--line" value="no">Go back</button><button class="btn" value="yes"></button></form></dialog>`;

const KEY_FORM = (what, title, text, button) => `<form class="key7" data-key="${what}"><h3>${title}</h3><p>${text}</p>${what === 'come' ? pic('ha-key', 'key7__pic') : ''}<label class="field"><span>Email</span><input name="email" type="email" required maxlength="120" autocomplete="${what === 'make' ? 'email' : 'username'}" /></label><label class="field"><span>Password</span><input name="password" type="password" required minlength="${what === 'make' ? 10 : 1}" maxlength="72" autocomplete="${what === 'make' ? 'new-password' : 'current-password'}" /></label><button class="btn" type="submit">${button}</button><p class="key7__says" role="status"></p></form>`;

/** A question with one way back. */
function sure(title, text, yes) {
  const box = $('.sure7'); $('h2', box).textContent = title; $('p', box).textContent = text; $('[value=yes]', box).textContent = yes; box.returnValue = '';
  return new Promise((done) => { box.addEventListener('close', () => done(box.returnValue === 'yes'), { once: true }); box.showModal(); });
}

function build() {
  const title = $('.scene h1'); $('.scene').insertAdjacentHTML('beforeend', SCENE); $('.right7').prepend(title); $('#main').insertAdjacentHTML('beforeend', CALENDAR + (bellCan() === 'none' ? '' : BELL(slab)) + (connected ? FAMILY : '') + PAGE);
  const draw = openStudio($('.ward7__box'), { get: now, set: (face) => saveMe({ face }) });
  $('[data-any]').addEventListener('click', () => { saveMe({ face: anybody() }); const f = $('.mirror7'); f.classList.remove('is-new'); void f.offsetWidth; f.classList.add('is-new'); });

  /* The plate */
  const form = $('.plate7'); const input = form.elements.name; const says = $('.plate7__says'); input.value = me.name;
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); const was = Boolean(me.since); const button = $('button', form); button.disabled = true; says.textContent = '';
    saveMe({ name: input.value, face: now(), since: me.since ?? today() }); input.value = me.name;
    try { if (connected) { says.textContent = 'Cutting the plate…'; await moveIn(); } says.textContent = was ? 'The plate is changed.' : connected ? 'Welcome. This is your door now.' : 'Welcome. This door is kept in this browser.'; } catch (error) { says.textContent = inWords(error); }
    button.disabled = false; paint();
  });
  form.addEventListener('click', (event) => { if (event.target.closest('[data-nick]')) saveMe({ nick: freshNick() }); });

  /* The calendar */
  const room = $('[name=room8]'); const again = doneButton($('.cal8__done'), () => ({ room: room.value })); room.addEventListener('change', again); onLog(drawCalendar); onMe(drawCalendar); drawCalendar();

  if ($('.bell9')) bellBox($('.bell9'));
  if (connected) letterbox($('.post9'), { kind: 'home' });

  /* The keys */
  const hooks = $('.hooks7__in'); $('.hooks7').hidden = !connected; let shown = '';
  const keys = () => {
    const kind = `${me.user ? (me.email ? 'key' : 'none') : 'guest'}${me.carry}`; if (!connected || kind === shown) return; shown = kind;
    const honest = 'There is no "forgotten password" here, because Ajar sends no mail. Write it down where you keep your real keys.';
    hooks.innerHTML = me.user && me.email ? `<p class="hooks7__has"></p><label class="check"><input type="checkbox" name="carry"${me.carry ? ' checked' : ''} /> <span>Carry my home to my other devices</span></label><p>Your rooms, answers and the diary are then kept in the database too, also what you told Ajar about your health. Only you can read them. Without the tick they never leave this browser.</p>${KEY_FORM('make', 'Change the lock', honest, 'Save the new key')}`
      : `${me.user ? KEY_FORM('make', 'Make me a key', `So far your door opens only in this browser. With an email and a password it opens everywhere. ${honest}`, 'Make the key') : ''}${KEY_FORM('come', 'I have a key', 'Did you move in on another device? Then come in with the same email and password.', 'Come in')}`;
    const has = $('.hooks7__has'); if (has) has.append('This door opens with ', el('b', '', me.email), '.');
    const mail = $('[data-key=make] [name=email]'); if (mail && me.email) mail.value = me.email;
  };
  hooks.addEventListener('submit', async (event) => {
    event.preventDefault(); const f = event.target; const note = $('.key7__says', f); const button = $('button', f); const email = f.elements.email.value.trim(); const { value } = f.elements.password;
    button.disabled = true; note.textContent = 'One moment…';
    try {
      if (f.dataset.key === 'make') { await makeKey(email, value); f.reset(); shown = ''; paint(); $('.key7__says').textContent = 'The key fits. Write the password down.'; } else { if (await comeIn(email, value)) { location.reload(); return; } input.value = me.name; paint(); }
    } catch (error) { note.textContent = inWords(error); }
    button.disabled = false;
  });
  hooks.addEventListener('change', async (event) => { if (event.target.name !== 'carry') return; const { checked } = event.target; event.target.disabled = true; try { await setCarry(checked); } catch (error) { event.target.checked = !checked; $('.key7__says').textContent = inWords(error); } if (event.target.isConnected) event.target.disabled = false; });

  /* The doormat */
  const out = $('.mat7__says');
  const save = async () => {
    let stored = null; try { stored = await allStored(); } catch (error) { out.textContent = `Only what is in this browser: ${inWords(error)}`; }
    const file = new Blob([JSON.stringify({ from: 'Ajar', saved: new Date().toISOString(), inThisBrowser: allKept(), ...(stored ? { inTheDatabase: stored } : {}) }, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: `ajar-${today()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('.mat7__do').addEventListener('click', async (event) => {
    const what = event.target.closest('[data-out]')?.dataset.out; if (!what) return; out.textContent = '';
    if (what === 'take') { await save(); return; }
    const alone = me.user && !me.email;
    const yes = what === 'leave' ? await sure('Clear this browser?', `Your face, your rooms and the diary are erased here. ${me.email ? 'Your door stays, and your key opens it again.' : alone ? 'Your door has no key yet, so nobody can open it again, not even you.' : 'They are kept nowhere else.'}`, 'Clear it')
      : await sure('Delete everything?', `${me.user ? 'Your door, your families, every window in your calendar and all points are deleted from the database, and' : 'Everything Ajar knows about you is'} erased from this browser. It cannot be undone.`, 'Delete everything');
    if (!yes) return;
    try { if (me.user) await switchOff().catch(() => { /* there was no bell */ }); await (what === 'leave' ? signOut() : deleteMe()); } catch (error) { out.textContent = `Nothing was deleted. ${inWords(error)}`; return; }
    forgetAll(); location.assign(what === 'leave' ? '../' : location.pathname);
  });

  function paint() {
    const face = now(); const [name] = DOORS[face[11] ?? 0];
    $('.mirror7__face').innerHTML = drawFace(face, { title: 'Your face in the mirror', ground: false }); $('.mirror7__face').style.backgroundColor = GROUNDS[face[10]];
    $('.hall7__leaf').style.backgroundImage = name === 'elena' ? 'none' : `url(${art(`hall-${name}`)})`; $('.hall7__plate span').textContent = me.name || (me.since ? nickName(me.nick) : 'Your name'); $('.hall7').classList.toggle('is-in', Boolean(me.since)); $('.board7').classList.toggle('has-key', Boolean(me.email));
    $('button', form).textContent = me.since ? 'Save' : 'Move in';
    const nick = $('.plate7__nick'); nick.replaceChildren(me.since ? 'Strangers only ever see ' : 'No email, no password. Only your family sees the name, strangers see ', el('b', '', nickName(me.nick)), '. '); nick.insertAdjacentHTML('beforeend', '<button type="button" data-nick>Another one</button>');
    const kept = Object.keys(allKept()); const has = (k) => kept.includes(k);
    const lines = [['In this browser', [me.face && 'your face', me.name && 'your name', has('ajar:v1') && 'your room and your city', has('ajar:home:v1') && 'your home and the diary', has('ajar:school:v1') && 'the classroom', has('ajar:nursery:v1') && 'the nursery', has('ajar:game:v1') && 'your best scores', has('ajar:log:v1') && 'your calendar'].filter(Boolean).join(', ') || 'nothing yet'],
      ['In the database', me.user ? `your face, your name${me.email ? ', your email' : ''}, your calendar${me.carry ? ', your home and the diary' : ''}` : 'nothing'], ['Sold, or shown to anybody', 'nothing, ever']];
    $('.knows7').replaceChildren(...lines.flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)]));
    keys(); draw();
  }
  onMe(paint); paint();
  if (connected && me.user) session().then(paint, () => { /* offline: what is here is enough */ });
}

openPlace(build);
