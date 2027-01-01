// The page for the first week at home: all nine checks in all five languages, and short enough for one sheet.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CHECKS } from '../src/data/roomcheck.js';
import { TONGUES } from '../src/i18n/myths.js';
import { DATES, WEEK_WORDS } from '../src/i18n/week.js';

test('every check stands on the page in every language', () => {
  for (const t of TONGUES) {
    const w = WEEK_WORDS[t]; assert.ok(DATES[t].startsWith(t)); assert.deepEqual(Object.keys(w).sort(), Object.keys(WEEK_WORDS.en).sort(), t);
    assert.deepEqual(Object.keys(w.list).sort(), CHECKS.map((c) => c.id).sort(), t); assert.deepEqual(Object.keys(w.act).sort(), ['ajar', 'burst', 'closed', 'open']);
    for (const line of Object.values(w.list)) assert.ok(line.length > 8 && line.length < 62, `${t}: ${line}`);
  }
});
test('the emergency numbers and the temperatures are in every language', () => {
  for (const t of TONGUES) { assert.match(WEEK_WORDS[t].sos, /112/); assert.match(WEEK_WORDS[t].sos, /911/); assert.match(WEEK_WORDS[t].act.burst, /10/); assert.match(WEEK_WORDS[t].list.window, /6[.,]5/); if (t !== 'en') assert.match(WEEK_WORDS[t].list.warm, /16.*20 °C/); }
});
