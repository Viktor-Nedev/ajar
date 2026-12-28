// Several rooms for several days take a second or two, so they are worked out next to the page, not in it.
import { planDays } from './week.js';

self.onmessage = ({ data: { id, series, start, room, household, days } }) => {
  try { self.postMessage({ id, plans: planDays(series, start, room, household, days) }); } catch (error) { self.postMessage({ id, error: error.message }); }
};
