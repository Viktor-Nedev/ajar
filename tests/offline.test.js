// The site as an app on a phone, and what it does without a connection.
import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { loadForecast } from '../src/data/openmeteo.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('every page can be installed, and the icons exist', async () => {
  const app = JSON.parse(await read('public/manifest.webmanifest'));
  for (const icon of app.icons) await access(new URL(`public/${icon.src}`, root));
  for (const page of ['', 'home/', 'nursery/', 'school/', 'pharmacy/', 'square/']) {
    assert.match(await read(`${page}index.html`), new RegExp(`rel="manifest" href="${page ? '../' : './'}manifest.webmanifest"`), page || 'building');
  }
});

/** The worker with a shelf in memory and a network that can be switched off. */
async function worker() {
  const shelf = new Map(); const on = {}; const net = { up: true, status: 200, asked: [] };
  const key = (r) => r.url ?? r;
  const box = {
    keys: async () => [...shelf.keys()].map((url) => ({ url })), delete: async (r) => shelf.delete(key(r)),
    match: async (r) => shelf.get(key(r))?.clone(), put: async (r, response) => { shelf.delete(key(r)); shelf.set(key(r), response); },
  };
  const context = {
    self: { registration: { scope: 'https://ajar.test/' }, addEventListener: (name, f) => { on[name] = f; }, skipWaiting() {}, clients: { claim() {} } },
    caches: { open: async () => box }, Response, Request, Date, String, Math, Promise, Array,
    fetch: async (r) => { net.asked.push(key(r)); if (!net.up) throw new TypeError('no connection'); return new Response(`{"n":${net.asked.length}}`, { status: net.status }); },
  };
  vm.runInNewContext(await read('public/sw.js'), context);
  const ask = async (url, mode = 'cors') => {
    let said; const later = [];
    on.fetch({ request: { url, mode, method: 'GET', headers: new Headers() }, respondWith: (p) => { said = p; }, waitUntil: (p) => later.push(p) });
    const response = await said; await Promise.all(later); return response;
  };
  return { ask, net, shelf };
}
const FORECAST = 'https://api.open-meteo.com/v1/forecast?latitude=42.7';

test('with a connection the forecast is always a new one', async () => {
  const { ask, net } = await worker();
  await ask(FORECAST); const second = await ask(FORECAST);
  assert.equal(net.asked.length, 2); assert.equal(second.headers.get('x-ajar-kept'), null);
});

test('without a connection, or with a tired weather service, the last forecast comes back with its age', async () => {
  for (const break_ of [(net) => { net.up = false; }, (net) => { net.status = 429; }]) {
    const { ask, net } = await worker();
    await ask(FORECAST); break_(net);
    const old = await ask(FORECAST);
    assert.equal(old.status, 200); assert.ok(Date.now() - Number(old.headers.get('x-ajar-kept')) < 5000);
  }
});

test('files with a fixed name are asked for once, pages every time', async () => {
  const { ask, net } = await worker();
  for (let i = 0; i < 2; i++) { await ask('https://ajar.test/assets/a-1234.js'); await ask('https://ajar.test/', 'navigate'); }
  assert.deepEqual(net.asked, ['https://ajar.test/assets/a-1234.js', 'https://ajar.test/', 'https://ajar.test/']);
});

test('a page that was never opened says so', async () => {
  const { ask, net } = await worker(); net.up = false;
  const page = await ask('https://ajar.test/square/', 'navigate');
  assert.equal(page.status, 503); assert.match(await page.text(), /Back to the building/);
});

test('past days, sensors and strangers are left alone', async () => {
  const { ask, shelf } = await worker();
  for (const url of [`${FORECAST}&start_date=2026-01-01`, 'https://data.sensor.community/x', 'https://example.org/']) assert.equal(await ask(url), undefined);
  assert.equal(shelf.size, 0);
});

test('a kept forecast says when it came', async (t) => {
  const file = JSON.parse(await read('src/data/replay/sofia.json'));
  t.mock.method(globalThis, 'fetch', async (url) => new Response(JSON.stringify(String(url).includes('air-quality') ? file.air : file.weather), { headers: String(url).includes('air-quality') ? { 'x-ajar-kept': '1700000000000' } : {} }));
  assert.equal((await loadForecast({ lat: 42.7, lon: 23.3 })).kept, 1700000000000);
});
