import { load, el, kindName, contactLinks, orders } from './content.js';
import { makeGrid } from './grid.js';
import { startBoy } from './boy.js';
import { startSpill } from './spill.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const boy = startBoy(calm);                        // eerst de jongen, die is klein en staat er meteen
const { works, site } = await load(true);
const host = document.querySelector('.grid'), bar = document.querySelector('.bar'), biz = site.business;
const grid = makeGrid(host);
const workTop = () => host.offsetTop - bar.offsetHeight;
const kinds = Object.keys(site.kinds).filter(k => works.some(w => w.kind === k));
const years = works.map(w => +w.year);
document.querySelector('.intro-note').textContent = `${kinds.map(k => kindName(site, k)).join(', ')}. ${Math.min(...years)}–${Math.max(...years)}`;
document.querySelector('.foot').append(
  el('div', { className: 'reach' }, ...contactLinks(site)),
  el('i', { className: 'rune' }),
  el('div', { className: 'small' }, el('span', { textContent: `© ${biz.name}` }), el('span', { textContent: `KvK ${biz.kvk}` }), el('span', { textContent: biz.place }), el('a', { href: 'about.html', textContent: 'About' })));

// Keuzes blijven staan als je terugkomt van een werk
const state = { kind: 'all', order: 'Colour', ...JSON.parse(sessionStorage.getItem('state') || '{}') };
let spill = null, boyReady = false;
const show = () => {
  const list = orders[state.order](works.filter(w => state.kind === 'all' || w.kind === state.kind));
  grid.show(list);
  sessionStorage.setItem('state', JSON.stringify(state));
  sessionStorage.setItem('order', JSON.stringify(list.map(w => w.slug)));
  if (boyReady) { grid.first().forEach(c => c.wake(1)); spill?.tiles(grid.first()); }
};
const group = (box, key, options) => options.forEach(([value, name, count]) => {
  const b = el('button', { type: 'button', textContent: name });
  if (count) b.append(el('sup', { textContent: count }));
  b.setAttribute('aria-pressed', state[key] === value);
  b.onclick = () => {
    state[key] = value;
    for (const o of box.children) o.setAttribute('aria-pressed', o === b);
    show(); toWork();
  };
  box.append(b);
});
const toWork = () => scrollTo({ top: workTop() + 1, behavior: 'instant' });
group(document.querySelector('.filters'), 'kind', [['all', 'All', works.length], ...kinds.map(k => [k, kindName(site, k), works.filter(w => w.kind === k).length])]);
group(document.querySelector('.order'), 'order', Object.keys(orders).map(o => [o, o]));
show();



const onScroll = () => document.body.classList.toggle('at-intro', scrollY < workTop() - 1);
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { onScroll(); });

// Pas als hij er staat komt de kunst: eerst voor in zijn lijf, dan wat hij gaat uitkotsen
boy.ready.then(() => {
  boyReady = true;
  grid.first().forEach(c => c.wake(1));
  if (!calm) spill = startSpill(grid.first(), workTop, boy);
});

// Terugkomen waar je was
history.scrollRestoration = 'manual';
const nav = performance.getEntriesByType('navigation')[0]?.type, saved = +sessionStorage.getItem('scroll');
if (saved && (nav === 'back_forward' || location.hash === '#work')) { grid.grow(saved); scrollTo({ top: saved, behavior: 'instant' }); if (location.hash === '#work' && saved < workTop()) toWork(); }
else if (location.hash === '#work') toWork();
addEventListener('pagehide', () => sessionStorage.setItem('scroll', scrollY));
onScroll();
