// Het overgeven. Hij hangt boven je en alles komt eruit: snippers en hele werken, over je scherm en over het logo.
// De letters krijgen kleur, laten los en vallen mee. Daarna landt alles in het raster dat van onderen omhoog komt.
// Los onderdeel: wil je iets anders als voorpagina, dan vervang je dit bestand, boy.js en .intro in index.html.

const SCRAPS = 340;           // aantal snippers
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function startSpill(tiles, workTop, boy) {
  const canvas = document.querySelector('.spill'), ctx = canvas.getContext('2d'), note = document.querySelector('.intro-note'), h1 = document.querySelector('.stage h1');
  const letters = [...h1.textContent].map(c => Object.assign(document.createElement('span'), { textContent: c, ariaHidden: 'true' }));
  h1.ariaLabel = h1.textContent; h1.replaceChildren(...letters);
  let imgs = [], flight = [], slots = [], sprites = [];
  let W, H, dpr, end, unit, at = scrollY, last = 0, running = false, jumped = false;

  const scraps = Array.from({ length: SCRAPS }, (_, i) => ({
    born: i / SCRAPS, a: (rnd() - .5) * 2, lift: rnd(), size: .2 + rnd() ** 3 * 1.7,
    turn: rnd() * 6.3, spin: (rnd() - .5) * 12, pick: Math.floor(rnd() * 72), front: rnd() > .5,
  }));

  // Elk werk krijgt een plek waar het je scherm raakt, en zijn eigen verf
  const aim = () => { flight = imgs.map((im, i) => {
    const a = i * 2.39996 + 2.2, r = i ? .3 + .7 * ((i * .618) % 1) : .12;
    return {
      x: Math.cos(a) * r, y: Math.sin(a) * r, turn: (rnd() - .5) * .62, late: rnd(), a: 0, since: 0,
    };
  }); };

  const prepare = () => {
    sprites = [];
    letters.forEach((l, i) => { l.style.backgroundImage = `url(${imgs[(i * 3 + 1) % imgs.length].src})`; });
    // Snippers: scheve stukjes uit het echte werk
    for (let i = 0; i < 72; i++) {
      const im = imgs[i % imgs.length];
      if (!im.naturalWidth) continue;
      const c = Object.assign(document.createElement('canvas'), { width: 150, height: 150 }), g = c.getContext('2d'), n = 5 + Math.floor(rnd() * 5);
      g.beginPath();
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + rnd() * .5, r = 34 + rnd() * 40; g.lineTo(75 + Math.cos(a) * r, 75 + Math.sin(a) * r * .8); }
      g.closePath(); g.clip();
      const s = Math.min(im.naturalWidth, im.naturalHeight) * .36;
      g.drawImage(im, im.naturalWidth * .15 + rnd() * (im.naturalWidth * .7 - s), im.naturalHeight * .15 + rnd() * (im.naturalHeight * .7 - s), s, s, 0, 0, 150, 150);
      sprites.push(c);
    }
  };

  const measure = () => {
    W = innerWidth; H = document.querySelector('.stage').offsetHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = innerHeight * dpr;
    end = workTop(); boy.layout();
    unit = clamp(Math.min(W * .42, H * .5), 150, 560);
    slots = imgs.map(im => {
      const r = im.parentElement.getBoundingClientRect(), k = Math.min(r.width / im.width0, r.height / im.height0), peek = im.closest('.pile') ? 6 : 0;
      return { x: r.left + r.width / 2 - peek, y: r.top + scrollY + r.height / 2 + peek, w: im.width0 * k, h: im.height0 * k };
    });
    wake();
  };

  const scrap = (s, p) => {
    const u = (p - s.born * .45 - .14) / .13;
    if (u <= 0 || u >= 1) return;
    const sp = sprites[s.pick % sprites.length];
    if (!sp) return;
    const x = boy.mouth[0] + s.a * W * .8 * u ** 1.1;
    const y = boy.mouth[1] + H * (-.16 * s.lift * u + 1.3 * u * u);
    const z = unit * s.size * (.05 + 1.15 * u ** 1.5) / 150;
    ctx.setTransform(dpr * z, 0, 0, dpr * z, x * dpr, y * dpr);
    ctx.rotate(s.turn + s.spin * u);
    ctx.drawImage(sp, -75, -75);
  };

  // Het logo wordt geraakt, kleurt vol met zijn werk, en valt letter voor letter
  const logo = p => {
    letters.forEach((l, i) => {
      const hit = .25 + .12 * ((i * .618) % 1), u = clamp((p - .4 - .12 * ((i * .382 + .2) % 1)) / .2), jolt = clamp(1 - Math.abs(p - hit - .012) / .012);
      l.classList.toggle('sick', p > hit);
      l.style.transform = p <= 0 ? '' : `translate(${(i - 4) * 14 * u}px, ${u * u * H * 1.25 + jolt * 9 + clamp((p - hit) / .1) * 5}px) rotate(${(i % 2 ? 1 : -1) * (u * (20 + i * 9) + jolt * 5)}deg)`;
    });
    const n = clamp((p - .16) / .12);
    note.style.transform = `translateY(${n * n * 160}px) rotate(${n * 9}deg)`;
  };

  const draw = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const goal = scrollY;
    if (Math.abs(goal - at) > H * 1.6) { at = goal; jumped = goal >= end; }      // via het menu: sla het gedoe over
    at += (goal - at) * (1 - .84 ** (dt * 60));
    if (Math.abs(goal - at) < .3 || goal > end) at = goal;
    const p = at / end, n = imgs.length;
    if (p < .9) jumped = false;
    boy.progress = p; logo(p);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    let busy = p > .001 && p < 1;
    if (p < 1) for (const s of scraps) if (!s.front) scrap(s, p);

    const kx = boy.kick * Math.sin(now * .09) * 7, ky = boy.kick * Math.cos(now * .11) * 7;
    imgs.forEach((im, i) => {
      const slot = slots[i], f = flight[i], go = .25 + .27 * i / n, on = p > go;
      const sy = slot.y - goal, b = jumped ? 1 : clamp((H * 1.12 - sy) / (H * .4)) * clamp((p - .72) / .1);
      tiles[i].classList.toggle('away', b < 1);
      if (b >= 1) { f.a = 1; f.since = 9; return; }
      // Vliegen gebeurt in echte tijd: hoe traag je ook scrolt, de klap blijft een klap
      const was = f.a; f.a = clamp(f.a + (on ? dt / .3 : -dt / .22));
      if (f.a > 0 && f.a < 1) busy = true;
      if (was < 1 && f.a >= 1) { f.since = 0; if (p < .7) boy.kick = Math.min(1.3, boy.kick + .6); }
      if (f.a >= 1) f.since += dt;
      if (f.a <= 0 || !im.naturalWidth) return;
      if (f.a >= 1 && f.since < 5) busy = true;                                                   // zakt langzaam na
      const s = f.since, e = ease(b), slide = ease(clamp((p - .5 - f.late * .07) / .24));
      const k = unit * (.8 + .35 * f.late) / Math.max(slot.w, slot.h), fly = f.a ** 2.2;
      const hx = W / 2 + f.x * W * .4, hy = H * .47 + f.y * H * .34, sag = f.a >= 1 ? Math.min(H * .12, s * 16 * (.5 + f.late)) : 0;
      const wx = mix(hx, slot.x, slide * .8), wy = mix(hy + sag, H * (.9 + f.late * .07), slide);
      const x = mix(mix(boy.mouth[0], wx, f.a ** 1.3), slot.x, e) + (f.a < 1 ? 0 : kx), y = mix(mix(boy.mouth[1], wy, f.a ** 1.3), sy, e) + (f.a < 1 ? 0 : ky);
      const hit = f.a >= 1 ? Math.exp(-s * 8) * Math.cos(s * 30) * .16 : .12 * fly;                 // platgedrukt tegen het glas, en terugveren
      const z = mix(mix(k * mix(.02, 1, fly), k * .42, slide), 1, e), w = slot.w * z * (1 + hit), h = slot.h * z * (1 - hit * .35);
      ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
      ctx.rotate((f.turn + (1 - f.a) * f.turn * 9) * (1 - e));
      ctx.drawImage(im, -w / 2, -h / 2, w, h);
    });
    if (p < 1) for (const s of scraps) if (s.front) scrap(s, p);

    if (busy || at !== goal) requestAnimationFrame(draw); else running = false;
  };
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(draw); } };

  addEventListener('scroll', wake, { passive: true });
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW || matchMedia('(hover: hover)').matches) { lastW = innerWidth; measure(); } });
  const use = list => {
    tiles.forEach(t => t.classList.remove('away'));
    tiles = list; imgs = tiles.map(t => t.querySelector('img'));
    imgs.forEach(im => { im.width0 = +im.getAttribute('width'); im.height0 = +im.getAttribute('height'); });
    aim(); measure();
    const mine = imgs;
    Promise.all(imgs.map(im => im.decode().catch(() => {}))).then(() => { if (mine === imgs) { prepare(); wake(); } });
  };
  use(tiles);
  return { tiles: use };
}
