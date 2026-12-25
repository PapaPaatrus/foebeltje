import { load, el, contactLinks } from './content.js';
const { site } = await load(), a = site.about;
document.querySelector('main').append(
  el('h1', { className: 'lead', textContent: a.lead }),
  el('div', { className: 'body' }, ...a.text.map(t => el('p', { textContent: t }))),
  el('ul', { className: 'formats' }, ...a.formats.map(([n, x]) => el('li', {}, n, el('span', { textContent: x })))),
  el('div', { className: 'teachers' }, el('p', { textContent: a.teachersIntro }), el('ul', {}, ...a.teachers.map(t => el('li', { textContent: t })))),
  el('div', { className: 'contact' }, ...contactLinks(site)));
