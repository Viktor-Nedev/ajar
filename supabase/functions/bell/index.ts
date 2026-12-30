// Rings the phones whose time has come. The database calls it every minute, but only when there is something to ring
// (supabase/bell.sql). Secrets: BELL_SECRET, PUSH_PUBLIC, PUSH_PRIVATE. See docs/supabase.md.
import { push } from './push.js';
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
/** Compared in equal time, so that nobody can feel their way to it. */
async function same(a: string, b: string) {
  const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))));
  return x.reduce((sum, v, i) => sum | (v ^ y[i]), 0) === 0;
}

Deno.serve(async (request: Request) => {
  if (!env('BELL_SECRET') || !await same(request.headers.get('x-bell-secret') ?? '', env('BELL_SECRET'))) return new Response('Only the database rings here.', { status: 401 });
  const keys = { publicKey: env('PUSH_PUBLIC'), privateKey: env('PUSH_PRIVATE'), contact: 'https://viktor-nedev.github.io/ajar/' };
  const due = await rpc('take_bells'); const count: Record<string, number> = { sent: 0, gone: 0, failed: 0 };
  await Promise.all(due.flatMap((bell: any) => (bell.phones ?? []).map(async (phone: any) => {
    const how = await push(phone, messageFor(bell), keys).catch(() => 'failed'); count[how] += 1;
    if (how === 'gone') await rpc('drop_phone', { gone: phone.endpoint }).catch(() => {});
  })));
  return Response.json({ bells: due.length, ...count });
});
