// De draak: drie koppen, zeven poten, een staart met vijf punten. Getekend als een oude houtsnede, lijn voor lijn.
// Alles is opgebouwd uit ruggengraten met een dikte. Daardoor kan hij kronkelen, happen en slaan.
// Maten: hij staat in een vlak van 1000 x 620.
const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const noise = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export const curve = (p, n = 8, closed = false) => {
  const out = [], m = p.length, at = i => closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)];
  for (let i = 0; i < (closed ? m : m - 1); i++) for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = k / n, u = t * t, v = u * t;
    out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v)));
  }
  if (!closed) out.push(p[m - 1]);
  return out;
};
const even = (p, step) => {                         // punten op gelijke afstand
  const out = [p[0]]; let rest = step;
  for (let i = 1; i < p.length; i++) {
    let [ax, ay] = p[i - 1]; const [bx, by] = p[i]; let d = Math.hypot(bx - ax, by - ay);
    while (d >= rest) { const k = rest / d; ax += (bx - ax) * k; ay += (by - ay) * k; out.push([ax, ay]); d -= rest; rest = step; }
    rest -= d;
  }
  return out;
};

let rich = true;                                    // op een telefoon laten we de allerkleinste lijntjes weg, dat ziet niemand en scheelt rekenwerk

// Pen: hetzelfde tekenen op het scherm (canvas) of naar een svg-bestand
export const canvasPen = (ctx, light, dark) => {
  const col = c => c ? light : dark, path = (p, shut) => { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); if (shut) ctx.closePath(); };
  ctx.lineJoin = ctx.lineCap = 'round';
  return { fill(p, c) { path(p, true); ctx.fillStyle = col(c); ctx.fill(); }, line(p, w, c, shut) { path(p, shut); ctx.lineWidth = w; ctx.strokeStyle = col(c); ctx.stroke(); } };
};
export const svgPen = (light, dark) => {
  const out = [], col = c => c ? light : dark, d = (p, z) => 'M' + p.map(q => q.map(v => +v.toFixed(1)).join(' ')).join('L') + (z ? 'Z' : '');
  return { out, fill(p, c) { out.push(`<path d="${d(p, 1)}" fill="${col(c)}"/>`); }, line(p, w, c, z) { out.push(`<path d="${d(p, z)}" fill="none" stroke="${col(c)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`); } };
};
// Een gutslijn: dun, dik, dun
const cut = (pen, p, w, c = 0, form = t => Math.sin(PI * t) ** .7) => {
  const a = [], b = [], n = p.length - 1;
  for (let i = 0; i <= n; i++) {
    const q = p[Math.max(0, i - 1)], r = p[Math.min(n, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy) || 1, h = w * form(i / n) / 2;
    a.push([p[i][0] - dy / l * h, p[i][1] + dx / l * h]); b.push([p[i][0] + dy / l * h, p[i][1] - dx / l * h]);
  }
  pen.fill(a.concat(b.reverse()), c);
};
const fang = t => (1 - t) ** .8;

// Een lijf: wit, met buikplaten, schubben, arcering en stekels op de rug. side: aan welke kant de buik zit
const tube = (pen, bones, width, { side = 1, step = 9, spikes = 0, scales = true, edge = 4.5, round = 0 } = {}) => {
  const s = even(curve(bones), step), n = s.length - 1, T = [], W = s.map((_, i) => width(i / n) * (round && i * step < round ? Math.sqrt(1 - (1 - (i * step + 1.5) / (round + 1.5)) ** 2) : 1));   // ronde schouder of dij
  for (let i = 0; i <= n; i++) { const a = s[Math.max(0, i - 1)], b = s[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; T.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]); }
  const at = (i, lat, on = 0) => { i = clamp(i, 0, n); const [x, y] = s[i], [tx, ty] = T[i], w = W[i] * lat * side; return [x - ty * w + tx * on, y + tx * w + ty * on]; };
  if (spikes) for (let i = 2; i < n - 1; i += 2) {
    const h = spikes * (.55 + .45 * (W[i] / 40)) * (i % 4 ? 1 : .72), tip = at(i, -1, 0), m = T[i], out = [tip[0] - (-m[1] * side) * h + m[0] * h * .7, tip[1] - (m[0] * side) * h + m[1] * h * .7];
    const p = curve([at(i - 1, -.8), at(i, -1.12), out, at(i + 1, -1), at(i + 1, -.7)], 3);
    pen.line(p, edge * .8, 0, true); pen.fill(p, 1); cut(pen, [at(i, -.95), [mix(tip[0], out[0], .4), mix(tip[1], out[1], .4)], [mix(tip[0], out[0], .8), mix(tip[1], out[1], .8)]], 1.5);
  }
  const skin = s.map((_, i) => at(i, 1)).concat(s.map((_, i) => at(n - i, -1)));
  pen.line(skin, edge * 2, 0, true); pen.fill(skin, 1);
  cut(pen, s.map((_, i) => at(i, .3)), 2.4, 0, () => 1);
  for (let i = 0; i <= n; i++) {
    const w = W[i], fine = clamp(w / 22, .45, 1.25);
    if (w < 3) continue;
    cut(pen, [0, .25, .5, .75, 1].map(q => at(i, mix(.3, 1, q), Math.sin(q * PI) * step * .55)), 2.5 * fine);                       // buikplaat
    if (rich && w > 9) cut(pen, [at(i, .42, step * .5), at(i, .52, step * .56), at(i, .66, step * .6)], 1.2 * fine);
    if (scales) for (let r = 0; r < 3; r++) {                                                                                        // schubben
      const c = -.86 + r * .36 + (w < 10 ? .1 : 0), o = r % 2 ? step * .5 : 0;
      if (w < 10 && r === 1) continue;
      cut(pen, [-1, -.6, 0, .6, 1].map(q => at(i, c + q * .19, o + (1 - q * q) * step * .55)), 1.9 * fine);
      if (rich && w > 18) cut(pen, [at(i, c, o + step * .1), at(i, c + .02, o + step * .4)], 1.3 * fine, 0, fang);
    }
    for (const e of [1, -1]) {                                                                                                       // arcering, zwaarder aan de onderkant
      const down = T[i][0] * side * e, deep = .1 + .3 * Math.max(0, down);
      for (let k = 0; k < (rich ? 3 : 1); k++) { const o = (k / 3 - .3) * step, z = deep * (.6 + .7 * noise(i * 3 + k + e * 50)); cut(pen, [at(i, e, o), at(i, e * (1 - z * .5), o + 1.5), at(i, e * (1 - z), o + 3)], 1.9 * fine * (down > 0 ? 1.15 : .8), 0, fang); }
    }
  }
  return { at, n, end: s[n], dir: T[n] };
};

