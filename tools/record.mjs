// Records the demo video from the running site: real clicks, real data, captions under the picture.
//   npm run build && npm run preview
//   CHROME_PATH=/path/to/chrome node tools/record.mjs            all scenes, then the film
//   CHROME_PATH=/path/to/chrome node tools/record.mjs room card  only these scenes again
// Needs ffmpeg. Frames go to .cache/film and are deleted once a scene is encoded.
import { spawn } from 'node:child_process';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { cpus } from 'node:os';
import { chromium } from 'playwright';

const SITE = process.env.SITE ?? 'http://localhost:4173/';
const DIR = '.cache/film';
const [W, H, PAGE] = [1600, 900, 784]; // the frame, and the part of it that shows the site
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

const SHELL = (css) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${css}"><style>
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #16213a; }
  iframe { position: absolute; inset: 0 0 auto; width: ${W}px; height: ${PAGE}px; border: 0; }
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
</style><iframe></iframe><div class="leaf l"></div><div class="leaf r"></div>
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
  const frame = () => page.frames().find((f) => f.parentFrame());
  const place = (x, y) => page.evaluate(([a, b]) => { document.querySelector('.hand').style.transform = `translate(${a}px, ${b}px)`; }, [x, y]);
  const s = {
    page, wait, frame,
    async open(hash, ready = 2600) {
      await page.evaluate((src) => { document.querySelector('iframe').src = src; }, SITE + hash);
      await wait(500); await frame().waitForSelector('.house .win'); await wait(ready);
    },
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

const SCENES = {
  async opening(s) {
    await s.open('#day=sofia', 0); await s.roll();
    await s.say('<b>Ajar</b> works out the right hour to open a window.', 4300);
    await s.say('24 windows, one for every hour of the next day.', 4200);
    await s.to('.house .win', [0.5, 0.5], 700, 7); await s.hide(); await s.say('<b>Sofia, 30 January 2026.</b> At 14:00 the air holds 10 µg/m³ of fine dust.', 4300);
    for (const i of [8, 9, 10, 11, 12, 13, 14, 15]) { await s.to('.house .win', [0.5, 0.5], 230, i); }
    await s.hide(); await s.say('At 22:00 it holds <b>107</b>. Same street, same window, ten times the dust.', 4600);
  },
  async window(s) {
    await s.open('#day=sofia', 3200); await s.frame().evaluate(() => document.querySelectorAll('.house .win')[15].click()); await s.roll();
    await s.say('Air apps describe the street. But Americans spend about <b>90%</b> of their time indoors.');
    await wait(900); await s.scroll(1010, 4600); await wait(250);
    const toy = await s.spot('.toy__stage', [0.5, 0.5]); await s.scroll(toy[1] - PAGE * 0.45, 1300);
    await s.say('So we model the room. Here you hold the window yourself.');
    await s.click('[data-hold="ajar"]', { ms: 500 }); await s.click('[data-hold="you"]', { ms: 300 });
    await wait(2500);
    await s.to('.toy__grab', [0.5, 0.5], 600); await s.page.mouse.down();
    const [x, y] = await s.spot('.toy__grab'); await s.move(x + 120, y + 70, 900);
    await s.say('Leave it open in the evening, and the street comes in.', 7600);
    await s.page.mouse.up();
    await s.say('Ajar airs the room before the smog arrives, and then shuts the window.');
    await s.click('[data-hold="ajar"]', { ms: 700 }); await wait(9000);
  },
  async facts(s) {
    await s.open('#day=sofia', 3200); await s.at('.facts', -PAGE * 0.62); await s.roll();
    await s.say('<b>222,000</b> early deaths a year in the EU from fine dust. <b>62,775</b> from heat in one European summer.');
    await s.scroll(120, 1200); await wait(5200);
  },
  async city(s) {
    await s.open('#day=sofia', 3600); await s.frame().evaluate(() => document.querySelectorAll('.house .win')[4].click()); await s.roll();
    await s.say('It works for any city, live. No account, no app, no sensor.');
    await s.click('#place', { part: [0.3, 0.5] }); await wait(400);
    await s.frame().locator('#place').pressSequentially('Toronto', { delay: 110 }); await wait(1100);
    await s.click('#place-0', { part: [0.2, 0.5], ms: 450 });
    await s.frame().waitForFunction(() => document.querySelector('.hero__status').textContent.startsWith('Toronto')); await wait(500);
    await s.say('This is the plan for the next 24 hours, from today’s Copernicus forecast.');
    for (const i of [1, 4, 8, 10, 14, 17, 20]) { await s.to('.house .win', [0.5, 0.5], 420, i); await wait(260); }
    await wait(900);
  },
  async neighbours(s) {
    await s.open('#day=athens', 3400); await s.at('.doors', -150); await wait(2300); await s.roll();
    await s.say('One heatwave in Athens. Four neighbours, <b>four different plans</b>.', 3000);
    await s.click('.door', { n: 1, part: [0.5, 0.3] }); await s.say('Grandma Elena lives under the roof. Her window opens earlier and stays open longer.', 3500);
    await s.click('.door', { n: 2, part: [0.5, 0.3] }); await s.say('A newborn is home all day, so the room needs fresh air during the day too.', 3500);
    await s.click('.door', { n: 3, part: [0.5, 0.3] }); await s.say('Mr Petrov sleeps on the ground floor: at night his window is only ajar.', 3500);
  },
  async room(s) {
    await s.open('#day=athens&profile=older&level=top&away=0', 3400); await s.at('.flat', -26); await s.roll();
    await s.say('Tell it about your room: the floor, the window, the sun, who sleeps there.');
    await s.click('[name="window"][value="large"] + span', { ms: 900 }); await wait(700);
    await s.click('[name="facing"][value="west"] + span', { ms: 500 }); await wait(900);
    for (const i of [2, 6, 9, 13, 16, 20]) { await s.to('.room__strip button', [0.5, 0.6], 300, i); await s.page.mouse.down(); await s.page.mouse.up(); await wait(330); }
    const box = await s.spot('.result', [0.5, 0]); await s.scroll(box[1] - 22, 1500);
    await s.say('Every step says <b>why</b>, and what would happen if you did the opposite.', 600);
    await s.to('.steps button', [0.6, 0.5], 700, 0); await wait(1500); await s.to('.steps button', [0.6, 0.5], 600, 1); await wait(2200);
    await s.click('#tab-temp', { ms: 700 }); await wait(300);
    await s.to('.chart__svg', [0.12, 0.5], 500); await s.to('.chart__svg', [0.8, 0.45], 2600); await wait(700);
  },
  async card(s) {
    await s.open('#day=athens&profile=older&level=top&away=0', 3400); await s.at('#card', 0); await s.roll();
    await s.say('The person who needs it most often has no app. So the plan <b>prints as a card</b>.', 4900);
    await s.click('[data-lang="bg"]', { ms: 800 });
    await s.say('Big letters, in English or Bulgarian. Also a picture, a link or calendar reminders.');
    await wait(700); const box = await s.spot('.post__box', [0.5, 0]); await s.scroll(box[1] - 16, 1200); await wait(3600);
  },
  async proof(s) {
    await s.open('#day=sofia', 3400); await s.at('#proof', 60); await s.roll();
    await s.say('We replayed <b>1,488 room-days</b> of real weather in 12 cities, in our model.', 3300);
    await s.scroll(230, 1200); await s.say('Dusty days: <b>49% less dust</b> than with the window ajar. Hot nights: <b>1.9° cooler</b> than with it shut.', 4300);
    await s.scroll(230, 1200); await s.say('It also says when it does not help. It has not been tested in real homes yet.', 4300);
  },
  async science(s) {
    await s.open('#day=sofia', 3400); await s.at('#boiler', 0); await s.roll();
    await s.say('Published physics, open code, and a source for every number.', 2000); await s.scroll(110, 1000); await wait(500);
    await s.click('.sources summary', { part: [0.1, 0.5], ms: 700 }); await wait(500); await s.hide(); await s.scroll(330, 1500); await wait(900);
  },
  async finale(s) {
    await s.open('#day=sofia', 3400); await s.at('.night', -PAGE * 0.55); await s.roll();
    await s.say('Air moves. So should your window.'); await s.scroll(2000, 2600); await wait(1700);
    await s.say('<b>viktor-nedev.github.io/ajar</b> &nbsp; An estimate from a model, not medical advice.', 4600);
  },
};

const chosen = process.argv.slice(2).filter((n) => SCENES[n]);
await mkdir(DIR, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--headless=new', '--hide-scrollbars', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
const encoders = [];
for (const name of chosen.length ? chosen : Object.keys(SCENES)) {
  await quiet();
  const stage = await makeStage(browser, name);
  await SCENES[name](stage); await stage.cut(); encoders.push(await stage.encode());
}
await browser.close();
while (encoders.length) await Promise.all(encoders.splice(0, 2).map((encode) => encode()));

const ready = Object.keys(SCENES).filter((n) => existsSync(`${DIR}/${n}.mp4`));
if (ready.length === Object.keys(SCENES).length) {
  await writeFile(`${DIR}/film.txt`, ready.map((n) => `file '${n}.mp4'`).join('\n'));
  await mkdir('video', { recursive: true });
  await ffmpeg(['-f', 'concat', '-i', `${DIR}/film.txt`, '-c', 'copy', '-movflags', '+faststart', 'video/ajar-demo.mp4']);
  console.log('video/ajar-demo.mp4', (await readdir(DIR)).filter((f) => f.endsWith('.mp4')).length, 'scenes');
} else console.log('Still missing:', Object.keys(SCENES).filter((n) => !ready.includes(n)).join(', '));
