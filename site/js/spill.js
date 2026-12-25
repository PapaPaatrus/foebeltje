// De voorpagina: hoe verder je scrolt, hoe meer werk eruit komt.
// Los onderdeel. Wil je iets anders als voorpagina, dan vervang je alleen dit bestand en .intro in index.html.

const SCRAPS = 300;           // aantal snippers
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const out = t => 1 - (1 - t) ** 2.4;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function startSpill(tiles, workTop, boy) {
  const canvas = document.querySelector('.spill'), ctx = canvas.getContext('2d');
  let imgs = [], heap = [];
  let W, H, dpr, end, slots = [], mouth, unit, at = scrollY, speed = 0, running = false;

  // Elk werk krijgt een eigen plek in de hoop, rond en onder de mond
  const pile = () => { heap = imgs.map((_, i) => {
    const a = i * 2.39996 + .6, r = .34 + .66 * ((i * .618) % 1);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, turn: (rnd() - .5) * .7, late: rnd() };
  }); };
  const scraps = Array.from({ length: SCRAPS }, (_, i) => ({
    born: i / SCRAPS, a: (rnd() - .5) * 2, lift: rnd(), size: .25 + rnd() ** 2 * 1.1,
    turn: rnd() * 6.3, spin: (rnd() - .5) * 9, pick: Math.floor(rnd() * 72), front: rnd() > .6,
  }));

  // Snippers: scheve stukjes uit het echte werk
  const sprites = [];
  const tear = () => {
    for (let i = 0; i < 72; i++) {
      const im = imgs[i % imgs.length];
      if (!im.naturalWidth) continue;
      const c = document.createElement('canvas'); c.width = c.height = 150;
      const g = c.getContext('2d'), n = 5 + Math.floor(rnd() * 5);
      g.beginPath();
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + rnd() * .5, r = 34 + rnd() * 40;
        g.lineTo(75 + Math.cos(a) * r, 75 + Math.sin(a) * r * .8);
      }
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
    end = workTop();
    boy.layout(); mouth = boy.mouth;
    unit = clamp(Math.min(W * .26, H * .36), 120, 420);
    slots = imgs.map((im, i) => {
      const r = im.getBoundingClientRect(), k = Math.min(r.width / im.width0, r.height / im.height0);
      return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: im.width0 * k, h: im.height0 * k };
    });
    wake();
  };

  const scrap = (s, p) => {
    const u = (p - s.born * .8 - .03) / .2;
    if (u <= 0 || u >= 1) return;
    const sp = sprites[s.pick % sprites.length];
    if (!sp) return;
    const x = mouth[0] + s.a * W * .5 * u ** 1.25;
    const y = mouth[1] + H * (-.16 * s.lift * u + 1.05 * u * u);
    const z = unit * s.size * (.1 + 1.1 * u) / 150;
    ctx.setTransform(dpr * z, 0, 0, dpr * z, x * dpr, y * dpr);
    ctx.rotate(s.turn + s.spin * u);
    ctx.drawImage(sp, -75, -75);
  };

  const draw = () => {
    const goal = scrollY;
    const step = (goal - at) * .16;
    speed = mix(speed, step, .25);
    at += step;
    if (Math.abs(goal - at) < .3) at = goal;
    if (goal > end + 2) at = goal;                      // voorbij de intro: niets meer najagen
    const p = at / end;
    boy.progress = p; boy.speed = speed;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (p < 1) for (const s of scraps) if (!s.front) scrap(s, p);
    const n = imgs.length;
    imgs.forEach((im, i) => {
      const slot = slots[i], h = heap[i];
      const go = .13 + .42 * i / n;
      const a = clamp((p - go) / .2);
      const l0 = .74 + .1 * h.late, b = clamp((p - l0) / (.985 - l0));
      tiles[i].classList.toggle('away', b < 1);
      if (!slot || a <= 0 || b >= 1 || !im.naturalWidth) return;
      const k = unit * 1.15 / Math.max(slot.w, slot.h), o = out(a), e = ease(b);
      const hx = W / 2 + h.x * W * .43, hy = H * .56 + h.y * H * .4 + (p - go) * H * .12;
      const px = mix(mouth[0], hx, o), py = mix(mouth[1], hy, a ** 1.5) - Math.sin(a * Math.PI) * H * .05;
      const x = mix(px, slot.x, e), y = mix(py, slot.y - goal, e);
      const z = mix(k * mix(.03, 1, a ** 1.2), 1, e);
      ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
      ctx.rotate((h.turn + (1 - o) * h.turn * 5) * (1 - e));
      ctx.drawImage(im, -slot.w * z / 2, -slot.h * z / 2, slot.w * z, slot.h * z);
    });
    if (p < 1) for (const s of scraps) if (s.front) scrap(s, p);

    if (at !== goal || Math.abs(speed) > .05) requestAnimationFrame(draw);
    else running = false;
  };
  const wake = () => { if (!running) { running = true; requestAnimationFrame(draw); } };

  addEventListener('scroll', wake, { passive: true });
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW || matchMedia('(hover: hover)').matches) { lastW = innerWidth; measure(); } });
  const use = list => {
    tiles.forEach(t => t.classList.remove('away'));
    tiles = list; imgs = tiles.map(t => t.querySelector('img'));
    imgs.forEach(im => { im.width0 = +im.getAttribute('width'); im.height0 = +im.getAttribute('height'); });
    pile(); tiles.forEach(t => t.classList.add('away')); measure();
    const mine = imgs;
    Promise.all(imgs.map(im => im.decode().catch(() => {}))).then(() => { if (mine === imgs) { sprites.length = 0; tear(); wake(); } });
  };
  use(tiles);
  return { tiles: use };
}