// Lokale maten omzetten naar plek, richting en grootte
const place = (x, y, a, k, flip = 1) => p => { const c = Math.cos(a), s = Math.sin(a), u = p[0] * k, v = p[1] * k * flip; return [x + u * c - v * s, y + u * s + v * c]; };

const claw = (pen, x, y, a, k, flip, grip = 0) => {
  const at = place(x, y, a, k, flip);
  [[-.95, .8], [2.5, .85], [-.42, 1], [.12, .95]].forEach(([d, len]) => {
    const g = d > 2 ? -grip : grip, dir = (r, e) => [Math.cos(d + e) * r * len, Math.sin(d + e) * r * len];
    const toe = [[0, 0], dir(9, .1), dir(17, .05 + g * .4), dir(23, .25 + g)], q = curve(toe, 4).map(at);
    pen.line(q, 11.5 * k, 0); pen.line(q, 7.5 * k, 1);
    const nail = curve([dir(21, .2 + g), dir(29, .22 + g * 1.2), dir(36, .52 + g * 1.4)], 4).map(at);
    cut(pen, nail, 12 * k, 0, t => 1 - t * .75); cut(pen, nail, 7.5 * k, 1, fang);
    cut(pen, [dir(10, -.1), dir(12, .22)].map(at), 1.6 * k); cut(pen, [dir(15, -.12), dir(17, .2)].map(at), 1.6 * k);
  });
};
export const leg = (pen, hip, foot, bend, k = 1, { grip = 0, aim = null, flip = -1 } = {}) => {
  const dx = foot[0] - hip[0], dy = foot[1] - hip[1], l = Math.hypot(dx, dy) || 1, knee = [mix(hip[0], foot[0], .46) - dy / l * bend, mix(hip[1], foot[1], .46) + dx / l * bend];
  const heel = [mix(knee[0], foot[0], .8) + dy / l * bend * .16, mix(knee[1], foot[1], .8) - dx / l * bend * .16];
  tube(pen, [hip, [mix(hip[0], knee[0], .55), mix(hip[1], knee[1], .55)], knee, heel, foot], t => k * (t < .45 ? mix(31, 13, (t / .45) ** .8) : mix(13, 7.5, (t - .45) / .55)), { side: bend > 0 ? -1 : 1, step: 7.5 * k, edge: 4 * k, round: 26 * k });
  // plukje haar bij de knie, zoals op oude wapens
  for (let i = 0; i < 3; i++) { const q = place(knee[0], knee[1], Math.atan2(dy, dx) + (bend > 0 ? 1 : -1) * (.95 + i * .35), k); const h = curve([[6, 0], [17, 2 - i * 2], [27 - i * 3, 8]].map(q), 4); cut(pen, h, 9 * k, 0, fang); cut(pen, h, 5.5 * k, 1, fang); }
  claw(pen, foot[0], foot[1], aim ?? Math.atan2(dy, dx) - .9 * flip * -1, k, flip, grip);
};

