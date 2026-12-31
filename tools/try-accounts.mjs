// Two people, three browsers, one database that is only pretended (tools/fake-base.mjs): move in, start a family, come in with
// a code, see each other's windows, ring, make a key, open the door elsewhere, delete everything.
// Usage: npm run try, and in a second terminal: node tools/try-accounts.mjs
import { chromium } from 'playwright';

const SITE = process.env.SITE ?? 'http://localhost:54330/'; const SHOTS = process.env.SHOTS; let failed = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const all = async () => (await fetch(`${SITE}__all`)).json();
function check(what, ok, more = '') { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` ${more}`}`); if (!ok) failed += 1; }
const errors = [];
async function person(path = 'door/', size = { width: 1440, height: 900 }) {
  const page = await (await browser.newContext({ viewport: size, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); page.setDefaultTimeout(6000);
  await page.addInitScript(() => localStorage.setItem('ajar:guide:v1', '{"said":"no"}'));
  page.on('pageerror', (e) => errors.push(e.message)); await page.goto(SITE + path, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('.lift__me', { state: 'attached' }); await page.waitForTimeout(700); return page;
}
const shot = async (page, name, selector) => { if (!SHOTS) return; if (selector) await page.locator(selector).first().evaluate((x) => x.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(900); await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const says = (page, text) => page.waitForFunction((x) => document.body.innerText.includes(x), text, { timeout: 6000 }).then(() => true, () => false);
const until = async (test) => { for (let i = 0; i < 20; i += 1) { if (test(await all())) return true; await new Promise((r) => { setTimeout(r, 300); }); } return false; };

const maya = await person(); const leo = await person('door/', { width: 390, height: 844 });
await maya.fill('#name7', 'Maya'); await maya.click('.plate7 [type=submit]'); check('Maya moves in with one click', await says(maya, 'This is your door now.'));
let db = await all(); check('the database knows her name and face', db.profiles.length === 1 && db.profiles[0].name === 'Maya' && db.profiles[0].avatar.length === 12, JSON.stringify(db.profiles)); check('and nothing about her home', db.homes.length === 0);

await maya.fill('.kin9 [data-do=start] [name=name]', 'The Millers'); await maya.click('.kin9 [data-do=start] button'); await maya.waitForSelector('.slip9__big'); await maya.waitForFunction(() => /\w{4} \w{4}/.test(document.querySelector('.slip9__big').textContent));
const code = await maya.textContent('.slip9__big'); check('a family gets a code', /^[A-Z2-9]{4} [A-Z2-9]{4}$/.test(code), code);
await maya.click('[data-do=copy]'); await maya.waitForTimeout(400); const invitation = await maya.evaluate(() => navigator.clipboard.readText()); check('the invitation carries a link', invitation.includes(`#join=${code.replace(' ', '')}`), invitation);

await leo.fill('.kin9 [data-do=join] [name=who]', 'Leo'); await leo.fill('.kin9 [data-do=join] [name=code]', 'AAAA BBBB'); await leo.click('.kin9 [data-do=join] button'); check('a wrong code opens nothing', await says(leo, 'This code opens nothing.'));
await leo.fill('.kin9 [data-do=join] [name=code]', code.toLowerCase()); await leo.click('.kin9 [data-do=join] button'); check('the right one does', await says(leo, 'The Millers')); check('Leo sees Maya', await says(leo, 'Maya'));
await leo.locator('.cal8__done button').click(); check('Leo airs, the database hears it', await until((x) => x.airings.length === 1 && x.airings[0].group_id));
check('Maya sees it without touching anything', await says(maya, 'Leo aired the bedroom')); await shot(maya, 'family', '.row9'); await shot(leo, 'family-phone', '.row9');
await maya.locator('.door9', { hasText: 'Leo' }).locator('[data-do=ring]').click(); check('Maya rings at Leo', await says(maya, 'The bell rang at Leo.')); await maya.locator('.door9', { hasText: 'Leo' }).locator('[data-do=ring]').click(); check('but not twice', await says(maya, 'a moment ago'));
await leo.locator('.done8__undo').first().click(); check('Leo takes it back everywhere', await until((x) => x.airings.length === 0));

await maya.locator('.cal8__done button').click(); await maya.fill('[data-key=make] [name=email]', 'maya@example.com'); await maya.fill('[data-key=make] [name=password]', 'a-long-window-1'); await maya.click('[data-key=make] button'); check('Maya makes a key', await says(maya, 'The key fits.')); await shot(maya, 'keys', '.keys7');
await maya.check('[name=carry]'); check('her home travels only after she asks', await until((x) => x.homes.length === 1));
const phone = await person('door/'); await phone.fill('[data-key=come] [name=email]', 'maya@example.com'); await phone.fill('[data-key=come] [name=password]', 'wrong'); await phone.click('[data-key=come] button'); check('a wrong password is refused', await says(phone, 'do not fit together'));
await phone.fill('[data-key=come] [name=password]', 'a-long-window-1'); await phone.click('[data-key=come] button'); check('the key opens the door on another device', await says(phone, 'This door opens with maya@example.com')); check('with her family', await says(phone, 'The Millers')); check('and her calendar', (await phone.evaluate(() => JSON.parse(localStorage['ajar:log:v1'] ?? '[]').length)) === 1);
await leo.fill('[data-key=make] [name=email]', 'maya@example.com'); await leo.fill('[data-key=make] [name=password]', 'another-window-2'); await leo.click('[data-key=make] button'); check('nobody gets a key for an email that is taken', await says(leo, 'already has a key'));

const teacher = await person('school/'); await teacher.fill('.log9 [data-do=start] [name=name]', '5B'); await teacher.click('.log9 [data-do=start] button'); await teacher.waitForFunction(() => /\w{4} \w{4}/.test(document.querySelector('.log9 .slip9__big')?.textContent));
const board = await teacher.textContent('.log9 .slip9__big'); await leo.goto(`${SITE}school/#join=${board.replace(' ', '')}`); await leo.waitForTimeout(1200); await leo.click('.log9 [data-do=join] button'); check('Leo joins the class through a link', await says(leo, '5B'));
await leo.fill('[name=ppm9]', '1840'); await leo.locator('.log9__done button').click(); check('the reading reaches the logbook of the teacher', await says(teacher, '1,840 ppm')); check('the teacher sees a nickname only', !(await teacher.locator('.log9').innerText()).includes('Leo')); await shot(teacher, 'class', '.log9__grid'); await shot(teacher, 'class-people', '.log9 .post9'); await shot(leo, 'class-phone', '.log9__grid');

await maya.click('[data-out=delete]'); await maya.click('.sure7 [value=yes]'); await maya.waitForTimeout(1500); db = await all(); check('Maya deletes everything, her family closes', db.users === 2 && !db.groups.some((g) => g.name === 'The Millers') && !db.profiles.some((p) => p.name === 'Maya') && db.homes.length === 0, JSON.stringify([db.users, db.groups, db.homes])); check('this browser forgets her too', (await maya.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('ajar:') && localStorage[k].includes('Maya')).length)) === 0);
await phone.reload(); await phone.waitForTimeout(1800); check('the other device becomes a guest', await phone.evaluate(() => !JSON.parse(localStorage['ajar:me:v1']).user));
check('no page stumbled', errors.length === 0, errors.join(' | ')); await browser.close(); console.log(failed ? `${failed} failed` : 'all fine'); process.exitCode = failed ? 1 : 0;
