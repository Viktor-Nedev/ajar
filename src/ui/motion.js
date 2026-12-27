import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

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
  if (lenis) lenis.scrollTo(target, { duration: 1.5, easing: (t) => 1 - (1 - t) ** 4 });
  else target.scrollIntoView();
}
export const holdScroll = (hold) => { if (lenis) lenis[hold ? 'stop' : 'start'](); document.documentElement.classList.toggle('is-held', hold); };

/** Shutters stay closed until the fonts and the first plan are there, but never longer than 2.5 seconds. */
export async function openShutters(ready) {
  const box = document.querySelector('.preloader');
  const plate = box.querySelector('[data-count]');
  const limit = new Promise((done) => { setTimeout(done, 2500); });
  const waiting = Promise.race([Promise.all([ready, document.fonts.ready]), limit]);
  if (reduced) { await waiting; box.remove(); return; }
  const clock = { h: 0 };
  const count = gsap.to(clock, { h: 24, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { plate.textContent = String(Math.round(clock.h) % 24).padStart(2, '0'); } });
  await Promise.all([waiting, count]);
  document.documentElement.classList.add('is-ready');
  gsap.timeline({ onComplete: () => box.remove() })
    .to('.preloader__plate', { scale: 0.2, autoAlpha: 0, duration: 0.35, ease: 'back.in(2)' })
    .to('.preloader__glow', { autoAlpha: 0, duration: 0.1 }, 0.2)
    .to('.preloader__leaf--l', { rotateY: -112, duration: 1.25, ease: 'power3.inOut' }, 0.15)
    .to('.preloader__leaf--r', { rotateY: 112, duration: 1.25, ease: 'power3.inOut' }, 0.15)
    .from('.hero__title span', { yPercent: 115, rotate: 9, duration: 1.15, ease: 'expo.out', stagger: 0.07 }, 0.62)
    .from('.house', { yPercent: 14, duration: 1.3, ease: 'expo.out' }, 0.5)
    .from('.city > div', { yPercent: 40, duration: 1.4, ease: 'expo.out', stagger: 0.08 }, 0.5)
    .from('.hero__copy > *, .now', { y: 34, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, clearProps: 'transform,opacity,visibility' }, 0.95)
    .from('.sun', { scale: 0, duration: 0.9, ease: 'back.out(1.8)' }, 1);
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
