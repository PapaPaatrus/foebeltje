// De jongen van korrels, bemonsterd uit de foto van Menno op zijn vierde.
// Alles drijft in een stroming. Beweeg over hem heen en je ziet zijn kunst in hem zitten, steeds andere.
// Scroll je, dan trekken er kleurgolven door hem heen, buigt hij voorover en hangt hij als een reus boven je (zie ook spill.js).
const PHOTO = 'art/menno-4.jpg', MASK = 'art/menno-4-mask.png';
const RATIO = 1181 / 1774;
const MOUTH = [.514, .562];   // plek in de foto (0..1)
const GRAIN = [.925, .91, .866];
const DUST = -1, NEAR = 3;             // soorten korrels, naast het gezicht zelf (diepte 0..1)
const D = 12, V = 6, TRAIL = 7, GX = 40, GY = 28;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
// De muur van kunst in hem: stenen in gulden verhouding, elke rij een halve steen verschoven
const BW = .17, BH = BW / 1.618, COLS = 8, ROWS = 7, BRICKS = COLS * ROWS, CW = 340, CH = 226, ACROSS = 6, DOWN = 9;
const NECK = .52;
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

const mix = (a, b, t) => a + (b - a) * t;
// De eigen weg van de kleurbal: gesplitst en dun stuitert hij langs beide armen omhoog, floept als één grote bal zijn hoofd in,
// en glijdt vanaf zijn kruin kalm naar beneden. Geeft plek in de foto en grootte terug.
const ARMS = [[[.2, .8], [.375, .47]], [[.845, .79], [.655, .47]]], ROUND = 12.5;
const roam = (time, side) => {
  const s = ((time / ROUND) % 1 + 1) % 1, [low, high] = ARMS[side], out = side ? 1 : -1;
  if (s < .3) {                                     // vier sprongen, steeds sneller
    const k = (s / .3) ** 1.25 * 4, hop = k % 1, a = (Math.floor(k) + smooth(hop)) / 4, up = Math.sin(hop * Math.PI);
    return [mix(low[0], high[0], a) + out * up * .012, mix(low[1], high[1], a) - up * .085, .36 + .09 * up];
  }
  if (s < .37) {                                    // hup, het hoofd in
    const k = (s - .3) / .07, e = 1 - (1 - k) ** 3;
    return [mix(high[0], .512, e), mix(high[1], .2, e) - Math.sin(k * Math.PI) * .05, mix(.5, 1.32, e)];
  }
  if (s < .46) {                                    // veert uit onder zijn muts
    const k = (s - .37) / .09;
    return [.512, .2 + .03 * k, 1.12 + .2 * Math.cos(k * 14) * Math.exp(-k * 3.2)];
  }
  if (s < .88) {                                    // en glijdt rustig omlaag
    const k = (s - .46) / .42, e = k * k * (3 - 2 * k);
    return [.512 + Math.sin(k * 6.283) * .045 * Math.sin(k * Math.PI), mix(.23, .86, e), 1.12 - .22 * e + .06 * Math.sin(k * 9)];
  }
  const k = smooth((s - .88) / .12);                // splitst weer naar zijn ellebogen
  return [mix(.512, low[0], k), mix(.86, low[1], k) + Math.sin(k * Math.PI) * .03, mix(.9, .5, k)];
};

