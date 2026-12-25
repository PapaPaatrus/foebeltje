import { load, el, kindName, workUrl, orders, small, large } from './content.js';

const { works, site } = await load();
const slug = new URLSearchParams(location.search).get('w');
const w = works.find(x => x.slug === slug) ?? works[0];
// Vorige en volgende volgen de volgorde waarin je aan het kijken was
const bySlug = new Map(works.map(x => [x.slug, x]));
let list = JSON.parse(sessionStorage.getItem('order') || '[]').map(s => bySlug.get(s)).filter(Boolean);
if (!list.includes(w)) list = orders.Colour(works);
const i = list.indexOf(w), at = n => list[(i + n + list.length) % list.length];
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

const many = w.images.length > 1;
const plates = el('div', { className: 'plates' }, ...w.images.map((im, k) => {
  const b = el('button', { type: 'button' }, el('img', {
    src: large(im), width: im.w, height: im.h, alt: `${w.title}${many ? `, ${k + 1} of ${w.images.length}` : ''}`, loading: k ? 'lazy' : 'eager',
  }));
  b.firstChild.style.background = `url(${small(im)}) center / 100% 100%`;       // het kleine beeld staat er meteen
  if (!k) b.firstChild.style.viewTransitionName = 'work';
  b.setAttribute('aria-label', `Zoom in on ${w.title}${many ? ` ${k + 1}` : ''}`);
  b.onclick = e => open(im, e);
  const f = el('figure', { className: 'plate' }, b);
  if (many) f.append(el('figcaption', { textContent: `${k + 1} / ${w.images.length}` }));
  return f;
}));
const turn = (x, name) => el('a', { href: workUrl(x) }, el('span', { textContent: name }), el('b', { textContent: x.title }));
const side = el('div', { className: 'side' }, el('h1', { className: 'title', textContent: w.title }),
  el('div', { className: 'meta' }, kindName(site, w.kind), el('span', { textContent: w.year })));
if (w.audio) side.append(el('audio', { src: w.audio, controls: true }));
if (w.text) side.append(el('div', { className: 'words', textContent: w.text }));
if (w.link) side.append(el('a', { className: 'watch', href: w.link[1], target: '_blank', rel: 'noopener', textContent: `${w.link[0]} ↗` }));
side.append(el('nav', { className: 'turn' }, turn(at(-1), 'Previous'), turn(at(1), 'Next')));
document.querySelector('main').append(el('div', { className: 'split' }, side, plates));
addEventListener('keydown', e => {
  if (zoom.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') location.href = workUrl(at(1));
  if (e.key === 'ArrowLeft') location.href = workUrl(at(-1));
});
