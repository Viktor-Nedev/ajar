// "Somebody sent me this": a sentence from the family chat goes in, and an answer with its source comes out, ready to be sent back.
import '../styles/claim.css';
import { asText, claimIn, findClaims, ownTongue } from '../data/claims.js';
import { AROUND, TONGUES } from '../i18n/myths.js';
import { $, $$, el, keep, recall } from '../shell/tools.js';
import { drawAnswer } from '../ui/answer.js';
import { art } from '../ui/art.js';
import { slab } from '../ui/seams.js';

const KEY = 'ajar:claim:v1'; const LINK = 'https://viktor-nedev.github.io/ajar/school/#claim';
const LOOK = [['WHO', 'https://www.who.int/'], ['NHS', 'https://www.nhs.uk/'], ['US EPA', 'https://www.epa.gov/indoor-air-quality-iaq'], ['MedlinePlus', 'https://medlineplus.gov/evaluatinghealthinformation.html']];
const face = (name) => `<i class="mini"><img src="${art(name)}" alt="" loading="lazy" draggable="false" /></i>`;
// What goes around most is offered first. The rest comes up when it is typed or when one of these is taken.
const ROUND = ['ozone', 'blanket', 'cold', 'smoking', 'mask', 'warm', 'freshener', 'screen', 'heatwave', 'plants', 'incense', 'radon', 'mould', 'smell', 'gas', 'indoors', 'box', 'hair', 'tilt', 'pupils'];

export const CLAIM = `<section class="floor claim" id="claim">${slab('beams')}<div class="wrap claim__grid">
  <header class="claim__head"><h2>Somebody sent me this</h2><p>Type what you were told about air. You get a straight answer and who says so, in five languages, ready to send back.</p></header>
  <div class="chat"><p class="chat__top"><span class="chat__faces">${face('elena')}${face('iva')}${face('niko')}</span><b>Our family</b></p>
    <div class="chat__talk"><p class="chat__in"><small>Forwarded</small><span></span></p><p class="chat__out" hidden><q></q><b></b><span></span></p></div>
    <form class="chat__form"><label><span class="sr">What were you told about air?</span><input name="said" type="text" maxlength="160" autocomplete="off" enterkeyhint="search" placeholder="What did they say?" /></label><button type="submit" class="btn btn--lamp">Is it true?</button></form></div>
  <div class="claim__side"><div class="claim__tongues" role="group" aria-label="Language of the answer">${TONGUES.map((t) => `<button type="button" lang="${t}" data-tongue="${t}" aria-pressed="false">${AROUND[t].name}</button>`).join('')}</div>
    <article class="verdict" aria-live="polite"></article>
    <div class="claim__do"><button type="button" class="btn" data-send>Send the answer back</button><button type="button" class="btn btn--line" data-words>Copy the words</button></div><p class="claim__said" role="status"></p></div>
  <div class="claim__round"><h3>Also going around</h3><div class="claim__chips"></div></div>
</div></section>`;

const kept = recall(KEY) ?? {};
const view = { id: ROUND[0], typed: '', near: [], seen: new Set(), tongue: TONGUES.includes(kept.tongue) ? kept.tongue : ownTongue(navigator.languages) };
const say = (text) => { $('.claim__said').textContent = text; };

/** Nobody has checked everything: then the three questions help, and the places where the answer may be. */
function drawUnknown(box, words) {
  box.replaceChildren(el('h3', 'verdict__say', words.unknown), el('p', 'verdict__why', words.ask)); const list = el('ol', 'verdict__ask'); list.append(...words.questions.map((q) => el('li', '', q)));
  const look = el('p', 'verdict__who', `${words.look}: `); LOOK.forEach(([name, href], i) => { const a = el('a', '', name); a.href = href; look.append(i ? ', ' : '', a); }); box.append(list, look);
}
function draw() {
  const words = AROUND[view.tongue]; const box = $('.verdict'); const c = view.id && claimIn(view.id, view.tongue); box.lang = view.tongue; box.dataset.true = c ? String(c.true) : '';
  $$('[data-tongue]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tongue === view.tongue)));
  $('.chat__in span').textContent = view.typed || c.say; $('.chat__in').lang = view.typed ? '' : view.tongue;
  const out = $('.chat__out'); out.hidden = !c; out.lang = view.tongue; if (c) { $('q', out).textContent = c.say; $('q', out).hidden = !view.typed; $('b', out).textContent = `${c.verdict}.`; $('span', out).textContent = c.source[0]; }
  if (c) {
    const who = el('p', 'verdict__who', `${words.who}: `); const a = el('a', '', c.source[0]); a.href = c.source[1]; who.append(a);
    box.replaceChildren(el('h3', 'verdict__say', `“${c.say}”`), el('b', 'verdict__stamp', c.verdict), el('p', 'verdict__why', c.why), who); if (view.typed) box.prepend(el('p', 'verdict__near', words.near));
  } else drawUnknown(box, words);
  if (words.lead) box.append(el('p', 'verdict__lead', words.lead));
  box.classList.remove('is-new'); void box.offsetWidth; box.classList.add('is-new'); $('.claim__do').hidden = !c; say('');
  // What is near comes first, then what has not been looked at yet, so that all of them come round.
  if (view.id) { view.seen.add(view.id); if (view.seen.size === ROUND.length) view.seen = new Set([view.id]); }
  const rank = (id) => (view.near.includes(id) ? 0 : view.seen.has(id) ? 2 : 1); const others = ROUND.filter((id) => id !== view.id).sort((a, b) => rank(a) - rank(b)).slice(0, 6);
  $('.claim__chips').replaceChildren(...others.map((id) => { const b = el('button', 'chip5', claimIn(id, view.tongue).say); b.type = 'button'; b.lang = view.tongue; b.dataset.claim = id; return b; }));
}
async function send() {
  const c = claimIn(view.id, view.tongue); const canvas = await drawAnswer(c); const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); }); const name = `ajar-${c.id}-${c.tongue}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: `${c.source[1]}\n${LINK}` }); return; } catch (error) { if (error.name === 'AbortError') return; } }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 4000); say('Saved as a picture. Drop it into the chat.');
}

export function initClaim() {
  draw();
  $('.chat__form').addEventListener('submit', (event) => { event.preventDefault(); const typed = event.target.said.value.trim(); if (!typed) { event.target.said.focus(); return; } view.typed = typed; view.near = findClaims(typed); view.id = view.near[0] ?? null; event.target.said.value = ''; draw(); });
  $('.claim').addEventListener('click', async (event) => {
    const { tongue, claim } = event.target.closest('[data-tongue], [data-claim]')?.dataset ?? {};
    if (tongue) { view.tongue = tongue; keep(KEY, { tongue }); draw(); }
    if (claim) { view.id = claim; view.typed = ''; view.near = []; draw(); $('.claim__chips button').focus({ preventScroll: true }); }
    if (event.target.closest('[data-send]')) send();
    if (event.target.closest('[data-words]')) { try { await navigator.clipboard.writeText(`${asText(claimIn(view.id, view.tongue))}\n${LINK}`); say('Copied. Paste it into the chat.'); } catch { say('No clipboard here. Save the picture instead.'); } }
  });
}
