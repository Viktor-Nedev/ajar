// The picture that goes back into the family chat: what was said, whether it is true, why, and who says so.
const SIGN = "'Sofia Sans Extra Condensed Variable'"; const LABEL = "'Sofia Sans Condensed Variable'"; const BODY = "'Sofia Sans Variable'";
const [INK, PAPER, BLUE, RED, GREEN] = ['#16213a', '#fbf7ec', '#1e4fa3', '#a8331c', '#1f6b4f'];

/** `c` is a claim from data/claims.js. As tall as the words need, and wide enough to be read in a small bubble. */
export async function drawAnswer(c) {
  await Promise.all([`900 90px ${SIGN}`, `650 40px ${LABEL}`, `500 44px ${BODY}`].map((f) => document.fonts.load(f, `${c.say}${c.why}`))).catch(() => {});
  const W = 1080; const side = 76; const canvas = document.createElement('canvas'); const g = canvas.getContext('2d'); const colour = c.true ? GREEN : RED;
  const lines = (text, font, width) => { g.font = font; const out = ['']; for (const word of text.split(' ')) { const next = `${out.at(-1)} ${word}`.trim(); if (g.measureText(next).width > width && out.at(-1)) out.push(word); else out[out.length - 1] = next; } return out; };
  const say = lines(`“${c.say}”`, `850 72px ${SIGN}`, W - 2 * side - 72); const why = lines(c.why, `500 43px ${BODY}`, W - 2 * side); const from = lines(c.source[0], `750 42px ${LABEL}`, W - 2 * side);
  const sayH = say.length * 76 + 92; const H = 210 + sayH + 190 + why.length * 60 + 60 + 56 + from.length * 50 + 130;
  canvas.width = W; canvas.height = H;
  const put = (text, x, y, font, fill = INK, align = 'left') => { g.font = font; g.fillStyle = fill; g.textAlign = align; g.fillText(text, x, y); };
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(24, 24, W - 48, H - 48);
  g.fillStyle = BLUE; g.beginPath(); g.roundRect(side, 66, 168, 96, 16); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.roundRect(side + 8, 74, 152, 80, 11); g.stroke(); put('Ajar', side + 84, 142, `900 78px ${SIGN}`, '#fff', 'center');
  put(c.words.heard, W - side, 132, `650 42px ${LABEL}`, '#3a4560', 'right');
  let y = 200; g.fillStyle = '#eadfc0'; g.beginPath(); g.roundRect(side, y, W - 2 * side, sayH - 20, 26); g.fill();
  say.forEach((t, i) => put(t, side + 36, y + 88 + i * 76, `850 72px ${SIGN}`)); y += sayH + 26;
  // The stamp, as on the cards of the game.
  g.save(); g.font = `900 104px ${SIGN}`; const w = g.measureText(c.verdict).width + 76; g.translate(side + w / 2, y + 62); g.rotate(-0.035); g.strokeStyle = colour; g.lineWidth = 9; g.beginPath(); g.roundRect(-w / 2, -66, w, 132, 20); g.stroke(); put(c.verdict, 0, 35, `900 104px ${SIGN}`, colour, 'center'); g.restore(); y += 206;
  why.forEach((t, i) => put(t, side, y + i * 60, `500 43px ${BODY}`)); y += why.length * 60 + 26;
  g.fillStyle = 'rgb(22 33 58 / .25)'; g.fillRect(side, y - 34, W - 2 * side, 3);
  put(c.words.who, side, y + 22, `650 36px ${LABEL}`, '#3a4560'); from.forEach((t, i) => put(t, side, y + 74 + i * 50, `750 42px ${LABEL}`, BLUE));
  put(c.words.note, side, H - 58, `600 30px ${LABEL}`, '#3a4560'); put('viktor-nedev.github.io/ajar', W - side, H - 58, `600 30px ${LABEL}`, '#3a4560', 'right'); return canvas;
}
