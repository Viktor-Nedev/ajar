import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { art } from './art.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null;

export function initScroll() {
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.12, anchors: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented) return;
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    goTo(target);
  });
}

/** Scroll to a section and put the keyboard there too. */
export function goTo(target) {
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  // Floors on the way fill up as we pass them and push the target down, so look again on arrival.
  const settle = () => { const gap = target.getBoundingClientRect().top - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0); if (Math.abs(gap) > 6) (lenis ? lenis.scrollTo(target, { duration: 0.45 }) : target.scrollIntoView()); };
  if (lenis) lenis.scrollTo(target, { duration: 1.5, easing: (t) => 1 - (1 - t) ** 4, onComplete: () => setTimeout(settle, 60) });
  else { target.scrollIntoView(); setTimeout(settle, 400); }
}
/** Scrolls to a height of the page and says when it is there. Whoever turns the wheel on the way is not held back. */
export const rideTo = (y, seconds = 1.1) => new Promise((done) => {
  if (!lenis || Math.abs(y - scrollY) < 2) { scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => done()); return; }
  setTimeout(done, seconds * 1000 + 250); lenis.scrollTo(y, { duration: seconds, easing: (t) => 1 - (1 - t) ** 4, onComplete: () => done() });
});
export const holdScroll = (hold) => { if (lenis) lenis[hold ? 'stop' : 'start'](); document.documentElement.classList.toggle('is-held', hold); };

// The shutters swinging open: 25 pictures on one sheet, four in a row.
const FILM = { frames: 25, columns: 4, width: 640, height: 360 };

function film(canvas, sheet) {
  const pen = canvas.getContext('2d');
  const scale = Math.max(innerWidth / FILM.width, innerHeight / FILM.height);
  const ratio = Math.min(devicePixelRatio, 1.5);
  canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
  pen.imageSmoothingQuality = 'high';
  const [w, h] = [FILM.width * scale * ratio, FILM.height * scale * ratio];
  return (n) => {
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(sheet, (n % FILM.columns) * FILM.width, Math.floor(n / FILM.columns) * FILM.height, FILM.width, FILM.height, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  };
}

/** Shutters stay closed until the fonts, the pictures and the first plan are there, but never longer than 3 seconds. */
export async function openShutters(ready, flown = false) { // after a flight they have been looked at long enough
  const box = document.querySelector('.preloader');
  const plate = box.querySelector('[data-count]');
  const limit = new Promise((done) => { setTimeout(done, 3000); });
  const pictures = [...document.querySelectorAll('.hero__stage img')].filter((img) => img.loading !== 'lazy').map((img) => img.decode().catch(() => {}));
  const waiting = Promise.race([Promise.all([ready, document.fonts.ready, ...pictures]), limit]);
  if (reduced) { await waiting; box.remove(); return; }
  const sheet = Object.assign(new Image(), { src: art('shutters-film') });
  let moving = false;
  const loaded = sheet.decode().then(() => { moving = true; }, () => {});
  const clock = { h: 0 };
  const count = gsap.to(clock, { h: 24, duration: flown ? 0.35 : 1.1, ease: 'power2.inOut', onUpdate: () => { plate.textContent = String(Math.round(clock.h) % 24).padStart(2, '0'); } });
  await Promise.all([waiting, count, Promise.race([loaded, limit])]);
  document.documentElement.classList.add('is-ready');
  const timeline = gsap.timeline({ onComplete: () => box.remove() })
    .to('.preloader__plate', { scale: 0.2, autoAlpha: 0, duration: 0.35, ease: 'back.in(2)' })
    .to('.preloader__glow', { autoAlpha: 0, duration: 0.1 }, 0.2);
  if (moving) {
    const canvas = box.querySelector('.preloader__film');
    const draw = film(canvas, sheet); const at = { n: 0 }; let shown = 0;
    draw(0);
    timeline.set('.preloader__leaf', { autoAlpha: 0 }, 0.15).set(canvas, { autoAlpha: 1 }, 0.15)
      .to(at, { n: FILM.frames - 1, duration: 1.45, ease: 'sine.inOut', onUpdate: () => { const n = Math.round(at.n); if (n !== shown) { shown = n; draw(n); } } }, 0.15)
      .to(canvas, { scale: 1.75, duration: 0.95, ease: 'power2.in' }, 1.05); // and through the window
  } else {
    // The film is late: turn the two halves of the still picture instead.
    timeline.to('.preloader__leaf--l', { rotateY: -112, duration: 1.25, ease: 'power3.inOut' }, 0.15)
      .to('.preloader__leaf--r', { rotateY: 112, duration: 1.25, ease: 'power3.inOut' }, 0.15);
  }
  timeline.from('.hero__title span', { yPercent: 115, rotate: 9, duration: 1.15, ease: 'expo.out', stagger: 0.07 }, 0.72)
    .from('.house', { yPercent: 14, duration: 1.3, ease: 'expo.out' }, 0.6)
    .from('.city > div', { yPercent: 40, duration: 1.4, ease: 'expo.out', stagger: 0.08 }, 0.6)
    .from('.hero__copy > *, .now', { y: 34, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, clearProps: 'transform,opacity,visibility' }, 1.05)
    .from('.sun', { scale: 0, duration: 0.9, ease: 'back.out(1.8)' }, 1.1);
}

export function initReveals() {
  if (reduced) return;
  document.querySelectorAll('[data-lines]').forEach((el) => {
    SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true, aria: 'none',
      onSplit: (self) => gsap.from(self.lines, { yPercent: 105, rotate: 2.5, duration: 1.05, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 84%', once: true } }),
    });
  });
  const format = new Intl.NumberFormat('en');
  document.querySelectorAll('[data-count-to]').forEach((el) => {
    const to = Number(el.dataset.countTo); const suffix = el.dataset.suffix ?? ''; const n = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(n, { v: to, duration: 1.6, ease: 'expo.out', onUpdate: () => { el.textContent = format.format(Math.round(n.v)) + suffix; } }) });
  });
}

/** Loops on floors that nobody can see only cost battery. */
export function initStillness() {
  const watch = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-away', !e.isIntersecting)), { rootMargin: '80px' });
  document.querySelectorAll('main > section, .night').forEach((el) => watch.observe(el));
}

/** Things that should happen once, when their section comes into view. */
export function onceVisible(el, fn, margin = '0px 0px -18% 0px') {
  const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch.disconnect(); fn(); } }, { rootMargin: margin });
  watch.observe(el);
}
