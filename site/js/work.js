import { load, el, tile, kindName } from './content.js';

const { works, site } = await load();
const slug = new URLSearchParams(location.search).get('w');
const i = Math.max(0, works.findIndex(w => w.slug === slug));
const w = works[i], next = works[(i + 1) % works.length];
document.title = `${w.title} — Foebeltje`;

const zoom = document.querySelector('.zoom');
const open = (im, e) => {
  const big = el('img', { src: `${im.src}.jpg`, alt: '' });
  const r = e.currentTarget.getBoundingClientRect();
  const fx = e.clientX ? (e.clientX - r.left) / r.width : .5, fy = e.clientY ? (e.clientY - r.top) / r.height : .5;
  const width = Math.max(innerWidth, r.width * 2.2), height = width * im.h / im.w;
  big.style.width = width + 'px';
  zoom.replaceChildren(big);
  zoom.showModal();
  zoom.scrollTo(width * fx - innerWidth / 2, height * fy - innerHeight / 2);
};
zoom.onclick = () => zoom.close();

const title = el('h1', { className: 'title' }, el('span', { textContent: w.title }));
const plates = el('div', { className: 'plates' }, ...w.images.map((im, k) => {
  const b = el('button', { type: 'button' }, el('img', {
    src: `${im.src}.jpg`, width: im.w, height: im.h, alt: `${w.title}${w.images.length > 1 ? `, ${k + 1} of ${w.images.length}` : ''}`,
    loading: k ? 'lazy' : 'eager',
  }));
  b.setAttribute('aria-label', `Zoom in on ${w.title}${w.images.length > 1 ? ` ${k + 1}` : ''}`);
  b.onclick = e => open(im, e);
  const f = el('figure', { className: 'plate' }, b);
  if (w.images.length > 1) f.append(el('figcaption', { textContent: `${k + 1} / ${w.images.length}` }));
  return f;
}));
const main = document.querySelector('main');
main.append(title, el('div', { className: 'meta' }, el('b', { textContent: w.year }), el('span', { textContent: kindName(site, w.kind) })));
if (w.audio) main.append(el('div', { className: 'words' }, el('audio', { src: w.audio, controls: true })));
if (w.text) main.append(el('div', { className: 'words', textContent: w.text }));
const nt = tile(next, site); nt.querySelector('.cap').remove();
main.append(plates, el('div', { className: 'next' },
  el('a', { href: nt.href }, el('p', { textContent: 'Next' }), el('p', { className: 'next-title', textContent: next.title })), nt));
nt.setAttribute('aria-hidden', 'true'); nt.tabIndex = -1;

// Titel vult de breedte, met een maximum
const fit = () => {
  const s = title.firstChild;
  title.style.fontSize = '100px';
  const room = title.clientWidth - 2 * parseFloat(getComputedStyle(title).paddingLeft);
  title.style.fontSize = Math.min(100 * room / s.getBoundingClientRect().width, innerWidth * .11, 170) + 'px';
};
fit(); addEventListener('resize', fit); document.fonts.load('900 100px Anybody').then(fit);
