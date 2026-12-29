// When the phone should ring, worked out here so that the database only ever learns the hour and the room.
export const CLEAN = { on: false, from: 7, to: 22, most: 4 };
const hour = (x, spare) => (Number.isInteger(x) && x >= 0 && x <= 24 ? x : spare);
export const cleanBell = (raw) => { const from = hour(raw?.from, 7); const to = hour(raw?.to, 22); return { on: raw?.on === true, ...(from < to ? { from, to } : { from: 7, to: 22 }), most: [2, 4, 8].includes(raw?.most) ? raw.most : 4 }; };

const WEIGHT = { burst: 3, shut: 2, open: 2, ajar: 1 };
/** `moves` come from nextMoves(): one bell for each hour, never at night, not more than `most` on one day, and a last one before the plan runs out. */
export function bellsFrom(moves, { from, to, most }, now = Date.now() / 1000) {
  const hours = new Map();
  for (const m of moves) {
    const what = m.position === 'closed' ? 'shut' : m.position; if (m.t < now + 60 || m.clock < from || m.clock >= to) continue;
    const bell = { t: m.t, clock: m.clock, room: m.room, what }; const old = hours.get(m.t); if (!old || WEIGHT[what] > WEIGHT[old.what]) hours.set(m.t, bell);
  }
  const days = new Map(); let day = 0; let before = null;
  for (const b of [...hours.values()].sort((a, c) => a.t - c.t)) { if (before && (b.clock < before.clock || b.t - before.t >= 86400)) day += 1; before = b; days.set(day, [...(days.get(day) ?? []), b]); }
  const out = [...days.values()].flatMap((list) => (list.length <= most ? list : list.map((b, i) => [b, i]).sort(([a, i], [b, j]) => WEIGHT[b.what] - WEIGHT[a.what] || i - j).slice(0, most).map(([b]) => b))).sort((a, b) => a.t - b.t);
  const end = Math.max(0, ...moves.map((m) => m.t)); if (out.length && end - now > 2 * 86400) out.push({ t: end + 3600 > now + 5.8 * 86400 ? Math.floor(now + 5.8 * 86400) : end + 3600, room: out.at(-1).room, what: 'last' });
  return out.slice(0, 80);
}
export const forBase = (bells) => bells.map((b) => ({ at: new Date(b.t * 1000).toISOString(), room: b.room, what: b.what }));
