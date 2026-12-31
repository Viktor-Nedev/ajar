// The live town and the list of the day with three visitors at once, against the stand-in (npm run try).
// Usage: node tools/try-town.mjs [street|list]   (without a word: both; a day in the game takes half a minute)
import { chromium } from 'playwright';

const only = process.argv[2]; const SITE = process.env.SITE ?? 'http://localhost:54330/'; const SHOTS = process.env.SHOTS; let failed = 0; const errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined }); const check = (what, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` ${more}`}`); if (!ok) failed += 1; };
const says = (page, text) => page.waitForFunction((x) => document.body.innerText.includes(x), text, { timeout: 6000 }).then(() => true, () => false);
const toMap = (page) => page.evaluate(() => document.querySelector('.ending .townmap').scrollIntoView({ block: 'center', behavior: 'instant' }));
async function person(path, face, size = { width: 1440, height: 900 }) {
  const page = await (await browser.newContext({ viewport: size })).newPage(); page.setDefaultTimeout(6000); page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('ajar:guide:v1', '{"said":"no"}'));
  if (face) await page.addInitScript((f) => { if (!localStorage.getItem('ajar:me:v1')) localStorage.setItem('ajar:me:v1', JSON.stringify({ nick: f.slice(0, 3), face: f })); }, face);
  await page.goto(SITE + (face ? 'door/' : path), { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(900);
  if (face) { await page.click('.plate7 [type=submit]'); await says(page, 'This is your door now.'); await page.goto(SITE + path, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(900); }
  return page;
}
if (only !== 'list') {
  const [ada, ben, guest] = await Promise.all([person('square/', [2, 4, 5, 0, 1, 3, 0, 0, 0, 2, 0, 5]), person('school/', [1, 1, 3, 2, 4, 1, 1, 0, 0, 0, 1, 2]), person('home/', null, { width: 390, height: 844 })]);
  for (const p of [ada, ben, guest]) await toMap(p); check('nobody is out before anybody wants to', await says(ada, 'Nobody else is out in the street right now.')); check('a guest may walk alone', await says(guest, 'Only you see this walk.'));
  await ada.click('.ending [data-street=out]'); check('Ada alone is told so', await says(ada, 'You are the only one out')); check('Ben sees her', await says(ben, '1 person is out')); check('so does the guest', await says(guest, '1 person is out'));
  check('Ben is not seen without his wish', !(await ada.locator('.ending .street9').innerText()).includes('1 other')); await ben.click('.ending [data-street=out]'); check('until he steps out', await says(ada, '1 other person is out'));
  check('nobody covers the name of a house', await ada.evaluate(() => [...document.querySelectorAll('.ending .crowd9 i')].every((i) => { const a = i.getBoundingClientRect(); return [...document.querySelectorAll('.ending .stop5__sign')].every((s) => { const b = s.getBoundingClientRect(); return a.bottom <= b.top + 1 || a.top >= b.bottom || a.right <= b.left || a.left >= b.right; }); }))); check('he stands at the school', await ada.locator('.ending [data-house=school] i').count() === 1); await ben.click('.town [data-hello="1"]'); check('a greeting is heard', await ada.waitForSelector('.ending [data-house=school] q', { timeout: 5000 }).then((x) => x.textContent(), () => '') === 'Fresh air!');
  if (SHOTS) { await Promise.all([ada, guest].map((p) => toMap(p))); await ada.click('.town [data-hello="0"]'); await ada.waitForTimeout(500); await ada.screenshot({ path: `${SHOTS}/street.png` }); await guest.screenshot({ path: `${SHOTS}/street-phone.png` }); }
  const where = (page) => page.evaluate(() => { const w = document.querySelector('.town .walker:not(.is-me)'); return w ? w.style.transform.match(/-?[\d.]+/g).map(Number) : null; });
  await ada.waitForSelector('.town .walker:not(.is-me)', { timeout: 6000 }).catch(() => {}); const before = await where(ada); check('Ada meets Ben in the street', Boolean(before)); await ben.keyboard.down('ArrowDown'); await ben.keyboard.down('ArrowLeft'); await ben.waitForTimeout(1100); await ben.keyboard.up('ArrowDown'); await ben.keyboard.up('ArrowLeft'); await ada.waitForTimeout(1600); const after = await where(ada);
  const real = await ben.evaluate(() => document.querySelector('.town .walker.is-me').style.transform.match(/-?[\d.]+/g).map(Number)); check('and sees where he walks', Math.hypot(after[0] - before[0], after[1] - before[1]) > 40 && Math.hypot(after[0] - real[0], after[1] - real[1]) < 12, JSON.stringify({ before, after, real }));
  await ben.click('.town [data-street=in]'); check('and back inside he is gone', await says(ada, 'You are the only one out'));
  await Promise.all([ada, ben, guest].map((p) => p.context().close()));
}

if (only !== 'street') {
  const eva = await person('door/', [2, 4, 5, 0, 1, 3, 0, 0, 0, 2, 0, 5]);
  await eva.goto(`${SITE}#day=toronto`, { waitUntil: 'domcontentloaded' }); await eva.waitForTimeout(2500); await eva.evaluate(() => document.querySelector('.day9').scrollIntoView({ block: 'center', behavior: 'instant' })); check('the list of the day is empty at first', await says(eva, 'The first place is free.'));
  await eva.click('.day9 [data-go]'); await eva.waitForTimeout(700); await eva.locator('[data-toy=angle]').evaluate((r) => { r.value = 22; r.dispatchEvent(new Event('input', { bubbles: true })); }); await eva.waitForSelector('.toy__end:not([hidden])', { timeout: 50000 }); check('a played day is on it', await says(eva, "Today's list, 1 player")); if (SHOTS) { await eva.waitForTimeout(600); await eva.screenshot({ path: `${SHOTS}/board.png` }); }
}
check('no page stumbled', errors.length === 0, errors.join(' | ')); await browser.close(); console.log(failed ? `${failed} failed` : 'all fine'); process.exitCode = failed ? 1 : 0;
