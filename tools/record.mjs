// Records the demo video from the running site: real clicks and real data, with the words of docs/video-script.md under the picture.
//   npm run build && npm run preview
//   CHROME_PATH=/path/to/chrome node tools/record.mjs              all scenes, then the film
//   CHROME_PATH=/path/to/chrome node tools/record.mjs claim reach  only these scenes again
//   node tools/record.mjs join                                    the recorded scenes and voices, nothing new recorded
// A voice goes to video/voice/<scene>.m4a, or any other sound a phone makes. The scene is then as long as the voice, and every line starts where the
// speaker takes a breath. Without a voice each line stays as long as somebody needs to say it, and the film has only its words.
// Needs ffmpeg. Frames go to .cache/film and are deleted once a scene is encoded.
import { execFile, spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { cpus } from 'node:os';
import { promisify } from 'node:util';
import { chromium } from 'playwright';
import { SCRIPT } from './film-words.mjs';

const SITE = process.env.SITE ?? 'http://localhost:4173/';
const DIR = '.cache/film'; const VOICE = 'video/voice';
const [W, H, PAGE] = [1600, 900, 784]; // the frame, and the part of it that shows the site
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const run = promisify(execFile);

const SHELL = (css) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${css}"><style>
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #16213a; }
  iframe { position: absolute; inset: 0 0 auto; width: ${W}px; height: ${PAGE}px; border: 0; } iframe.on { z-index: 1; } iframe { transform-origin: 0 0; transition: transform 1.1s cubic-bezier(.45, 0, .2, 1); } .leaf { z-index: 2; } .strip { z-index: 3; }
  .strip { position: absolute; inset: ${PAGE}px 0 0; background: #16213a; border-top: 5px solid #c9a24a; display: grid; place-items: center; }
  .strip p { margin: 0; padding: 0 60px; color: #fbf3df; font: 800 41px/1.08 'Sofia Sans Condensed Variable'; text-align: center; text-wrap: balance; transition: opacity .28s, translate .28s; }
  .strip p.off { opacity: 0; translate: 0 12px; } .strip b { color: #ffc45c; font-weight: 850; }
  .leaf { position: absolute; top: 0; height: ${PAGE}px; width: 50.2%; background: repeating-linear-gradient(180deg, #1b4794 0 34px, #17397a 34px 38px, #2a62b8 38px 41px); box-shadow: inset 0 0 0 12px #16213a22; transition: transform .52s cubic-bezier(.7, 0, .2, 1); z-index: 5; }
  .leaf.l { left: 0; transform-origin: 0 50%; } .leaf.r { right: 0; transform-origin: 100% 50%; }
  .open .leaf { transform: scaleX(0); }
  .hand, .leaf { pointer-events: none; }
  .hand { position: absolute; left: 0; top: 0; width: 34px; height: 42px; z-index: 4; filter: drop-shadow(0 3px 4px #0006); transition: opacity .3s; } .hand.off { opacity: 0; }
  .hand i { position: absolute; left: -17px; top: -17px; width: 38px; height: 38px; border-radius: 50%; border: 4px solid #ffc45c; opacity: 0; } .hand.tap i { animation: tap .45s; }
  @keyframes tap { 0% { opacity: 1; scale: .3; } 100% { opacity: 0; scale: 1.5; } }
</style><div class="leaf l"></div><div class="leaf r"></div>
<div class="hand off"><i></i><svg viewBox="0 0 34 42" width="34" height="42"><path d="M3 2v30l8-7 5 13 6-3-5-12h11z" fill="#fff" stroke="#16213a" stroke-width="2.6" stroke-linejoin="round"/></svg></div>
<div class="strip"><p class="off"></p></div>`;

/** A stage with one page on it, and helpers that act like a calm person with a mouse. */
async function makeStage(browser, name) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.addInitScript(() => localStorage.setItem('ajar:guide:v1', '{"said":"no"}'));
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => console.log(name, 'page error:', e.message));
  const html = await (await fetch(SITE)).text();
  const css = new URL(html.match(/href="([^"]+\.css)"/)[1], SITE).href;
  await page.route('**/__film', (route) => route.fulfill({ contentType: 'text/html', body: SHELL(css) }));
  await page.goto(new URL('__film', SITE).href);
  await page.evaluate(() => Promise.all(['800', '850'].map((w) => document.fonts.load(`${w} 41px 'Sofia Sans Condensed Variable'`, 'Aя°µ'))));
  const site = page.frames()[0];
  const cdp = await page.context().newCDPSession(page);
  const frames = []; const writes = []; let rolling = false; let from = 0;
  await rm(`${DIR}/${name}`, { recursive: true, force: true });
  await mkdir(`${DIR}/${name}`, { recursive: true });
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    if (!rolling) return;
    const file = `${String(frames.length).padStart(5, '0')}.jpg`;
    frames.push({ file, at: metadata.timestamp });
    writes.push(writeFile(`${DIR}/${name}/${file}`, Buffer.from(data, 'base64')));
  });
  let [mx, my] = [W * 0.6, PAGE * 0.7];
  let on = 0; const frame = () => page.frames().find((f) => f.name() === `f${on}`);
  const place = (x, y) => page.evaluate(([a, b]) => { document.querySelector('.hand').style.transform = `translate(${a}px, ${b}px)`; }, [x, y]);
  const s = {
    page, wait, frame,
    /** All the pages of a scene are opened before the camera rolls, one behind the other. */
    async open(paths, prepare = []) {
      await page.evaluate(([list, root]) => { list.forEach((path, i) => { const f = Object.assign(document.createElement('iframe'), { name: `f${i}`, className: i ? '' : 'on' }); f.src = root + path; document.body.prepend(f); }); }, [[paths].flat(), SITE]);
      await wait(4200); for (const [i, ready] of prepare.entries()) { on = i; await ready?.(s); } on = 0; await wait(900);
    },
    /** The shutters close and open again, and another page stands behind them. */
    async go(i) { on = i; await page.evaluate((n) => { const b = document.body; document.querySelector('.hand').classList.add('off'); b.classList.remove('open'); setTimeout(() => { document.querySelectorAll('iframe').forEach((f) => f.classList.toggle('on', f.name === `f${n}`)); b.classList.add('open'); }, 560); }, i); await wait(900); },
    /** Put the page somewhere before the camera rolls. */
    async at(selector, dy = 0) { await frame().evaluate(([q, d]) => { scrollTo({ top: document.querySelector(q).getBoundingClientRect().top + scrollY + d, behavior: 'instant' }); }, [selector, dy]); await wait(900); },
    async roll() { await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W, maxHeight: H }); rolling = true; from = Date.now(); await wait(120); await page.evaluate(() => document.body.classList.add('open')); },
    async cut() { await page.evaluate(() => { document.body.classList.remove('open'); document.querySelector('.hand').classList.add('off'); document.querySelector('.strip p').classList.add('off'); }); await wait(640); rolling = false; await cdp.send('Page.stopScreencast'); console.log(name, `${((Date.now() - from) / 1000).toFixed(1)} s,`, frames.length, 'frames'); },
    async say(text, ms = 0) { await page.evaluate((t) => { const p = document.querySelector('.strip p'); p.classList.add('off'); setTimeout(() => { p.innerHTML = t; p.classList.remove('off'); }, p.textContent ? 290 : 0); }, text); await wait(ms); },
    async move(x, y, ms = 700) {
      await page.evaluate(() => document.querySelector('.hand').classList.remove('off'));
      const [x0, y0] = [mx, my]; const start = Date.now();
      for (;;) {
        const t = Math.min(1, (Date.now() - start) / ms); const e = t * t * (3 - 2 * t);
        mx = x0 + (x - x0) * e; my = y0 + (y - y0) * e;
        await Promise.all([page.mouse.move(mx, my), place(mx, my)]);
        if (t === 1) break; await wait(12);
      }
    },
    async spot(selector, [fx, fy] = [0.5, 0.5], n = 0) { const b = await frame().locator(selector).nth(n).boundingBox(); return [b.x + b.width * fx, b.y + b.height * fy]; },
    async to(selector, part, ms, n) { await s.move(...await s.spot(selector, part, n), ms); },
    async click(selector, { part, ms = 800, n } = {}) { await s.to(selector, part, ms, n); await page.evaluate(() => { const h = document.querySelector('.hand'); h.classList.remove('tap'); void h.offsetWidth; h.classList.add('tap'); }); await page.mouse.down(); await wait(70); await page.mouse.up(); },
    async scroll(dy, ms) { await frame().evaluate(([d, t]) => new Promise((done) => { const y0 = scrollY; const t0 = performance.now(); const go = (now) => { const p = Math.min(1, Math.max(0, (now - t0) / t)); scrollTo(0, y0 + d * (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)); if (p < 1) requestAnimationFrame(go); else done(); }; requestAnimationFrame(go); }), [dy, ms]); },
    /** The camera goes closer to a part of the page, or back again. */
    async zoom(selector, scale = 1, [fx, fy] = [0.5, 0.5]) {
      if (!selector) { await page.evaluate((n) => { document.querySelector(`iframe[name=f${n}]`).style.transform = ''; }, on); return; }
      const r = await frame().evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }, selector);
      const [x, y] = [W / 2 - (r[0] + r[2] * fx) * scale, PAGE / 2 - (r[1] + r[3] * fy) * scale].map((v, i) => Math.min(0, Math.max((i ? PAGE : W) * (1 - scale), v)));
      await page.evaluate(([n, t]) => { document.querySelector(`iframe[name=f${n}]`).style.transform = t; }, [on, `translate(${x}px, ${y}px) scale(${scale})`]);
    },
    hide: () => page.evaluate(() => document.querySelector('.hand').classList.add('off')),
    async encode() {
      await Promise.all(writes);
      const list = frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, (frames[i + 1]?.at ?? f.at + 0.04) - f.at).toFixed(5)}`).join('\n');
      await writeFile(`${DIR}/${name}/list.txt`, `${list}\nfile '${frames.at(-1).file}'\n`);
      await page.close();
      return async () => { // later, so that the encoder does not make the next scene stutter
        await ffmpeg(['-f', 'concat', '-i', `${DIR}/${name}/list.txt`, '-vf', 'fps=30,scale=1920:1080:flags=bicubic,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', `${DIR}/${name}.mp4`]);
        await rm(`${DIR}/${name}`, { recursive: true, force: true });
      };
    },
  };
  return s;
}

/** Other programs make the film stutter, so each scene waits for a quiet moment (at most half a minute). */
async function quiet() {
  const times = () => cpus().reduce((a, { times: t }) => [a[0] + t.idle, a[1] + t.idle + t.user + t.sys + t.nice + t.irq], [0, 0]);
  for (let i = 0; i < 20; i++) {
    const a = times(); await wait(1500); const b = times();
    if ((b[0] - a[0]) / (b[1] - a[1]) > 0.72) return;
  }
  console.log('The computer is busy, this scene may stutter');
}

function ffmpeg(args) {
  return new Promise((done, fail) => {
    spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
      .on('error', fail).on('close', (code) => (code ? fail(new Error('ffmpeg failed')) : done()));
  });
}

/** What is done while a line is spoken. `s.left()` says how many milliseconds of the line remain. */
const SCENES = {
  smoke: {
    open: (s) => s.open('#day=toronto&away=0'), ready: (s) => s.frame().locator('.house .win').nth(0).click(), // the day runs by itself until somebody picks an hour
    acts: [
      (s) => s.move(980, 420, 1500),
      async (s) => { await s.click('.house .win', { n: 1, ms: 700 }); await s.zoom('.now', 1.9); },
      async (s) => { await s.zoom(); const step = Math.max(110, s.left() / 13); for (const i of [2, 3, 4, 5, 6, 7, 8]) await s.to('.house .win', [0.5, 0.5], step, i); await s.click('.house .win', { n: 9, ms: step }); await s.zoom('.now', 1.9); },
      (s) => s.hide(),
      (s) => s.zoom(),
    ], after: 900,
  },
  room: {
    open: (s) => s.open('#day=toronto&away=0', [async (t) => { await t.frame().locator('.house .win').nth(6).click(); await t.at('.toy__stage', -108); await t.frame().locator('[data-hold="you"]').click(); await t.frame().locator('.toy [data-get="pause"], .toy button:has-text("Pause")').first().click(); await t.frame().evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); }]),
    acts: [
      null,
      async (s) => { const b = await s.spot('.toy__stage', [0.5, 0]); await s.scroll(b[1] - 108, Math.min(2400, s.left() - 1000)); await s.zoom('.toy__stage', 1.2, [0.5, 0.62]); await wait(1150); },
      async (s) => { const [x, y] = await s.spot('.toy__grab'); await s.move(x, y, 700); await s.page.mouse.down(); await s.move(x + 130, y + 80, 900); await wait(s.left() - 200); await s.page.mouse.up(); },
      async (s) => { await s.click('[data-hold="ajar"]', { ms: 600 }); await s.hide(); },
    ], after: 4200,
  },
  nursery: {
    open: (s) => s.open(['nursery/#day=toronto', 'nursery/#day=toronto', 'nursery/#day=toronto'], [null, async (t) => { await t.at('.trio__tabs', -40); await t.zoom('.trio__panel', 1.3, [0.5, 0.35]); }, async (t) => { await t.at('.week5__grid', -50); await t.zoom('.week5__grid', 1.34, [0.5, 0.3]); }]),
    acts: [
      (s) => s.move(900, 560, 1400),
      async (s) => { await s.zoom('.check5', 1.42, [1.35, 0.4]); await wait(1150); await s.click('[data-check="cord"]', { ms: 500 }); await wait(s.left() * 0.35); await s.click('[data-fix]', { ms: 500 }); },
      async (s) => { await s.go(1); await s.click('.trio__tabs button', { n: 0, ms: 300 }); await wait(Math.max(0, s.left() - 900)); await s.click('.trio__tabs button', { n: 1, ms: 400 }); },
      async (s) => { await s.go(2); for (const t of ['es', 'de', 'en']) { await s.click(`.week5 [data-tongue=${t}]`, { ms: 380 }); await wait(Math.max(120, s.left() / 6)); } },
    ],
  },
  claim: {
    open: (s) => s.open('school/#day=toronto', [async (t) => { await t.at('.claim__grid', -50); await t.zoom('.claim__grid', 1.36, [0.5, 0.3]); }]),
    acts: [
      (s) => s.move(900, 700, 1200),
      async (s) => { await s.click('[name=said]', { part: [0.3, 0.5], ms: 500 }); await s.frame().locator('[name=said]').pressSequentially('Put a blanket over the pram', { delay: Math.min(60, Math.max(20, (s.left() - 300) / 30)) }); },
      async (s) => { await s.click('.chat__form button', { ms: 400 }); await wait(s.left() * 0.35); await s.to('.verdict__who a', [0.5, 0.5], 700); },
      async (s) => { for (const t of ['es', 'de', 'fr', 'en']) { await s.click(`.claim [data-tongue=${t}]`, { ms: 300 }); await wait(Math.max(60, s.left() / 8)); } await s.click('[data-send]', { ms: 450 }); },
    ],
  },
  reach: {
    open: (s) => s.open(['pharmacy/#day=athens', 'pharmacy/#day=athens', 'nursery/#day=toronto', 'school/#day=toronto'], [null, async (t) => { await t.at('.sheets .wrap', -40); await t.zoom('.sheets .wrap', 1.22, [0.5, 0.45]); }, async (t) => { await t.at('.week5__grid', -50); await t.zoom('.week5__grid', 1.34, [0.5, 0.3]); await t.frame().locator('[name=copies]').selectOption('30'); }, async (t) => { await t.at('.rota__form', -46); await t.zoom('.rota__grid', 1.2, [0.5, 0.45]); }]),
    acts: [
      async (s) => { await wait(s.left() * 0.3); await s.click('[data-drawer="es"]', { ms: 900 }); await wait(300); await s.zoom('.shop__card', 1.7, [0.5, 0.5]); },
      async (s) => { await s.go(1); for (const n of [7, 9, 5]) { const b = s.frame().locator('.sheets button:has-text("+")'); await s.click('.sheets button:has-text("+")', { n: Math.min(n, (await b.count()) - 1), ms: 380 }); await wait(Math.max(60, s.left() / 8)); } },
      async (s) => { await s.go(2); await s.to('[name=copies]', [0.5, 0.5], 500); await s.to('[data-week]', [0.5, 0.5], 500); },
      async (s) => { await s.go(3); await s.to('.sheet5', [0.4, 0.3], 600); },
    ],
  },
  proof: {
    open: (s) => s.open(['#day=toronto', '#day=toronto', '#day=toronto'], [async (t) => { await t.at('.alma', -40); await t.at('.alma', -40); await t.zoom('.alma', 1.3, [0.5, 0.42]); }, async (t) => { await t.at('.board', -60); await t.at('.board', -60); await t.zoom('.board', 1.3, [0.5, 0.3]); }, async (t) => { await t.at('.intercom', -40); await t.at('.intercom', -40); await t.frame().locator('.intercom button:has-text("Has this been tested on people?")').first().evaluate((b) => b.click()); await t.zoom('.ask', 1.16, [0.5, 0.42]); }]),
    acts: [
      async (s) => { const d = s.frame().locator('.alma__months button'); for (const n of [3, 12, 17]) { await s.click('.alma__months button', { n: Math.min(n, (await d.count()) - 1), ms: 420 }); await wait(Math.max(80, s.left() / 6)); } },
      async (s) => { await s.go(1); await s.to('[data-bars="dust"] h3', [0.5, 0.5], 800); },
      async (s) => { await s.scroll(250, 900); await s.to('.pin:has-text("When it does not help")', [0.5, 0.85], 600); },
      (s) => s.go(2),
    ],
  },
  finale: {
    open: (s) => s.open(['square/#at=43.70,-79.42&name=Toronto', '#day=athens', '#day=toronto'], [null, async (t) => { await t.at('.doors', -150); await wait(1800); await t.at('.doors', -110); await t.zoom('.doors', 1.32, [0.5, 0.4]); }, async (t) => { await t.at('.night', -PAGE * 0.2); }]),
    ready: async (s) => { await s.frame().waitForFunction(() => [...document.querySelectorAll('.line5')].filter((x) => !x.disabled).length > 5, null, { timeout: 60000 }); await wait(4500); }, // sixty-six cities, and the letters have to stop turning
    acts: [
      (s) => s.move(1000, 520, 1200),
      async (s) => { await s.go(1); for (const n of [1, 2]) { await s.click('.door', { n, part: [0.5, 0.3], ms: 500 }); await wait(Math.max(200, s.left() / 3)); } },
      async (s) => { await s.go(2); },
      async (s) => { await s.scroll(PAGE * 0.2, 1200); },
    ], after: 3800, end: '<b>viktor-nedev.github.io/ajar</b>',
  },
};

/* ---------- The voice ---------- */

const voiceOf = (name) => { const f = existsSync(VOICE) && readdirSync(VOICE).find((x) => x.replace(/\.\w+$/, '').trim().toLowerCase() === name); return f ? `${VOICE}/${f}` : null; };
/** Where the speaker begins, ends and takes a breath, in seconds. */
async function listen(file) {
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'highpass=f=80,silencedetect=noise=-34dB:d=0.22', '-f', 'null', '-']);
  const length = (([, h, m, sec]) => h * 3600 + m * 60 + Number(sec))(stderr.match(/Duration: (\d+):(\d+):([\d.]+)/)); const starts = [...stderr.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, Number(m[1]))); const ends = [...stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1])); while (ends.length < starts.length) ends.push(length);
  const pauses = starts.map((a, i) => [a, ends[i]]); const from = pauses[0]?.[0] < 0.06 ? Math.max(0, pauses[0][1] - 0.08) : 0; const to = pauses.at(-1)?.[1] > length - 0.06 ? Math.min(length, pauses.at(-1)[0] + 0.15) : length;
  return { from, to, pauses: pauses.filter(([a, b]) => a > from + 0.2 && b < to - 0.2) };
}
/** How long every line stays, in seconds: as long as it takes to say, or as long as the speaker took for it. */
async function timing(name) {
  const lines = SCRIPT[name]; const weight = lines.map((t) => t.replace(/[^\p{L}\p{N}]/gu, '').length + 7 * (t.match(/[.,:?]/g)?.length ?? 0) + (t.includes('%') ? 12 : 0)); const file = voiceOf(name);
  if (!file) return { lines: weight.map((w) => w * 0.071 + 0.35), voice: null };
  const { from, to, pauses } = await listen(file); const sum = weight.reduce((a, b) => a + b); let at = 0; const marks = [0];
  for (const w of weight.slice(0, -1)) { at += (w / sum) * (to - from); const near = pauses.map(([a, b]) => [(a + b) / 2 - from, b - a]).filter(([m]) => Math.abs(m - at) < 2.2 && m > marks.at(-1) + 0.6).sort((a, b) => (Math.abs(a[0] - at) - a[1] * 1.6) - (Math.abs(b[0] - at) - b[1] * 1.6))[0]; marks.push(near ? near[0] : at); }
  marks.push(to - from); return { lines: marks.slice(1).map((m, i) => m - marks[i]), voice: { file, from, to } };
}

