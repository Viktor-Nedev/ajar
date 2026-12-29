// Families and classes: people who share a door. A code lets them in, and they see who aired which room.
import { ask, base } from './cloud.js';
import { gone, log, setGone, setLog } from './log.js';
import { me, onMe } from './me.js';

const KEY = 'ajar:groups:v1';
const clean = (raw) => (Array.isArray(raw) ? raw : []).filter((g) => g && typeof g.id === 'string' && ['home', 'class'].includes(g.kind)).map(({ id, kind, name, owner }) => ({ id, kind, name: String(name ?? '').slice(0, 30), owner }));
let groups = []; try { groups = clean(JSON.parse(localStorage.getItem(KEY))); } catch { /* nothing yet */ }
onMe(() => { if (!me.user) groups = []; });
export const groupOf = (kind) => (me.user ? groups.find((g) => g.kind === kind) ?? null : null);
const rpc = async (name, args) => ask((await base()).rpc(name, args));

export async function loadGroups() {
  groups = clean(await ask((await base()).from('groups').select('id, kind, name, owner, created_at').order('created_at')));
  try { localStorage.setItem(KEY, JSON.stringify(groups)); } catch { /* private mode */ }
  return groups;
}
/** `ABCD EFGH`, or whatever somebody typed from a piece of paper. */
export const cleanCode = (text) => String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const sayCode = (code) => `${code.slice(0, 4)} ${code.slice(4)}`;

export async function startGroup(kind, name) { await rpc('make_group', { kind, name }); await loadGroups(); }
/** False for a code that does not fit any more. */
export async function joinGroup(code) { const got = await rpc('join_group', { code: cleanCode(code) }); await loadGroups(); return got?.[0] ?? null; }
export async function leaveGroup(id, who = me.user) { await rpc('leave_group', { g: id, who }); await loadGroups(); }
export const codeOf = async (id) => (await rpc('code_of', { g: id }))?.[0] ?? null;
export const newCode = (id) => rpc('new_code', { g: id });
export const peopleOf = (id) => rpc('people', { g: id });
export const ring = (who, id) => rpc('ring', { who, g: id });
export async function airingsOf(id, days = 14) {
  const rows = await ask((await base()).from('airings').select('user_id, room, what, co2, at').eq('group_id', id).gte('at', new Date(Date.now() - days * 864e5).toISOString()).order('at', { ascending: false }).limit(200));
  return rows.map((r) => ({ ...r, at: Date.parse(r.at) }));
}

/** Calls `fn` when somebody of the group opens a window or comes in. A slow look every minute covers for a lost line. */
export async function listen(id, fn) {
  const db = await base();
  const news = (table) => ({ event: 'INSERT', schema: 'public', table, filter: `group_id=eq.${id}` });
  const line = db.channel(`door-${id}`).on('postgres_changes', news('airings'), fn).on('postgres_changes', news('members'), fn).subscribe();
  const timer = setInterval(() => { if (!document.hidden) fn(); }, 60000);
  return () => { clearInterval(timer); db.removeChannel(line); };
}

let sending = null;
/** Sends what was noted without a connection, at most two days old. */
export function sendLog() {
  sending ??= (async () => {
    const db = await base(); const back = gone();
    if (back.length) { for (const x of back) await ask(db.from('airings').delete().eq('user_id', me.user).eq('room', x.room).eq('at', new Date(x.at).toISOString())); setGone([]); }
    const fresh = log.filter((x) => !x.sent && x.at > Date.now() - 1.9 * 864e5).slice(-40); if (!fresh.length) return;
    const to = (room) => groupOf(room === 'class' ? 'class' : 'home')?.id ?? null;
    await ask(db.from('airings').upsert(fresh.map((x) => ({ user_id: me.user, room: x.room, what: x.what, co2: x.co2, at: new Date(x.at).toISOString(), group_id: to(x.room) })), { onConflict: 'user_id,at,room', ignoreDuplicates: true }));
    setLog(log.map((x) => (fresh.some((y) => y.at === x.at && y.room === x.room) ? { ...x, sent: true } : x)));
  })().finally(() => { sending = null; });
  return sending;
}
