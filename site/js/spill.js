// Het overgeven. Hij hangt boven je en alles komt eruit: snippers en hele werken, over je scherm.
// Het eerste schilderij tikt het logo van zijn plek; het valt op de grond en wordt daar ondergekotst.
// Daarna vloeit alles in één beweging in het raster.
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
  let tap = [0, 0], W, H, dpr, end, unit, at = scrollY, last = 0, running = false, jumped = false;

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
    const have = imgs.filter(im => im.naturalWidth);
    if (!have.length) return;
    sprites = [];
    letters.forEach((l, i) => { l.style.backgroundImage = `url(${have[(i * 3 + 1) % have.length].src})`; });
    // Snippers: scheve stukjes uit het echte werk
    for (let i = 0; i < 72; i++) {
      const im = have[i % have.length];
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
    // Hier zit het logo: daar slaat het eerste schilderij in
    const wide = letters.at(-1).offsetLeft + letters.at(-1).offsetWidth;
    tap = [h1.offsetLeft + wide * (W < 860 ? .62 : .8), h1.offsetTop + h1.offsetHeight * .75];
    unit = clamp(Math.min(W * .42, H * .5), 150, 560);
    slots = imgs.map(im => {
      const r = im.parentElement.getBoundingClientRect(), k = Math.min(r.width / im.width0, r.height / im.height0), peek = im.closest('.pile') ? 6 : 0;
      return { x: r.left + r.width / 2 - peek, y: r.top + scrollY + r.height / 2 + peek, w: im.width0 * k, h: im.height0 * k };
    });
    wake();
  };

  const scrap = (s, p) => {
    const u = (p - s.born * .5 - .14) / .13;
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

  // Het logo: aangetikt door het eerste schilderij, valt op de grond van je scherm, en kleurt daar vol met kunst
  let fall = 0;
  const bounce = t => t < .5 ? 4 * t * t : t < .8 ? 1 - .16 * (1 - ((t - .65) / .15) ** 2) : t < 1 ? 1 - .035 * (1 - ((t - .9) / .1) ** 2) : 1;
  const logo = (p, dt) => {
    const hit = flight[0]?.a >= 1 && p > .02;
    fall = clamp(fall + (hit ? dt : -dt * 2.2), 0, 2.2);
    const size = parseFloat(getComputedStyle(h1).fontSize), drop = H - h1.offsetTop - h1.offsetHeight - 13, n = letters.length;
    const last = letters[n - 1], gap = clamp((W - 26 - last.offsetLeft - last.offsetWidth) / n, 0, size * .035);
    letters.forEach((l, i) => {
      // De klap komt van rechts: de laatste letters gaan eerst
      const u = clamp((fall - (n - 1 - i) * .045) / 1.15), y = bounce(u), tilt = ((i * .618 + .3) % 1 - .5) * 34, spin = Math.sin(Math.min(1, u * 1.6) * Math.PI) * (i % 2 ? 26 : -20);
      l.style.transform = u ? `translate(${i * gap * y - Math.sin(Math.min(1, u * 1.4) * Math.PI) * size * .05}px, ${y * (drop - (l.textContent === 'j' ? size * .16 : 0) - Math.abs(tilt) * size * .003)}px) rotate(${tilt * y + spin}deg)` : '';
      l.classList.toggle('sick', u >= 1 && p > .33 + .16 * ((i * .618) % 1));
    });
    const k = clamp((p - .16) / .12);
    note.style.transform = `translateY(${k * k * 160}px) rotate(${k * 9}deg)`;
    return fall > 0 && fall < 2.2;
  };

  const draw = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const goal = scrollY;
    if (Math.abs(goal - at) > H * 1.6) { at = goal; jumped = goal >= end; }      // via het menu: sla het gedoe over
    at += (goal - at) * (1 - .84 ** (dt * 60));
    if (Math.abs(goal - at) < .3 || goal > end) at = goal;
    const p = at / end, n = imgs.length;
    if (p < .9) jumped = false;
    boy.progress = p;    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    let busy = p > .001 && p < 1;
    if (logo(p, dt)) busy = true;
    if (p < 1) for (const s of scraps) if (!s.front) scrap(s, p);

    const kx = boy.kick * Math.sin(now * .09) * 7, ky = boy.kick * Math.cos(now * .11) * 7;
    imgs.forEach((im, i) => {
      const slot = slots[i], f = flight[i], go = i ? .29 + .33 * i / n : .235, on = p > go;
      const sy = slot.y - goal, start = H * (.8 - .28 * f.late), b = jumped ? 1 : clamp((start - (end - goal)) / (start - H * .04));
      tiles[i].classList.toggle('away', b < 1);
      if (b >= 1) { f.a = 1; f.since = 9; return; }
      // Vliegen gebeurt in echte tijd: hoe traag je ook scrolt, de klap blijft een klap
      const was = f.a; f.a = clamp(f.a + (on ? dt / .3 : -dt / .22));
      if (f.a > 0 && f.a < 1) busy = true;
      if (was < 1 && f.a >= 1) { f.since = 0; if (p < .7) boy.kick = Math.min(1.3, boy.kick + .6); }
      if (f.a >= 1) f.since += dt;
      if (f.a <= 0 || !im.naturalWidth) return;
      if (f.a >= 1 && f.since < 5) busy = true;                                                   // zakt langzaam na
      const s = f.since, e = ease(b);
      const k = unit * (.8 + .35 * f.late) / Math.max(slot.w, slot.h), fly = f.a ** 2.2;
      const hx = i ? W / 2 + f.x * W * .4 : tap[0], hy = i ? H * .47 + f.y * H * .34 : tap[1], sag = f.a >= 1 ? Math.min(H * .05, s * 9 * (.5 + f.late)) : 0;
      const wx = hx, wy = hy + sag;
      const x = mix(mix(boy.mouth[0], wx, f.a ** 1.3), slot.x, e) + (f.a < 1 ? 0 : kx), y = mix(mix(boy.mouth[1], wy, f.a ** 1.3), sy, e) + (f.a < 1 ? 0 : ky);
      const hit = f.a >= 1 ? Math.exp(-s * 8) * Math.cos(s * 30) * .16 : .12 * fly;                 // platgedrukt tegen het glas, en terugveren
      const z = mix(k * mix(.02, 1, fly), 1, e), w = slot.w * z * (1 + hit), h = slot.h * z * (1 - hit * .35);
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
    const cut = n => Promise.all(imgs.slice(0, n).map(im => im.decode().catch(() => {}))).then(() => { if (mine === imgs) { prepare(); wake(); } });
    cut(4).then(() => cut(imgs.length));             // met vier werken kan hij al beginnen
  };
  use(tiles);
  return { tiles: use };
}
