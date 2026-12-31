// Looks at every page at many sizes for things that people would call broken:
//   node tools/bugs.mjs [1440x900,390x844] [home,square]       (needs the built site on port 4173)
// Buttons under something else, words under a picture or over other words, words cut off or outside their box, scrolling sideways.
// Pictures of what it saw go to tools/out/bugs/.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = process.env.SITE ?? 'http://localhost:4173/';
const list = (text, all) => (text && text !== 'all' ? text.split(',') : all);
const sizes = list(process.argv[2], ['1920x1080', '1746x860', '1536x730', '1440x900', '1280x720', '1024x768', '768x1024', '390x844']);
const pages = list(process.argv[3], ['building', 'home', 'nursery', 'school', 'pharmacy', 'square', 'door']);
const day = process.env.DAY ?? 'toronto'; const out = 'tools/out/bugs';
await mkdir(out, { recursive: true });

/** Runs inside the page, for what is on the screen now. */
function look() {
  const found = []; const W = innerWidth; const H = innerHeight;
  const name = (el) => { if (!el) return 'nothing'; const c = typeof el.className === 'string' ? el.className : el.className?.baseVal ?? ''; return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + (c.trim() ? `.${c.trim().split(/\s+/).slice(0, 2).join('.')}` : ''); };
  const path = (el) => `${name(el.parentElement)} > ${name(el)}`;
  const say = (el) => (el.getAttribute?.('aria-label') || el.innerText || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 34);
  const seen = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }) && !el.closest('.sr, [inert], dialog:not([open])') && !(el.offsetWidth <= 1 && el.offsetHeight <= 1) && getComputedStyle(el).clipPath !== 'inset(50%)';
  const slides = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2) return true; return false; };
  const tilted = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.rotate !== 'none' && parseFloat(s.rotate)) return true; if (/matrix\((?!1, 0, 0, 1)/.test(s.transform)) return true; } return false; };
  const kin = (a, b) => a === b || a?.contains(b) || b?.contains(a) || (a?.closest?.('label') && a.closest('label') === b?.closest?.('label'));
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const painted = (el) => ['IMG', 'CANVAS', 'path', 'rect', 'circle', 'ellipse', 'image', 'text'].includes(el.tagName) || el.closest('button, a.btn') === el || (() => { const s = getComputedStyle(el); return s.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor); })();
  /** The first thing with a colour that lies over `el` at this point. */
  const over = (el, x, y) => { for (const hit of document.elementsFromPoint(x, y)) { if (kin(el, hit)) return null; if (shown(hit) && painted(hit)) return hit; } return null; };
  /** Rolled out of a list that scrolls by itself: it is not on the screen at all. */
  const rolled = (el, r) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (!/auto|scroll/.test(s.overflowY + s.overflowX)) continue; const b = e.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom || r.left < b.left || r.right > b.right) return true; } return false; };
  const floats = (el) => { for (let e = el; e; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; };
  const bar = document.querySelector('.tabs5'); const floor = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : H;

  // 1. Something lies over a button
  for (const el of document.querySelectorAll('a[href], button, input, select, textarea, summary, [role="slider"], [role="button"]')) {
    if (!seen(el) || el.disabled) continue;
    const r = el.getClientRects()[0]; if (!r || r.width < 6 || r.height < 6 || r.top < 0 || r.bottom > floor || r.left < 0 || r.right > W || rolled(el, r)) continue;
    const spots = [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.5, 0.2], [0.5, 0.8]].map(([x, y]) => document.elementFromPoint(r.left + r.width * x, r.top + r.height * y));
    const lost = spots.filter((hit) => hit && !kin(el, hit)); if (lost.length >= 2 && !floats(lost[0])) found.push(['covered', path(el), say(el), `by ${name(lost[0])}`, lost.length]);
  }
  // 2. Words
  const words = []; const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode; const text = node.data.trim(); const el = node.parentElement;
    if (text.length < 2 || !el || ['SCRIPT', 'STYLE', 'OPTION', 'NOSCRIPT'].includes(el.tagName) || !seen(el)) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (r.width > 5 && r.height > 5 && r.bottom > 0 && r.top < floor && !rolled(el, r)) words.push({ el, text: text.slice(0, 34), r });
  }
  const still = document.createElement('style'); still.textContent = '* { pointer-events: auto !important; } .grain, .smog, canvas { pointer-events: none !important; }'; document.head.append(still);
  for (const { el, text, r } of words) {
    if (r.left < -2 || r.right > W + 2) { if (!slides(el) && !el.closest('.pipes, .stop5')) found.push(['off the screen', path(el), text]); continue; }
    const size = parseFloat(getComputedStyle(el).fontSize) * (el.closest('svg') ? el.getBoundingClientRect().height / Math.max(1, el.getBBox?.().height ?? 1) : 1);
    if (size < 9.4 && !el.closest('.mini5, [aria-hidden="true"]')) found.push(['tiny', path(el), text, `${size.toFixed(1)} px`]);
    if (r.top < 0 || r.bottom > floor || floats(el)) continue;
    const hits = [0.12, 0.5, 0.88].map((x) => over(el, r.left + r.width * x, r.top + r.height / 2)).filter((hit) => hit && !(hit.closest('svg') && hit.closest('svg') === el.closest('svg')));
    if (hits.length && !floats(hits[0])) found.push(['words covered', path(el), text, `by ${name(hits[0])}`, floats(hits[0]) ? 'floating' : '']);
    // the nearest box with an edge or a colour of its own
    let box = el; while (box && box !== document.body) { const s = getComputedStyle(box); if (s.display !== 'inline' && (parseFloat(s.borderTopWidth) > 0 || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) || s.boxShadow !== 'none')) break; box = box.parentElement; }
    if (box && box !== document.body && !el.closest('svg')) { const b = box.getBoundingClientRect(); if (b.width > 8 && (r.left < b.left - 2 || r.right > b.right + 2 || r.top < b.top - 4 || r.bottom > b.bottom + 4) && getComputedStyle(box).rotate === 'none' && !/matrix/.test(getComputedStyle(box).transform)) found.push(['outside its box', path(el), text, name(box)]); }
  }
  still.remove();
  for (let i = 0; i < words.length; i += 1) for (let j = i + 1; j < words.length; j += 1) {
    const a = words[i]; const b = words[j]; if (a.el === b.el || floats(a.el) !== floats(b.el) || tilted(a.el) || tilted(b.el) || (slides(a.el) && a.el.closest('thead'))) continue;
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left); const [p, q] = [a.r.height * 0.2, b.r.height * 0.2]; const h = Math.min(a.r.bottom - p, b.r.bottom - q) - Math.max(a.r.top + p, b.r.top + q);
    if (w > 4 && h > Math.min(a.r.height, b.r.height) * 0.2) found.push(['words on words', path(a.el), a.text, `and ${b.text}`]);
  }
  // 3. Cut off
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el); if (!el.childNodes.length || !seen(el) || el.closest('svg')) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim().length > 1); const r = el.getBoundingClientRect(); if (!own || r.bottom < 0 || r.top > H) continue;
    if (/hidden|clip/.test(s.overflow) && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 4)) found.push(['cut off', path(el), say(el)]);
  }
  const pen = document.createElement('canvas').getContext('2d');
  for (const el of document.querySelectorAll('select, input[placeholder]')) {
    if (!seen(el)) continue; const s = getComputedStyle(el); pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const text = el.tagName === 'SELECT' ? el.selectedOptions[0]?.text ?? '' : el.placeholder; const room = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - (el.tagName === 'SELECT' && parseFloat(s.paddingRight) < 14 ? 18 : 0);
    if (pen.measureText(text).width > room + 1) found.push(['cut off', path(el), text]);
  }
  if (document.documentElement.scrollWidth > W + 1) found.push(['scrolls sideways', `${document.documentElement.scrollWidth} px`]);
  return found;
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const jobs = sizes.flatMap((size) => pages.map((page) => ({ size, page }))); let total = 0;
async function work({ size, page: name }) {
  const [width, height] = size.split('x').map(Number); const phone = width < 700;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await page.addInitScript(() => localStorage.setItem('ajar:guide:v1', '{"said":"no"}')); // Mr Petrov asks nobody here
  const lines = new Map(); page.on('pageerror', (e) => lines.set(`error ${e.message}`, 1));
  const reply = await page.goto(`${site}${name === 'building' ? '' : `${name}/`}#day=${day}`); if (reply.status() >= 400) { await page.close(); return; }
  await page.waitForTimeout(2600);
  const end = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0, i = 0; y < end; y += Math.round(height * 0.72), i += 1) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y); await page.waitForTimeout(260);
    for (const f of await page.evaluate(look)) { const key = f.slice(0, 4).join(' | '); if (!lines.has(key)) lines.set(key, i); }
    if (process.env.SHOTS) await page.screenshot({ path: `${out}/${name}-${size}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 70 });
  }
  total += lines.size; console.log(`\n== ${name} ${size}: ${lines.size}`); for (const [key, i] of lines) console.log(`  ${key}  [screen ${i}]`);
  await page.close();
}
const next = async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await work(job).catch((e) => console.log(job, e.message)); };
await Promise.all([next(), next(), next()]);
await browser.close(); console.log(`\n${total} to look at`);
