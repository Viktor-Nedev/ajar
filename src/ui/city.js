import { seeded } from './color.js';

const r1 = (x) => Math.round(x * 10) / 10;

/** A row of rooftops as one path, plus lit windows. */
function rooftops(random, { width, base, min, max, step }) {
  let d = `M-20 ${base}`;
  const lit = [];
  const chimneys = [];
  let x = -20;
  while (x < width + 20) {
    const w = step * (0.7 + random() * 0.9);
    const top = base - (min + random() * (max - min));
    const kind = random();
    if (kind < 0.36) d += `V${r1(top)}L${r1(x + w / 2)} ${r1(top - w * 0.3)}L${r1(x + w)} ${r1(top)}`;
    else if (kind < 0.55) d += `V${r1(top)}L${r1(x + w * 0.16)} ${r1(top - w * 0.2)}H${r1(x + w * 0.84)}L${r1(x + w)} ${r1(top)}`;
    else if (kind < 0.64) d += `V${r1(top)}H${r1(x + w * 0.4)}V${r1(top - w * 0.5)}H${r1(x + w * 0.52)}V${r1(top)}H${r1(x + w)}`;
    else d += `V${r1(top)}H${r1(x + w)}`;
    if (random() < 0.5) {
      const cx = x + w * (0.25 + random() * 0.4);
      d += `M${r1(cx)} ${r1(top + 6)}v-${r1(w * 0.42)}h${r1(w * 0.1)}V${r1(top + 6)}M${r1(x + w)} ${r1(top)}`;
      chimneys.push([cx, top - w * 0.36]);
    }
    for (let wy = top + 12; wy < base - 8; wy += 15) {
      for (let wx = x + 7; wx < x + w - 8; wx += 12) if (random() < 0.2) lit.push(`M${r1(wx)} ${r1(wy)}h5v7h-5z`);
    }
    x += w;
    d += `V${base}`;
  }
  return { d: `${d}Z`, lit: lit.join(''), chimneys };
}

export function buildCity(box) {
  const random = seeded(24);
  const mid = rooftops(random, { width: 1600, base: 320, min: 70, max: 165, step: 62 });
  const near = rooftops(random, { width: 1600, base: 320, min: 34, max: 118, step: 96 });
  const layer = (inner) => `<svg viewBox="0 0 1600 320" preserveAspectRatio="xMidYMax slice">${inner}</svg>`;
  box.innerHTML = `
    <div data-depth="0.12">${layer('<path class="far" d="M-20 320V196C90 176 150 120 260 104c70-10 110 22 190 14 90-9 150-82 260-88 100-5 160 58 260 72 90 12 150-22 240-14 120 11 190 70 390 84v148z"/><path class="far" opacity=".55" d="M-20 320V240c160-30 300-60 470-46s290-40 480-24 330 40 690 26v124z"/>')}</div>
    <div data-depth="0.22">${layer(`<path class="mid" d="${mid.d}"/>
      <path class="mid" d="M742 320V96c0-34 22-56 50-62V12h6v22c28 6 50 28 50 62v224zM706 320V150c0-14 9-24 18-28 9 4 18 14 18 28v170zM848 320V150c0-14 9-24 18-28 9 4 18 14 18 28v170z"/><path class="lit" d="${mid.lit}"/>`)}</div>
    <div data-depth="0.36">${layer(`<path class="near" d="${near.d}"/><path class="lit" d="${near.lit}"/>`)}${near.chimneys.filter((_, i) => i % 2 === 0).slice(0, 7).map(([x, y], i) => [0, 1, 2].map((k) => `<i class="puff" style="--l:${(x / 1600) * 100}%;--b:${((320 - y) / 320) * 100}%;--w:-${(k * 2.33 + i * 0.7).toFixed(1)}s"></i>`).join('')).join('')}</div>`;
}

