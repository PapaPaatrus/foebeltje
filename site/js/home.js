import { load, el, tile, kindName, contactLinks } from './content.js';
import { startSpill } from './spill.js';

const { works, site } = await load();
const grid = document.querySelector('.grid');
const tiles = works.map(w => tile(w, site));
grid.append(...tiles);
document.querySelector('.foot').append(el('a', { href: 'about.html', textContent: 'About' }), ...contactLinks(site));

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bar = document.querySelector('.bar');
const workTop = () => grid.offsetTop - bar.offsetHeight;
const spill = calm ? null : startSpill(tiles, workTop);

// Filters
const filters = document.querySelector('.filters');
const kinds = [...new Set(works.map(w => w.kind))];
for (const k of ['all', ...kinds]) {
  const b = el('button', { type: 'button', textContent: k === 'all' ? 'All' : kindName(site, k) });
  b.setAttribute('aria-pressed', k === 'all');
  b.onclick = () => {
    for (const o of filters.children) o.setAttribute('aria-pressed', o === b);
    tiles.forEach(t => { t.hidden = k !== 'all' && t.dataset.kind !== k; });
    scrollTo(0, workTop());
    spill?.measure();
  };
  filters.append(b);
}

// Zonder muis: het werk in het midden van je scherm krijgt kleur
const touch = matchMedia('(hover: none)').matches;
const light = () => {
  const mid = innerHeight / 2;
  for (const t of tiles) {
    if (t.hidden) continue;
    const r = t.getBoundingClientRect();
    const inRow = mid >= r.top && mid < r.bottom;
    // binnen een rij schuift de kleur van links naar rechts terwijl je scrolt
    const from = r.left / innerWidth, to = r.right / innerWidth, at = (r.bottom - mid) / r.height;
    t.classList.toggle('lit', inRow && 1 - at >= from - .01 && 1 - at < to + .01);
  }
};
const onScroll = () => {
  document.body.classList.toggle('at-intro', scrollY < workTop() - innerHeight * .12);
  if (touch) light();
};
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

// Terugkomen waar je was
history.scrollRestoration = 'manual';
const nav = performance.getEntriesByType('navigation')[0]?.type;
const saved = sessionStorage.getItem('scroll');
const jump = () => scrollTo({ top: workTop(), behavior: 'instant' });
if (nav === 'back_forward' && saved) scrollTo(0, +saved);
else if (location.hash === '#work') jump();
addEventListener('pagehide', () => sessionStorage.setItem('scroll', scrollY));
document.querySelector('.skip').onclick = e => { e.preventDefault(); jump(); tiles[0].focus({ preventScroll: true }); };
onScroll();
