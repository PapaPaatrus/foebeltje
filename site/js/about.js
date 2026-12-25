import { load, el, contactLinks } from './content.js';
const { site } = await load(), a = site.about;
const part = (name, ...kids) => el('section', { className: 'split' }, el('h2', { textContent: name }), ...kids);
document.querySelector('main').append(
  el('section', { className: 'split lead' }, el('h1', { textContent: a.lead })),
  part('Foebeltje', el('div', { className: 'body' }, ...a.text.map(t => el('p', { textContent: t })))),
  part('Forms', el('ul', { className: 'formats' }, ...a.formats.map(([n, x]) => el('li', {}, n, el('span', { textContent: x }))))),
  part('Contact', el('div', { className: 'formats contact' }, ...contactLinks(site).map(l => el('div', {}, l)))),
  part('Business', el('div', { className: 'body' }, el('p', { textContent: `${site.business.name}, Menno Poorthuis. KvK ${site.business.kvk}. ${site.business.place}.` }))));