export function buildStars(box, count = 90) {
  const random = seeded(7);
  box.innerHTML = Array.from({ length: count }, () => `<i style="left:${r1(random() * 100)}%;top:${r1(random() * 72)}%;--s:${r1(1 + random() * 2.2)}px;--d:${r1(2.5 + random() * 4)}s;--w:-${r1(random() * 6)}s"></i>`).join('');
}

const tram = `<svg class="street__tram" viewBox="0 0 380 92"><path d="M150 14l22-14 22 14" fill="none" stroke="#2a3046" stroke-width="4"/><rect x="4" y="14" width="372" height="62" rx="12" fill="#c33d2e"/><path d="M4 44h372v20a12 12 0 0 1-12 12H16A12 12 0 0 1 4 64z" fill="#f3e6c8"/><path d="M4 44h372v5H4z" fill="#8e2a20"/><g fill="#26334f"><rect x="16" y="23" width="38" height="25" rx="4"/><rect x="62" y="23" width="38" height="25" rx="4"/><rect x="146" y="23" width="38" height="25" rx="4"/><rect x="192" y="23" width="38" height="25" rx="4"/><rect x="278" y="23" width="38" height="25" rx="4"/><rect x="324" y="23" width="42" height="25" rx="4"/></g><g fill="#ffd27a" style="opacity:var(--dark)"><rect x="16" y="23" width="38" height="25" rx="4"/><rect x="62" y="23" width="38" height="25" rx="4"/><rect x="146" y="23" width="38" height="25" rx="4"/><rect x="192" y="23" width="38" height="25" rx="4"/><rect x="278" y="23" width="38" height="25" rx="4"/><rect x="324" y="23" width="42" height="25" rx="4"/></g><g fill="#e9dcc0"><rect x="108" y="21" width="30" height="55" rx="3"/><rect x="238" y="21" width="32" height="55" rx="3"/></g><g fill="#26334f"><rect x="112" y="25" width="10" height="40"/><rect x="125" y="25" width="10" height="40"/><rect x="242" y="25" width="11" height="40"/><rect x="256" y="25" width="11" height="40"/></g><g fill="#1c2236"><circle cx="62" cy="80" r="11"/><circle cx="96" cy="80" r="11"/><circle cx="286" cy="80" r="11"/><circle cx="320" cy="80" r="11"/></g><g fill="#7b8296"><circle cx="62" cy="80" r="4"/><circle cx="96" cy="80" r="4"/><circle cx="286" cy="80" r="4"/><circle cx="320" cy="80" r="4"/></g></svg>`;
const lamp = `<svg class="street__lamp" viewBox="0 0 60 240"><defs><radialGradient id="lampglow"><stop offset="0" stop-color="#ffdf94" stop-opacity=".85"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient></defs><circle cx="30" cy="34" r="92" fill="url(#lampglow)" style="opacity:var(--dark)"/><path d="M27 240l1-186h4l1 186z" fill="#1b2338"/><path d="M20 240h20v-14l-4-6H24l-4 6zM24 70h12v5H24z" fill="#1b2338"/><path d="M18 22h24l-4 32H22z" fill="#f8e7b4"/><path d="M14 22h32L36 8h-4l-2-6-2 6h-4zM20 54h20v4H20z" fill="#1b2338"/></svg>`;
const tree = `<svg class="street__tree" viewBox="0 0 120 200"><path d="M56 200c0-40-2-60-3-84h12c-1 24-3 44-2 84z" fill="#57422f"/><g><path d="M60 8c26 0 34 22 32 36 18 6 22 32 8 46 2 20-20 32-40 28-22 6-44-8-42-28C2 76 8 50 26 44 24 28 36 8 60 8z" fill="#3c6b4a"/><path d="M60 8c-18 2-28 18-26 34-16 8-20 28-10 44 24 8 52-8 58-34C88 34 78 14 60 8z" fill="#558a5a"/></g></svg>`;

export function buildStreet(box) { box.innerHTML = tram + lamp + tree; }
