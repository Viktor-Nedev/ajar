// Hands rooms to the worker one at a time and gives plans back as they come. A newer question for the same room
// replaces the older one, and whatever is still waiting stays in the queue.
let worker = null;
let id = 0;
let busy = null;
const queue = [];

function next() {
  if (busy || !queue.length) return;
  busy = queue.shift(); busy.id = ++id;
  const { series, start, room, household, days } = busy;
  worker.postMessage({ id, series, start, room, household, days });
}

function open() {
  worker = new Worker(new URL('./engine/worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (busy?.id !== data.id) return;
    const job = busy; busy = null;
    if (!job.stale && data.plans) job.onPlan(job.key, data.plans);
    job.done(!job.stale);
    next();
  };
}

/** jobs: [{ key, room, household, days }]. Resolves when all of them are done or replaced by newer ones. */
export function planRooms(channel, { series, start }, jobs, onPlan) {
  if (!worker) open();
  const all = jobs.map((job) => new Promise((done) => {
    const name = `${channel}/${job.key}`;
    if (busy?.name === name) busy.stale = true;
    const old = queue.findIndex((q) => q.name === name);
    if (old >= 0) queue.splice(old, 1)[0].done(false);
    queue.push({ ...job, name, series, start, onPlan, done });
  }));
  next();
  return Promise.all(all).then((list) => list.every(Boolean));
}

export const isBusy = () => Boolean(busy || queue.length);
