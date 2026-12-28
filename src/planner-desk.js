// Hands rooms to the worker and gives plans back one by one. A newer question makes the older one worthless.
let worker = null;
let run = 0;
const waiting = new Map();

function open() {
  worker = new Worker(new URL('./engine/worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    const job = waiting.get(data.run);
    if (!job) return;
    if (data.done) { waiting.delete(data.run); job.resolve(true); } else if (data.plans) job.onPlan(data.key, data.plans);
  };
}

/** jobs: [{ key, room, household, days }]. `channel` keeps independent questions apart. Resolves to false when overtaken. */
const latest = {};
export function planRooms(channel, { series, start }, jobs, onPlan) {
  if (!worker) open();
  const mine = ++run;
  waiting.get(latest[channel])?.resolve(false);
  waiting.delete(latest[channel]);
  latest[channel] = mine;
  return new Promise((resolve) => {
    waiting.set(mine, { resolve, onPlan });
    worker.postMessage({ run: mine, series, start, jobs });
  });
}
