// Het overgeven. Werken knallen uit zijn mond tegen de binnenkant van je scherm, druipen naar beneden,
// worden kleiner en vallen in het raster dat van onderen omhoog komt.
// Los onderdeel: wil je iets anders als voorpagina, dan vervang je dit bestand, boy.js en .intro in index.html.

const SCRAPS = 260;           // aantal snippers
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function startSpill(tiles, workTop, boy) {
  const canvas = document.querySelector('.spill'), ctx = canvas.getContext('2d'), note = document.querySelector('.intro-note');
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
      drips: Array.from({ length: 6 }, (_, k) => ({ x: (k + .2 + rnd() * .6) / 6 - .5, long: .25 + rnd() ** 2 * 1.1, thick: .5 + rnd(), wait: rnd() * .5, c: '#000' })),
      drops: Array.from({ length: 15 }, () => ({ a: rnd() * 6.283, r: .55 + rnd() ** 1.6 * .95, s: .3 + rnd() ** 3 * 1.9, c: '#000' })),
    };
  }); };

  const prepare = () => {
    sprites = [];
    const probe = Object.assign(document.createElement('canvas'), { width: 24, height: 24 }).getContext('2d', { willReadFrequently: true });
    imgs.forEach((im, i) => {
      if (!im.naturalWidth) return;
      probe.drawImage(im, 0, 0, 24, 24);
      const px = probe.getImageData(0, 0, 24, 24).data, f = flight[i];
      // De felste kleur in de buurt van deze plek wordt de verf
      const paint = (x, y) => {
        let best = -1, c = '#777';
        for (let v = Math.max(0, y - 5); v < Math.min(24, y + 5); v++) for (let u = Math.max(0, x - 2); u < Math.min(24, x + 3); u++) {
          const k = (v * 24 + u) * 4, hi = Math.max(px[k], px[k + 1], px[k + 2]), lo = Math.min(px[k], px[k + 1], px[k + 2]), s = hi - lo + (255 - hi) * .25;
          if (s > best) { best = s; c = `rgb(${px[k]},${px[k + 1]},${px[k + 2]})`; }
        }
        return c;
      };
      f.drips.forEach(p => { p.c = paint(Math.floor((p.x + .5) * 23), 19); });
      f.drops.forEach(p => { p.c = paint(Math.floor(12 + Math.cos(p.a) * 9), Math.floor(12 + Math.sin(p.a) * 9)); });
    });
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
    const u = (p - s.born * .5 - .1) / .13;
    if (u <= 0 || u >= 1) return;
    const sp = sprites[s.pick % sprites.length];
    if (!sp) return;
    const x = boy.mouth[0] + s.a * W * .8 * u ** 1.1;
    const y = boy.mouth[1] + H * (-.42 * s.lift * u + 1.25 * u * u);
    const z = unit * s.size * (.05 + 1.15 * u ** 1.5) / 150;
    ctx.setTransform(dpr * z, 0, 0, dpr * z, x * dpr, y * dpr);
    ctx.rotate(s.turn + s.spin * u);
    ctx.drawImage(sp, -75, -75);
  };

  // Licht uit zijn ogen: een krans om het woord, en zachte bundels die langzaam draaien
  const beam = (() => {
    const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), g = c.getContext('2d'), px = g.createImageData(256, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
      const u = x / 255, w = .04 + u * .46, side = Math.max(0, 1 - Math.abs(y / 127 - .5) / w), a = side * side * (3 - 2 * side) * (1 - u) ** 1.7 * Math.min(1, u * 9);
      px.data.set([255, 240, 208, a * 255], (y * 256 + x) * 4);
    }
    g.putImageData(px, 0, 0); return c;
  })();
  const light = t => {
    const g = boy.gaze;
    if (g < .02) return;
    ctx.globalCompositeOperation = 'lighter';
    boy.eyes.forEach(([x, y], n) => {
      x += boy.shake[0]; y += boy.shake[1];
      const r = boy.face * .1;
      ctx.setTransform(dpr, 0, 0, dpr * .62, x * dpr, y * dpr);
      const glow = ctx.createRadialGradient(0, 0, r * .42, 0, 0, r * 2.4);
      glow.addColorStop(0, 'rgba(255,240,208,0)'); glow.addColorStop(.08, `rgba(255,240,208,${.42 * g})`); glow.addColorStop(.3, `rgba(255,236,196,${.12 * g})`); glow.addColorStop(1, 'rgba(255,236,196,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, r * 2.4, 0, 7); ctx.fill();
      for (let k = 0; k < 5; k++) {
        const a = (n ? -.25 : 3.4) + (k - 2) * .5 * (n ? 1 : -1) + Math.sin(t * .4 + k * 2 + n) * .14, long = Math.max(W, H) * (.4 + .5 * ((k * .618 + n * .3) % 1)) * g;
        ctx.globalAlpha = g * (.2 + .22 * ((k * .382) % 1));
        ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr); ctx.rotate(a);
        ctx.drawImage(beam, r * .3, -long * .13, long, long * .26);
      }
      ctx.globalAlpha = 1;
    });
    ctx.globalCompositeOperation = 'source-over';
  };

  const draw = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const goal = scrollY;
    if (Math.abs(goal - at) > H * 1.6) { at = goal; jumped = goal >= end; }      // via het menu: sla het gedoe over
    at += (goal - at) * (1 - .84 ** (dt * 60));
    if (Math.abs(goal - at) < .3 || goal > end) at = goal;
    const p = at / end, n = imgs.length;
    if (p < .9) jumped = false;
    boy.progress = p; note.style.opacity = 1 - clamp(p / .06);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    let busy = p > .001 && p < 1;
    if (p < .75) light(now / 1000);
    if (p < 1) for (const s of scraps) if (!s.front) scrap(s, p);

    const kx = boy.kick * Math.sin(now * .09) * 7, ky = boy.kick * Math.cos(now * .11) * 7;
    imgs.forEach((im, i) => {
      const slot = slots[i], f = flight[i], go = .17 + .34 * i / n, on = p > go;
      const sy = slot.y - goal, b = jumped ? 1 : clamp((H * 1.12 - sy) / (H * .4)) * clamp((p - .72) / .1);
      tiles[i].classList.toggle('away', b < 1);
      if (b >= 1) { f.a = 1; f.since = 9; return; }
      // Vliegen gebeurt in echte tijd: hoe traag je ook scrolt, de klap blijft een klap
      const was = f.a; f.a = clamp(f.a + (on ? dt / .3 : -dt / .22));
      if (f.a > 0 && f.a < 1) busy = true;
      if (was < 1 && f.a >= 1) { f.since = 0; if (p < .7) boy.kick = Math.min(1.3, boy.kick + .8); }
      if (f.a >= 1) f.since += dt;
      if (f.a <= 0 || !im.naturalWidth) return;
      const s = f.since, e = ease(b), slide = ease(clamp((p - .5 - f.late * .07) / .24));
      const k = unit * (.8 + .35 * f.late) / Math.max(slot.w, slot.h), fly = f.a ** 2.2;
      const hx = W / 2 + f.x * W * .4, hy = H * .47 + f.y * H * .34, sag = f.a >= 1 ? Math.min(H * .12, s * 16 * (.5 + f.late)) : 0;
      const wx = mix(hx, slot.x, slide * .8), wy = mix(hy + sag, H * (.9 + f.late * .07), slide);
      const x = mix(mix(boy.mouth[0], wx, f.a ** 1.3), slot.x, e) + (f.a < 1 ? 0 : kx), y = mix(mix(boy.mouth[1], wy, f.a ** 1.3), sy, e) + (f.a < 1 ? 0 : ky);
      const hit = f.a >= 1 ? Math.exp(-s * 8) * Math.cos(s * 30) * .3 : .12 * fly;                 // platgedrukt tegen het glas, en terugveren
      const z = mix(mix(k * mix(.02, 1, fly), k * .42, slide), 1, e), w = slot.w * z * (1 + hit), h = slot.h * z * (1 - hit * .35);
      const paint = f.a >= 1 ? (1 - slide) * (1 - b) : 0;
      if (paint > .01) {
        // Spetters rondom, daarna druipen
        ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
        const burst = 1 - Math.exp(-s * 16), R = Math.max(w, h) * .62;
        for (const q of f.drops) {
          const r = R * q.r * burst, size = unit * .034 * q.s * paint, X = Math.cos(q.a) * r, Y = Math.sin(q.a) * r, run = Math.min(1, s / 2.4) * unit * .2 * q.s * paint;
          ctx.strokeStyle = ctx.fillStyle = q.c; ctx.lineCap = 'round'; ctx.lineWidth = size * .42;
          ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + run); ctx.stroke();
          ctx.beginPath(); ctx.arc(X, Y, size * .3, 0, 7); ctx.arc(X, Y + run, size * .27, 0, 7); ctx.fill();
        }
        ctx.rotate(f.turn * (1 - e));
        for (const q of f.drips) {
          const g = 1 - Math.exp(-Math.max(0, s - q.wait) * .55), long = unit * q.long * g * paint;
          if (long < 1) continue;
          const X = q.x * w * .92, Y = h * .47;
          ctx.strokeStyle = q.c; ctx.lineWidth = unit * .017 * q.thick;
          ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.sin(f.turn) * long, Y + Math.cos(f.turn) * long); ctx.stroke();
          ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(X + Math.sin(f.turn) * long, Y + Math.cos(f.turn) * long, unit * .0125 * q.thick, 0, 7); ctx.fill();
        }
        if (s < 6) busy = true;
      }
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
