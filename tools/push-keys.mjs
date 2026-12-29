// Makes the two keys of the bell. The public one belongs into the page, the private one only into the secrets of the
// function in Supabase. Run it yourself, and do not send the private key to anybody. Usage: node tools/push-keys.mjs
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const base = (x) => Buffer.from(x).toString('base64url');
console.log(`PUSH_PUBLIC   ${base(await crypto.subtle.exportKey('raw', pair.publicKey))}\nPUSH_PRIVATE  ${(await crypto.subtle.exportKey('jwk', pair.privateKey)).d}`);
