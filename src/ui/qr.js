// A QR code as one SVG path, so that it stays sharp on paper.
import qrcode from 'qrcode-generator';

/** The same code painted on a canvas. */
export function qrPaint(g, text, x, y, size, level = 'M') {
  const code = qrcode(0, level); code.addData(text); code.make(); const n = code.getModuleCount(); const u = Math.floor(size / (n + 8)); const pad = Math.floor((size - n * u) / 2);
  g.fillStyle = '#fff'; g.fillRect(x, y, size, size); g.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (code.isDark(r, c)) g.fillRect(x + pad + c * u, y + pad + r * u, u, u);
}

export function qrSvg(text, { level = 'M', className = 'qr' } = {}) {
  const code = qrcode(0, level); code.addData(text); code.make();
  const n = code.getModuleCount(); const quiet = 4; let path = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) { let w = 1; while (x + w < n && code.isDark(y, x + w)) w++; path += `M${x + quiet} ${y + quiet}h${w}v1h-${w}z`; x += w - 1; }
  const size = n + 2 * quiet;
  return `<svg class="${className}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code with the link"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
