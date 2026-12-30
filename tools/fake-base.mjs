// A stand-in for the database, to try accounts, families and the live town on one computer, without the internet.
// It speaks just enough of what Supabase speaks, keeps everything in memory, and follows the rules of supabase/schema.sql
// by hand. So it proves that the pages work, but not that the SQL does.
//
// Usage: npm run try      builds the pages against the stand-in and leaves them open at http://localhost:54330
//        node tools/try-accounts.mjs      in a second terminal: two people, three browsers, everything once
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { push } from '../supabase/functions/bell/push.js';
import { messageFor } from '../supabase/functions/bell/words.js';

const PORT = Number(process.env.PORT ?? 54330); let SITE = process.argv[2];
let keys = null; // of the bell, new ones for every start
if (SITE === '--try') {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  keys = { publicKey: Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url'), privateKey: (await crypto.subtle.exportKey('jwk', pair.privateKey)).d, contact: 'https://example.com/' };
  SITE = '.cache/try'; Object.assign(process.env, { VITE_BASE_URL: `http://127.0.0.1:${PORT}`, VITE_BASE_KEY: 'test', VITE_PUSH_KEY: keys.publicKey }); // another origin than the pages, as in real life. Only for this build, nothing is written into the code
  await (await import('vite')).build({ build: { outDir: SITE, emptyOutDir: true }, logLevel: 'warn' });
}
const users = new Map(); const tokens = new Map(); const fresh = new Map(); let calls = 0;
const t = { profiles: [], homes: [], groups: [], members: [], airings: [], pushes: [], bells: [], scores: [], tries: [] };
const KEY = { profiles: ['id'], homes: ['user_id'], airings: ['user_id', 'at', 'room'], pushes: ['endpoint'], scores: ['day', 'user_id'] };
const HOUR = 36e5; const now = () => new Date().toISOString();
class No extends Error { constructor(status, code, message) { super(message); Object.assign(this, { status, code }); } }

/* ---------- Who is it ---------- */

const part = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
function letIn(user) {
  const until = Math.floor(Date.now() / 1000) + 3600; const token = `${part({ alg: 'none', typ: 'JWT' })}.${part({ sub: user.id, exp: until, role: 'authenticated', n: calls += 1 })}.x`; const refresh = randomUUID();
  tokens.set(token, user.id); fresh.set(refresh, user.id);
  return { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: until, refresh_token: refresh, user: show(user) };
}
const show = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email ?? '', is_anonymous: !u.email, app_metadata: {}, user_metadata: {}, identities: [], created_at: u.at });
const auth = {
  'POST signup': () => { const u = { id: randomUUID(), at: now() }; users.set(u.id, u); return letIn(u); },
  'POST token': ({ query, body }) => {
    if (query.get('grant_type') === 'refresh_token') { const id = fresh.get(body.refresh_token); if (!users.has(id)) throw new No(400, 'refresh_token_not_found', 'Invalid Refresh Token'); return letIn(users.get(id)); }
    const u = [...users.values()].find((x) => x.email && x.email === body.email && x.password === body.password); if (!u) throw new No(400, 'invalid_credentials', 'Invalid login credentials'); return letIn(u);
  },
  'GET user': ({ me }) => show(users.get(me)),
  'PUT user': ({ me, body }) => {
    const u = users.get(me);
    if (body.email) { if ([...users.values()].some((x) => x !== u && x.email === body.email)) throw new No(422, 'email_exists', 'A user with this email address has already been registered'); u.email = body.email; }
    if (body.password) { if (body.password.length < 6) throw new No(422, 'weak_password', 'Password should be at least 6 characters.'); u.password = body.password; }
    return show(u);
  },
  'POST logout': () => null,
};

/* ---------- The rules ---------- */

