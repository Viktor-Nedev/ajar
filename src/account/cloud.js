// The way to the database. The library is only fetched by people who moved in, or who are about to.
import { anybody } from '../avatar/face.js';
import { BASE, connected, PUBLIC_KEY } from './config.js';
import { log, setLog } from './log.js';
import { allKept, CARRY, me, saveMe, today } from './me.js';

export { connected };
let opening = null;
export function base() {
  if (!connected) return Promise.reject(new Error('No database here.'));
  opening ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(BASE, PUBLIC_KEY, { auth: { storageKey: 'ajar:key', detectSessionInUrl: false } }))
    .catch((error) => { opening = null; throw error; });
  return opening;
}

/** The answer, or an error that can be thrown. */
export async function ask(promise) { const { data, error } = await promise; if (error) throw error; return data; }

const SAY = [
  [/email_exists|user_already_exists|already (been )?registered/i, 'This email already has a key. Come in with it below.'],
  [/invalid_credentials|invalid login/i, 'The email and the password do not fit together.'],
  [/weak_password|at least \d+ char/i, 'The password is too short or too common. Ten letters or more are a good start.'],
  [/same_password/i, 'That is already your password.'], [/email_address_invalid|validate email|invalid format/i, 'This does not look like an email address.'],
  [/over_.*rate_limit|rate limit|429|too many/i, 'Too many tries at once. Wait a few minutes and try again.'],
  [/anonymous_provider_disabled|signup_disabled/i, 'Nobody can move in at the moment. Your door still works in this browser.'],
];
export function inWords(error) {
  const text = `${error?.code ?? ''} ${error?.status ?? ''} ${error?.message ?? ''}`;
  return SAY.find(([is]) => is.test(text))?.[1] ?? (navigator.onLine === false || /fetch|network/i.test(text) ? 'No connection. Your door still works in this browser, try again later.' : 'That did not work. Try again in a minute.');
}

const row = () => ({ id: me.user, name: me.name, nick: me.nick, avatar: me.face ?? [], pins: me.pins });
export async function sendProfile() { if (me.user) await ask((await base()).from('profiles').upsert(row())); }

let checked = null;
/** Who is signed in on this device. A door that was deleted elsewhere becomes a guest again, and keeps what is in the browser. */
export async function session() {
  const db = await base();
  // The key in this browser may belong to a door that is gone. Asked once on a page, and everybody waits for the answer.
  checked ??= (async () => {
    const { session: old } = await ask(db.auth.getSession()); if (!old) return;
    const { error } = await db.auth.getUser(); if (error && [401, 403].includes(error.status)) await db.auth.signOut({ scope: 'local' }).catch(() => {});
  })().catch((error) => { checked = null; throw error; });
  await checked; const { session: s } = await ask(db.auth.getSession());
  if (!s && me.user) saveMe({ user: null, email: '' });
  if (s && (s.user.id !== me.user || (s.user.email ?? '') !== me.email)) saveMe({ user: s.user.id, email: s.user.email ?? '' });
  return s;
}

/** One click: a door without an email or a password. */
export async function moveIn() {
  const db = await base();
  const s = (await session()) ?? (await ask(db.auth.signInAnonymously())).session;
  saveMe({ user: s.user.id, email: s.user.email ?? '', since: me.since ?? today(), face: me.face ?? anybody() }); // nobody stands in a door without a face
  await sendProfile();
}

/** An email and a password turn the same door into one that opens from every device. */
export async function makeKey(email, password) {
  const db = await base();
  await ask(db.auth.updateUser({ email })); await ask(db.auth.updateUser({ password })); await db.auth.refreshSession();
  saveMe({ email });
}

/** Coming in on another device. What the database knows wins over what this browser has. */
export async function comeIn(email, password) {
  const db = await base(); const { user } = await ask(db.auth.signInWithPassword({ email, password }));
  const p = await ask(db.from('profiles').select('name, nick, avatar, pins, created_at').eq('id', user.id).maybeSingle());
  saveMe({ user: user.id, email: user.email ?? email, since: p?.created_at?.slice(0, 10) ?? today(), ...(p ? { name: p.name, nick: p.nick, face: p.avatar.length ? p.avatar : me.face, pins: [...me.pins, ...p.pins] } : {}) });
  if (!p) await sendProfile();
  const home = await ask(db.from('homes').select('data').maybeSingle());
  const here = [...log];
  if (home) { unpackHome(home.data); saveMe({ carry: true }); setLog(joinLogs(home.data['ajar:log:v1'] ?? [], here)); }
  await fetchLog();
  return Boolean(home);
}

/* ---------- The home that travels, only if somebody asks for it ---------- */

export const packHome = (kept = allKept()) => Object.fromEntries(CARRY.filter((k) => k in kept).map((k) => [k, k === 'ajar:log:v1' ? kept[k].slice(-250) : kept[k]]));
export function unpackHome(data, store = localStorage) {
  for (const k of CARRY) if (data && k in data) store.setItem(k, typeof data[k] === 'string' ? data[k] : JSON.stringify(data[k]));
}

let sent = '';
export async function sendHome() {
  const data = packHome(); const text = JSON.stringify(data);
  if (!me.user || !me.carry || text === sent) return;
  await ask((await base()).from('homes').upsert({ user_id: me.user, data, updated_at: new Date().toISOString() })); sent = text;
}
export async function setCarry(on) {
  if (on) { saveMe({ carry: true }); sent = ''; await sendHome(); return; }
  await ask((await base()).from('homes').delete().eq('user_id', me.user)); saveMe({ carry: false });
}

/* ---------- The windows that were opened ---------- */

export const joinLogs = (...lists) => [...new Map(lists.flat().filter((x) => x && x.at).map((x) => [`${x.at} ${x.room}`, x])).values()];
/** What the database knows and this browser does not. */
export async function fetchLog() {
  const rows = await ask((await base()).from('airings').select('room, what, co2, at').eq('user_id', me.user).order('at', { ascending: false }).limit(400));
  const known = rows.map((r) => ({ at: Date.parse(r.at), room: r.room, what: r.what, co2: r.co2, on: false, sent: true }));
  if (known.some((x) => !log.some((y) => y.at === x.at && y.room === x.room))) setLog(joinLogs(known, log));
}

/* ---------- Leaving ---------- */

/** Everything the database knows about this person, for the file they can take along. */
export async function allStored() {
  if (!connected || !me.user) return null;
  const db = await base(); const out = {};
  for (const [name, from] of [['profile', 'profiles'], ['home', 'homes'], ['groups', 'groups'], ['airings', 'airings'], ['bells', 'bells'], ['scores', 'scores']]) {
    let query = db.from(from).select(from === 'groups' ? 'id, kind, name, owner, created_at' : '*'); if (from === 'airings') query = query.eq('user_id', me.user); out[name] = await ask(query);
  }
  return out;
}
export async function signOut() { if (connected && me.user) await (await base()).auth.signOut({ scope: 'local' }); }
export async function deleteMe() { if (!connected || !me.user) return; const db = await base(); await ask(db.rpc('delete_me')); await db.auth.signOut({ scope: 'local' }).catch(() => {}); }
