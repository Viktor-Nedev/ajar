// The bell behind the door: on and off, between which hours, and what it is going to say next.
import '../styles/bell.css';
import { pic } from '../ui/art.js';
import { bell, bellCan, ringPlan, saveBell, switchOff, switchOn, told, tryBell } from './bell.js';
import { inWords } from './cloud.js';
import { ROOM_NAMES } from './log.js';
import { onMe } from './me.js';
import { state, subscribe } from '../store.js';

const DO = { burst: 'air for ten minutes', ajar: 'leave it ajar', open: 'open it wide', shut: 'shut it', last: 'time to open Ajar again' };
const hours = (from, to, chosen) => Array.from({ length: to - from + 1 }, (_, i) => from + i).map((h) => `<option value="${h}"${h === chosen ? ' selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('');
export const BELL = (slab) => `<section class="floor bell9" id="bell">${slab('stone')}<div class="wrap bell9__grid">
  <div class="bell9__left"><button type="button" class="bell9__big" aria-label="Ring the bell on this page">${pic('ha-bell')}</button><div><h2>The bell</h2><p>It rings when a window is due, even with Ajar closed. Your browser works out the next four days. The database only learns the hour and the room, never why.</p><div class="bell9__do"></div><p class="bell9__says" role="status"></p></div></div>
  <div class="bell9__phone" aria-hidden="true">${pic('ha-phone')}<div class="bell9__screen"><b class="bell9__clock"></b><p class="bell9__note"><small>Ajar, now</small><b>Air the bedroom now</b>Window wide open for ten minutes, then shut it again.</p></div></div>
  <div class="bell9__right"></div></div></section>`;

export function bellBox(root) {
  const act = root.querySelector('.bell9__do'); const right = root.querySelector('.bell9__right'); const says = root.querySelector('.bell9__says'); const big = root.querySelector('.bell9__big');
  const phone = root.querySelector('.bell9__phone'); const swing = () => { [big, phone].forEach((x) => x.classList.remove('is-ringing')); void big.offsetWidth; [big, phone].forEach((x) => x.classList.add('is-ringing')); };
  big.addEventListener('click', swing);
  const STEPS = '<h3>On an iPhone</h3><p>Apple only lets a page ring from the home screen. It takes a minute.</p><ol class="bell9__steps"><li>Tap <b>Share</b> in Safari, the square with the arrow.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Open Ajar from there, come back to this door and switch the bell on.</li></ol>';
  const NO = { no: '<h3>Not in this browser</h3><p>This browser cannot be rung. The calendar on the square does the same job: it adds every window to the calendar of your phone.</p><a class="btn" href="../square/">To the square</a>', shut: '<h3>The browser says no</h3><p>Notifications from Ajar are switched off in this browser. Open the settings beside the address, allow them, and load the page again.</p>', home: STEPS };
  let plan = '';
  function draw() {
    const can = bellCan(); const list = (told()?.bells ?? []).filter((b) => b.t > Date.now() / 1000); const on = bell.on && can === 'yes'; root.classList.toggle('is-on', on);
    const look = JSON.stringify([can, bell, list, state.live]); if (look === plan) return; plan = look; act.replaceChildren(); right.replaceChildren();
    root.querySelector('.bell9__clock').textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: state.zone }).format(on && list[0] ? list[0].t * 1000 : Date.now());
    if (can !== 'yes') { right.innerHTML = `<div class="bell9__card">${NO[can]}</div>`; return; }
    act.innerHTML = on ? '<button type="button" class="btn btn--lamp" data-bell="try">Let me hear it</button><button type="button" class="btn btn--line" data-bell="off">Switch it off</button>' : '<button type="button" class="btn btn--lamp" data-bell="on">Ring on this device</button>';
    right.innerHTML = `<div class="bell9__card"><h3>${on ? 'The next rings' : 'When may it ring?'}</h3>${on ? '<ol class="bell9__list"></ol>' : ''}<form class="bell9__form"><label class="field"><span>Not before</span><select name="from">${hours(4, 12, bell.from)}</select></label><label class="field"><span>Not after</span><select name="to">${hours(13, 24, bell.to)}</select></label><label class="field"><span>On one day</span><select name="most">${[[2, 'twice at most'], [4, 'four times at most'], [8, 'every window']].map(([v, t]) => `<option value="${v}"${v === bell.most ? ' selected' : ''}>${t}</option>`).join('')}</select></label></form></div>`;
    if (!on) return; const zone = { timeZone: state.zone }; const day = (t) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', ...zone }).format(t * 1000); const time = (t) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', ...zone }).format(t * 1000);
    const box = right.querySelector('.bell9__list'); let last = '';
    box.innerHTML = list.length ? '' : `<li>${state.live ? 'Nothing for the next days. It rings again when the weather asks for it.' : 'Choose your city at the top of the page, and the bell knows when.'}</li>`;
    for (const b of list.slice(0, 6)) { const li = document.createElement('li'); const d = day(b.t); li.innerHTML = '<span></span><b></b><i></i>'; li.children[0].textContent = d === last ? '' : d; last = d; li.children[1].textContent = time(b.t); li.children[2].textContent = b.what === 'last' ? DO.last : `${ROOM_NAMES[b.room]}: ${DO[b.what]}`; box.append(li); }
  }
  root.addEventListener('change', (event) => { const { name, value } = event.target; if (!['from', 'to', 'most'].includes(name)) return; saveBell({ [name]: Number(value) }); ringPlan(true).then(draw, (error) => { says.textContent = inWords(error); }); });
  act.addEventListener('click', async (event) => {
    const b = event.target.closest('[data-bell]'); if (!b) return; b.disabled = true; says.textContent = '';
    try {
      if (b.dataset.bell === 'on') { says.textContent = 'One moment…'; const slow = setTimeout(() => { says.textContent = 'The browser is asking its push service for a line. The first time this can take a minute.'; }, 6000); const yes = await switchOn().finally(() => clearTimeout(slow)); says.textContent = yes ? 'It rings on this device from now on.' : 'Without a yes in the browser nothing can ring.'; if (yes) swing(); }
      if (b.dataset.bell === 'off') { await switchOff(); says.textContent = 'Quiet. Nothing rings any more.'; }
      if (b.dataset.bell === 'try') { swing(); says.textContent = await tryBell() ? 'On its way. It can take a minute.' : 'You have heard it three times. Give it ten minutes.'; }
    } catch (error) { console.warn('The bell:', error); says.textContent = error?.name === 'AbortError' ? 'The browser could not reach its push service. Try again later.' : inWords(error); }
    if (b.isConnected) b.disabled = false; draw();
  });
  addEventListener('ajar-bell', draw); onMe(draw); subscribe((_, change) => { if (change === 'day') draw(); }); draw();
}
