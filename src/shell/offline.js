// Keeps the pages somebody has opened, and the last forecast, for a day without a connection. See public/sw.js.
import { linkTo } from './places.js';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => setTimeout(async () => {
    try {
      const first = !navigator.serviceWorker.controller;
      await navigator.serviceWorker.register(`${linkTo('building')}sw.js`);
      if (!first) return;
      const { active } = await navigator.serviceWorker.ready;
      active.postMessage([location.href.split('#')[0], ...performance.getEntriesByType('resource').map((r) => r.name)]);
    } catch { /* the site works without it */ }
  }, 3000)); // after the shutters have opened
}
