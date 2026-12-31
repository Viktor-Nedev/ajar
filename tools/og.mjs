// The picture that appears when somebody shares the link: node tools/og.mjs [url]
import { chromium } from 'playwright';

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.addInitScript(() => localStorage.setItem('ajar:guide:v1', '{"said":"no"}')); // Mr Petrov asks nobody here
await page.goto(`${process.argv[2] ?? 'http://localhost:4173/'}#day=athens`);
await page.waitForTimeout(1500);
await page.addStyleTag({ content: `.lift, .bell, .now, .hero__days, .hero__status, .sun__tag, .hero__sub { display: none !important; }
  .hero__stage { min-height: 0 !important; --t: 300px !important; --hw: 404px !important; --street: 44px !important; }
  .hero__copy { top: 330px !important; width: 480px !important; } .hero__tagline { font-size: 74px !important; line-height: 1.04 !important; }
  .house { right: 86px !important; } .street__lamp { left: 560px !important; } .street__tree { right: -10px !important; }` });
await page.evaluate(() => document.querySelectorAll('.win')[0].click());
await page.waitForTimeout(1200);
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 88 });
await browser.close();
