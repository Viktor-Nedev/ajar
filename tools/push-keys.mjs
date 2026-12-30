// Makes the two keys of the bell, ready to be pasted into the secrets of the function in Supabase. The public one is also kept in
// .cache/push-public.txt, because it belongs into src/account/config.js. Run it yourself, and do not send the private key to anybody.
// Usage: node tools/push-keys.mjs | Set-Clipboard      (Windows, so that the private key is not even shown)
import { mkdir, writeFile } from 'node:fs/promises';

const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const open = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url');
await mkdir('.cache', { recursive: true }); await writeFile('.cache/push-public.txt', open);
console.log(`PUSH_PUBLIC=${open}\nPUSH_PRIVATE=${(await crypto.subtle.exportKey('jwk', pair.privateKey)).d}`);
