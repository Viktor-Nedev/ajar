import { gsap } from 'gsap';

/** Soft specks of dust drifting across a canvas. Their number follows the measured PM2.5. */
export function makeSmog(canvas, { max = 240, still = false } = {}) {
  const ctx = canvas.getContext('2d');
  let w = 0; let h = 0; let level = 0; let shown = 0; let wind = 1; let visible = true; let dark = 0; let since = 0;
  const specks = Array.from({ length: max }, () => ({
    x: Math.random(), y: Math.random(), z: 0.35 + Math.random() ** 2, p: Math.random() * 7, s: 0.6 + Math.random() * 0.8,
  }));
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const paint = (rgb) => {
    const c = sprite.getContext('2d');
    c.clearRect(0, 0, 32, 32);
    const g = c.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, `rgb(${rgb} / 1)`); g.addColorStop(0.45, `rgb(${rgb} / .7)`); g.addColorStop(1, `rgb(${rgb} / 0)`);
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
  };
  paint('84 62 54');

  const size = () => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (still) draw(0, 16);
  };
  const draw = (time, delta) => {
    if (!visible || !w) return;
    shown += (level - shown) * (still ? 1 : Math.min(1, delta / 420));
    ctx.clearRect(0, 0, w, h);
    const count = Math.round(shown * max);
    for (let i = 0; i < count; i++) {
      const d = specks[i];
      if (!still) {
        d.x += (delta / 1000) * (0.006 + wind * 0.0065) * d.z;
        d.y += (delta / 1000) * 0.006 * Math.sin(time * 0.6 + d.p);
        if (d.x > 1.03) { d.x = -0.03; d.y = Math.random(); }
      }
      const r = (1.4 + 5.4 * d.z * d.z) * d.s;
      ctx.globalAlpha = 0.6 - 0.34 * d.z;
      ctx.drawImage(sprite, d.x * w - r, d.y * h - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  // Thirty pictures a second are plenty for slow dust on a small screen.
  if (!still) gsap.ticker.add((time, delta) => { since += delta; if (innerWidth < 860 && since < 30) return; draw(time, since); since = 0; });
  return {
    set(hour, isDark) {
      level = Math.min(1, hour.pm25 / 130);
      wind = Math.min(8, hour.wind);
      if (isDark !== dark) { dark = isDark; paint(isDark ? '176 150 132' : '84 62 54'); }
      if (still) draw(0, 16);
    },
  };
}