const wing = (pen, S, wrist, tips, near) => {
  const web = [S, wrist];
  const edge = [];
  tips.forEach((t, i) => { const nx = tips[i + 1] ?? S; edge.push(...curve([t, [mix(mix(t[0], nx[0], .3), wrist[0], .16), mix(mix(t[1], nx[1], .3), wrist[1], .16)], [mix(mix(t[0], nx[0], .7), wrist[0], .17), mix(mix(t[1], nx[1], .7), wrist[1], .17)], nx], 4)); });
  const lead = curve([wrist, [mix(wrist[0], tips[0][0], .5), mix(wrist[1], tips[0][1], .5) - 16], tips[0]], 6), skin = [...web, ...lead, ...edge];
  pen.line(skin, 11, 0, true); pen.fill(skin, 0); pen.line(skin, 2.6, 1, true);
  // vlies: zwart met witte gutslijnen die uit de pols waaieren
  tips.forEach((t, i) => {
    const nx = tips[i + 1] ?? S, rows = near ? 11 : 7;
    for (let k = 1; k < rows; k++) {
      const f = k / rows, e = [mix(t[0], nx[0], f), mix(t[1], nx[1], f)], sag = .17 * Math.sin(f * PI) ** .8, far = [mix(e[0], wrist[0], sag + .05), mix(e[1], wrist[1], sag + .05)], from = .5 - .3 * Math.abs(f - .5) * 2 + .18 * noise(k + i * 9);
      const p = q => [mix(wrist[0], far[0], q) , mix(wrist[1], far[1], q) - Math.sin(q * PI) * 7];
      cut(pen, [from, mix(from, 1, .33), mix(from, 1, .66), 1].map(p), near ? 3 : 2.2, 1, q => .25 + q * .75);
    }
  });
  tips.forEach((t, i) => { const m = [mix(wrist[0], t[0], .5), mix(wrist[1], t[1], .5) - 14 + i * 3], b = curve([wrist, m, t], 8); cut(pen, b, 13 - i, 0, q => 1.1 - q * .75); cut(pen, b, 8 - i * .8, 1, q => 1 - q * .8); });
  tube(pen, [S, [mix(S[0], wrist[0], .5) - 12, mix(S[1], wrist[1], .5)], wrist], t => mix(near ? 23 : 14, 8, t ** .6), { side: -1, step: 8, edge: 3.5, round: 20 });
  const hook = curve([wrist, [wrist[0] - 8, wrist[1] - 14], [wrist[0] + 4, wrist[1] - 28]], 5); cut(pen, hook, 13, 0, fang); cut(pen, hook, 8.5, 1, fang);
};

