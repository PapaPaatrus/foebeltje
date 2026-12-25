// De catalogus: gulden rechthoeken met een groot, een middelgroot en een klein werk, en een leeg vak.
// Rijen buiten beeld worden leeggemaakt, zodat je oneindig kunt scrollen zonder dat het traag wordt.
import { el, workUrl } from './content.js';

const SHAPES = ['', 'b', 'd', 'c', 'c', 'b', '', 'd'];
const LOOP_FROM = 24;                              // minder werken dan dit: gewoon één keer laten zien
const quiet = w => w.kind === 'photo' ? 2 : w.kind === 'landscape' ? 1 : 0;
const PARTS = ['big', 'mid', 'small'];

const cell = (w, part) => {
  const im = w.images[0], other = w.images[1];
  const first = el('img', { src: `${im.src}-s.jpg`, alt: '', decoding: 'async', className: other ? 'has-other' : 'alone', width: im.w, height: im.h });
  const a = el('a', { className: `cell ${part}`, href: workUrl(w) }, el('div', { className: 'frame' }, first));
  a.setAttribute('aria-label', `${w.title}, ${w.year}`);
  if (part !== 'small') a.append(el('div', { className: 'cap' }, el('b', { textContent: w.title }), el('span', { textContent: w.year })));
  // Een andere foto van hetzelfde werk, of anders een blik van dichtbij
  a.showOther = () => {
    if (other && !a.querySelector('.other')) a.firstChild.append(el('img', { src: `${other.src}-s.jpg`, alt: '', className: 'other' }));
  };
  a.onpointerenter = a.showOther;
  if (!other) a.onpointermove = e => {
    const r = a.getBoundingClientRect();
    first.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
  };
  return a;
};

export function makeGrid(host) {
  let list = [], rects = 0, rows = [], keep = 0;
  const wide = () => innerWidth > 1900 ? 3 : innerWidth > 860 ? 2 : 1;
  const loops = () => list.length >= LOOP_FROM;
  const near = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? fill(e.target) : rows.indexOf(e.target) >= keep && empty(e.target)), { rootMargin: '1200px 0px' });
  const middle = new IntersectionObserver(es => es.forEach(e => { e.target.classList.toggle('lit', e.isIntersecting); if (e.isIntersecting) e.target.showOther(); }), { rootMargin: '-38.2% 0px -38.2% 0px', threshold: .6 });
  const touch = matchMedia('(hover: none)').matches;

  const fill = row => {
    if (row.childElementCount) return;
    const n = rows.indexOf(row);
    for (let r = 0; r < rects; r++) {
      const k = n * rects + r, trio = [0, 1, 2].map(i => list[loops() ? (k * 3 + i) % list.length : k * 3 + i]).filter(Boolean);
      trio.sort((a, b) => quiet(a) - quiet(b));    // tekeningen en schilderijen krijgen de ruimte
      const box = el('div', { className: `rect ${SHAPES[(n * 2 + r) % SHAPES.length]}` });
      trio.forEach((w, i) => box.append(cell(w, PARTS[i])));
      const s = trio[2];
      if (s) box.append(el('div', { className: 'cell note' }, el('p', { textContent: s.title }), el('span', { textContent: s.year })));
      row.append(box);
    }
    if (touch) row.querySelectorAll('a.cell').forEach(c => middle.observe(c));
  };
  const empty = row => { row.querySelectorAll('a.cell').forEach(c => middle.unobserve(c)); row.replaceChildren(); };

  const grow = until => {
    const most = loops() ? Infinity : Math.ceil(list.length / (rects * 3));
    const h = host.clientWidth / (rects * 1.618);
    while (rows.length < most && rows.length * h < until) {
      const row = el('div', { className: 'row' });
      rows.push(row); host.append(row); near.observe(row);
    }
  };
  const render = () => {
    near.disconnect(); middle.disconnect();
    rects = wide(); rows = []; host.replaceChildren();
    host.style.setProperty('--rects', rects);
    grow(innerHeight * 5);
    keep = Math.min(rows.length, Math.ceil(innerHeight / (host.clientWidth / (rects * 1.618))) + 1);
    rows.slice(0, keep).forEach(fill);
  };
  addEventListener('scroll', () => grow(scrollY - host.offsetTop + innerHeight * 5), { passive: true });
  return {
    show(works) { list = works; render(); },
    refit() { if (wide() !== rects) { render(); return true; } },
    grow, loops,
    first: () => rows.slice(0, keep).flatMap(r => [...r.querySelectorAll('a.cell')]),
  };
}
