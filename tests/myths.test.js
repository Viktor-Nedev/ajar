import test from 'node:test';
import assert from 'node:assert/strict';
import { MYTHS } from '../src/data/myths.js';

test('every myth and every fact names a source with an address, and nobody can guess the row', () => {
  assert.ok(MYTHS.length >= 12); assert.equal(new Set(MYTHS.map((m) => m.say)).size, MYTHS.length);
  for (const m of MYTHS) { assert.equal(typeof m.true, 'boolean'); assert.ok(m.why.length > 40, m.say); assert.ok(m.source[0].length > 5); assert.match(m.source[1], /^https:\/\//); }
  const facts = MYTHS.filter((m) => m.true).length; assert.ok(facts >= 5 && facts <= MYTHS.length - 5);
});