// Kop: x vooruit, y omlaag. jaw 0 dicht, 1 wijd open
export const head = (pen, x, y, a, k, jaw, blink = 0) => {
  const flip = Math.cos(a) < 0 ? -1 : 1, up = place(x, y, a - jaw * .22 * flip, k, flip), open = jaw * .75;
  const low = p => { const c = Math.cos(open), s = Math.sin(open), u = p[0] + 4, v = p[1] - 14; return up([-4 + u * c - v * s, 14 + u * s + v * c]); };
  const solid = (p, w = 4.5) => { pen.line(p, w * 2 * k, 0, true); pen.fill(p, 1); }, scratch = (list, on, w = 2) => list.forEach(p => cut(pen, curve(p, 4).map(on), w * k));
  // kraag van vinnen
  [[-.9, 58], [-.45, 66], [0, 62], [.45, 54], [.9, 42]].forEach(([d, r]) => {
    const b = [-24, 4], q = curve([[b[0], b[1] - 9 + d * 12], [b[0] - Math.cos(d) * r * .6, b[1] + Math.sin(d) * r * .6 - 7], [b[0] - Math.cos(d + .08) * r, b[1] + Math.sin(d + .08) * r], [b[0] - Math.cos(d) * r * .5, b[1] + Math.sin(d) * r * .5 + 8], [b[0], b[1] + 9 + d * 12]], 4).map(up);
    solid(q, 3.6); scratch([[[b[0] - 6, b[1] + d * 10], [b[0] - Math.cos(d) * r * .5, b[1] + Math.sin(d) * r * .5], [b[0] - Math.cos(d) * r * .86, b[1] + Math.sin(d) * r * .86]]], up, 2.6);
  });
  // hoorns
  [[-4, -30, 1], [10, -34, .8]].forEach(([hx, hy, s]) => { const h = curve([[hx, hy], [hx - 22 * s, hy - 24 * s], [hx - 52 * s, hy - 30 * s], [hx - 78 * s, hy - 14 * s]], 6).map(up); cut(pen, h, 23 * s * k, 0, t => 1.05 - t * .8); cut(pen, h, 15 * s * k, 1, t => 1 - t * .93); for (let i = 2; i < 13; i += 2) { const q = h[i], r = h[i + 1], w = 6 * s * k * (1 - i / 18), l = Math.hypot(r[0] - q[0], r[1] - q[1]), nx = -(r[1] - q[1]) / l, ny = (r[0] - q[0]) / l; cut(pen, [[q[0] - nx * w, q[1] - ny * w], [q[0] + (r[0] - q[0]) * .8, q[1] + (r[1] - q[1]) * .8], [q[0] + nx * w, q[1] + ny * w]], 2 * k); } });
  // tong
  if (jaw > .15) { const t = curve([[6, 18], [36, 24 + jaw * 10], [68, 18 + jaw * 26], [94, 26 + jaw * 14], [112, 14 + jaw * 20]], 6), e = t.at(-1); cut(pen, t.map(up), 12 * k, 0, q => 1.1 - q * .6); cut(pen, t.map(up), 7 * k, 1, q => 1 - q * .55); [[14, -10], [16, 7]].forEach(([u, v]) => cut(pen, curve([[e[0] - 3, e[1]], [e[0] + u * .5, e[1] + v * .3], [e[0] + u, e[1] + v]], 4).map(up), 5 * k, 1, fang)); }
  // onderkaak met baard
  for (let i = 0; i < 5; i++) { const bx = 6 + i * 13, h = curve([[bx, 30], [bx - 8, 44 + i % 2 * 5], [bx - 22, 58 + i % 2 * 8]], 4).map(low); cut(pen, h, 12 * k, 0, fang); cut(pen, h, 7 * k, 1, fang); }
  [[24, 21], [36, 22], [48, 23], [60, 23], [71, 21]].forEach(([tx, ty], i) => { const h = [[tx, ty + 4], [tx + 1, ty - 7], [tx + 5, ty - (i % 2 ? 11 : 15)]].map(low); cut(pen, h, 9 * k, 1, fang); });
  solid(curve([[-26, 10], [-16, 28], [6, 37], [34, 38], [62, 37], [82, 30], [92, 15], [84, 17], [70, 24], [44, 25], [20, 20], [4, 8]], 5, true).map(low));
  scratch([[[4, 30], [30, 32], [58, 31]], [[78, 27], [84, 24], [88, 19]], [[0, 24], [16, 27], [34, 28]], [[60, 35], [66, 31], [68, 27]], [[46, 36], [51, 32], [53, 28]], [[32, 37], [37, 33], [39, 29]]], low, 2);
  // bovenkaak en schedel
  [[88, 5, 17], [77, 3, 12], [66, 5, 13], [54, 8, 11], [42, 11, 10]].forEach(([tx, ty, l]) => { const h = [[tx, ty - 4], [tx - 1, ty + l * .5], [tx - 4, ty + l]].map(up); cut(pen, h, 9.5 * k, 1, fang); });
  solid(curve([[-34, 18], [-44, -4], [-36, -26], [-14, -40], [10, -38], [24, -36], [36, -42], [47, -30], [60, -23], [76, -25], [88, -30], [99, -22], [105, -6], [100, 8], [92, 4], [80, 0], [64, 3], [46, 9], [28, 12], [12, 22], [-10, 28]], 5, true).map(up));
  const eye = curve([[18, -19], [28, -27], [42, -24], [46, -17], [32, -15]], 5, true).map(up);
  pen.fill(eye, 0);
  if (!blink) { pen.fill(curve([[24, -19], [30, -23], [38, -21], [40, -18], [31, -17]], 4, true).map(up), 1); pen.fill(curve([[31, -23], [34, -20], [32, -16], [29, -19]], 4, true).map(up), 0); }
  scratch([[[8, -22], [22, -34], [38, -36], [50, -24]]], up, 5.5);                                                             // boze wenkbrauw
  scratch([[[82, -20], [89, -24], [95, -18], [90, -14]]], up, 5);                                                                // neusgat
  scratch([[[50, -16], [64, -14], [78, -15]], [[48, -10], [64, -8], [82, -9]], [[54, -20], [60, -18], [68, -18]], [[96, -12], [100, -5], [99, 2]], [[70, -4], [82, -4], [92, 0]],
    [[24, 8], [40, 4], [58, -2]], [[14, 14], [28, 6], [42, 2]], [[-2, 22], [8, 14], [12, 2], [6, -8]], [[-12, 22], [-3, 12], [-1, -2], [-8, -14]], [[-22, 18], [-13, 8], [-12, -6], [-20, -18]], [[-32, 10], [-26, 0], [-27, -12]],
    [[-26, -26], [-12, -30], [2, -30]], [[-32, -18], [-18, -24], [-4, -24]], [[66, -23], [69, -19], [68, -15]], [[58, -22], [61, -17], [60, -12]], [[73, -24], [76, -20], [75, -15]]], up, 2.3);
  for (let i = 0; i < 9; i++) scratch([[[-10 + i * 8, 26 - i * 2.4], [-6 + i * 8, 20 - i * 2.4 - noise(i) * 5]]], up, 2);
};