/* ---------- The film ---------- */

const LEAD = 0.45; // the shutters are open before somebody speaks
const TIMES = `${DIR}/times.json`; const times = existsSync(TIMES) ? JSON.parse(await readFile(TIMES, 'utf8')) : {};
const names = Object.keys(SCRIPT); const words = process.argv.slice(2); const chosen = words.filter((n) => SCRIPT[n]); const only = words.includes('join'); // `join` puts the recorded scenes together and records nothing
await mkdir(DIR, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--headless=new', '--hide-scrollbars', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
const encoders = [];
for (const name of only ? [] : chosen.length ? chosen : names) {
  const scene = SCENES[name]; const { lines, voice } = await timing(name); const s = await makeStage(browser, name);
  try {
    await scene.open(s); await quiet(); await scene.ready?.(s); await s.roll();
    const zero = Date.now() + LEAD * 1000; let due = zero; const late = []; await wait(LEAD * 1000);
    for (const [i, text] of SCRIPT[name].entries()) {
      due += lines[i] * 1000; s.left = () => Math.max(0, due - Date.now()); await s.say(text.replace(/(\d+%)/, '<b>$1</b>')); await scene.acts[i]?.(s); late.push(Math.max(0, Math.round(Date.now() - due))); await wait(s.left());
    }
    if (scene.end) await s.say(scene.end); await wait(scene.after ?? 450); await s.cut();
    if (late.some((x) => x > 250)) console.log(name, 'hands slower than the words, ms:', late.join(' '));
    times[name] = { lines, voice, lead: LEAD }; encoders.push(await s.encode());
  } catch (error) { console.log(name, 'did not work:', error.message.split('\n')[0]); await s.page.close(); } // the other scenes are still good
}
await browser.close();
while (encoders.length) await Promise.all(encoders.splice(0, 2).map((encode) => encode()));
await writeFile(TIMES, JSON.stringify(times, null, 1));

const missing = names.filter((n) => !existsSync(`${DIR}/${n}.mp4`) || !times[n]);
if (missing.length) { console.log('Still missing:', missing.join(', ')); process.exit(0); }
const lengthOf = async (file) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])).stdout);
await writeFile(`${DIR}/film.txt`, names.map((n) => `file '${n}.mp4'`).join('\n')); await mkdir('video', { recursive: true });
// Each voice is cleaned a little, made as loud as the others and laid where its scene begins. The words go into a file for the subtitles too.
let at = 0; const parts = []; const srt = []; const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace('.', ',');
for (const n of names) {
  const { lines, voice, lead } = times[n]; let t = at + lead; if (voice) parts.push({ ...voice, at: t });
  SCRIPT[n].forEach((text, i) => { srt.push(`${srt.length + 1}\n${stamp(t)} --> ${stamp(t + lines[i] - 0.05)}\n${text}\n`); t += lines[i]; }); at += await lengthOf(`${DIR}/${n}.mp4`);
}
await writeFile('video/ajar-demo.srt', srt.join('\n'));
const silent = ['-f', 'concat', '-i', `${DIR}/film.txt`];
if (!parts.length) await ffmpeg([...silent, '-c', 'copy', '-movflags', '+faststart', 'video/ajar-demo.mp4']);
else await ffmpeg([...silent, ...parts.flatMap((p) => ['-i', p.file]), '-filter_complex', `${parts.map((p, i) => `[${i + 1}:a]atrim=${p.from}:${p.to},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=80,afftdn=nr=10,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=48000,afade=t=in:d=0.04,areverse,afade=t=in:d=0.08,areverse,asetpts=N/SR/TB,adelay=${Math.round(p.at * 1000)}:all=1[v${i}]`).join(';')};${parts.map((_, i) => `[v${i}]`).join('')}amix=inputs=${parts.length}:normalize=0:dropout_transition=0,asetpts=N/SR/TB,apad[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(at), '-movflags', '+faststart', 'video/ajar-demo.mp4']);
for (const [i, p] of parts.entries()) { // turned round sound can lose its clock, and a film without a voice looks just like one with it
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-ss', String(p.at), '-t', String(p.to - p.from), '-i', 'video/ajar-demo.mp4', '-vn', '-af', 'volumedetect', '-f', 'null', '-']);
  const loud = Number(/mean_volume: (-?[\d.]+)/.exec(stderr)?.[1] ?? -91); if (loud < -35) console.log(`NOTHING TO HEAR in voice ${i + 1}, ${p.file}: ${loud} dB`);
}
console.log(`video/ajar-demo.mp4 ${at.toFixed(1)} s, ${parts.length} of ${names.length} scenes with a voice${at > 175 ? '. TOO LONG: it must stay under three minutes' : ''}`);
