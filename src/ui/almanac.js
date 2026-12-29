// The calendar in the hall: every replayed day is a square, and every square can be played again in the building.
import { deg } from '../data/units.js';
import { because, CLASSES, classOf, isoDay, placeOf, readDay, savedBy, WAYS } from '../data/almanac.js';
import { forgetLink, showPast } from '../store.js';
import { goTo, reduced } from './motion.js';

const SEASONS = { december: 'December to February', june: 'June to August' };
const AGAINST = { ajar: 'a window left ajar', routine: 'airing morning and evening', closed: 'a window kept shut' };
const say = (t, options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(t * 1000);


export async function initAlmanac() {
  const root = document.querySelector('.alma'); const days = (await import('../data/days.json')).default;
  const cities = Object.keys(days).sort((a, b) => a.localeCompare(b));
  const pick = { city: 'Kraków', season: 'december', habit: 'ajar' }; let list = []; let chosen = 0;
  const radio = (name, options) => `<div class="seg">${options.map(([id, text]) => `<label><input type="radio" name="alma-${name}" value="${id}"${pick[name] === id ? ' checked' : ''} /><span>${text}</span></label>`).join('')}</div>`;
  root.innerHTML = `<div class="alma__left">
      <h3>One square, one real day</h3>
      <div class="alma__form"><div class="field"><label for="alma-city">City</label><select id="alma-city">${cities.map((c) => `<option${c === pick.city ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
        <fieldset class="field"><legend>Season</legend>${radio('season', Object.entries(SEASONS))}</fieldset>
        <fieldset class="field alma__wide"><legend>Compare the plan with</legend>${radio('habit', WAYS.slice(1))}</fieldset></div>
      <div class="alma__months" role="group" aria-label="Days"></div>
      <ul class="alma__key" aria-hidden="true">${CLASSES.map(([, text], i) => `<li><i data-c="${i}"></i>${text}</li>`).join('')}</ul>
      <p class="alma__sum" role="status"></p>
    </div>
    <article class="alma__day"><h3></h3><p class="alma__big"></p><p class="alma__why"></p>
      <table><thead><tr><td></td><th scope="col">Load</th><th scope="col">Dust, µg/m³</th><th scope="col">Hottest at night</th></tr></thead><tbody></tbody></table>
      <button type="button" class="btn btn--lamp">Replay this day in the building</button><p class="alma__note" role="status"></p></article>
    <p class="alma__foot">Every third day of the season, for a child with asthma in an ordinary room. Load adds up dust, fumes, heat, cold, damp and stale air by how much each one matters to that child. Here the plan knew the weather of the day. A real forecast is sometimes wrong, and the board below says how often that spoils it.</p>`;
  const months = root.querySelector('.alma__months'); const card = root.querySelector('.alma__day'); const note = root.querySelector('.alma__note'); const button = card.querySelector('button');

  const showDay = (focus = false) => {
    const day = list[chosen]; const saved = savedBy(day, pick.habit);
    months.querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', String(i === chosen)); b.tabIndex = i === chosen ? 0 : -1; if (focus && i === chosen) b.focus({ preventScroll: true }); });
    card.querySelector('h3').textContent = `${pick.city}, ${say(day.t, { day: 'numeric', month: 'long', year: 'numeric' })}`;
    card.querySelector('.alma__big').innerHTML = Math.abs(saved) < 5 ? `<b>Even</b> with ${AGAINST[pick.habit]}` : `<b>${Math.abs(saved)}% ${saved > 0 ? 'less' : 'more'}</b> load than ${AGAINST[pick.habit]}`;
    card.querySelector('.alma__why').textContent = because(day, pick.habit);
    const most = Math.max(...WAYS.map(([id]) => day[id].load), 1);
    card.querySelector('tbody').innerHTML = WAYS.map(([id, name]) => `<tr class="${id === 'plan' ? 'is-main' : ''}${id === pick.habit ? ' is-other' : ''}"><th scope="row">${name}</th><td><i style="--w:${(day[id].load / most) * 100}%"></i>${day[id].load}</td><td>${day[id].dust}</td><td>${deg(day[id].night, 1)}</td></tr>`).join('');
    note.textContent = '';
  };
  const draw = () => {
    list = days[pick.city][pick.season].map(readDay); chosen = list.reduce((best, d, i) => (savedBy(d, pick.habit) > savedBy(list[best], pick.habit) ? i : best), 0);
    const byMonth = Map.groupBy ? Map.groupBy(list, (d) => isoDay(d.t).slice(0, 7)) : list.reduce((m, d) => m.set(isoDay(d.t).slice(0, 7), [...(m.get(isoDay(d.t).slice(0, 7)) ?? []), d]), new Map());
    let n = 0;
    months.replaceChildren(...[...byMonth.values()].map((some) => {
      const row = Object.assign(document.createElement('div'), { className: 'alma__month', innerHTML: `<b>${say(some[0].t, { month: 'short' })}</b>` });
      const box = document.createElement('div'); row.append(box);
      box.append(...some.map((d) => {
        const saved = savedBy(d, pick.habit); const at = n++;
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: say(d.t, { day: 'numeric' }) });
        b.dataset.c = classOf(saved); b.style.setProperty('--i', at); b.setAttribute('aria-label', `${say(d.t, { day: 'numeric', month: 'long' })}, ${CLASSES[classOf(saved)][1].toLowerCase()}`);
        b.addEventListener('click', () => { chosen = at; showDay(); });
        return b;
      }));
      return row;
    }));
    const better = list.filter((d) => savedBy(d, pick.habit) >= 5).length; const worse = list.filter((d) => savedBy(d, pick.habit) < -5).length;
    root.querySelector('.alma__sum').textContent = `The plan was clearly easier on the child on ${better} of ${list.length} days${worse ? `, and the habit on ${worse}` : ''}. On the rest it made little difference.`;
    showDay();
  };
  months.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowDown: 10, ArrowLeft: -1, ArrowUp: -10, Home: -list.length, End: list.length }[event.key]; if (!move) return;
    event.preventDefault(); chosen = Math.min(list.length - 1, Math.max(0, chosen + move)); showDay(true);
  });
  root.addEventListener('change', ({ target }) => {
    if (target.id === 'alma-city') pick.city = target.value; else pick[target.name.slice(5)] = target.value;
    draw(); if (!reduced) { months.classList.remove('is-new'); void months.offsetWidth; months.classList.add('is-new'); }
  });
  button.addEventListener('click', async () => {
    const { lat, lon, name } = placeOf(pick.city); forgetLink(); button.disabled = true; note.textContent = 'Looking up the weather of that day.';
    try {
      if (await showPast({ name, region: '', lat, lon }, isoDay(list[chosen].t))) { note.textContent = 'The whole building now shows that day, for the room you described on the second floor.'; goTo(document.querySelector('#roof')); }
    } catch { note.textContent = 'The archive did not answer. Check your connection and try again.'; }
    button.disabled = false;
  });
  draw();
}