// Punt van de staart: een blad met nerven
const leaf = (pen, x, y, a, k) => {
  const at = place(x, y, a, k), p = curve([[-6, 0], [4, 5], [-4, 19], [14, 15], [34, 8], [52, 0], [34, -8], [14, -15], [-4, -19], [4, -5]], 4, true).map(at);
  pen.line(p, 8 * k, 0, true); pen.fill(p, 1);
  cut(pen, [[-2, 0], [18, 0], [44, 0]].map(at), 3.4 * k);
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) cut(pen, [[8 + i * 7, 0], [6 + i * 7, s * (6 - i * .6)], [2 + i * 7, s * (13 - i * 2)]].map(at), 2 * k);
  return [[52, 0], [66, 0]].map(at);
};

// Benen van een ridder die uit een bek steken
const knight = (pen, x, y, a, k, t) => {
  const flip = Math.cos(a) < 0 ? -1 : 1;
  [[-.34, 1, 0], [.3, .94, 1.6]].forEach(([d, s, o]) => {
    const kick = Math.sin(t * 5 + o) * .16, q = place(x, y, a + (d + kick) * flip, k * s, flip), knee = [40, -6];
    const limb = (p, w) => { const c = curve(p, 5).map(q); cut(pen, c, (w + 7) * k, 0, () => 1); cut(pen, c, w * k, 1, () => 1); };
    limb([[0, 0], [20, -4], knee], 17); limb([knee, [58, 5], [76, 14]], 13);
    const shoe = curve([[72, 6], [82, 8], [90, 0], [104, -14], [100, 4], [92, 18], [78, 24], [70, 18]], 4, true).map(q); pen.line(shoe, 7 * k, 0, true); pen.fill(shoe, 1);
    const cap = curve([[32, -18], [44, -20], [52, -8], [46, 4], [34, 4]], 4, true).map(q); pen.line(cap, 5 * k, 0, true); pen.fill(cap, 1);
    [[[12, -12], [15, -3], [13, 6]], [[22, -13], [25, -4], [22, 5]], [[36, -14], [43, -9], [44, 0]], [[56, -3], [55, 5], [50, 10]], [[66, 3], [64, 10], [60, 15]], [[78, 10], [84, 14], [84, 21]], [[86, 5], [92, 9], [94, 15]]].forEach(p => cut(pen, p.map(q), 2.6 * k));
  });
};

