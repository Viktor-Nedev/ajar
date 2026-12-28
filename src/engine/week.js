// Several days in a row. Each day starts from the air, the walls and the window that the day before left behind.
import { makePlan, PLAN_HOURS } from './planner.js';

export function planDays(series, start, room, household, days = 4) {
  const plans = [];
  let from = null;
  for (let d = 0; d < days && series.length - (start + d * PLAN_HOURS) >= PLAN_HOURS; d++) {
    const plan = makePlan(series, start + d * PLAN_HOURS, room, household, from);
    const last = plan.run.hours[PLAN_HOURS - 1];
    from = { state: last.end, position: last.position === 'burst' ? 'closed' : last.position, before: plan.day.who[PLAN_HOURS - 1] };
    plans.push(plan);
  }
  return plans;
}

/** The next thing to do with the window, over any number of rooms: [{ room, plans }]. */
export function nextMoves(rooms, now) {
  const moves = [];
  for (const { room, plans } of rooms) {
    for (const plan of plans) {
      let before = plan.day.position;
      plan.positions.forEach((position, i) => {
        const settled = before === 'burst' ? 'closed' : before;
        if (position === 'burst' || position !== settled) {
          const t = plan.day.hours[i].t;
          if (t + 3600 > now) moves.push({ room, position, t, clock: plan.day.hours[i].clock, first: position !== 'burst' ? null : 10 });
        }
        before = position;
      });
    }
  }
  return moves.sort((a, b) => a.t - b.t);
}
