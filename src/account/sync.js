// Runs quietly on every page for people who moved in.
import { sendHome, sendProfile, session } from './cloud.js';
import { me, onMe } from './me.js';

export async function startSync() {
  if (!await session()) return;
  let timer = 0; let last = JSON.stringify([me.name, me.nick, me.face, me.pins]);
  onMe(() => { const now = JSON.stringify([me.name, me.nick, me.face, me.pins]); if (now === last || !me.user) return; last = now; clearTimeout(timer); timer = setTimeout(() => sendProfile().catch(() => { last = ''; }), 1200); });
  const carry = () => sendHome().catch(() => { /* the next round tries again */ });
  carry(); setInterval(() => { if (!document.hidden) carry(); }, 6000); document.addEventListener('visibilitychange', carry);
}