// Hoe hij staat als je niks doet; de pagina stuurt koppen en staart bij
export const REST = {
  heads: [{ x: 128, y: 262, a: PI + .06, jaw: .75 }, { x: 246, y: 96, a: PI + .12, jaw: .95 }, { x: 520, y: 92, a: -.1, jaw: .55 }],
};
export const dragon = (pen, t = 0, pose = {}) => {
  rich = !pose.simple;
  const heads = pose.heads ?? REST.heads, b = Math.sin(t * 1.3) * 3, chest = [382, 352 + b], up = (x, y, k = 1) => [x, y + b * k];
  const tail = pose.tail ?? 0, w = (i, amp) => Math.sin(t * 1.1 - i * .8) * amp;
  const spine = [chest, up(470, 382), up(560, 392), up(650, 366), [740, 352], [822, 392], [896, 402 + w(1, 5)], [944 + w(2, 5), 346], [926 + w(3, 8), 268 - tail * 20], [868 + w(4, 9), 232 - tail * 30]];
  const T = spine.at(-1);
  wing(pen, up(590, 350), up(640, 176, 1.5), [[846, 96 + b * 3], [838, 176 + b * 2], [796, 238 + b], [735, 290]], false);
  // staart splitst in vijven
  const strand = [-1, -.5, 0, .5, 1].map((s, i) => {
    const a = -2.02 + s * 1.12 + w(i, .07), r = 88 + (1 - Math.abs(s)) * 26; return { a, p: [T, [T[0] + Math.cos(-2.5 + s * .5) * 26, T[1] + Math.sin(-2.5 + s * .5) * 26], [T[0] + Math.cos(a) * r * .68 + Math.sin(a) * 9 * s, T[1] + Math.sin(a) * r * .68], [T[0] + Math.cos(a) * r, T[1] + Math.sin(a) * r]] }; });
  // Op de onderpagina reiken de vijf punten om het logo heen
  pose.tips?.forEach((g, i) => { const s = strand[i], f = g.pull, e = [mix(s.p[3][0], g.x, f), mix(s.p[3][1], g.y, f)], an = Math.atan2(Math.sin(g.a - s.a), Math.cos(g.a - s.a)) * f + s.a, d = Math.hypot(e[0] - T[0], e[1] - T[1]) * .3; s.a = an; s.p = [T, [mix(s.p[1][0], T[0] + (g.x - T[0]) * .22, f), mix(s.p[1][1], T[1] + (g.y - T[1]) * .22 - (2 - i) * 16, f)], [mix(s.p[2][0], e[0] - Math.cos(an) * d, f), mix(s.p[2][1], e[1] - Math.sin(an) * d, f)], e]; });
  // verre poten
  leg(pen, up(492, 392), [462, 520], -14, .84); leg(pen, up(600, 386), [560, 520], -16, .84); leg(pen, up(742, 366), [770, 520], -20, .84);
  // nekken en koppen, achterste eerst
  [2, 1, 0].forEach(i => {
    const h = heads[i], back = [h.x - Math.cos(h.a) * 34, h.y - Math.sin(h.a) * 34], root = [[418, 336], [408, 322], [396, 342]][i], bow = [[-10, -18], [44, 0], [-40, -10]][i];
    const m1 = [mix(root[0], back[0], .33) + bow[0] + (i === 1 ? 34 : i === 2 ? -30 : 0) + w(i, 6), mix(root[1], back[1], .33) + (i === 0 ? 34 : 0)], m2 = [mix(root[0], back[0], .72) + (i === 1 ? 46 : i === 2 ? -58 : 26) + w(i + 1, 7), mix(root[1], back[1], .72) + (i === 0 ? 6 : -2)];
    const bulge = h.gulp ?? -1;
    tube(pen, [[root[0] + 14, root[1] + 22 + b], [root[0], root[1] + b], m1, m2, back], q => mix(33, 19, q ** .8) + (bulge >= 0 ? 15 * Math.exp(-((((1 - q) - bulge) * 9) ** 2)) : 0), { side: i === 2 ? 1 : -1, step: 9.5, spikes: 22 });
    if (h.knight) knight(pen, h.x + Math.cos(h.a) * 46, h.y + Math.sin(h.a) * 46 + 16, h.a + .34 * Math.sign(Math.cos(h.a)), .95, t);
    head(pen, h.x, h.y, h.a, h.k ?? .86, h.jaw, h.blink);
  });
  tube(pen, spine, q => q < .1 ? mix(52, 51, q / .1) : q < .34 ? mix(50, 44, (q - .1) / .24) : mix(44, 9, ((q - .34) / .66) ** .72), { side: 1, step: 10.5, spikes: 26, round: 46 });
  const tips = strand.map(s => { tube(pen, s.p, q => mix(9, 4, q), { step: 6, edge: 3.4, scales: false }); return leaf(pen, s.p[3][0], s.p[3][1], s.a, .92); });
  const knob = Array.from({ length: 16 }, (_, i) => [T[0] + Math.cos(i / 8 * PI) * 11, T[1] + Math.sin(i / 8 * PI) * 11]); pen.line(knob, 6, 0, true); pen.fill(knob, 1); cut(pen, curve([[T[0] - 6, T[1] + 4], [T[0], T[1] - 4], [T[0] + 6, T[1] + 3]], 4), 2.4);
  wing(pen, up(545, 372), up(560, 150, 2), [[770, 52 + b * 4], [772, 142 + b * 3], [738, 218 + b * 2], [690, 286 + b]], true);
  leg(pen, up(448, 392), [398, 536], -18, 1); leg(pen, up(676, 384), [648, 536], -22, 1.06);
  const g = pose.grab ?? [[286, 398], [318, 466]];
  leg(pen, up(424, 374), g[1], 26, .92, { grip: .5, aim: mix(PI - .15, -PI / 2 + 2 * PI, pose.grip ?? 0), flip: -1 }); leg(pen, up(404, 356), g[0], 28, .96, { grip: .5, aim: mix(PI + .2, 1.5 * PI, pose.grip ?? 0), flip: -1 });
  return { tips };
};

