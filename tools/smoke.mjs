// Opens every page of the built site once, from top to bottom, and stops with an error if a script stumbles.
// Usage: node tools/smoke.mjs [address]   (needs npm run preview)
import { chromium } from 'playwright';

const site = process.argv[2] ?? 'http://localhost:4173/'; let bad = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
async function visit(path) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(site)) errors.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(() => localStorage.setItem('ajar:guide:v1', '{"said":"no"}'));
  await page.goto(`${site}${path}#day=toronto`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction((home) => document.readyState === 'complete' && (!home || document.querySelectorAll('.house .win').length === 24), path === '', { timeout: 15000 }).catch(() => errors.push('the house has no windows')); await page.waitForTimeout(2000);
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => { setTimeout(r, 90); }); } }); await page.waitForTimeout(500);
  console.log(`${errors.length ? 'FAIL' : 'ok  '} /${path} ${errors.join(' | ')}`); if (errors.length) bad += 1; await page.close();
}
const pages = ['', 'home/', 'nursery/', 'school/', 'pharmacy/', 'square/', 'door/', 'widget/']; const next = async () => { for (let p = pages.shift(); p !== undefined; p = pages.shift()) await visit(p); };
await Promise.all([next(), next()]); await browser.close(); process.exitCode = bad ? 1 : 0;
