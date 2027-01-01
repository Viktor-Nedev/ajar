// The pictures in the README: node tools/screens.mjs [name ...]   (needs the built site on port 4173)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = 'http://localhost:4173/'; const only = process.argv.slice(2);
await mkdir('docs/screens', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const to = (page, selector, up = 0) => page.evaluate(([s, d]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - d, behavior: 'instant' }), [selector, up]);

async function shot(name, path, [width, height], act) {
  if (only.length && !only.includes(name)) return;
  const phone = width < 700; const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone });
  await page.addInitScript(() => localStorage.setItem('ajar:guide:v1', '{"said":"no"}'));
  page.on('pageerror', (e) => console.log(name, e.message));
  await page.goto(site + path); await page.waitForTimeout(3600); await act?.(page); await page.waitForTimeout(1300);
  await page.screenshot({ path: `docs/screens/${name}.jpg`, type: 'jpeg', quality: 82 }); await page.close(); console.log(name);
}
const wide = [1440, 860];
const all = [
  () => shot('night', '#day=athens', [1440, 810], (p) => p.evaluate(() => document.querySelectorAll('.house .win')[15].click())),
  () => shot('window', '#day=toronto', wide, async (p) => { await to(p, '.toy__stage', 150); await p.waitForTimeout(500); await p.click('[data-hold="you"]'); await p.locator('.toy input[type="range"]').first().evaluate((el) => { el.value = String(Number(el.max || 100) * 0.7); el.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(6200); }),
  () => shot('neighbours', '#day=athens', wide, async (p) => { await to(p, '.saying', 40); await p.waitForTimeout(700); await p.locator('.door').nth(1).click({ position: { x: 90, y: 90 } }); await p.waitForTimeout(1200); await to(p, '.saying', 40); }),
  () => shot('room', '#day=toronto', wide, async (p) => { await to(p, '.bedroom', 20); await p.waitForTimeout(500); await p.click('[data-try=laundry]'); }),
  () => shot('card', '#day=athens&profile=older&level=top&away=0', wide, async (p) => { await to(p, '.fridge', 34); await p.waitForTimeout(1900); await p.click('.magnet[data-lang=pl]'); }),
  () => shot('calendar', '#day=toronto', wide, async (p) => { await to(p, '.alma', 60); await p.waitForTimeout(900); }),
  () => shot('cellar', '#day=toronto', wide, async (p) => { await to(p, '.rig', 60); await p.waitForTimeout(1200); await p.click('[data-moment="1"]'); }),
  ...['home', 'nursery', 'school', 'pharmacy', 'square'].map((name) => () => shot(name, `${name}/#day=toronto`, wide)),
  () => shot('claim', 'school/#day=toronto', wide, async (p) => { await to(p, '.claim__grid', 60); await p.fill('[name=said]', 'Put a blanket over the pram, it keeps the sun away'); await p.press('[name=said]', 'Enter'); }),
  () => shot('week', 'nursery/#day=toronto', wide, async (p) => { await to(p, '.week5__grid', 60); await p.click('.week5 [data-tongue=es]'); }),
  () => shot('door', 'door/#day=toronto', wide, async (p) => { await p.evaluate(() => { localStorage.setItem('ajar:me:v1', JSON.stringify({ name: 'Maya', nick: [0, 0, 42], face: [2, 4, 5, 0, 1, 3, 0, 0, 0, 2, 0, 5], since: '2026-12-20' })); }); await p.reload(); await p.waitForTimeout(3600); }),
  () => shot('town', 'home/#day=athens', wide, async (p) => { await p.click('.lift__town'); await p.waitForTimeout(1800); await p.click('.town [data-street=out]'); await p.waitForTimeout(2600); }),
  () => shot('guide', '#day=toronto', wide, async (p) => { await p.click('.lift__guide'); await p.waitForTimeout(1500); await p.click('[data-g-next]'); await p.waitForTimeout(1500); }),
  () => shot('phone', '#day=toronto', [390, 844]),
];
// Two at a time, so that the animations keep their pace.
const next = async () => { for (let job = all.shift(); job; job = all.shift()) await job(); };
await Promise.all([next(), next()]);
await browser.close();
