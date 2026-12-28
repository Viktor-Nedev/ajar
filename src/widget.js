// The small window for other people's websites: one city, what to do now and what comes next.
import '@fontsource-variable/sofia-sans-condensed';
import '@fontsource-variable/sofia-sans-extra-condensed';
import './styles/widget.css';
import { CITIES } from './data/cities.js';
import { cityRows } from './data/board.js';
import { POSITION } from './data/feed.js';

const ACT = { closed: 'Keep the window shut', ajar: 'Leave it ajar', open: 'Open it wide', burst: 'Air for 10 minutes' };
const id = new URLSearchParams(location.hash.slice(1)).get('city');
const city = CITIES.find((c) => c.id === id) ?? CITIES[0];
const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');

async function draw() {
  try {
    const row = (await cityRows([city]))[0]; const now = Math.max(0, Math.floor((Date.now() / 1000 - row.t) / 3600));
    const plan = [...row.plan.slice(now, now + 24)].map((x) => POSITION[x]); const clock = (i) => `${pad((row.clock + now + i) % 24)}:00`;
    const next = plan.findIndex((p, i) => i > 0 && p !== plan[i - 1] && !(p === 'closed' && plan[i - 1] === 'burst'));
    $('.w5').dataset.state = plan[0]; $('.w5').href = `../#at=${city.lat},${city.lon}&name=${encodeURIComponent(city.name)}`;
    $('.w5__city').textContent = `${city.name}, ${clock(0)}`; $('.w5__now').textContent = ACT[plan[0]];
    $('.w5__next').textContent = next > 0 ? `From ${clock(next)}: ${ACT[plan[next]].toLowerCase()}` : 'The same for the next 24 hours';
    $('.w5__strip').replaceChildren(...plan.map((p) => { const i = document.createElement('i'); i.dataset.state = p; return i; }));
  } catch { $('.w5__now').textContent = 'No forecast right now'; $('.w5__next').textContent = 'Open Ajar to try again'; }
}
draw(); setInterval(draw, 15 * 60_000);