// Foebeltje in één haal geschreven. De laatste letter slaat als een sjaal terug onder het woord door.
const F = [[[-196, -150], [-214, -186], [-176, -214], [-120, -196], [-60, -196], [0, -222], [34, -250]], [[-62, -200], [-84, -130], [-104, -50], [-130, 6], [-176, 22], [-204, -8], [-184, -34], [-160, -20]], [[-140, -98], [-104, -112], [-62, -102], [-26, -124]]];
const WORD = [[-26, -46], [6, -92], [38, -101], [12, -82], [-2, -40], [18, 0], [54, -6], [74, -52], [58, -96], [36, -98], [52, -72], [96, -72], [124, -62],
  [160, -72], [172, -94], [152, -102], [126, -70], [124, -26], [150, 1], [190, -20],
  [232, -110], [250, -196], [240, -226], [220, -206], [212, -120], [212, -34], [232, 1], [266, -14], [278, -60], [258, -92], [262, -70], [300, -68], [326, -60],
  [362, -72], [374, -94], [354, -102], [328, -70], [326, -26], [352, 1], [392, -20],
  [434, -112], [452, -196], [442, -226], [422, -206], [412, -120], [412, -30], [436, 1], [470, -24],
  [502, -90], [518, -164], [504, -110], [494, -36], [516, 1], [548, -26],
  [580, -84], [590, -102], [578, -40], [562, 50], [530, 98], [502, 82], [528, 36], [590, -8], [622, -46],
  [656, -72], [668, -94], [648, -102], [622, -70], [620, -26], [650, 2], [704, -12], [760, -70], [806, -80], [812, -30], [740, 40], [600, 84], [420, 96], [220, 82], [60, 62], [-60, 78], [-120, 120]];
