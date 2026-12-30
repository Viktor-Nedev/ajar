// The day runs by itself: the sun crosses the first screen, turns into the moon and comes back in the morning.
// Whoever picks an hour gets it at once, and the day waits for them before it goes on.
import { gsap } from 'gsap';
import { setHour, state } from '../store.js';
import { skyAt } from './sky.js';

const HOUR_MS = 2400; // one hour of the day on the screen
const LAST = 23;
let time = 0; let waits = 0; let on = false; let paused = false; let sleeping = true; let tell = () => {};

/** Somebody is looking at one hour: hold the day for a while. */
export function holdDay(ms = 12000) { waits = Math.max(waits, performance.now() + ms); }
export function releaseDay() { waits = 0; }
export const flowing = () => on && !paused && !sleeping && performance.now() > waits;
export const isPaused = () => paused;
export function pauseDay(value) { paused = value; if (!value) waits = 0; tell(); }
export function startDay() { on = true; time = state.hour; tell(); }

/** `move(t, shown)` puts the sun somewhere between 0 and 23, `paint(hour)` colours the sky with a mixed hour. */
export function initFlow(stage, { move, paint, changed }) {
  let at = 0; let since = 0; tell = changed;
  new IntersectionObserver(([e]) => { sleeping = e.intersectionRatio < 0.35; }, { threshold: [0, 0.2, 0.35, 0.5, 1] }).observe(stage);
  gsap.ticker.add((_, delta) => {
    if (sleeping || !state.plan) return;
    const dt = Math.min(delta, 200);
    if (flowing()) {
      if (Math.abs(time - state.hour) > 0.75 && time < LAST + 0.5) time = state.hour; // picked by hand in the meantime
      time += dt / HOUR_MS;
      if (time >= LAST + 1) { time -= LAST + 1; at = -0.02; }
      setHour(Math.min(LAST + 1, Math.round(time)) % (LAST + 1));
      since += dt;
      if (since > 110 && innerWidth >= 860) { since = 0; paint(skyAt(state.plan.day.hours, time)); }
      at += (time - at) * (1 - Math.exp(-dt / 160));
    } else {
      time = state.hour;
      if (Math.abs(at - time) < 0.002) { if (at !== time) { at = time; move(at, 1, false); } return; }
      at += (time - at) * (1 - Math.exp(-dt / 170));
    }
    // Behind the last hour the moon sinks away, and the sun of the next morning comes up on the left.
    move(Math.min(at, LAST + 0.6), at > LAST ? Math.max(0, 1 - (at - LAST) * 2.4) : Math.min(1, (at + 0.05) * 5 + (flowing() ? 0 : 1)), flowing());
  });
}
