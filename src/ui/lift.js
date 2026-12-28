import { goTo, holdScroll } from './motion.js';

/** The lift panel shows which floor you are on. On phones it opens as a full menu. */
export function initLift() {
  const links = [...document.querySelectorAll('.lift a')];
  const needle = document.querySelector('.lift__needle');
  const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
  const mark = (i) => {
    links.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    needle.style.rotate = `${-70 + (140 * i) / (links.length - 1)}deg`;
  };
  mark(0);
  const watch = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e) => mark(sections.indexOf(e.target)));
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => watch.observe(s));
  new IntersectionObserver(([e]) => { if (e.isIntersecting) mark(links.length - 1); }, { rootMargin: '-60% 0px 0px 0px' }).observe(document.querySelector('.night'));

  const button = document.querySelector('.lift-toggle');
  const menu = document.querySelector('.lift-menu');
  menu.append(...links.map((a) => a.cloneNode(true)), document.querySelector('.lift__town').cloneNode(true));
  const rest = [document.querySelector('main'), document.querySelector('footer')];
  const toggle = (open) => {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.querySelector('span').textContent = open ? 'Close' : 'Floors';
    rest.forEach((el) => { el.inert = open; });
    holdScroll(open);
    if (open) menu.querySelector('a').focus(); else button.focus();
  };
  button.addEventListener('click', () => toggle(menu.hidden));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('[data-town]')) { toggle(false); return; }
    const link = event.target.closest('a');
    if (!link) return;
    event.preventDefault(); event.stopPropagation();
    toggle(false);
    goTo(document.querySelector(link.getAttribute('href')));
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !menu.hidden) toggle(false); });
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches && !menu.hidden) toggle(false); });
}
