// De catalogus: vier blokken breed (telefoon: twee). Af en toe is er één blok twee breed of twee hoog.
// Elk blok is een stapel: beweeg opzij en je bladert door de beelden die bij elkaar horen.
import { el, workUrl, small, large } from './content.js';

const LOOP_FROM = 10;                              // minder series dan dit: gewoon één keer laten zien
const UNITS = 8;                                   // een groep vult 4x2 vakken (telefoon 2x4)
const PLACES = [1, 3, 0, 5, 2, 4];                 // waar in de groep het dubbele blok komt
// Alleen werk met "double" in works.json krijgt een dubbel blok: dat getal is het beeld dat er qua vorm in past
const shapeOf = w => w.images[w.double - 1].w > w.images[w.double - 1].h ? 'wide' : 'tall';

const cell = (w, shape) => {
  const n = w.images.length, start = shape ? w.double - 1 : 0;
  let ready = 0;                                   // 0: nog niks laden, 1: alleen het bovenste beeld, 2: de hele stapel
  const frame = el('div', { className: 'frame' }), sheets = [];
  const num = el('span', { textContent: w.year });
  const a = el('a', { className: `cell ${shape}${n > 1 ? ' pile' : ' alone'}`, href: workUrl(w) }, frame,
    el('div', { className: 'cap' }, el('b', { textContent: w.title }), num));
  a.setAttribute('aria-label', `${w.title}, ${w.year}${n > 1 ? `, ${n} images` : ''}`);
  const fetchIt = j => { if (sheets[j] && !sheets[j].src && ready > (j === start ? 0 : 1)) sheets[j].src = small(w.images[j]); };
  const sheet = j => { sheets[j] ??= frame.appendChild(el('img', { alt: '', decoding: 'async', width: w.images[j].w, height: w.images[j].h })); fetchIt(j); return sheets[j]; };
  let top = -1;
  const lay = (k, touched) => {
    if (k === top) return;
    top = k;
    for (let j = 0; j < n; j++) {
      const d = (j - k + n) % n;
      if (d < 3) sheet(j);
      if (sheets[j]) { sheets[j].style.setProperty('--d', Math.min(d, 3)); sheets[j].style.zIndex = 9 - d; sheets[j].style.opacity = d < 3 ? 1 : 0; }
    }
    num.textContent = touched && n > 1 ? `${k + 1} / ${n}` : w.year;
  };
  lay(start);
  a.wake = level => {
    if (level <= ready) return;
    ready = level;
    for (let j = 0; j < n; j++) fetchIt(j);
    // Breed blok: eerst snel het kleine beeld, daarna het scherpe
    if (level > 1 && shape === 'wide') { const sharp = new Image(); sharp.src = large(w.images[start]); sharp.decode().then(() => { sheets[start].src = sharp.src; }).catch(() => {}); }
  };
  a.addEventListener('click', () => { sheets[top].style.viewTransitionName = 'work'; });     // groeit door naar de pagina van het werk
  a.next = () => lay((top + 1) % n, true);
  a.rest = () => { top = -1; lay(start); };
  a.onpointermove = e => {
    if (e.pointerType !== 'mouse') return;
    const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (n > 1) lay(Math.min(n - 1, Math.max(0, Math.floor(x * n))), true);
    else sheets[start].style.transformOrigin = `${x * 100}% ${y * 100}%`;
  };
  a.onpointerenter = e => { if (e.pointerType === 'mouse') for (let j = 0; j < n; j++) sheet(j).style.zIndex ||= 0; };
  a.onpointerleave = a.rest;
  return a;
};

export function makeGrid(host) {
  let list = [], groups = [], rows = [], cursor = 0;
  const loops = () => list.length >= LOOP_FROM;
  const cols = () => innerWidth > 860 ? 4 : 2;
  const height = () => host.clientWidth / cols() * 1.236 * UNITS / cols();
  const near = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? (fill(e.target), [...e.target.children].forEach(c => c.wake(2))) : rows.indexOf(e.target) > 1 && empty(e.target)), { rootMargin: '1200px 0px' });
  // Zonder muis bladert het blok in het midden van je scherm vanzelf
  const touch = matchMedia('(hover: none)').matches, lit = new Set();
  const middle = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) lit.add(e.target); else if (lit.delete(e.target)) e.target.rest(); }), { rootMargin: '-30% 0px -30% 0px', threshold: .6 });
  if (touch && !matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => lit.forEach(c => c.classList.contains('pile') && c.next()), 1400);

  const compose = () => {
    const take = k => loops() ? list[(cursor + k) % list.length] : list[cursor + k];
    const seven = Array.from({ length: UNITS - 1 }, (_, k) => take(k)).filter(Boolean), stars = seven.filter(w => w.double);
    if (stars.length && seven.length === UNITS - 1) {
      const star = stars[groups.length % stars.length], rest = seven.filter(w => w !== star);
      rest.splice(PLACES[groups.length % PLACES.length], 0, star);
      cursor += UNITS - 1;
      return rest.map(w => [w, w === star ? shapeOf(w) : '']);
    }
    const all = Array.from({ length: UNITS }, (_, k) => take(k)).filter(Boolean);
    cursor += UNITS;
    return all.map(w => [w, '']);
  };
  const fill = row => {
    if (row.childElementCount) return;
    row.append(...groups[rows.indexOf(row)].map(([w, s]) => cell(w, s)));
    if (touch) row.querySelectorAll('.cell').forEach(c => middle.observe(c));
  };
  const empty = row => { row.querySelectorAll('.cell').forEach(c => { middle.unobserve(c); lit.delete(c); }); row.replaceChildren(); };
  const grow = until => {
    const h = height();
    while ((loops() || cursor < list.length) && rows.length * h < until) {
      groups.push(compose());
      const row = el('div', { className: 'group' });
      if (groups.at(-1).length < UNITS - 1) row.classList.add('short');
      rows.push(row); host.append(row); near.observe(row);
    }
  };
  const render = () => {
    near.disconnect(); middle.disconnect(); lit.clear();
    groups = []; rows = []; cursor = 0; host.replaceChildren();
    grow(innerHeight * 5);
    rows.slice(0, 2).forEach(fill);
  };
  addEventListener('scroll', () => grow(scrollY - host.offsetTop + innerHeight * 5), { passive: true });
  return {
    show(works) { list = works; render(); },
    grow, loops,
    first: () => rows.slice(0, 2).flatMap(r => [...r.querySelectorAll('.cell')]),
  };
}
