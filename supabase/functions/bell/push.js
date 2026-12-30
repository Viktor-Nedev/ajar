// Web Push without a library: the message is locked for one browser (RFC 8291) and signed by us (RFC 8292).
// Only WebCrypto, so the same file runs on the server and in tests/bell.test.js, where it meets the example of the RFC.
const text = new TextEncoder();
export const toBase = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const fromBase = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const CURVE = { namedCurve: 'P-256' };

/** A private key as people keep it (32 bytes) needs the public one beside it before WebCrypto takes it. */
const jwk = (publicKey, privateKey) => { const p = fromBase(publicKey); return { kty: 'EC', crv: 'P-256', x: toBase(p.slice(1, 33)), y: toBase(p.slice(33, 65)), ...(privateKey ? { d: privateKey } : {}) }; };

/** The pair that signs everything the bell sends. The public half goes into the page, the private one never leaves the vault. */
export async function freshKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', ...CURVE }, true, ['sign', 'verify']);
  return { publicKey: toBase(await crypto.subtle.exportKey('raw', pair.publicKey)), privateKey: (await crypto.subtle.exportKey('jwk', pair.privateKey)).d };
}

async function stretch(secret, salt, info, bytes) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

/** `fixed` is only for the test: the salt and the key pair of the example. */
export async function lock(message, { p256dh, auth }, fixed = {}) {
  const theirs = fromBase(p256dh); const salt = fixed.salt ? fromBase(fixed.salt) : crypto.getRandomValues(new Uint8Array(16));
  let mine; let ours;
  if (fixed.privateKey) { mine = await crypto.subtle.importKey('jwk', jwk(fixed.publicKey, fixed.privateKey), { name: 'ECDH', ...CURVE }, false, ['deriveBits']); ours = fromBase(fixed.publicKey); } else {
    const pair = await crypto.subtle.generateKey({ name: 'ECDH', ...CURVE }, true, ['deriveBits']); mine = pair.privateKey; ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  }
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', ...CURVE }, false, []) }, mine, 256));
  const secret = await stretch(shared, fromBase(auth), join(text.encode('WebPush: info\0'), theirs, ours), 32);
  const key = await crypto.subtle.importKey('raw', await stretch(secret, salt, text.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const nonce = await stretch(secret, salt, text.encode('Content-Encoding: nonce\0'), 12);
  const locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(text.encode(message), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, locked);
}

/** Proves to the push service that the message comes from the site the browser said yes to. */
export async function sign(endpoint, { publicKey, privateKey, contact }, now = Date.now()) {
  const part = (x) => toBase(text.encode(JSON.stringify(x))); const body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact })}`;
  const key = await crypto.subtle.importKey('jwk', jwk(publicKey, privateKey), { name: 'ECDSA', ...CURVE }, false, ['sign']);
  return `vapid t=${body}.${toBase(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text.encode(body)))}, k=${publicKey}`;
}

/** The push services of the browsers. Nothing is ever sent to another address, whatever somebody writes into the table. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];
export const isPushHost = (endpoint) => { try { const u = new URL(endpoint); return u.protocol === 'https:' && !u.port && HOSTS.some((h) => h.test(u.hostname)); } catch { return false; } };

/** 'sent', 'gone' when the phone is not there any more, or 'failed'. */
export async function push(phone, message, keys, { ttl = 1800, send = fetch } = {}) {
  if (!isPushHost(phone.endpoint)) return 'gone';
  const response = await send(phone.endpoint, { method: 'POST', body: await lock(JSON.stringify(message), phone), headers: { authorization: await sign(phone.endpoint, keys), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(ttl), urgency: 'high' }, redirect: 'error' });
  return response.ok ? 'sent' : [404, 410].includes(response.status) ? 'gone' : 'failed';
}
