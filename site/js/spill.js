// De voorpagina: hoe verder je scrolt, hoe meer werk eruit komt.
// Los onderdeel. Wil je iets anders als voorpagina, dan vervang je alleen dit bestand en .intro in index.html.

const MOUTH = [.514, .556];   // plek van de mond in de foto (0..1)
const SCRAPS = 300;           // aantal snippers
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const out = t => 1 - (1 - t) ** 2.4;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function startSpill(tiles, workTop) {
  const canvas = document.querySelector('.spill'), ctx = canvas.getContext('2d');
  const kid = document.querySelector('.kid'), mark = document.querySelector('.wordmark');
  const imgs = tiles.map(t => t.querySelector('img'));
  let W, H, dpr, end, slots = [], mouth, unit, at = scrollY, speed = 0, running = false;

  // Elk werk krijgt een eigen plek in de hoop, rond en onder de mond
  const heap = imgs.map((_, i) => {
    const a = i * 2.39996 + .6, r = .34 + .66 * ((i * .618) % 1);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, turn: (rnd() - .5) * .7, late: rnd() };
  });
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
    // Het logo vult de breedte, de letters rusten op de hoed (.806 = onderkant letters, de j steekt eronder uit)
    mark.style.top = '';
    const mh = mark.offsetHeight, hat = mark.offsetTop + mh * .806;
    let kh = H - hat, kw = kh * 1774 / 1181;
    if (kw > W * 2.2) { kw = W * 2.2; kh = kw * 1181 / 1774; }
    kid.style.width = kw + 'px';
    kid.style.marginLeft = -kw * MOUTH[0] + 'px';
    mouth = [W / 2, H - kh * (1 - MOUTH[1])];
    if (kh < H - hat - 2) mark.style.top = H - kh - mh * .806 + 'px';
    unit = clamp(Math.min(W * .26, H * .36), 120, 420);
    slots = imgs.map((im, i) => {
      if (tiles[i].hidden) return null;
      const r = im.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height };
    });
    wake();
  };

  const scrap = (s, p, shake) => {
    const u = (p - s.born * .8 + .006) / .2;
    if (u <= 0 || u >= 1) return;
    const sp = sprites[s.pick % sprites.length];
    if (!sp) return;
    const x = mouth[0] + s.a * W * .5 * u ** 1.25;
    const y = mouth[1] + shake + H * (-.16 * s.lift * u + 1.05 * u * u);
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
    const shake = clamp(Math.abs(speed) / 6, 0, 1) * Math.sin(at / 13) * H * .008;
    kid.style.transform = `translateY(${shake.toFixed(1)}px) rotate(${(shake * .12).toFixed(2)}deg)`;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (p < 1) for (const s of scraps) if (!s.front) scrap(s, p, shake);
    const n = imgs.length;
    imgs.forEach((im, i) => {
      const slot = slots[i], h = heap[i];
      const go = .05 + .5 * i / n;
      const a = clamp((p - go) / .2);
      const l0 = .74 + .1 * h.late, b = clamp((p - l0) / (.985 - l0));
      tiles[i].classList.toggle('away', b < 1);
      if (!slot || a <= 0 || b >= 1 || !im.naturalWidth) return;
      const k = unit * 1.15 / Math.max(slot.w, slot.h), o = out(a), e = ease(b);
      const hx = W / 2 + h.x * W * .43, hy = H * .56 + h.y * H * .4 + (p - go) * H * .12;
      const px = mix(mouth[0], hx, o), py = mix(mouth[1] + shake, hy, a ** 1.5) - Math.sin(a * Math.PI) * H * .05;
      const x = mix(px, slot.x, e), y = mix(py, slot.y - goal, e);
      const z = mix(k * mix(.03, 1, a ** 1.2), 1, e);
      ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
      ctx.rotate((h.turn + (1 - o) * h.turn * 5) * (1 - e));
      ctx.drawImage(im, -slot.w * z / 2, -slot.h * z / 2, slot.w * z, slot.h * z);
    });
    if (p < 1) for (const s of scraps) if (s.front) scrap(s, p, shake);

    if (at !== goal || Math.abs(speed) > .05) requestAnimationFrame(draw);
    else { running = false; kid.style.transform = ''; }
  };
  const wake = () => { if (!running) { running = true; requestAnimationFrame(draw); } };

  tiles.forEach(t => t.classList.add('away'));
  measure();
  addEventListener('scroll', wake, { passive: true });
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW || matchMedia('(hover: hover)').matches) { lastW = innerWidth; measure(); } });
  Promise.all(imgs.map(im => im.decode().catch(() => {}))).then(() => { tear(); wake(); });
  return { measure };
}
