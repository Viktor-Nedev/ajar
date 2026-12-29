// Ajar without a connection: the pages you have opened, and the last forecast they used.
// With a connection the network always comes first, so nobody is left with an old page or an old plan.
const SHELF = 'ajar-1';
const MOST = 420; // files. The oldest go first
const WEATHER = /^https:\/\/(air-quality-)?api\.open-meteo\.com\/v1\/(forecast|air-quality)\?/;

const SORRY = `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Ajar, no connection</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;background:#0d1530;color:#fbf7ec;font:20px/1.5 sans-serif"><h1 style="margin:0">No connection</h1><p style="margin:0">This place opens once you are online again.</p><p style="margin:0"><a style="color:#ffc45c" href="${self.registration.scope}">Back to the building</a></p>`;

const isForecast = (url) => WEATHER.test(url) && !url.includes('start_date='); // past days are for looking, not for keeping
const isOurs = (url) => url.startsWith(self.registration.scope);

async function keep(request, response) {
  const shelf = await caches.open(SHELF);
  // A forecast remembers when it came, so that the page can say how old it is.
  const copy = isForecast(request.url) ? new Response(await response.blob(), { headers: { 'content-type': 'application/json', 'x-ajar-kept': String(Date.now()) } }) : response;
  await shelf.put(request, copy);
  const all = await shelf.keys();
  await Promise.all(all.slice(0, Math.max(0, all.length - MOST)).map((old) => shelf.delete(old)));
}

async function answer(event) {
  const { request } = event; const shelf = await caches.open(SHELF);
  const kept = () => shelf.match(request, { ignoreSearch: request.mode === 'navigate', ignoreVary: true });
  if (request.url.includes('/assets/')) { const found = await kept(); if (found) return found; } // the name changes with the content
  try {
    const fresh = await fetch(request);
    if (fresh.status === 200) event.waitUntil(keep(request, fresh.clone()).catch(() => { /* no room left */ }));
    return fresh.ok ? fresh : (await kept()) ?? fresh;
  } catch (error) {
    const found = await kept();
    if (found) return found;
    if (request.mode === 'navigate') return new Response(SORRY, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
    throw error;
  }
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const { method, url } = event.request;
  if (method === 'GET' && !event.request.headers.has('range') && (isOurs(url) || isForecast(url))) event.respondWith(answer(event));
});
// The first page loads before this file does. It sends the list of what it used.
self.addEventListener('message', (event) => {
  const list = Array.isArray(event.data) ? event.data.filter((url) => typeof url === 'string' && (isOurs(url) || isForecast(url))).slice(0, MOST) : [];
  event.waitUntil((async () => {
    const shelf = await caches.open(SHELF);
    for (const url of list) if (!(await shelf.match(url))) { try { const response = await fetch(url); if (response.status === 200) await keep(new Request(url), response); } catch { /* next time */ } }
  })());
});

// The bell. The message comes locked from supabase/functions/bell, and only this browser can open it.
self.addEventListener('push', (event) => {
  let say = {}; try { say = event.data.json(); } catch { /* a ring without words */ }
  event.waitUntil(self.registration.showNotification(say.title ?? 'Ajar', {
    body: say.body ?? 'Time to look at your windows.', tag: say.tag ?? 'bell', renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { room: say.room },
    actions: say.did ? [{ action: 'did', title: 'I did it' }] : [],
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close(); const { room } = event.notification.data ?? {};
  const to = new URL(event.action === 'did' && /^\w+$/.test(room) ? `home/#did=${room}` : 'home/', self.registration.scope).href;
  event.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((c) => isOurs(c.url));
    if (open && 'navigate' in open) { try { await open.focus(); await open.navigate(to); return; } catch { /* a page that does not listen to us yet */ } }
    await self.clients.openWindow(to);
  })());
});
