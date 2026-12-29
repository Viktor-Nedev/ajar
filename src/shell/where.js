// "Weather for Sofia": the city of the page, and a way to change it.
import { isFahrenheit, setFahrenheit } from '../data/units.js';
import { seg } from './tools.js';
import { keptAt, pastDate, SAVED_DAYS, searchPlaces, showPlace, showSaved, state, subscribe } from '../store.js';

export function initWhere(box) {
  box.innerHTML = `<button type="button" class="where__now" aria-expanded="false" aria-controls="where-box"><span><b data-place>…</b><span class="where__when"></span></span></button>
    <div class="where__box" id="where-box" hidden><label class="sr" for="where-in">Your city</label><input id="where-in" type="search" placeholder="Your city, like Toronto" autocomplete="off" /><p role="status">Or a real day from the archive:</p><ul></ul>${seg('unit', 'Temperatures', [['c', '°C'], ['f', '°F']], isFahrenheit() ? 'f' : 'c')}</div>`;
  const button = box.querySelector('.where__now'); const panel = box.querySelector('.where__box');
  const input = box.querySelector('input'); const list = box.querySelector('ul'); const note = box.querySelector('p');
  let timer = 0; let abort = null;
  const toggle = (open) => { panel.hidden = !open; button.setAttribute('aria-expanded', String(open)); if (open) { archive(); input.value = ''; input.focus(); } };
  const show = (items) => list.replaceChildren(...items.map((item) => {
    const li = document.createElement('li'); const b = Object.assign(document.createElement('button'), { type: 'button' });
    b.append(Object.assign(document.createElement('b'), { textContent: item.name }), item.region);
    b.addEventListener('click', async () => {
      toggle(false); button.focus();
      try { await (item.saved ? showSaved(item.saved) : showPlace(item)); } catch { toggle(true); note.textContent = 'No answer from the weather service. These days work without it:'; }
    });
    li.append(b); return li;
  }));
  const archive = () => { note.textContent = 'Or a real day from the archive:'; show(SAVED_DAYS.map((d) => ({ name: d.name, region: `${d.title}, ${d.date}`, saved: d.id }))); };
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const text = input.value.trim();
      if (text.length < 2) { archive(); return; }
      abort?.abort(); abort = new AbortController();
      try {
        const places = await searchPlaces(text, { signal: abort.signal });
        note.textContent = places.length ? 'Pick your place:' : 'Nothing under that name. Try the nearest bigger town.'; show(places);
      } catch (error) { if (error.name !== 'AbortError') { archive(); note.textContent = 'The city search does not answer. These days work without it:'; } }
    }, 260);
  });
  box.addEventListener('change', (event) => { if (event.target.name === 'unit') { setFahrenheit(event.target.value === 'f'); location.reload(); } });
  button.addEventListener('click', () => toggle(panel.hidden));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !panel.hidden) { toggle(false); button.focus(); } });
  document.addEventListener('pointerdown', (event) => { if (!box.contains(event.target)) toggle(false); });
  const say = () => {
    if (!state.place) return;
    document.querySelectorAll('[data-place]').forEach((el) => { el.textContent = state.place.name; });
    box.querySelector('.where__when').textContent = state.kept ? `from now, forecast from ${keptAt()}` : state.live ? 'from now, live forecast' : `${pastDate()}, from the archive`;
  };
  subscribe((_, change) => { if (change === 'day') say(); if (change === 'loading') box.querySelector('.where__when').textContent = 'looking outside…'; if (change === 'ready') say(); });
  say();
}
