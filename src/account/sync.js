// Runs quietly on every page for people who moved in.
import { cleanPlayed, utcDay } from '../data/daily.js';
import { sendScore } from './board.js';
import { sendHome, sendProfile, session } from './cloud.js';
import { loadGroups, sendLog } from './family.js';
import { onLog } from './log.js';
import { me, onMe } from './me.js';

let on = false;
export async function startSync() {
  if (on) return true; if (!await session()) return false; on = true;
  const now = () => JSON.stringify([me.name, me.nick, me.face, me.pins]); let timer = 0; let last = now();
  onMe(() => { if (now() === last || !me.user) return; last = now(); clearTimeout(timer); timer = setTimeout(() => sendProfile().catch(() => { last = ''; }), 1200); });
  const quiet = (job) => { if (me.user) job().catch(() => { /* the next round tries again */ }); };
  await loadGroups().catch(() => {}); dispatchEvent(new Event('ajar-groups'));
  quiet(sendLog); let wait = 0; onLog(() => { clearTimeout(wait); wait = setTimeout(() => quiet(sendLog), 400); }); addEventListener('online', () => quiet(sendLog));
  quiet(sendHome); setInterval(() => { if (!document.hidden) quiet(sendHome); }, 6000); document.addEventListener('visibilitychange', () => quiet(sendHome));
  quiet(async () => { const day = utcDay(); const mine = cleanPlayed(JSON.parse(localStorage.getItem('ajar:daily:v1')))[day]; if (mine) await sendScore(day, mine.points); }); // played as a guest, moved in later
  import('./bell.js').then(({ bell, keepBells }) => { if (bell.on) keepBells(); }, () => {});
  return true;
}
