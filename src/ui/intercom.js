// The intercom by the street door. Ring a name, or type a word, and somebody comes to the window.
import { ANSWERS, search, TOPICS } from '../data/answers.js';
import { pic } from './art.js';
import { NEIGHBOURS } from './doors.js';

export function initIntercom() {
  const box = document.querySelector('.intercom'); const pane = document.querySelector('.ask__window'); let topic = TOPICS[0][0]; let here = null;
  box.innerHTML = `<div class="intercom__speaker" aria-hidden="true">${pic('grille')}</div>
    <label class="intercom__find"><span>Ask in a word</span><input type="search" autocomplete="off" placeholder="mould, baby, noise" /></label>
    <div class="intercom__topics" role="group" aria-label="Topics">${TOPICS.map(([id, name]) => `<button type="button" data-topic="${id}">${name}</button>`).join('')}</div>
    <ul></ul><p class="intercom__none" role="status"></p>`;
  const list = box.querySelector('ul'); const input = box.querySelector('input'); const none = box.querySelector('.intercom__none');

  const come = (id) => { if (id === here) return; here = id; pane.innerHTML = `<span>${pic(id)}${pic(`${id}-2`)}</span>`; };
  const nameOf = (id) => (id === 'ada' ? 'Ada’s mother' : NEIGHBOURS.find((n) => n.id === id).name.split(',')[0]);
  const toggle = (li, open) => {
    list.querySelectorAll('li').forEach((other) => { const on = other === li && open; other.querySelector('button').setAttribute('aria-expanded', String(on)); other.querySelector('.intercom__answer').hidden = !on; });
    box.classList.remove('is-ringing'); void box.offsetWidth; if (open) { box.classList.add('is-ringing'); come(li.dataset.who); }
  };
  const show = (items, first) => {
    list.replaceChildren(...items.map((x) => {
      const i = ANSWERS.indexOf(x); const li = document.createElement('li'); li.dataset.who = x.who;
      li.innerHTML = `<h3><button type="button" aria-expanded="false" aria-controls="line-${i}" id="ring-${i}"><i aria-hidden="true"></i><span>${x.q}</span></button></h3><div class="intercom__answer" id="line-${i}" role="region" aria-labelledby="ring-${i}" hidden><p><b>${nameOf(x.who)}:</b> ${x.a}</p>${x.go ? `<a href="${x.go[1]}">${x.go[0]}</a>` : ''}</div>`;
      return li;
    }));
    if (first && list.firstElementChild) { toggle(list.firstElementChild, true); box.classList.remove('is-ringing'); }
  };
  const showTopic = () => {
    none.textContent = ''; box.querySelectorAll('[data-topic]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.topic === topic && !input.value.trim())));
    show(ANSWERS.filter((x) => x.topic === topic), true);
  };
  box.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-topic]'); if (tab) { topic = tab.dataset.topic; input.value = ''; showTopic(); return; }
    const button = event.target.closest('h3 button'); if (button) toggle(button.closest('li'), button.getAttribute('aria-expanded') !== 'true');
  });
  input.addEventListener('input', () => {
    if (!input.value.trim()) { showTopic(); return; }
    box.querySelectorAll('[data-topic]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    const found = search(input.value); show(found, found.length === 1);
    none.textContent = found.length ? `${found.length} ${found.length === 1 ? 'answer' : 'answers'}` : 'Nobody in the building knows that one. Try a shorter word, or pick a topic above.';
  });
  showTopic();
}