const inGroup = (me, g) => t.members.some((m) => m.group_id === g && m.user_id === me);
const mine = (me, x) => x.user_id === me;
const READ = { profiles: (me, x) => x.id === me, homes: mine, groups: (me, x) => inGroup(me, x.id), members: (me, x) => inGroup(me, x.group_id), airings: (me, x) => mine(me, x) || (x.group_id && inGroup(me, x.group_id)), pushes: mine, bells: mine, scores: mine };
const day = () => now().slice(0, 10);
const WRITE = {
  profiles: (me, x) => x.id === me && x.name.length <= 24 && x.nick.length === 3 && x.avatar.length <= 16, homes: mine, pushes: (me, x) => mine(me, x) && /^https:\/\/(fcm\.googleapis\.com|([a-z0-9-]+\.)*(push\.services\.mozilla|push\.apple|notify\.windows)\.com)\//.test(x.endpoint),
  airings: (me, x) => mine(me, x) && (!x.group_id || inGroup(me, x.group_id)) && Math.abs(Date.now() - Date.parse(x.at)) < 48 * HOUR && ['study', 'child', 'bedroom', 'kitchen', 'living', 'class'].includes(x.room) && ['burst', 'ajar', 'open', 'shut'].includes(x.what),
  scores: (me, x) => mine(me, x) && x.points >= 0 && x.points <= 130 && Math.abs(Date.parse(x.day) - Date.parse(day())) <= 24 * HOUR,
};
const DROP = { homes: mine, pushes: mine, airings: mine };
const START = { profiles: () => ({ name: '', nick: [0, 0, 1], avatar: [], pins: [], created_at: now() }), homes: () => ({ updated_at: now() }), airings: () => ({ id: calls += 1, group_id: null, co2: null }), pushes: () => ({ seen_at: now() }), scores: () => ({ at: now() }) };
const NOT_FOR_YOU = new No(403, '42501', 'new row violates row-level security policy');

