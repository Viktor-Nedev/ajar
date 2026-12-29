// The list of the day: nicknames, faces and points. Friendly, because nobody can prove what happened in a browser.
import { BASE, connected, PUBLIC_KEY } from './config.js';
import { cleanBoard } from './crowd.js';
import { ask, base } from './cloud.js';
import { me } from './me.js';

/** Guests read the list with one small question and do not have to load the library for it. */
export async function bestOf(day) {
  if (!connected) return null;
  if (me.user) return cleanBoard(await ask((await base()).rpc('top_scores', { d: day })));
  const answer = await fetch(`${BASE}/rest/v1/rpc/top_scores`, { method: 'POST', headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ d: day }) });
  if (!answer.ok) throw new Error(`The list answered ${answer.status}.`); return cleanBoard(await answer.json());
}
export async function sendScore(day, points) {
  if (!me.user) return; await ask((await base()).from('scores').upsert({ day, points }, { onConflict: 'day,user_id', ignoreDuplicates: true }));
}
