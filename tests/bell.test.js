import test from 'node:test';
import assert from 'node:assert/strict';
import { fromBase, isPushHost, lock, push, sign, toBase } from '../supabase/functions/bell/push.js';
import { messageFor } from '../supabase/functions/bell/words.js';

// The example at the end of RFC 8291.
const THEIRS = { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
const FIXED = { publicKey: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', salt: 'DGv6ra1nlYgDCS1FRnbzlw' };
test('a message is locked exactly as RFC 8291 shows it', async () => {
  assert.equal(toBase(await lock('When I grow up, I want to be a watermelon', THEIRS, FIXED)), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('the signature can be checked with the public key', async () => {
  const keys = { ...FIXED, contact: 'https://example.com' }; const said = await sign('https://fcm.googleapis.com/fcm/send/abc', keys, 1.8e12); const [, token, k] = /^vapid t=([^,]+), k=(.+)$/.exec(said); assert.equal(k, FIXED.publicKey);
  const [head, body, mark] = token.split('.'); const claim = JSON.parse(Buffer.from(body, 'base64url')); assert.equal(claim.aud, 'https://fcm.googleapis.com'); assert.ok(claim.exp - 1.8e9 <= 86400);
  const key = await crypto.subtle.importKey('raw', fromBase(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromBase(mark), new TextEncoder().encode(`${head}.${body}`)));
});
test('the bell only speaks to the push services of the browsers', async () => {
  for (const ok of ['https://fcm.googleapis.com/fcm/send/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) assert.ok(isPushHost(ok), ok);
  for (const no of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.example/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com:8443/x', 'https://evilnotify.windows.com/x', 'x']) assert.ok(!isPushHost(no), no);
  let asked = 0; assert.equal(await push({ endpoint: 'https://internal.example/', ...THEIRS }, {}, { ...FIXED, contact: 'https://example.com' }, { send: () => { asked += 1; } }), 'gone'); assert.equal(asked, 0);
  const answer = (status) => ({ send: async () => new Response(null, { status }) }); const phone = { endpoint: 'https://fcm.googleapis.com/x', ...THEIRS }; const keys = { ...FIXED, contact: 'https://example.com' };
  assert.deepEqual([await push(phone, {}, keys, answer(201)), await push(phone, {}, keys, answer(410)), await push(phone, {}, keys, answer(500))], ['sent', 'gone', 'failed']);
});
test('the phone says who, what and where', () => {
  assert.equal(messageFor({ what: 'burst', room: 'child', id: 1 }).title, "Air the child's room now"); assert.equal(messageFor({ what: 'ring', room: 'living', by_name: 'Maya', id: 2 }).title, 'Maya is ringing');
  for (const what of ['burst', 'ajar', 'open', 'shut', 'last', 'test', 'ring']) for (const room of ['study', 'child', 'bedroom', 'kitchen', 'living', 'class']) { const m = messageFor({ what, room, id: 1 }); assert.ok(m.title && m.body && !/undefined|null/.test(m.title + m.body)); }
});

/* ---------- When it rings ---------- */
import { bellsFrom, cleanBell, forBase } from '../src/account/bells.js';
const HOUR = 3600; const NOW = 1.8e9; const move = (h, position, room = 'bedroom') => ({ t: NOW + h * HOUR, clock: (8 + h) % 24, position, room });
test('never at night, one bell for an hour, and not more than somebody wants', () => {
  const rules = { from: 7, to: 22, most: 2 };
  const bells = bellsFrom([move(1, 'ajar'), move(1, 'burst', 'kitchen'), move(3, 'closed'), move(5, 'ajar'), move(9, 'burst'), move(16, 'burst'), move(26, 'open'), move(-1, 'burst')], rules, NOW);
  assert.deepEqual(bells.map((b) => [(b.t - NOW) / HOUR, b.room, b.what]), [[1, 'kitchen', 'burst'], [9, 'bedroom', 'burst'], [26, 'bedroom', 'open']]);
});
test('the last bell asks for a new plan, inside of what the database takes', () => {
  const far = bellsFrom(Array.from({ length: 4 }, (_, d) => move(d * 24 + 2, 'burst')), cleanBell({}), NOW); assert.equal(far.at(-1).what, 'last'); assert.ok(far.at(-1).t < NOW + 6 * 24 * HOUR); assert.equal(far.length, 5); assert.deepEqual(bellsFrom([], cleanBell({}), NOW), []);
  assert.ok(forBase(far).every((b) => Object.keys(b).join() === 'at,room,what')); // the hour and the room, and nothing else
});
test('broken wishes fall back to seven and ten', () => { assert.deepEqual(cleanBell({ from: 23, to: 5, most: 99, on: 'yes' }), { on: false, from: 7, to: 22, most: 4 }); assert.deepEqual(cleanBell({ from: 6, to: 21, most: 8, on: true }), { on: true, from: 6, to: 21, most: 8 }); });

/* ---------- Strangers in the street ---------- */
import { cleanBoard, cleanCrowd, hears, HELLOS } from '../src/account/crowd.js';
test('nothing a stranger writes comes through, only numbers and ready words', () => {
  const face = Array(12).fill(1); const evil = '<img src=x onerror=alert(1)>';
  const crowd = cleanCrowd({ 'aaaaaaaa-1': [{ nick: [evil, 2, 3], face, place: evil, name: evil }], [evil]: [{ face }], 'bbbbbbbb-2': [{ face: evil }], 'mine-mine': [{ face }], 'cccccccc-3': 'x' }, 'mine-mine');
  assert.equal(crowd.length, 1); assert.deepEqual([crowd[0].nick, crowd[0].place], [[0, 2, 3], 'home']); assert.ok(!JSON.stringify(crowd).includes('<')); assert.deepEqual(cleanCrowd(null), []);
  assert.equal(cleanCrowd(Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`person-${i}-x`, [{ face, nick: [1, 1, 1], place: 'square' }]]))).length, 60);
});
test('one greeting in three seconds, and only from the list', () => {
  const heard = hears(); assert.deepEqual(heard({ key: 'a', n: 1 }, 1000), { key: 'a', text: HELLOS[1] }); assert.equal(heard({ key: 'a', n: 2 }, 2000), null); assert.equal(heard({ key: 'b', n: 2 }, 2000).text, HELLOS[2]); assert.equal(heard({ key: 'a', n: 2 }, 5000).key, 'a');
  for (const x of [null, {}, { key: 'z', n: 99 }, { key: 'z', n: 'x' }, { key: 5, n: 1 }]) assert.equal(heard(x, 9000), null);
});
test('the list of the day is cleaned too', () => {
  assert.deepEqual(cleanBoard([{ place: '1', nick: [1, 2, 3], avatar: [], points: 999, me: 'yes', players: 4 }, { points: 'x', place: 1 }, null]), [{ place: 1, nick: [1, 2, 3], face: null, points: 130, me: false, players: 4 }]); assert.deepEqual(cleanBoard('x'), []);
});