export function startBoy(calm, works) {
  const canvas = document.querySelector('.boy'), stage = canvas.parentElement;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  const api = { mouth: [0, 0], progress: 0, kick: 0, face: 0, shake: [0, 0] };
  let W, H, dpr, fx, fy, fw, N = 0, d, data, tint, inside, born = 0, open = 0, last = 0, running = false;
  const mouse = { x: -9999, y: -9999, tx: 0, ty: 0, on: 0, seen: 0, power: 0 };
  const trail = new Float32Array(TRAIL * 3), size7 = new Float32Array(TRAIL), flow = new Float32Array(GX * GY * 2), waves = new Float32Array(15);
  let ripple = 0;

  const layout = () => {
    W = stage.offsetWidth; H = stage.offsetHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const phone = W < 860;
    // Desktop: het gezicht staat op de gulden snede van de breedte
    fw = phone ? Math.min(W * 2.15, (H - 97 - W * .23) / RATIO) : Math.min(H * 1.36, W * 1.02);
    fx = (phone ? W * .5 : W * .618) - fw * MOUTH[0];
    fy = H - fw * RATIO + (phone ? 0 : H * .02);
    const at = ([u, v]) => [fx + fw * u, fy + fw * RATIO * v];
    api.mouth = at(MOUTH); api.face = fw;
    gl?.viewport(0, 0, canvas.width, canvas.height);
  };

  // Alle kunst op één vel: eerst een handvol, de rest komt erbij terwijl jij al kijkt
  const wall = { value: new Float32Array(BRICKS).fill(-1), slot: new Int16Array(BRICKS).fill(-1), size: new Float32Array(BRICKS).fill(1), swap: new Uint8Array(BRICKS), seen: new Uint8Array(BRICKS), queue: [], next: 0 };
  const sources = () => {
    const mine = works.filter(w => w.kind !== 'photo').sort((a, b) => (b.color?.[1] ?? 0) - (a.color?.[1] ?? 0)), out = [];
    for (let k = 0; k < 9; k++) for (const w of mine) if (w.images[k]) out.push(w.images[k].src);
    return out.slice(0, innerWidth < 860 ? 30 : ACROSS * DOWN);
  };
  const tile = async (src, k, g) => {
    const im = await image(`${src}-s.jpg`), t = .08, r = 1.618;       // rand eraf, dan blijft er kleur over
    let w = im.width * (1 - 2 * t), h = im.height * (1 - 2 * t);
    if (w / h > r) w = h * r; else h = w / r;
    g.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, k % ACROSS * CW, (k / ACROSS | 0) * CH, CW, CH);
    const px = g.getImageData(k % ACROSS * CW + 40, (k / ACROSS | 0) * CH + 40, CW - 80, CH - 80).data;
    let sum = 0; for (let i = 1; i < px.length; i += 164) sum += px[i];
    if (sum / (px.length / 164) > 48) wall.queue.push(k);               // heel donker werk lijkt hier op een gat
  };
  const FIRST = 18;
  const weave = async list => {
    const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 2048 }), g = c.getContext('2d', { willReadFrequently: true });
    await Promise.all(list.slice(0, FIRST).map((s, k) => tile(s, k, g).catch(() => {})));
    return c;
  };
  const weaveRest = async (c, list) => {
    const g = c.getContext('2d');
    for (let k = FIRST; k < list.length; k += 6) {
      await Promise.all(list.slice(k, k + 6).map((s, n) => tile(s, k + n, g).catch(() => {})));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
    }
  };
  // Een nieuw werk voor deze steen, nooit een dat al in de buurt hangt
  const renew = b => {
    const x = b % COLS, y = b / COLS | 0, q = wall.queue;
    const close = new Set();
    for (let o = 0; o < BRICKS; o++) if (Math.abs(o % COLS - x) <= 2 && Math.abs((o / COLS | 0) - y) <= 2) close.add(wall.slot[o]);
    const k = Math.max(0, q.findIndex(s => !close.has(s))), [s] = q.splice(k, 1);
    q.push(s); wall.slot[b] = s;
  };
  const turn = (now, dt) => {
    const visible = [];
    for (let b = 0; b < BRICKS; b++) {
      const y = b / COLS | 0, px = fx + fw * BW * (b % COLS + .5 - (y % 2) * .5), py = fy + fw * BH * (y + .5);
      let in_ = 0;
      for (let i = 0; i < TRAIL; i++) if (Math.hypot(trail[i * 3] - px, trail[i * 3 + 1] - py) < trail[i * 3 + 2] + fw * BW * .6) in_ = 1;
      if (wall.slot[b] < 0 || (wall.seen[b] && !in_)) { renew(b); wall.size[b] = 1; wall.swap[b] = 0; }    // ben je weg, dan hangt er straks iets anders
      wall.seen[b] = in_;
      if (in_) visible.push(b);
      if (wall.swap[b]) { wall.size[b] -= dt * 4; if (wall.size[b] <= 0) { wall.size[b] = 0; wall.swap[b] = 0; renew(b); } }
      else wall.size[b] = Math.min(1, wall.size[b] + dt * 4);
      wall.value[b] = wall.slot[b] + wall.size[b] * .9;
    }
    if (now > wall.next && visible.length) { wall.next = now + 1500; wall.swap[visible[Math.random() * visible.length | 0]] = 1; }  // en blijf je, dan rouleert het door
  };

  const sample = (photo, mask, art) => {
    const w = 720, h = Math.round(w * RATIO), c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(photo, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data;
    g.clearRect(0, 0, w, h); g.drawImage(mask, 0, 0, w, h); const mk = g.getImageData(0, 0, w, h).data;
    const ax = art.getContext('2d').getImageData(0, 0, CW * ACROSS, CH * 3).data;
    const lum = new Float32Array(w * h), soft = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) lum[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;
    // Plaatselijk contrast: ogen, neus en vingers blijven leesbaar in zo weinig korrels
    const R = 18, sum = new Float32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) for (let x = 0, s = 0; x < w; x++) { s += lum[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + s; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = Math.max(0, x - R), b = Math.min(w, x + R), t = Math.max(0, y - R), u = Math.min(h, y + R);
      soft[y * w + x] = (sum[u * (w + 1) + b] - sum[t * (w + 1) + b] - sum[u * (w + 1) + a] + sum[t * (w + 1) + a]) / ((b - a) * (u - t));
    }
    const small = W < 860, face = small ? 17000 : 44000, dust = small ? 1100 : 3200, near = small ? 60 : 150;
    N = face + dust + near;
    d = new Float32Array(N * D); data = new Float32Array(N * V); tint = new Uint8Array(N * 4);
    // per korrel: thuis x,y | diepte | plek x,y | snelheid x,y | helderheid | toeval | los (seconden) | kleur 0..1 | maat
    let i = 0;
    const put = (u, v, z, l, size) => {
      const o = i * D, a = Math.random() * 6.283, r = Math.min(W, H) * (.36 + (Math.random() + Math.random() + Math.random() - 1.5) * .09);
      d[o] = u; d[o + 1] = v; d[o + 2] = z;
      d[o + 3] = calm ? fx + u * fw : W / 2 + Math.cos(a) * r * 1.2; d[o + 4] = calm ? fy + v * fw : H / 2 + Math.sin(a) * r;
      d[o + 7] = l; d[o + 8] = Math.random(); d[o + 11] = size;
      for (let n = 0, k; n < 9; n++) {               // eigen kleur, uit zijn eigen werk
        k = (Math.random() * ax.length / 4 | 0) * 4;
        tint.set([ax[k], ax[k + 1], ax[k + 2], 255], i * 4);
        if (Math.max(ax[k], ax[k + 1], ax[k + 2]) - Math.min(ax[k], ax[k + 1], ax[k + 2]) > 90) break;
      }
      i++;
    };
    for (let tries = 0; i < face && tries < 5e6; tries++) {
      const x = Math.random() * w, y = Math.random() * h, k = (y | 0) * w + (x | 0);
      if (mk[k * 4 + 3] < 128) continue;
      const v = y / h, l = clamp(.47 + (lum[k] - .5) * .95 + (lum[k] - soft[k]) * 2.7);
      const fade = clamp((v - .004 - .03 * Math.random()) / .05) * clamp((1 - v) / .26) * clamp(x / w / .12) * clamp((1 - x / w) / .12);
      if (Math.random() > l ** 2.5 * smooth(fade)) continue;
      const ex = (x / w - MOUTH[0]) / .15, ey = (v - .46) / .34, z = Math.sqrt(Math.max(0, 1 - ex * ex - ey * ey));
      // Dichtbij groot en helder, ver weg fijn en stil
      const q = Math.random();
      put(x / w, v * RATIO, z, l, (.62 + z * .95) * (.75 + l * .7) * (q > .985 ? 3.1 : q > .9 ? 1.75 : 1));
    }
    N -= face - i;
    const face2 = i;
    // Vijf kleuren uit zijn eigen werk voor de golven
    for (let k = 0; k < 5; k++) {
      let best = -1;
      for (let n = 0; n < 400; n++) {
        const o = (Math.random() * ax.length / 4 | 0) * 4, r = ax[o] / 255, g = ax[o + 1] / 255, b = ax[o + 2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
        let far = 1;
        for (let m = 0; m < k; m++) far = Math.min(far, Math.hypot(waves[m * 3] - r, waves[m * 3 + 1] - g, waves[m * 3 + 2] - b));
        const score = (hi - lo) * hi * Math.min(far, .8);
        if (score > best) { best = score; waves.set([r, g, b], k * 3); }
      }
    }
    while (i < face2 + dust) { const far = Math.random(); put(Math.random(), Math.random(), DUST, .16 + far * far * .5, .5 + far * far * 1.1); }
    while (i < N) put(Math.random(), Math.random(), NEAR, .05 + Math.random() * .1, 5 + Math.random() ** 2.6 * 30);
    // Vaste ballen in zijn lijf, die pas groeien waar je kijkt
    const list = [], step = small ? .0088 : .0047;
    for (let v = step; v < RATIO; v += step) for (let u = step / 2; u < 1; u += step) {
      if (mk[((v / RATIO * h | 0) * w + (u * w | 0)) * 4 + 3] > 128) list.push(u, v, Math.random());
    }
    inside = { points: new Float32Array(list), n: list.length / 3, step };
  };

  let P1, P2, buf, tintBuf, inBuf;
  const LENS = `uniform vec3 L[${TRAIL}];float lens(vec2 p){float m=0.;for(int i=0;i<${TRAIL};i++){float r=L[i].z;if(r>1.)m=max(m,smoothstep(r,r*.5,distance(p,L[i].xy)));}return m;}`;
  const setup = art => {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const program = (v, f, uniforms) => {
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision mediump float;${f}`)); gl.linkProgram(p);
      return { p, a: n => gl.getAttribLocation(p, n), ...Object.fromEntries(uniforms.map(n => [n, gl.getUniformLocation(p, n)])) };
    };
    P1 = program(`${LENS}attribute vec4 a;attribute vec2 b;attribute vec3 c;uniform vec2 r;uniform vec3 w[5];varying vec4 v;varying float s;
      void main(){gl_Position=vec4(a.x/r.x*2.-1.,1.-a.y/r.y*2.,0,1);gl_PointSize=a.z;float m=b.y>.5?lens(a.xy):0.;
      vec3 k=c;float x=b.x;if(x>1.5){float n=floor((x-2.)/2.);x=x-2.-n*2.;k=w[int(n)];}
      v=vec4(mix(vec3(${GRAIN.join()}),k,x),a.w*(1.-m*.93));s=a.z;}`,
      `varying vec4 v;varying float s;void main(){float q=length(gl_PointCoord-.5);float e=v.a*smoothstep(.5,s>16.?.12:.3,q);gl_FragColor=vec4(v.rgb,1)*e;}`, ['r', 'L', 'w']);
    P2 = program(`${LENS}attribute vec3 a;uniform vec2 r;uniform vec4 f;uniform vec4 k;uniform float B[${BRICKS}];varying vec2 t;varying vec2 g;varying float s;
      void main(){vec2 p=f.xy+a.xy*f.z;float m=lens(p);
      float row=floor(a.y/${BH.toFixed(5)}),c=a.x/${BW}+.5*mod(row,2.),col=floor(c);float b=B[int(row*${COLS}.+col)];float slot=floor(b);
      vec2 q=vec2(c-col,a.y/${BH.toFixed(5)}-row);float e=min(min(q.x,1.-q.x)*1.618,min(q.y,1.-q.y));
      m=clamp(m*3.-a.z*.8,0.,1.)*smoothstep(-.012,.03,e-a.z*.02)*smoothstep(0.,1.,clamp(fract(b)/.9*1.6-a.z*.6,0.,1.));
      p+=vec2(sin(a.y*40.+k.x*1.3),cos(a.x*36.+k.x*1.1))*f.z*.0012+k.zw;
      s=m*k.y*f.z*f.w*1.02;gl_Position=vec4(p.x/r.x*2.-1.,1.-p.y/r.y*2.,0,1);gl_PointSize=s;if(m<.05||b<0.)gl_Position=vec4(2,2,2,1);
      vec2 cell=vec2(mod(slot,${ACROSS}.),floor(slot/${ACROSS}.));t=(cell+clamp(q,.03,.97))*vec2(${CW}.,${CH}.)/2048.;
      g=s/(f.z*f.w)*vec2(${(CW / BW / 2048).toFixed(5)},${(CH / BH / 2048).toFixed(5)});}`,
      `uniform sampler2D i;varying vec2 t;varying vec2 g;varying float s;void main(){vec2 q=gl_PointCoord-.5;float e=smoothstep(.5,.5-1.1/max(s,2.),length(q));
      gl_FragColor=vec4(min(texture2D(i,t+q*g).rgb*1.12+.03,1.),1)*e;}`, ['r', 'L', 'f', 'k', 'i', 'B']);
    buf = gl.createBuffer(); tintBuf = gl.createBuffer(); inBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tintBuf); gl.bufferData(gl.ARRAY_BUFFER, tint, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, inBuf); gl.bufferData(gl.ARRAY_BUFFER, inside.points, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  const attr = (loc, size, type, norm, stride, off) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, stride, off); };

  const frame = now => {
    if (stage.getBoundingClientRect().bottom < 0) { running = false; return; }
    const dt = Math.min(.04, (now - last) / 1000 || .016), tick = dt * 60; last = now;
    const t = now / 1000, age = calm ? 9 : (now - born) / 1000, p = api.progress;
    // Kracht: bouwt op, barst los, en ebt weg als alles eruit is
    const force = calm ? 0 : smooth(clamp(p / .1)) * (1 - smooth(clamp((p - .64) / .12)));
    const rage = force * (.45 + .55 * smooth(clamp((p - .08) / .06)));
    api.kick *= .88 ** tick;
    // Eerst haalt hij adem, dan klapt hij voorover en komt boven je hangen; elke golf duwt hem verder
    const retch = rage * Math.max(0, Math.sin(t * 4.4)) ** 2, breath = smooth(clamp((p - .025) / .05)) * (1 - smooth(clamp((p - .085) / .05)));
    const lean = calm ? 0 : smooth(clamp((p - .09) / .11)), pitch = -.2 * breath + lean * .4 + retch * .13 * lean, closer = lean * .2 - breath * .06 + retch * .05;
    const rise = -lean * H * .07 - smooth(clamp((p - .2) / .36)) * H * .3 + breath * H * .02, side = lean * (W * .5 - (fx + fw * MOUTH[0])) * .62;
    const wide = calm ? .3 : (clamp(.13 + .1 * Math.sin(t * .9)) + smooth(clamp((p - .07) / .05)) * (.95 + .22 * retch)) * smooth(clamp((age - 1.6) / 1.2));
    open += (wide - open) * .13 * tick;
    const gone = smooth(clamp((p - .66) / .2));
    // Zijn hoofd trilt; iedere klap tegen het glas komt terug
    const sh = (rage * 6.5 + api.kick * 9) * Math.min(1, fw / 900);
    const jx = (Math.sin(t * 61) + Math.sin(t * 97 + 1)) * .5 * sh, jy = (Math.sin(t * 71 + 2) + Math.sin(t * 109)) * .5 * sh;
    api.shake = [jx, jy];
    mouse.tx += ((mouse.on ? (mouse.x / W - .5) : Math.sin(t * .3) * .12) - mouse.tx) * .05;
    mouse.ty += ((mouse.on ? (mouse.y / H - .5) : 0) - mouse.ty) * .05;

    // De kijker: volgt je muis, groot als je stilstaat, klein en snel als je beweegt. Laat je hem met rust, dan gaat hij zijn eigen gang
    const idle = !mouse.on && now - mouse.seen > 1800, LR = Math.min(W, H) * (W < 860 ? .3 : .23);
    mouse.power += (((mouse.on || idle) && age > 3.2 && !calm ? 1 - smooth(clamp((p - .015) / .05)) : 0) - mouse.power) * .06 * tick;
    mouse.own = clamp((mouse.own ?? 0) + (idle ? dt / 1.4 : -dt * 4));
    const speed = Math.hypot(mouse.x - trail[0], mouse.y - trail[1]) / LR, fresh = mouse.power < .02;
    for (let i = 0; i < TRAIL; i++) {
      const k = i * 3;
      if (idle) {
        const [u, v, r] = roam(t - i * .045, i % 2), s = fresh ? 1 : mix(.05, 1, mouse.own ** 3);
        trail[k] += (Math.max(W * .13, Math.min(W * .87, fx + u * fw)) - trail[k]) * s; trail[k + 1] += (fy + v * fw * RATIO - trail[k + 1]) * s;
        size7[i] += (r * (r < .5 ? fw / 5.9 : LR) * (1 - i * .05) - size7[i]) * s;
      } else {
        const ox = i ? trail[k - 3] : mouse.x, oy = i ? trail[k - 2] : mouse.y, s = fresh ? 1 : 1 - (1 - (i ? .3 : .24)) ** tick;
        trail[k] += (ox - trail[k]) * s; trail[k + 1] += (oy - trail[k + 1]) * s;
        size7[i] += (LR * (1.2 - .65 * Math.min(1, speed)) * (1 - i * .08) - size7[i]) * .1 * tick;
      }
      trail[k + 2] = size7[i] * mouse.power;
    }

    // Eén stroming voor alles
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) {
      const k = (y * GX + x) * 2, a = Math.sin(x * .27 + t * .35) + Math.cos(y * .33 - t * .28 + x * .1) + Math.sin((x + y) * .16 + t * .2);
      flow[k] = Math.cos(a * 1.3) + .35; flow[k + 1] = Math.sin(a * 1.3) - .2;
    }
    const mx = MOUTH[0], my = MOUTH[1] * RATIO, A = .036, B = .052, o2 = open * open;
    const scale = Math.max(.72, fw / 1250) * dpr, jolt = rage * .012 * tick, drag = .82 ** tick, air = .985 ** tick;
    const px0 = fx + fw * mx, py0 = fy + fw * NECK, body = pitch || closer || rise;
    // Buigen in de ruimte: wat boven zijn nek zit komt naar je toe, schouders blijven achter
    let sx = 0, sy = 0, ss = 1;
    const bow = (u, v, z) => {
      const b = smooth(clamp((NECK + .02 - v) / .2)), a = pitch * b, c = Math.cos(a), n = Math.sin(a), y = v - NECK, d3 = (z - .3) * .15 * b;
      ss = 1 / (1 - Math.min(.62, (d3 * c - y * n + closer) / .9 - d3 / .9 * (1 - Math.abs(lean))));
      sx = px0 + (u - mx) * fw * ss + side; sy = py0 + (y * c + d3 * n) * fw * ss + rise;
    };
    bow(mx, my + .01, 1);
    const cx = sx + jx, cy = sy + jy;
    api.mouth = [cx, cy]; api.size = ss;
    ripple += dt * (.9 + 2.2 * force);
    const chaos = smooth(clamp((p - .06) / .3)), colour = calm ? 0 : smooth(clamp((p - .008) / .05)) * (1 - gone);
    if (mouse.power > .02) turn(now, dt);
    for (let i = 0; i < N; i++) {
      const o = i * D, z = d[o + 2], q = d[o + 8], l = d[o + 7], j = i * V;
      let X = d[o + 3], Y = d[o + 4], vx = d[o + 5], vy = d[o + 6], heat = d[o + 10], alpha, size = d[o + 11], paint = 0;
      if (z === DUST || z === NEAR) {
        // Ver weg drijft traag en klein, dichtbij glijdt groot en onscherp voorbij
        const n = z === NEAR, sp = n ? .02 + q * .035 : .004 + size * .009;
        const u = ((d[o] + t * sp + mouse.tx * (n ? -.16 : -.02)) % 1.2 + 1.2) % 1.2 - .1;
        const band = Math.sin(u * 5 + t * .22) * .1 + Math.sin(u * 11 - t * .3 + q * 6) * .03;
        X = u * W + jx * (n ? 2 : .3); Y = (d[o + 1] * 1.1 - .05 + band * (n ? 1.3 : .8)) * H + mouse.ty * (n ? -90 : -12) + jy * (n ? 2 : .3);
        alpha = l * clamp((age - 1) / 2) * (1 - gone * .7) * clamp((u + .1) / .12) * clamp((1.1 - u) / .12);
        size *= n ? Math.max(.6, fw / 1250) * dpr : scale * 1.5;
        data[j] = X; data[j + 1] = Y; data[j + 2] = size; data[j + 3] = alpha; data[j + 4] = 0; data[j + 5] = 0;
        continue;
      }
      if (d[o + 9] > 0) {
        // Los: rondschieten, botsen tegen de rand van je scherm, vallen
        d[o + 9] -= dt; vx *= air; vy = vy * air + .34 * tick;
        X += vx * tick; Y += vy * tick;
        if (X < 3 || X > W - 3) { vx *= -.72; X = clamp(X, 3, W - 3); }
        if (Y < 3) { vy *= -.7; Y = 3; } else if (Y > H - 3) { vy *= -.55 - q * .25; vx *= .8; Y = H - 3; }
        size *= 1.5 + q; alpha = 1;
      } else {
        let u = d[o], v = d[o + 1], fade = 1;
        const dx = u - mx, dy = v - my;
        const k2 = (dx / A) ** 2 + (dy / B) ** 2 + .02, s = Math.sqrt((k2 + o2) / k2), lip = Math.exp(-k2 * .05);
        if (colour) {
          // Golven van kleur, uit zijn mond door hem heen, steeds verstoorder
          const a = (Math.sqrt(dx * dx + dy * dy) * 17 - ripple * 3.1 + Math.sin(v * 17 + t * 1.3) * (.3 + chaos * 1.5) + Math.sin(u * 23 - t * 1.9 + v * 9) * chaos * 1.6) / 6.283;
          const n = Math.floor(a), f = 1 - Math.abs(a - n - .5) * (3.6 - chaos * 1.3);
          if (f > 0) {
            const g = smooth(Math.min(1, f * 1.5)) * colour;
            paint = 2 + ((n % 5) + 5) % 5 * 2 + g * .98;
            const push = g * (.004 + .016 * chaos * q); u += dx * push * 6; v += dy * push * 6;
            size *= 1 + g * .35;
          }
        }
        u += dx * (s - 1) * lip; v += dy * (s - 1) * lip;
        if (dy > 0) v += .024 * open * smooth(clamp(dy / .05)) * Math.exp(-(dx * dx) / .005 - (dy * dy) / .012);   // kaak zakt
        v += Math.sin(t * .8) * .0012 * (1 - v / RATIO);
        const near = z;
        const c = (clamp(v / RATIO * GY | 0, 0, GY - 1) * GX + clamp(u * GX | 0, 0, GX - 1)) * 2;
        let x = fx + u * fw, y = fy + v * fw;
        if (body) { bow(u, v, z); x = sx; y = sy; size *= ss; }
        x += mouse.tx * fw * (.01 + near * .034); y += mouse.ty * fw * (.005 + near * .02);
        {
          const f = (1.4 + 3.4 * q * q) * (1.5 - near); x += flow[c] * f; y += flow[c + 1] * f;
          if (q > .87) {                              // een deel laat steeds los en stroomt met de rest mee
            const r = (t * (.1 + (q - .87) * .5) + q * 91) % 1, far = r * r * fw * (.05 + (q - .87) * .9);
            x += flow[c] * far; y += flow[c + 1] * far - far * .25; fade = Math.sin(r * 3.1416);
          }
        }
        x += jx * (.35 + near); y += jy * (.35 + near);
        if (rage) { const b = rage * (.7 + q * q * 4); x += Math.sin(t * (47 + q * 60) + q * 400) * b; y += Math.cos(t * (53 + q * 50) + q * 700) * b; }
        if (gone) { const g = clamp(gone * 1.7 - q * .7); x += (x - cx) * g * .8 + Math.sin(q * 60 + g * 4) * g * 90; y += g * g * H * (.6 + q); }
        const come = calm ? 1 : clamp((age - .5 - q * 1.1) / 1.7), k = .002 + .075 * come * come;
        vx += (x - X) * k * tick; vy += (y - Y) * k * tick;
        if (come < 1) { const rx = X - W / 2, ry = Y - H / 2; vx += -ry * .0016 * (1 - come); vy += rx * .0016 * (1 - come); }
        if (rage > .05) {
          const luck = Math.random();
          if (luck < jolt * .55 && p > .09) {         // uit zijn mond, in kleur
            const a = -.35 + Math.random() * 3.84, s = (9 + Math.random() * 30) * rage * (W < 860 ? .6 : 1);
            X = cx + (Math.random() - .5) * fw * .05 * open; Y = cy + (Math.random() - .3) * fw * .06 * open;
            vx = Math.cos(a) * s * 1.25; vy = Math.sin(a) * s * .9 - 2; d[o + 9] = .7 + Math.random() * 1.5; heat = 1;
          } else if (luck > 1 - jolt * .13) {          // of los uit zijn gezicht geschud
            const a = Math.random() * 6.283, s = (6 + Math.random() * 20) * rage;
            vx += Math.cos(a) * s; vy += Math.sin(a) * s; d[o + 9] = .25 + Math.random() * .7;
          }
        }
        vx *= drag; vy *= drag; X += vx * tick; Y += vy * tick;
        heat = Math.max(0, heat - .02 * tick);
        alpha = (.26 + l * .5 + near * .24) * fade * (1 - gone * .8);
      }
      d[o + 3] = X; d[o + 4] = Y; d[o + 5] = vx; d[o + 6] = vy; d[o + 10] = heat;
      data[j] = X; data[j + 1] = Y; data[j + 2] = Math.max(1, size * 1.55 * scale); data[j + 3] = alpha; data[j + 4] = heat > .05 ? heat : paint; data[j + 5] = heat > .4 ? 0 : 1;
    }

    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (mouse.power > .02) {
      gl.useProgram(P2.p); gl.uniform2f(P2.r, W, H); gl.uniform3fv(P2.L, trail); gl.uniform4f(P2.f, fx + mouse.tx * fw * .02, fy + mouse.ty * fw * .01, fw, dpr); gl.uniform1fv(P2.B, wall.value);
      gl.uniform4f(P2.k, t, inside.step, jx, jy); gl.bindBuffer(gl.ARRAY_BUFFER, inBuf); attr(P2.a('a'), 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, inside.n);
    }
    gl.useProgram(P1.p); gl.uniform2f(P1.r, W, H); gl.uniform3fv(P1.L, trail); gl.uniform3fv(P1.w, waves);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    attr(P1.a('a'), 4, gl.FLOAT, false, V * 4, 0); attr(P1.a('b'), 2, gl.FLOAT, false, V * 4, 16);
    gl.bindBuffer(gl.ARRAY_BUFFER, tintBuf); attr(P1.a('c'), 3, gl.UNSIGNED_BYTE, true, 4, 0);
    gl.drawArrays(gl.POINTS, 0, N);
    if (!calm) requestAnimationFrame(frame); else running = false;
  };
  const wake = () => { if (!running && N && P1) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  layout();
  const list = sources();
  if (gl) Promise.all([image(PHOTO), image(MASK), weave(list)]).then(([a, b, art]) => {
    sample(a, b, art); setup(art); born = performance.now(); wake(); weaveRest(art, list);
  });
  addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = 1; mouse.seen = performance.now(); }, { passive: true });
  const off = () => { mouse.on = 0; mouse.seen = performance.now(); };
  document.documentElement.addEventListener('pointerleave', off);
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') off(); }); addEventListener('pointercancel', off);
  api.layout = () => { layout(); wake(); };
  if (calm) addEventListener('resize', api.layout);
  return api;
}
