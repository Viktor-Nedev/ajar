// Takes screenshots down the page, and reports console errors, missing files and sideways scroll.
// node tools/shots.mjs [url] [--only 1440x900] [--stops 9] [--from .selector] [--calm]
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const option = (name, or) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
const url = args[0]?.startsWith('http') ? args[0] : 'http://localhost:4173/';
const sizes = option('only') ? [option('only')] : ['1440x900', '390x844'];
const stops = Number(option('stops', 9));
const out = 'tools/out';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
await Promise.all(sizes.map(async (size) => {
  const [width, height] = size.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, deviceScaleFactor: 1, reducedMotion: args.includes('--calm') ? 'reduce' : 'no-preference' });
  await page.addInitScript(() => localStorage.setItem('ajar:guide:v1', '{"said":"no"}'));
  const problems = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.stack));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(4200);
  await page.screenshot({ path: `${out}/${size}-00.png` });
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let i = 1; i <= stops; i++) {
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), (total * i) / stops);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${size}-${String(i).padStart(2, '0')}.png` });
  }
  const sideways = await page.evaluate((w) => Math.max(document.documentElement.scrollWidth, innerWidth) - w, width);
  console.log(size, 'height', total + height, 'sideways', sideways, problems.length ? problems : 'no problems');
}));
await browser.close();
