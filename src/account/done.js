// The button "I did it". The same everywhere: on the board at home, at the last stop, in the calendar behind your door.
import { addAiring, justNow, log, onLog, streak, takeBack } from './log.js';

const THE = { bedroom: 'the bedroom', child: "the child's room", kitchen: 'the kitchen', living: 'the living room', study: 'the attic room', class: 'the classroom' };
export const dayRow = (n) => (n > 1 ? `${n} days in a row.` : 'Day one of a new row.');

/** `get` says which room it is about, and whether the plan asks for it right now. Returns a function that draws it again. */
export function doneButton(box, get) {
  box.classList.add('done8'); box.setAttribute('aria-live', 'polite');
  const draw = () => {
    const { room = 'bedroom', on = false } = get(); const entry = justNow(room); box.replaceChildren();
    const b = Object.assign(document.createElement('button'), { type: 'button' });
    if (entry) {
      const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(entry.at); const p = document.createElement('p');
      p.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>'; p.append(`Noted at ${time}. ${dayRow(streak(log))}`);
      b.className = 'done8__undo'; b.textContent = 'Take it back'; b.addEventListener('click', () => { takeBack(entry); box.querySelector('button')?.focus(); }); box.append(p, b);
    } else {
      b.className = `btn done8__do${on ? ' btn--lamp' : ''}`; b.textContent = on ? 'I did it' : `I aired ${THE[room]}`;
      b.addEventListener('click', () => { const { what = 'burst', on: asked = false, co2 = null } = get(); addAiring({ room, what: what === 'closed' ? 'burst' : what, co2, on: asked }); box.querySelector('button')?.focus(); }); box.append(b);
    }
  };
  onLog(draw); draw(); setInterval(() => { if (!document.hidden && box.isConnected && !box.contains(document.activeElement)) draw(); }, 60000);
  return draw;
}
