// Where to scroll and where to put the card, so that it covers as little as possible of what it talks about.
// Boxes are [left, top, right, bottom] in pixels of the window. Nothing in here knows about the page.
export const lap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const around = (b, by) => [b[0] - by, b[1] - by, b[2] + by, b[3] + by];
/** One box around all of them. */
export const hull = (boxes) => boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);

const STEP = 20; // how far a card would rather move than cover one row of pixels
/** The best place for a card of `size` inside `room`: near its home at the bottom left, away from everything in `keep`. `shy` makes it go further for that. */
export function place(size, room, keep, home = [room[0], room[3] - size[1]], shy = 1) {
  const [w, h] = size; let best = null;
  const [endX, endY] = [Math.max(room[0], room[2] - w), Math.max(room[1], room[3] - h)];
  const steps = (from, to) => Array.from({ length: Math.ceil((to - from) / STEP) + 1 }, (_, i) => Math.max(from, to - i * STEP));
  for (const y of steps(room[1], endY)) for (const x of steps(room[0], endX)) {
    const over = keep.reduce((sum, k) => sum + lap([x, y, x + w, y + h], around(k, 12)), 0);
    const cost = over * shy + STEP * Math.hypot(x - home[0], y - home[1]); if (!best || cost < best.cost - 0.01) best = { x, y, cost, over };
  }
  return best;
}

const HEAD = 58; // room for the pigeon above the frame
const HAT = 36; // and for the cap above the card
/** How far to scroll for a target, given where it is now, and where the card goes then. `view` is the free part of the window. */
export function settle({ box, size, view, up = Infinity, down = Infinity, keep = [], right = false }) {
  const tall = box[3] - box[1]; const free = view[3] - view[1];
  const middle = Math.max(HEAD, (free + HEAD - tall) / 2); const lines = tall + HEAD + 16 > free ? [HEAD] : [middle, HEAD, free - tall - 16];
  let best = null; const home = [right ? view[2] - size[0] : view[0], view[3] - size[1]];
  for (const line of lines) {
    const by = Math.max(-up, Math.min(down, box[1] - view[1] - line)); // what the page really allows
    const there = [box[0], Math.max(view[1], box[1] - by), box[2], Math.min(view[3], box[3] - by)];
    const card = place(size, [view[0], view[1] + HAT, view[2], view[3]], [there, ...keep.map((k) => [k[0], k[1] - by, k[2], k[3] - by])], home); const cost = card.cost + Math.abs(there[1] - view[1] - middle) * 2;
    if (!best || cost < best.cost) best = { by, there, x: card.x, y: card.y, over: card.over, cost };
  }
  return best;
}