const code = () => Array.from(randomBytes(8), (b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
const raise = (text) => { throw new No(400, 'P0001', text); };
const rpc = {
  make_group: (me, { kind, name }) => { if (t.groups.filter((g) => g.owner === me).length >= 5) raise('five groups are the most'); const g = { id: randomUUID(), kind, name: name.trim(), owner: me, code: code(), code_until: new Date(Date.now() + 168 * HOUR).toISOString(), created_at: now() }; t.groups.push(g); t.members.push({ group_id: g.id, user_id: me, joined_at: now() }); return g; },
  new_code: (me, { g }) => { const x = t.groups.find((y) => y.id === g && y.owner === me) ?? raise('only the owner can do this'); x.code = code(); x.code_until = new Date(Date.now() + 168 * HOUR).toISOString(); return x; },
  code_of: (me, { g }) => t.groups.filter((x) => x.id === g && x.owner === me && Date.parse(x.code_until) > Date.now()).map((x) => ({ code: x.code, code_until: x.code_until })),
  join_group: (me, args) => {
    if (t.tries.filter((x) => x.user_id === me && x.at > Date.now() - HOUR).length >= 10) raise('too many tries');
    const g = t.groups.find((x) => x.code === args.code.toUpperCase().replace(/[^A-Z0-9]/g, '') && Date.parse(x.code_until) > Date.now()); if (!g) { t.tries.push({ user_id: me, at: Date.now() }); return []; }
    if (!inGroup(me, g.id)) { const m = { group_id: g.id, user_id: me, joined_at: now() }; t.members.push(m); tell('members', m); } return [g.owner === me ? g : { ...g, code: null, code_until: null }];
  },
  leave_group: (me, { g, who = me }) => {
    const x = t.groups.find((y) => y.id === g); if (who !== me && x?.owner !== me) raise('not allowed');
    t.airings.forEach((a) => { if (a.group_id === g && (a.user_id === who || who === x.owner)) a.group_id = null; });
    t.members = t.members.filter((m) => m.group_id !== g || (who !== x.owner && m.user_id !== who)); if (who === x.owner) t.groups = t.groups.filter((y) => y.id !== g); return null;
  },
  people: (me, { g }) => { if (!inGroup(me, g)) return []; const x = t.groups.find((y) => y.id === g); return t.members.filter((m) => m.group_id === g).map((m) => t.profiles.find((p) => p.id === m.user_id)).filter(Boolean).map((p) => ({ id: p.id, name: x.kind === 'home' || p.id === me ? p.name : '', nick: p.nick, avatar: p.avatar, owner: x.owner === p.id })); },
  set_bells: (me, { list }) => { if (list.length > 80) raise('too many bells'); t.bells = t.bells.filter((b) => b.user_id !== me || b.sent_at || ['ring', 'test'].includes(b.what)); const ok = list.filter((x) => ['burst', 'ajar', 'open', 'shut', 'last'].includes(x.what) && Date.parse(x.at) > Date.now() - 6e4 && Date.parse(x.at) < Date.now() + 144 * HOUR); ok.forEach((x) => t.bells.push({ id: calls += 1, user_id: me, ...x, by_name: null, by_user: null, sent_at: null })); return ok.length; },
  ring: (me, { who, g }) => {
    if (!inGroup(me, g) || !inGroup(who, g) || who === me || t.groups.find((x) => x.id === g).kind !== 'home') raise('not allowed');
    if (t.bells.some((b) => b.user_id === who && b.by_user === me && Date.parse(b.at) > Date.now() - 6e5)) return false;
    t.bells.push({ id: calls += 1, user_id: who, at: now(), room: 'living', what: 'ring', by_name: t.profiles.find((p) => p.id === me).name, by_user: me, sent_at: null }); return true;
  },
  ring_me: (me) => { if (t.bells.filter((b) => b.user_id === me && b.what === 'test').length >= 3) return false; t.bells.push({ id: calls += 1, user_id: me, at: now(), room: 'living', what: 'test', by_name: null, by_user: null, sent_at: null }); return true; },
  top_scores: (me, { d }) => { const all = t.scores.filter((s) => s.day === d).sort((a, b) => b.points - a.points || Date.parse(a.at) - Date.parse(b.at)); return all.map((s) => { const p = t.profiles.find((x) => x.id === s.user_id); return { place: 1 + all.filter((x) => x.points > s.points).length, nick: p?.nick ?? [0, 0, 1], avatar: p?.avatar ?? [], points: s.points, me: s.user_id === me, players: all.length }; }).filter((x, i) => i < 20 || x.me); },
  delete_me: (me) => { users.delete(me); const gone = t.groups.filter((g) => g.owner === me).map((g) => g.id); for (const k of Object.keys(t)) t[k] = t[k].filter((x) => x.user_id !== me && x.owner !== me && !(k === 'profiles' && x.id === me) && !(k === 'members' && gone.includes(x.group_id))); return null; },
  ping: () => 1,
};

/* ---------- Tables ---------- */

const TEST = { eq: (a, b) => String(a) === b || (Date.parse(a) === Date.parse(b) && /T/.test(b)), gte: (a, b) => (/T/.test(b) ? Date.parse(a) >= Date.parse(b) : a >= b) };
function filter(query, list) { for (const [k, v] of query) if (!['select', 'order', 'limit', 'on_conflict', 'columns'].includes(k)) { const [, how, what] = /^(\w+)\.(.*)$/.exec(v); list = list.filter((x) => TEST[how](x[k], what)); } return list; }
function table(name, { method, query, me, body, prefer, single }) {
  if (!READ[name]) throw new No(404, '42P01', `no table ${name}`); if (!me) throw NOT_FOR_YOU;
  if (method === 'GET') {
    let out = filter(query, t[name].filter((x) => READ[name](me, x))); const by = query.get('order')?.split('.'); if (by) out = [...out].sort((a, b) => (a[by[0]] > b[by[0]] ? 1 : -1) * (by[1] === 'desc' ? -1 : 1));
    if (query.get('limit')) out = out.slice(0, Number(query.get('limit'))); const cols = query.get('select'); if (name === 'groups' && (cols === '*' || /code/.test(cols))) throw NOT_FOR_YOU;
    if (cols !== '*') out = out.map((x) => Object.fromEntries(cols.split(',').map((c) => [c.trim(), x[c.trim()]]))); if (single) { if (out.length !== 1) throw new No(406, 'PGRST116', 'not one row'); return out[0]; } return out;
  }
  if (method === 'DELETE') { if (!DROP[name]) throw NOT_FOR_YOU; const out = new Set(filter(query, t[name].filter((x) => DROP[name](me, x)))); t[name] = t[name].filter((x) => !out.has(x)); return null; }
  for (const given of [body].flat()) {
    const row = { ...START[name](), ...(name === 'profiles' ? {} : { user_id: me }), ...given }; if (!WRITE[name]?.(me, row)) throw NOT_FOR_YOU;
    const same = t[name].find((x) => KEY[name].every((k) => TEST.eq(x[k], String(row[k]))));
    if (same && /ignore-duplicates/.test(prefer)) continue; if (same && !/merge-duplicates/.test(prefer)) throw new No(409, '23505', 'duplicate key value');
    if (same) Object.assign(same, given); else { t[name].push(row); if (name === 'airings') tell(name, row); }
  }
  return null;
}

/* ---------- The live line ---------- */

const lines = new Set();
function send(socket, message) {
  const data = Buffer.isBuffer(message) ? message : Buffer.from(JSON.stringify(message)); const n = data.length;
  const head = n < 126 ? Buffer.from([0, n]) : Buffer.from([0, 126, n >> 8, n & 255]); head[0] = Buffer.isBuffer(message) ? 0x82 : 0x81; socket.write(Buffer.concat([head, data]));
}
function tell(table, row) {
  for (const line of lines) for (const [topic, c] of line.channels) c.wants.forEach((w, i) => {
    if (w.table === table && (!w.filter || w.filter === `group_id=eq.${row.group_id}`) && READ[table](c.me, row)) send(line.socket, [null, null, topic, 'postgres_changes', { ids: [i + 1], data: { type: 'INSERT', schema: 'public', table, commit_timestamp: now(), columns: Object.keys(row).map((name) => ({ name, type: 'text' })), record: row, errors: null } }]);
  });
}
const others = (topic, but) => [...lines].filter((l) => l !== but && l.channels.has(topic));
const state = (topic) => Object.fromEntries([...lines].flatMap((l) => { const c = l.channels.get(topic); return c?.here ? [[c.key, { metas: [c.here] }]] : []; }));
function hear(line, text) {
  const { socket, channels } = line;
  if (Buffer.isBuffer(text)) { // somebody waves: kind, sizes of join_ref, ref, topic, event, meta, then how it is written
    const [, a, b, c, d, e, how] = text; let at = 7 + a + b; const topic = text.subarray(at, at += c); const event = text.subarray(at, at += d); at += e;
    others(topic.toString(), line).forEach((l) => send(l.socket, Buffer.concat([Buffer.from([4, c, d, 0, how]), topic, event, text.subarray(at)]))); return;
  }
  const [join_ref, ref, topic, event, p] = JSON.parse(text); const ok = (response = {}) => send(socket, [join_ref, ref, topic, 'phx_reply', { status: 'ok', response }]);
  const leave = () => { const c = channels.get(topic); channels.delete(topic); if (c?.here) others(topic).forEach((l) => send(l.socket, [null, null, topic, 'presence_diff', { joins: {}, leaves: { [c.key]: { metas: [c.here] } } }])); };
  if (event === 'phx_join') { const wants = p.config?.postgres_changes ?? []; channels.set(topic, { wants, me: tokens.get(p.access_token), key: p.config?.presence?.key || randomUUID() }); ok({ postgres_changes: wants.map((w, i) => ({ id: i + 1, ...w })) }); if (p.config?.presence?.enabled) send(socket, [null, null, topic, 'presence_state', state(topic)]); return; }
  if (event === 'phx_leave') leave();
  if (event === 'presence') { const c = channels.get(topic); if (p.event === 'untrack') { const { key } = c; const gone = c.here; c.here = null; [...lines].filter((l) => l.channels.has(topic)).forEach((l) => send(l.socket, [null, null, topic, 'presence_diff', { joins: {}, leaves: { [key]: { metas: [gone] } } }])); } else { const old = c.here; c.here = { phx_ref: randomUUID().slice(0, 8), ...p.payload }; [...lines].filter((l) => l.channels.has(topic)).forEach((l) => send(l.socket, [null, null, topic, 'presence_diff', { joins: { [c.key]: { metas: [c.here] } }, leaves: old ? { [c.key]: { metas: [old] } } : {} }])); } }
  ok();
}
function upgrade(request, socket) {
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(`${request.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')}\r\n\r\n`);
  const line = { socket, channels: new Map() }; lines.add(line); let kept = Buffer.alloc(0);
  const close = () => { if (!lines.delete(line)) return; for (const [topic, c] of line.channels) if (c.here) others(topic).forEach((l) => send(l.socket, [null, null, topic, 'presence_diff', { joins: {}, leaves: { [c.key]: { metas: [c.here] } } }])); };
  socket.on('close', close); socket.on('error', close);
  socket.on('data', (chunk) => {
    kept = Buffer.concat([kept, chunk]);
    while (kept.length > 6) {
      const kind = kept[0] & 15; let n = kept[1] & 127; let at = 2; if (n === 126) { n = kept.readUInt16BE(2); at = 4; } if (kept.length < at + 4 + n) return;
      const mask = kept.subarray(at, at + 4); const data = Buffer.from(kept.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i += 1) data[i] ^= mask[i % 4]; kept = kept.subarray(at + 4 + n);
      if (kind === 8) { socket.end(); return; } if (kind === 1 || kind === 2) hear(line, kind === 1 ? data.toString() : data);
    }
  });
}

/* ---------- The door of the server ---------- */

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.ics': 'text/calendar' };
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x'); const { method, headers } = request;
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, prefer, x-client-info, x-supabase-api-version, accept-profile, content-profile', 'access-control-allow-methods': '*' };
  const answer = (status, data) => { response.writeHead(status, { ...cors, 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' }); response.end(data === null || data === undefined ? (status === 200 ? 'null' : '') : JSON.stringify(data)); };
  if (method === 'OPTIONS') { response.writeHead(204, cors); response.end(); return; }
  try {
    let text = ''; for await (const x of request) text += x; const body = text ? JSON.parse(text) : {}; const me = tokens.get(headers.authorization?.replace('Bearer ', '')); const alive = users.has(me) ? me : null;
    const [, api, , name, fn] = url.pathname.split('/');
    if (url.pathname === '/__all') { answer(200, { ...t, users: users.size, calls, rung }); return; } // for the tests
    if (url.pathname === '/auth/v1/settings') { answer(200, { external: { anonymous_users: true, email: true }, mailer_autoconfirm: true }); return; }
    if (api === 'auth') { const job = auth[`${method} ${name}`]; if (!job) throw new No(404, 'not_found', url.pathname); if (/user/.test(name) && !alive) throw new No(403, 'user_not_found', 'User from sub claim in JWT does not exist'); answer(200, job({ query: url.searchParams, body, me: alive })); return; }
    if (api === 'rest' && name === 'rpc') { if (!rpc[fn]) throw new No(404, 'PGRST202', `no function ${fn}`); if (!alive && !['ping', 'top_scores'].includes(fn)) throw NOT_FOR_YOU; answer(200, rpc[fn](alive, body)); return; }
    if (api === 'rest') { const out = table(name, { method, query: url.searchParams, me: alive, body, prefer: headers.prefer ?? '', single: /vnd.pgrst.object/.test(headers.accept) }); answer(method === 'GET' ? 200 : method === 'DELETE' ? 204 : 201, out); return; }
    const path = normalize(url.pathname).replace(/^(\.\.[/\\])+/, ''); const file = join(SITE ?? '.', path.endsWith('/') || path.endsWith('\\') ? `${path}index.html` : path); const data = await readFile(file); response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); response.end(data);
  } catch (error) { if (error instanceof No) answer(error.status, { code: error.code, message: error.message, msg: error.message }); else answer(error.code === 'ENOENT' || error.code === 'EISDIR' ? 404 : 500, { message: String(error.message) }); if (process.env.LOUD) console.log(method, request.url, error.message); }
});
server.on('upgrade', upgrade); server.listen(PORT, '127.0.0.1', () => console.log(`The stand-in for the database listens on http://localhost:${PORT}`));

/* ---------- The bell ---------- */

const rung = [];
if (keys) setInterval(async () => { // what pg_cron and the function "bell" do on the real server
  for (const b of t.bells.filter((x) => !x.sent_at && Date.parse(x.at) <= Date.now())) { b.sent_at = now(); for (const p of t.pushes.filter((x) => x.user_id === b.user_id)) { const how = await push(p, messageFor(b), keys).catch((e) => e.message); rung.push([b.what, how]); if (how === 'gone') t.pushes = t.pushes.filter((x) => x !== p); } }
}, 1000);
