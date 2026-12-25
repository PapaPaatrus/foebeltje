// Het einde van de site. De draak grijpt de rand van het witte vel, eet de laatste werken op en groeit.
// Dan poept hij je socials uit en krast met zijn staart Foebeltje in het glas.
// Los onderdeel: wil je een ander einde, dan vervang je dit bestand en .end in index.html.
import { dragon, lettering, canvasPen, REST } from './dragon.js';
import { el, contactLinks } from './content.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t);
const LIGHT = '#ece8dd', DARK = '#131315';
// De vijf punten van de staart: naam en wat je dan te zien krijgt (leeg: komt nog)
const POINTS = [['.jpg', 'all'], ['.png', 'landscape'], ['.mov', 'film'], ['.mp3', 'rap'], ['.doc', 'poetry']];

export function startEnd({ host, bar, site, kinds, pick, calm }) {
  const end = document.querySelector('.end'), stage = end.querySelector('.stage');
  const canvas = document.body.appendChild(Object.assign(document.createElement('canvas'), { className: 'beast', ariaHidden: 'true' })), ctx = canvas.getContext('2d');
  const socials = el('nav', { className: 'droppings', ariaLabel: 'Contact' }, ...contactLinks(site).reverse());
  const points = el('div', { className: 'points' }, ...POINTS.map(([name, kind]) => {
    const on = kind === 'all' || kinds.includes(kind), b = el(on ? 'button' : 'span', { textContent: name });
    if (on) b.onclick = () => pick(kind); else b.title = 'Soon';
    return b;
  }));
  const b = site.business;
  const small = el('p', { className: 'small' }, `© ${b.name}`, el('span', { textContent: `KvK ${b.kvk}` }), el('span', { textContent: b.place }), el('a', { href: 'about.html', textContent: 'About' }));
  stage.append(el('h2', { textContent: 'Foebeltje' }), socials, points, small);

  let W, H, dpr, K, running = false, last = 0, t = 0, mouse = null;
  const bites = new WeakMap(), jaws = [0, 0, 0], gulps = [-1, -1, -1], look = [[0, 0], [0, 0], [0, 0]];
  const measure = () => {
    W = document.documentElement.clientWidth; H = stage.offsetHeight; dpr = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = W * dpr; canvas.height = innerHeight * dpr;
    const phone = W < 861; K = phone
      ? { phone, s: W / 1010, x: -W * .02, y: H * .5, eat: 1.5, lk: W * .86 / 1090, lx: W * .29, ly: H * .3, rx: W * .39, ry: H * .125 }
      : { phone, s: Math.min(W / 1240, H * .6 / 540), eat: 1.12, lk: Math.min(W * .5 / 1090, H * .4 / 440) };
    if (!phone) { K.x = W * .015; K.y = H - 572 * K.s; K.lx = W * .55; K.ly = H * .37; K.rx = K.lk * 590; K.ry = Math.min(K.lk * 270, K.ly - K.lk * 80 - 88); }
    wake();
  };

  const barsten = (x, y, r, seed, u) => {                                       // een paar dunne barsten in het glas
    if (u <= 0) return;
    ctx.strokeStyle = LIGHT; ctx.lineWidth = 1; ctx.globalAlpha = .55; ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      let a = seed + i * 1.05 + Math.sin(seed * 9 + i * 5) * .4, px = x, py = y; const len = r * (.45 + .55 * Math.abs(Math.sin(seed * 3 + i * 7))) * u;
      ctx.moveTo(px, py);
      for (let k = 1; k <= 4; k++) { a += Math.sin(seed + i * 3 + k * 11) * .3; px += Math.cos(a) * len / 4; py += Math.sin(a) * len / 4; ctx.lineTo(px, py); if (k === 2 && i % 2) { ctx.lineTo(px + Math.cos(a + .8) * len * .22, py + Math.sin(a + .8) * len * .22); ctx.moveTo(px, py); } }
    }
    ctx.stroke(); ctx.globalAlpha = 1;
  };

  const draw = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    const top = end.getBoundingClientRect().top, edge = host.getBoundingClientRect().bottom, s = calm ? 1e9 : H - edge;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (s < -H * .1 || top + end.offsetHeight < 0) { running = false; return; }
    const oy = calm ? top : 0;                                                   // zonder beweging hoort hij gewoon bij de pagina
    const q = clamp(s / H), u = calm ? 1 : clamp((s - H) / (end.offsetHeight - 2 * H));
    // Hij groeit van elke hap
    const settle = soft(clamp(u / .2)), sc = K.s * mix(mix(.62, K.eat, soft(q)), 1, settle);
    const hang = edge - 34 * sc, restX = K.x, eatX = K.phone ? W * .5 - 330 * sc : (W - 1000 * sc) * .42;
    const x = mix(eatX, restX, settle), y0 = Math.max(hang, mix(K.phone ? H * .3 : H - 545 * sc, K.y, settle)), free = clamp((y0 - hang) / (150 * sc)), y = y0 + oy;
    const lx = p => (p - x) / sc, ly = p => (p - y) / sc;

    // Happen
    const catchers = [0, 0, 0], food = []; let nth = 0;
    if (!calm) for (const c of host.querySelectorAll('.group:nth-last-child(-n+3) .cell')) {
      const im = [...c.querySelectorAll('img')].find(i => i.style.zIndex === '9'); if (!im) continue;
      const r = c.getBoundingClientRect(), late = (++nth * .618) % 1, go = edge < H * (.9 - .42 * late);       // één voor één
      let f = bites.get(c); if (!f) bites.set(c, f = { a: go ? 1 : 0, m: Math.floor(clamp((r.left + r.width / 2) / W * 3, 0, 2)) });
      const was = f.a; f.a = clamp(f.a + (go ? dt / .75 : -dt / .4));
      c.classList.toggle('eaten', f.a > 0);
      if (f.a > 0 && f.a < 1) { catchers[f.m] = Math.max(catchers[f.m], f.a); food.push([im, f]); }
      if (was < 1 && f.a >= 1) gulps[f.m] = 0;
    }
    const heads = REST.heads.map((h, i) => {
      const want = catchers[i] ? 1 : i === 1 ? .95 : .35 + .25 * Math.sin(t * .9 + i * 2);
      jaws[i] += (want - jaws[i]) * Math.min(1, dt * 14);
      if (gulps[i] >= 0) { gulps[i] += dt * 1.5; if (gulps[i] > 1.2) gulps[i] = -1; }
      // Terwijl hij hangt kijken de koppen omhoog, naar het eten
      const up = 1 - free, ax = [70, 250, 500][i], ay = [180, 150, 160][i];
      let hx = mix(h.x, ax, up) + Math.sin(t * .8 + i * 2) * 5, hy = mix(h.y, ay, up) + Math.cos(t * .7 + i) * 5, a = h.a;
      a = i === 2 ? mix(h.a, -.75, up) : mix(h.a, Math.PI + .75, up);
      let gx = 0, gy = 0;
      if (mouse && free > .5) { const dx = lx(mouse[0]) - hx, dy = ly(mouse[1]) - hy, l = Math.hypot(dx, dy) || 1, m = Math.min(30, l * .1); gx = dx / l * m; gy = dy / l * m; }
      look[i][0] += (gx - look[i][0]) * Math.min(1, dt * 4); look[i][1] += (gy - look[i][1]) * Math.min(1, dt * 4);
      return { x: hx + look[i][0], y: hy + look[i][1], a: a + look[i][1] * .008 * (i === 2 ? 1 : -1), jaw: jaws[i], gulp: gulps[i], knight: i === 1 && free > .6 && !catchers[1], blink: Math.sin(t * .7 + i * 2.1) > .985, k: .9 };
    });
    const grab = [[40, ly(edge + oy) + 4], [345, ly(edge + oy) + 4]].map(([gx, gy], i) => { const r = [[286, 398], [318, 466]][i], f = soft(free); return [mix(gx, r[0], f), mix(gy, r[1], f)]; });

    // De vijf staartpunten gaan om het logo staan; de middelste krast
    const spread = soft(clamp((u - .3) / .16)), write = clamp((u - .44) / .38), cx = K.lx + K.lk * 250, cy = K.ly - K.lk * 80 + oy;
    const spots = K.phone ? [[-.95, -.5, -2.6], [-.25, -1, -2], [.4, -1, -1.4], [.95, -.66, -.7], [.95, .72, .5]] : [[-.98, -.35, -2.9], [-.45, -.98, -2.1], [.25, -.92, -1.6], [.86, -.86, -.9], [.98, .3, .3]];
    let nib = null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const flat = canvasPen(ctx, LIGHT, DARK);
    const word = () => { nib = write > 0 ? lettering(flat, K.lx, K.ly + oy, K.lk, { grow: write, halo: 5, weight: K.phone ? 1.25 : 1.1 }) : null; };
    const tips = spots.map(([a, b_, d], i) => ({ x: lx(cx + a * K.rx), y: ly(cy + b_ * K.ry), a: d, pull: spread }));
    word();
    if (nib && write < 1) { const n = tips[2]; n.a = -2.35; n.x = lx(nib[0]) + 34; n.y = ly(nib[1]) + 35; }
    [[-190, -150, 1.3, .06], [232, -190, 4.1, .42], [612, 0, 2.2, .72]].forEach(([a, b2, seed, at]) => barsten(K.lx + (a - b2 * .3) * K.lk, K.ly + (b2 - a * .1) * K.lk + oy, K.lk * 190, seed, soft(clamp((write - at) / .1))));

    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, x * dpr, y * dpr);
    const out = dragon(canvasPen(ctx, LIGHT, DARK), t, { heads, grab, grip: 1 - free, tips: spread > 0 ? tips : null, tail: spread, simple: K.phone });

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    word();                                                                      // het logo ligt over de staarten heen
    for (const [im, f] of food) {                                                // van het vel de bek in
      const r = im.getBoundingClientRect(), h = heads[f.m], e = f.a ** 1.7, mx = x + (h.x + Math.cos(h.a) * 40) * sc, my = y + (h.y + Math.sin(h.a) * 40 + 8) * sc, z = mix(1, .1, e);
      ctx.save(); ctx.translate(mix(r.left + r.width / 2, mx, e), mix(r.top + r.height / 2, my, e)); ctx.rotate(e * (f.m - .6) * .9); ctx.drawImage(im, -r.width / 2 * z, -r.height / 2 * z, r.width * z, r.height * z); ctx.restore();
    }
    // Socials vallen uit zijn achterste
    const bum = [x + 792 * sc, y - oy + 412 * sc];
    [...socials.children].forEach((a, i) => {
      const k = clamp((u - .2 - i * .055) / .13), f = k < .6 ? (k / .6) ** 2 : 1 - .09 * Math.sin((k - .6) / .4 * Math.PI) * (1 - (k - .6) / .4), homeX = a.offsetLeft, homeY = a.offsetTop + socials.offsetTop;
      a.style.transform = k < 1 ? `translate(${(bum[0] - homeX - socials.offsetLeft - 20) * (1 - k ** .7)}px, ${(bum[1] - homeY) * (1 - f)}px) scale(${mix(.2, 1, Math.min(1, k * 1.8))}) rotate(${(1 - k) * (i % 2 ? 50 : -40)}deg)` : '';
      a.style.visibility = k > 0 ? 'visible' : 'hidden';
    });
    [...points.children].forEach((p, i) => { const [px, py] = out.tips[i][1]; p.style.transform = `translate(${x + px * sc}px, ${y - oy + py * sc}px) translate(-50%, -50%)`; p.style.opacity = clamp((u - .84) / .08); p.style.pointerEvents = u > .88 ? 'auto' : 'none'; });
    small.style.opacity = clamp((u - .84) / .1);
    if (!calm) requestAnimationFrame(draw); else running = false;
  };
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(draw); } };
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', measure);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; }, { passive: true });
  measure();
  return { wake };
}
