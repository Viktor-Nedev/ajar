// Tries to break into the real database: a guest without a door, and two strangers against each other. Everybody it creates is
// deleted at the end. Uses only what every visitor has, the address and the public key of src/account/config.js.
// Usage: node tools/check-base.mjs
import { BASE as HOME, PUBLIC_KEY as OPEN } from '../src/account/config.js';

const BASE = process.env.BASE_URL ?? HOME; const KEY = process.env.BASE_KEY ?? OPEN; let failed = 0;
if (!BASE || !KEY) { console.error('No address in src/account/config.js, see docs/supabase.md'); process.exit(2); }
const check = (what, ok, more) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `  ${JSON.stringify(more ?? '').slice(0, 300)}`}`); if (!ok) failed += 1; };

async function ask(path, { method = 'GET', body, token, prefer } = {}) {
  const headers = { apikey: KEY, 'content-type': 'application/json' }; if (token) headers.authorization = `Bearer ${token}`; if (prefer) headers.prefer = prefer;
  const r = await fetch(BASE + path, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000) }); const text = await r.text();
  let data = null; try { data = JSON.parse(text); } catch { data = text; } return { ok: r.ok, status: r.status, data };
}
const as = (token) => ({
  read: (table, query = 'select=*') => ask(`/rest/v1/${table}?${query}`, { token }),
  add: (table, body) => ask(`/rest/v1/${table}`, { method: 'POST', body, token, prefer: 'return=minimal' }),
  change: (table, query, body) => ask(`/rest/v1/${table}?${query}`, { method: 'PATCH', body, token, prefer: 'return=representation' }),
  drop: (table, query) => ask(`/rest/v1/${table}?${query}`, { method: 'DELETE', token, prefer: 'return=representation' }),
  call: (fn, body = {}) => ask(`/rest/v1/rpc/${fn}`, { method: 'POST', body, token }),
});
const nothing = (r) => !r.ok || (Array.isArray(r.data) && r.data.length === 0);
const TABLES = ['profiles', 'homes', 'groups', 'members', 'airings', 'pushes', 'bells', 'scores', 'tries']; const NOBODY = '00000000-0000-4000-8000-000000000000';

const set = (await ask('/auth/v1/settings')).data; check('one click makes a door (Allow anonymous sign-ins is on)', set?.external?.anonymous_users === true); check('no mail is needed for a key (Confirm email is off)', set?.mailer_autoconfirm === true);
const guest = as(); const awake = await guest.call('ping'); check('the tables are there', awake.ok && awake.data === 1, awake.data);
if (failed) { console.log('\nThe project is not ready yet, see docs/supabase.md'); process.exit(1); }

console.log('\nA guest without a door');
for (const t of TABLES) { const r = await guest.read(t); check(`cannot read ${t}`, !r.ok, r.data); }
check('cannot write a profile', !(await guest.add('profiles', { id: NOBODY, name: 'x' })).ok); check('cannot start a family', !(await guest.call('make_group', { kind: 'home', name: 'x' })).ok);
check('cannot take the bells', !(await guest.call('take_bells')).ok); check('can see the list of the day', (await guest.call('top_scores', { d: '2020-01-01' })).ok);

const people = [];
async function person(name, nick) {
  const r = await ask('/auth/v1/signup', { method: 'POST', body: {} }); if (!r.data?.access_token) throw new Error(`Nobody can move in: ${JSON.stringify(r.data)}`);
  const p = { ...as(r.data.access_token), id: r.data.user.id, name }; people.push(p); const made = await p.add('profiles', { id: p.id, name, nick, avatar: [1, 2, 3], pins: [] }); check(`${name} moves in`, made.ok, made.data); return p;
}
try {
  console.log('\nTwo strangers'); const maya = await person('Maya', [1, 2, 3]); const leo = await person('Leo', [4, 5, 6]); const now = () => new Date().toISOString();
  check('Leo sees only his own profile', (await leo.read('profiles')).data?.length === 1); check('Leo cannot rename Maya', nothing(await leo.change('profiles', `id=eq.${maya.id}`, { name: 'Hacked' }))); check('Maya is still Maya', (await maya.read('profiles')).data?.[0]?.name === 'Maya');
  check('nobody gets a second profile', !(await leo.add('profiles', { id: NOBODY, name: 'Ghost' })).ok); check('no unknown pin', !(await leo.change('profiles', `id=eq.${leo.id}`, { pins: ['gold'] })).ok); check('no name longer than 24 signs', !(await leo.change('profiles', `id=eq.${leo.id}`, { name: 'x'.repeat(25) })).ok);
  check('Maya carries her home', (await maya.add('homes', { data: { rooms: 2 } })).ok); check('Leo does not see it', nothing(await leo.read('homes'))); check('Leo cannot leave a home at hers', !(await leo.add('homes', { user_id: maya.id, data: {} })).ok);
  check('Maya airs alone', (await maya.add('airings', { room: 'bedroom', what: 'burst', at: now() })).ok); check('Leo does not see it', nothing(await leo.read('airings'))); await leo.drop('airings', `user_id=eq.${maya.id}`); check('Leo cannot delete it', (await maya.read('airings')).data?.length === 1); check('Leo cannot air in her name', !(await leo.add('airings', { user_id: maya.id, room: 'bedroom', what: 'burst', at: now() })).ok);
  check('nobody airs last week', !(await leo.add('airings', { room: 'bedroom', what: 'burst', at: new Date(Date.now() - 6 * 864e5).toISOString() })).ok);

  console.log('\nA family'); const made = await maya.call('make_group', { kind: 'home', name: 'The Millers' }); const home = made.data; check('Maya starts one', made.ok && /^[A-Z2-9]{8}$/.test(home?.code ?? ''), home);
  check('Leo does not see it', nothing(await leo.read('groups', 'select=id,name'))); check('Leo does not see who is in it', nothing(await leo.read('members'))); check('Leo cannot let himself in', !(await leo.add('members', { group_id: home.id, user_id: leo.id })).ok);
  check('Leo cannot ask for the code', nothing(await leo.call('code_of', { g: home.id }))); check('nor for a new one', !(await leo.call('new_code', { g: home.id })).ok); check('nor for the people', nothing(await leo.call('people', { g: home.id }))); check('nor air for them', !(await leo.add('airings', { group_id: home.id, room: 'kitchen', what: 'burst', at: now() })).ok); check('nor ring at Maya', !(await leo.call('ring', { who: maya.id, g: home.id })).ok);
  check('a wrong code opens nothing', nothing(await leo.call('join_group', { code: 'AAAABBBB' }))); const inside = await leo.call('join_group', { code: home.code.toLowerCase() }); check('the right one does', inside.data?.[0]?.id === home.id, inside.data); check('and keeps the code with the owner', inside.data?.[0]?.code === null, inside.data);
  check('the code cannot be read from the table', !(await leo.read('groups', 'select=code')).ok); check('Leo knows her name now', (await leo.call('people', { g: home.id })).data?.some((p) => p.name === 'Maya')); check('but not her home', nothing(await leo.read('homes'))); check('nor what she did alone', nothing(await leo.read('airings')));
  await maya.add('airings', { group_id: home.id, room: 'kitchen', what: 'burst', at: now() }); check('what she airs for the family he sees', (await leo.read('airings')).data?.length === 1);
  check('he rings at her', (await leo.call('ring', { who: maya.id, g: home.id })).data === true); check('not twice in ten minutes', (await leo.call('ring', { who: maya.id, g: home.id })).data === false); check('he does not see her bells', nothing(await leo.read('bells'))); check('he cannot send her away', !(await leo.call('leave_group', { g: home.id, who: maya.id })).ok);
  check('she sends him away', (await maya.call('leave_group', { g: home.id, who: leo.id })).ok); check('and he sees nothing more', nothing(await leo.read('airings')) && nothing(await leo.call('people', { g: home.id })));

  console.log('\nA class'); const room = (await maya.call('make_group', { kind: 'class', name: '5B' })).data; await leo.call('join_group', { code: room.code }); const names = (await maya.call('people', { g: room.id })).data ?? [];
  check('the teacher sees no names', names.length === 2 && names.find((p) => p.id === leo.id)?.name === '', names); check('and cannot ring at a child', !(await maya.call('ring', { who: leo.id, g: room.id })).ok); check('nor can the child ring', !(await leo.call('ring', { who: maya.id, g: room.id })).ok);

  console.log('\nThe bell'); const soon = new Date(Date.now() + 36e5).toISOString(); check('Maya sets it', (await maya.call('set_bells', { list: [{ at: soon, room: 'bedroom', what: 'burst' }] })).data === 1); check('nobody rings out of turn', (await maya.call('set_bells', { list: [{ at: soon, room: 'bedroom', what: 'ring' }] })).data === 0);
  check('no more than eighty', !(await maya.call('set_bells', { list: Array.from({ length: 81 }, () => ({ at: soon, room: 'bedroom', what: 'burst' })) })).ok); check('nobody takes the bells of all', !(await leo.call('take_bells')).ok); check('nor drops a phone', !(await leo.call('drop_phone', { gone: 'x' })).ok); check('nobody sees the keys of the bell', !(await leo.call('bell_keys')).ok && !(await guest.call('bell_keys')).ok);
  check('only real push services', !(await leo.add('pushes', { endpoint: 'https://example.com/push', p256dh: 'x', auth: 'x' })).ok); check('three trial rings', (await leo.call('ring_me')).data && (await leo.call('ring_me')).data && (await leo.call('ring_me')).data && (await leo.call('ring_me')).data === false);

  console.log('\nThe game of the day'); const day = new Date().toISOString().slice(0, 10); check('Leo plays', (await leo.add('scores', { day, points: 77 })).ok); check('only once', !(await leo.add('scores', { day, points: 130 })).ok); check('and cannot better it', !(await leo.change('scores', `day=eq.${day}`, { points: 130 })).ok); check('nor play for Maya', !(await leo.add('scores', { day, user_id: maya.id, points: 1 })).ok);
  check('no impossible points', !(await maya.add('scores', { day, points: 131 })).ok); check('no day of last year', !(await maya.add('scores', { day: '2025-01-01', points: 9 })).ok); const list = (await guest.call('top_scores', { d: day })).data ?? []; check('a guest sees the points', list.some((x) => x.points === 77), list); check('but no name and no id', !JSON.stringify(list).includes(leo.id) && !JSON.stringify(list).includes('Leo'), list);

  let stopped = 0; for (let i = 0; i < 12 && !stopped; i += 1) if (!(await leo.call('join_group', { code: `ZZZZZZZ${2 + (i % 8)}` })).ok) stopped = i + 1; check('guessing codes is stopped', stopped > 0 && stopped <= 11, stopped);
} catch (error) { check('the visit came to its end', false, error.message); }

console.log('\nEverybody leaves');
for (const p of people) { const gone = await p.call('delete_me'); check(`${p.name} deletes everything`, gone.ok, gone.data); const left = []; for (const t of TABLES.slice(0, 8)) { const r = await p.read(t, t === 'groups' ? 'select=id' : 'select=*'); if (!nothing(r)) left.push(t); } check('nothing is left', left.length === 0, left); }
console.log(failed ? `\n${failed} went wrong` : '\nall fine'); process.exit(failed ? 1 : 0);
