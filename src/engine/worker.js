// Several rooms for several days take a second or two, so they are worked out next to the page, not in it.
import { planDays } from './week.js';

self.onmessage = ({ data: { run, series, start, jobs } }) => {
  for (const { key, room, household, days } of jobs) {
    try { self.postMessage({ run, key, plans: planDays(series, start, room, household, days) }); } catch (error) { self.postMessage({ run, key, error: error.message }); }
  }
  self.postMessage({ run, done: true });
};
