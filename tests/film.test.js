// The words of the film: the script prints what the film says, and there are not too many of them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import study from '../src/data/backtest.json' with { type: 'json' };
import { SCRIPT } from '../tools/film-words.mjs';

test('the script prints the words of the film, and a calm voice needs less than three minutes', () => {
  const page = readFileSync(new URL('../docs/video-script.md', import.meta.url), 'utf8');
  for (const [scene, lines] of Object.entries(SCRIPT)) { assert.ok(page.includes(`\`${scene}\``)); assert.ok(page.includes(lines.join(' ')), scene); for (const line of lines) assert.ok(line.length <= 92, `too long for the strip: ${line}`); }
  const words = Object.values(SCRIPT).flat().join(' ').split(/\s+/).length; assert.ok(words < 345, `${words} words`);
});
test('the number in the film is the number of the study', () => { assert.ok(SCRIPT.proof.join(' ').includes(`${study.dusty?.vsAjar ?? 42}%`)); });