const BAR = [[452, -124], [486, -140], [530, -132], [580, -156]], DOT = [[600, -150]];
export const lettering = (pen, x, y, k, { grow = 1, weight = 1, halo = 9, lit = 1 } = {}) => {
  const slant = p => [x + (p[0] - p[1] * .3) * k, y + (p[1] - p[0] * .1) * k], strokes = [...F, WORD, BAR].map(s => even(curve(s.map(slant), 12), 3.2 * Math.max(k, .5)));
  const total = strokes.reduce((a, s) => a + s.length, 0); let left = total * grow, tip = null; const shapes = [];
  for (const s of strokes) {
    const n = Math.floor(clamp(left, 0, s.length)); left -= s.length;
    if (n < 3) continue;
    const p = s.slice(0, n), A = [], B = []; tip = p.at(-1);
    let w = 5;
    p.forEach((q, i) => {
      const a = p[Math.max(0, i - 2)], b = p[Math.min(n - 1, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, d = clamp((dy * .96 - dx * .28) / l), ends = Math.min(1, i / 7, s === strokes[3] ? 1 : (s.length - 1 - i) / 9);
      const sash = s === strokes[3] ? clamp((i / s.length - .8) / .07) * Math.sin(PI * (.5 * clamp((i / s.length - .8) / .1))) * 22 : 0;          // de sjaal
      const want = (6 + 22 * d ** 1.2 + (s === strokes[0] ? 9 * Math.sin(PI * i / s.length) : 0)) * (1 - sash / 30) + sash; w += (want - w) * .3;
      const h = w * k * weight * (.18 + .82 * ends) / 2;
      A.push([q[0] - dy / l * h, q[1] + dx / l * h]); B.push([q[0] + dy / l * h, q[1] - dx / l * h]);
    });
    shapes.push(A.concat(B.reverse()));
  }
  if (grow > .97) {
    const e = strokes[3].at(-1), v = strokes[3].at(-6), a = Math.atan2(e[1] - v[1], e[0] - v[0]);
    [[.42, 78], [-.3, 64]].forEach(([d, l]) => { const q = place(e[0], e[1], a, k); const c = curve([[-26, 0], [6, d * 10], [l * .55, d * l * .75], [l, d * l * .8 + 9]], 8).map(q), w = []; const o = []; c.forEach((p, i) => { const u = i / (c.length - 1), h = (13 + 5 * u) * k * (1 - u ** 5), a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; w.push([p[0] - (b[1] - a[1]) / m * h, p[1] + (b[0] - a[0]) / m * h]); o.push([p[0] + (b[1] - a[1]) / m * h, p[1] - (b[0] - a[0]) / m * h]); }); shapes.push(w.concat(o.reverse())); }); const [c] = DOT.map(slant); shapes.push(Array.from({ length: 14 }, (_, i) => [c[0] + Math.cos(i / 7 * PI) * 15 * k * weight, c[1] + Math.sin(i / 7 * PI) * 13 * k * weight])); }
  if (halo) shapes.forEach(s => pen.line(s, halo * 2 * k, 0, true));
  shapes.forEach(s => pen.fill(s, lit));
  return tip;
};
