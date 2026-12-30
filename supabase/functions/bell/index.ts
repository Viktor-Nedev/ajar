// Rings the phones whose time has come. The database calls it every minute, but only when there is something to ring
// (supabase/bell.sql). It needs no settings: the keys live in the vault of the database. Opened in a browser it only tells the
// public key, which belongs into src/account/config.js. See docs/supabase.md.
import { freshKeys, push } from './push.js';
import { messageFor } from './words.js';

const env = (name: string) => Deno.env.get(name) ?? '';
const secretKey = () => { try { return Object.values(JSON.parse(env('SUPABASE_SECRET_KEYS')))[0] as string; } catch { return ''; } };
const KEYS = [env('SUPABASE_SERVICE_ROLE_KEY'), secretKey()].filter(Boolean); // the older kind may be switched off in a project, then the newer one works

async function rpc(name: string, args = {}) {
  let last = 'no key';
  for (const key of KEYS) {
    const headers: Record<string, string> = { apikey: key, 'content-type': 'application/json' };
    if (key.startsWith('ey')) headers.authorization = `Bearer ${key}`; // the older kind of key is also a token
    const response = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(args) }); const text = await response.text();
    if (response.ok) return text ? JSON.parse(text) : null; last = `${response.status} ${text}`; if (response.status !== 401) break;
  }
  throw new Error(`${name}: ${last}`);
}
type Vault = { secret: string, push: { publicKey: string, privateKey: string } };
let known: Vault | null = null;
/** The word of the clock and the signing keys. The very first call makes the keys. */
async function vault() {
  if (known) return known;
  let all = await rpc('bell_keys'); if (!all.push) all = await rpc('bell_keys', { fresh: JSON.stringify(await freshKeys()) });
  if (all.secret && all.push) known = all; return all as Vault;
}
/** Compared in equal time, so that nobody can feel their way to it. */
async function same(a: string, b: string) {
  const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))));
  return x.reduce((sum, v, i) => sum | (v ^ y[i]), 0) === 0;
}

Deno.serve(async (request: Request) => {
  const kept = await vault();
  if (request.method === 'GET') return Response.json({ publicKey: kept.push.publicKey });
  if (!kept.secret || !await same(request.headers.get('x-bell-secret') ?? '', kept.secret)) return new Response('Only the database rings here.', { status: 401 });
  const keys = { ...kept.push, contact: 'https://viktor-nedev.github.io/ajar/' };
  const due = await rpc('take_bells'); const count: Record<string, number> = { sent: 0, gone: 0, failed: 0 };
  await Promise.all(due.flatMap((bell: any) => (bell.phones ?? []).map(async (phone: any) => {
    const how = await push(phone, messageFor(bell), keys).catch(() => 'failed'); count[how] += 1;
    if (how === 'gone') await rpc('drop_phone', { gone: phone.endpoint }).catch(() => {});
  })));
  return Response.json({ bells: due.length, ...count });
});
