// Finding a way through the streets of the painted map. Only numbers here, no page, so that it can be tested.
import { STREETS } from './streets.js';

export const CELL = 12.5; const COLS = 160; const ROWS = 90; const TALL = 1.5; // the map looks down at an angle: a step up the picture is a longer way than a step along it
const grid = STREETS.trim().split('\n').map((row) => [...row].flatMap((c) => [8, 4, 2, 1].map((bit) => Boolean(parseInt(c, 16) & bit))));
const open = (cx, cy) => cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS && grid[cy][cx];
const cell = (v) => Math.floor(v / CELL); const mid = (c) => (c + 0.5) * CELL;
export const canStand = (x, y) => open(cell(x), cell(y));
export const farOf = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, (by - ay) * TALL);

/** The nearest spot of a street, however far away the finger was. */
export function nearest([x, y]) {
  if (canStand(x, y)) return [x, y];
  let best = null; let least = Infinity;
  for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) if (grid[cy][cx]) { const d = farOf([x, y], [mid(cx), mid(cy)]); if (d < least) { least = d; best = [mid(cx), mid(cy)]; } }
  return best;
}
/** Can somebody walk straight from one spot to another? */
export function straight([ax, ay], [bx, by]) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
  for (let i = 0; i <= n; i++) if (!canStand(ax + ((bx - ax) * i) / (n || 1), ay + ((by - ay) * i) / (n || 1))) return false;
  return true;
}
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => [x, y, Math.hypot(x, y * TALL)]);

/** The corners of the shortest way, without the start. Empty when somebody is there already. */
export function route(from, to) {
  const a = nearest(from); const b = nearest(to); if (farOf(a, b) < 1) return [];
  if (straight(a, b)) return [b];
  const at = (cx, cy) => cy * COLS + cx; const [sx, sy, ex, ey] = [cell(a[0]), cell(a[1]), cell(b[0]), cell(b[1])]; const end = at(ex, ey);
  const cost = new Float64Array(COLS * ROWS).fill(Infinity); const came = new Int32Array(COLS * ROWS).fill(-1); const heap = [];
  const push = (n, f) => { let i = heap.push([f, n]) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
  const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1; if (l >= heap.length) break; const k = l + 1 < heap.length && heap[l + 1][0] < heap[l][0] ? l + 1 : l; if (heap[i][0] <= heap[k][0]) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k; } } return top[1]; };
  const left = (cx, cy) => Math.hypot(ex - cx, (ey - cy) * TALL);
  cost[at(sx, sy)] = 0; push(at(sx, sy), left(sx, sy)); const done = new Uint8Array(COLS * ROWS);
  while (heap.length) {
    const n = pop(); if (n === end) break; if (done[n]) continue; done[n] = 1; const cx = n % COLS; const cy = (n - cx) / COLS;
    for (const [dx, dy, d] of AROUND) {
      if (!open(cx + dx, cy + dy) || (dx && dy && !(open(cx + dx, cy) && open(cx, cy + dy)))) continue;
      const to2 = at(cx + dx, cy + dy); const c = cost[n] + d; if (c < cost[to2]) { cost[to2] = c; came[to2] = n; push(to2, c + left(cx + dx, cy + dy)); }
    }
  }
  if (came[end] < 0) return [];
  const all = [b]; for (let n = came[end]; n >= 0 && n !== at(sx, sy); n = came[n]) all.push([mid(n % COLS), mid(Math.floor(n / COLS))]); all.push(a); all.reverse();
  const way = []; let i = 0; while (i < all.length - 1) { let k = all.length - 1; while (k > i + 1 && !straight(all[i], all[k])) k--; way.push(all[k]); i = k; } // corners that are not needed go
  return way;
}
/** One step with the arrow keys. Along a wall people slide instead of standing still. */
export function step([x, y], [dx, dy], length) {
  const size = Math.hypot(dx, dy); if (!size) return [x, y]; const [mx, my] = [(dx / size) * length, ((dy / size) * length) / TALL];
  return [[x + mx, y + my], [x + mx, y], [x, y + my]].find(([a, b]) => canStand(a, b)) ?? [x, y];
}
/** A place somebody else says they are at, or nothing. */
export const cleanSpot = (at) => (Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && canStand(at[0], at[1]) ? [Math.round(at[0]), Math.round(at[1])] : null);
