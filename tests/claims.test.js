// "Somebody sent me this": every claim in every language, and the right one for what people type.
import assert from 'node:assert/strict';
import test from 'node:test';
import { asText, claimIn, findClaims, ownTongue } from '../src/data/claims.js';
import { MYTHS } from '../src/data/myths.js';
import { AROUND, ELSEWHERE, TONGUES } from '../src/i18n/myths.js';

test('every claim stands in all five languages, with its own words', () => {
  assert.equal(new Set(MYTHS.map((m) => m.id)).size, MYTHS.length);
  for (const t of TONGUES) {
    assert.deepEqual(Object.keys(AROUND[t]).sort(), Object.keys(AROUND.en).sort(), t); assert.equal(AROUND[t].questions.length, 3);
    if (t !== 'en') assert.deepEqual(Object.keys(ELSEWHERE[t]).sort(), MYTHS.map((m) => m.id).sort(), t);
    for (const m of MYTHS) { const c = claimIn(m.id, t); assert.ok(c.say.length > 20 && c.why.length > 40, `${t} ${m.id}`); assert.ok(c.say.length < 130 && c.why.length < 230, `${t} ${m.id} is too long for a bubble`); assert.equal(c.true, m.true); if (t !== 'en') assert.notEqual(c.say, m.say); }
  }
});
test('the numbers are the same in every language', () => {
  const numbers = (text) => (text.replace(/(\d)[ \u00a0.,](?=\d{3})/g, '$1').match(/\d+/g) ?? []).sort();
  for (const m of MYTHS.filter((x) => x.id !== 'warm')) for (const t of TONGUES) { const c = claimIn(m.id, t); const have = numbers(c.why); for (const n of numbers(m.why)) assert.ok(have.includes(n), `${t} ${m.id} lost ${n}`); }
  for (const t of ['es', 'fr', 'de', 'bg']) assert.match(claimIn('warm', t).why, /16.*20 °C/);
});
test('each claim finds itself in every language', () => {
  for (const t of TONGUES) for (const m of MYTHS) assert.ok(findClaims(claimIn(m.id, t).say).includes(m.id), `${t} ${m.id}: ${findClaims(claimIn(m.id, t).say)}`);
});
test('people do not type what is written here', () => {
  const asked = { plants: ['do houseplants clean air?', 'цветята чистят въздуха'], cold: ['you get sick from a cold draft', 'течението разболява'], ozone: ['Ozone kills viruses', 'Ein Ozongerät hilft gegen Viren'], blanket: ['covering the stroller with a blanket is fine'], smoking: ['fumer à la fenêtre', 'пуша на прозореца, не пречи'], mould: ['mold is harmless'], warm: ['keep the baby warm at night'], box: ['diy air purifier'] };
  for (const [id, list] of Object.entries(asked)) for (const typed of list) assert.equal(findClaims(typed)[0], id, typed);
});
test('what nobody has checked is not answered', () => {
  for (const typed of ['garlic cures asthma', '5G causes covid', 'vaccines are bad', 'drink eight glasses of water', '', '?!', 'aa']) assert.deepEqual(findClaims(typed), [], typed);
});
test('the words for the chat carry the source', () => {
  const text = asText(claimIn('ozone', 'de')); assert.match(text, /Stimmt nicht\./); assert.match(text, /https:\/\/www\.epa\.gov/);
  assert.equal(ownTongue(['pt-BR', 'fr-CA', 'en']), 'fr'); assert.equal(ownTongue(['ja']), 'en'); assert.equal(ownTongue(), 'en');
});
