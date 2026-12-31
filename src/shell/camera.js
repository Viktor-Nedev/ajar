// The eye over the painted map: drag it, throw it, scroll it, pinch it. The picture always fills its frame.
import { gsap } from 'gsap';
import { reduced } from '../ui/motion.js';
import { MAP } from './map.js';

const MOST = 3.2; const hold = (v, a, b) => Math.min(b, Math.max(a, v));
export function makeCamera(pane, sheet) {
  let w = 1; let h = 1; let fit = 1; const eye = { x: MAP.w / 2, y: MAP.h / 2, z: 1 }; const watchers = new Set(); let flight = null;
  const draw = () => {
    const s = fit * eye.z; eye.z = hold(eye.z, 1, MOST); const hw = w / 2 / s; const hh = h / 2 / s;
    eye.x = hold(eye.x, hw, Math.max(hw, MAP.w - hw)); eye.y = hold(eye.y, hh, Math.max(hh, MAP.h - hh));
    sheet.style.transform = `translate(${(w / 2 - eye.x * s).toFixed(2)}px, ${(h / 2 - eye.y * s).toFixed(2)}px) scale(${eye.z.toFixed(4)})`; watchers.forEach((fn) => fn());
  };
  const zoomed = () => { sheet.style.setProperty('--k', (1 / eye.z).toFixed(4)); sheet.style.setProperty('--u', (1 / (fit * eye.z)).toFixed(4)); };
  const measure = () => { w = pane.clientWidth || 1; h = pane.clientHeight || 1; fit = Math.max(w / MAP.w, h / MAP.h); sheet.style.width = `${MAP.w * fit}px`; sheet.style.height = `${MAP.h * fit}px`; sheet.style.setProperty('--fit', fit.toFixed(5)); zoomed(); draw(); };
  const look = (x, y, z = eye.z) => { flight?.kill(); const other = z !== eye.z; Object.assign(eye, { x, y, z }); if (other) zoomed(); draw(); };
  const toMap = (px, py) => { const box = pane.getBoundingClientRect(); const s = fit * eye.z; return [eye.x + (px - box.left - w / 2) / s, eye.y + (py - box.top - h / 2) / s]; };
  /** Closer or further away, and what lies under the finger stays there. */
  const zoomAt = (z, px, py) => { const box = pane.getBoundingClientRect(); const x = px ?? box.left + w / 2; const y = py ?? box.top + h / 2; const [mx, my] = toMap(x, y); const next = hold(z, 1, MOST); const s = fit * next; look(mx - (x - box.left - w / 2) / s, my - (y - box.top - h / 2) / s, next); };
  const fly = (x, y, z = eye.z, seconds = 0.9) => { flight?.kill(); if (reduced) { look(x, y, z); return; } flight = gsap.to(eye, { x, y, z, duration: seconds, ease: 'power2.inOut', onUpdate: () => { zoomed(); draw(); } }); };

  const fingers = new Map(); let moved = 0; let speed = [0, 0]; let when = 0; let gap = 0; const held = () => { const [a, b] = [...fingers.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  pane.addEventListener('pointerdown', (e) => { if (e.button) return; flight?.kill(); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) { moved = 0; speed = [0, 0]; } else { moved = 99; [gap] = held(); } });
  addEventListener('pointermove', (e) => {
    const old = fingers.get(e.pointerId); if (!old) return; const [dx, dy] = [e.clientX - old[0], e.clientY - old[1]]; moved += Math.hypot(dx, dy); if (moved < 6) return;
    if (!pane.classList.contains('is-held')) { pane.classList.add('is-held'); try { pane.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ } }
    fingers.set(e.pointerId, [e.clientX, e.clientY]); const s = fit * eye.z;
    if (fingers.size > 1) { const [now, x, y] = held(); zoomAt((eye.z * now) / (gap || now), x, y); gap = now; return; }
    look(eye.x - dx / s, eye.y - dy / s); const t = performance.now(); const dt = Math.max(8, t - when); when = t; speed = [dx / dt, dy / dt]; api.dragged = t;
  });
  const up = (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size) return; pane.classList.remove('is-held');
    if (moved >= 6 && performance.now() - when < 60 && Math.hypot(...speed) > 0.25 && !reduced) { const s = fit * eye.z; flight = gsap.to(eye, { x: eye.x - (speed[0] * 260) / s, y: eye.y - (speed[1] * 260) / s, duration: 0.7, ease: 'power3.out', onUpdate: draw }); }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // After a drag the hand lets go over a house: that is not a wish to go there.
  pane.addEventListener('click', (e) => { if (moved >= 6 && e.detail) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true); pane.addEventListener('dragstart', (e) => e.preventDefault());
  pane.addEventListener('wheel', (e) => { e.preventDefault(); const k = e.deltaMode ? 32 : 1; if (e.ctrlKey) zoomAt(eye.z * Math.exp(-e.deltaY * k * 0.006), e.clientX, e.clientY); else { const s = fit * eye.z; api.dragged = performance.now(); look(eye.x + ((e.shiftKey ? e.deltaY : e.deltaX) * k) / s, eye.y + ((e.shiftKey ? 0 : e.deltaY) * k) / s); } }, { passive: false });
  // The tab key goes to a house out of sight: the map comes along, the frame stays where it is.
  pane.addEventListener('focusin', (e) => { if (!e.target.matches?.('a')) return; pane.scrollTo(0, 0); const r = e.target.getBoundingClientRect(); const box = pane.getBoundingClientRect(); if (e.target.matches(':focus-visible') && (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom)) fly(...toMap(r.left + r.width / 2, r.top + r.height / 2), eye.z, 0.4); });
  const api = { eye, look, fly, zoomAt, toMap, measure, dragged: 0, get scale() { return fit * eye.z; }, get size() { return [w, h]; }, watch: (fn) => { watchers.add(fn); return () => watchers.delete(fn); } };
  new ResizeObserver(measure).observe(pane); measure(); return api;
}
