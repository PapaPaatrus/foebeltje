// De jongen van stof: duizenden korrels, bemonsterd uit de foto van Menno op zijn vierde.
// Ze komen aan als een ring, vormen zijn gezicht, wijken voor je muis, en zijn mond gaat open als je scrolt.
const PHOTO = 'art/menno-4.jpg', MASK = 'art/menno-4-mask.png';
export const MOUTH = [.514, .556];                 // plek van de mond in de foto (0..1)
const RATIO = 1181 / 1774;
const GRAIN = [.925, .91, .866];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export function startBoy(calm) {
  const canvas = document.querySelector('.boy'), stage = canvas.parentElement;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  const api = { mouth: [0, 0], hole: 0, progress: 0, speed: 0, face: 0 };
  let W, H, dpr, fx, fy, fw, N = 0, d, data, born = 0, open = 0, running = false;
  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0, tx: 0, ty: 0, on: 0 };

  const layout = () => {
    W = stage.offsetWidth; H = stage.offsetHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const phone = W < 860;
    // Desktop: het gezicht staat op de gulden snede van de breedte
    fw = phone ? Math.min(W * 2.15, (H - 97 - W * .23) / RATIO) : Math.min(H * 1.36, W * 1.02);
    fx = (phone ? W * .5 : W * .618) - fw * MOUTH[0];
    fy = H - fw * RATIO + (phone ? 0 : H * .02);
    api.mouth = [fx + fw * MOUTH[0], fy + fw * RATIO * MOUTH[1]];
    api.face = fw;
    gl?.viewport(0, 0, canvas.width, canvas.height);
  };

  const sample = (photo, mask) => {
    const w = 640, h = Math.round(w * RATIO), c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(photo, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data;
    g.clearRect(0, 0, w, h); g.drawImage(mask, 0, 0, w, h); const mk = g.getImageData(0, 0, w, h).data;
    const lum = new Float32Array(w * h), soft = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) lum[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;
    // Plaatselijk contrast: ogen, neus en vingers blijven leesbaar in zo weinig korrels
    const R = 16, sum = new Float32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) for (let x = 0, s = 0; x < w; x++) { s += lum[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + s; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = Math.max(0, x - R), b = Math.min(w, x + R), t = Math.max(0, y - R), u = Math.min(h, y + R);
      soft[y * w + x] = (sum[u * (w + 1) + b] - sum[t * (w + 1) + b] - sum[u * (w + 1) + a] + sum[t * (w + 1) + a]) / ((b - a) * (u - t));
    }
    const want = W < 860 ? 18000 : 46000, lips = Math.round(want * .014), dust = Math.round(want * .05);
    N = want; d = new Float32Array(N * 9); data = new Float32Array(N * 4);
    // per korrel: thuis x,y,diepte | plek x,y | snelheid x,y | helderheid, toeval
    let i = 0;
    const put = (u, v, z, l) => {
      const o = i++ * 9, a = Math.random() * 6.283, r = Math.min(W, H) * (.36 + (Math.random() + Math.random() + Math.random() - 1.5) * .09);
      d[o] = u; d[o + 1] = v; d[o + 2] = z;
      d[o + 3] = calm ? fx + u * fw : W / 2 + Math.cos(a) * r * 1.2; d[o + 4] = calm ? fy + v * fw : H / 2 + Math.sin(a) * r;
      d[o + 7] = l; d[o + 8] = Math.random();
    };
    for (let tries = 0; i < N - lips - dust && tries < 4e6; tries++) {
      const x = Math.random() * w, y = Math.random() * h, k = (y | 0) * w + (x | 0);
      if (mk[k * 4 + 3] < 128) continue;
      const v = y / h, l = clamp(.47 + (lum[k] - .5) * .95 + (lum[k] - soft[k]) * 2.5);
      const fade = clamp((v - .004 - .03 * Math.random()) / .05) * clamp((1 - v) / .26) * clamp(x / w / .12) * clamp((1 - x / w) / .12);
      if (Math.random() > l ** 2.3 * smooth(fade)) continue;
      const ex = (x / w - MOUTH[0]) / .15, ey = (v - .46) / .34;
      put(x / w, v * RATIO, Math.sqrt(Math.max(0, 1 - ex * ex - ey * ey)), l);
    }
    for (let k = 0; k < lips; k++) {                // lippen: een dichte rand rond de mond
      const a = Math.random() * 6.283, r = .3 + Math.sqrt(Math.random()) * (.75 + .3 * Math.sin(a * 2 + 1) + .15 * Math.sin(a * 5));
      put(MOUTH[0] + Math.cos(a) * r * .02, MOUTH[1] * RATIO + Math.sin(a) * r * .014, 1.05, .35 + Math.random() * .6);
    }
    while (i < N) put(Math.random() * 1.6 - .5, Math.random() * RATIO * 1.1 - .03, -1 - Math.random(), .25 + Math.random() * .4);
  };

  let buffer, uRes;
  const setup = () => {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec4 a;uniform vec2 r;varying float v;void main(){gl_Position=vec4(a.x/r.x*2.-1.,1.-a.y/r.y*2.,0,1);gl_PointSize=a.z;v=a.w;}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying float v;void main(){float q=length(gl_PointCoord-.5);float s=v*smoothstep(.5,.3,q);gl_FragColor=vec4(${GRAIN.join()},1)*s;}`));
    gl.linkProgram(p); gl.useProgram(p);
    buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
    uRes = gl.getUniformLocation(p, 'r');
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };

  const frame = now => {
    if (scrollY > innerHeight * 4.2) { running = false; return; }
    const t = now / 1000, age = calm ? 9 : (now - born) / 1000, p = api.progress;
    const want = calm ? .3 : clamp(.16 + .13 * Math.sin(t * .9) + smooth(clamp(p / .05)) * .9, 0, 1.05) * smooth(clamp((age - 1.6) / 1.2));
    open += (want - open) * .08;
    mouse.tx += ((mouse.on ? (mouse.x / W - .5) : 0) - mouse.tx) * .05;
    mouse.ty += ((mouse.on ? (mouse.y / H - .5) : 0) - mouse.ty) * .05;
    mouse.vx *= .86; mouse.vy *= .86;
    const mx = MOUTH[0], my = MOUTH[1] * RATIO, A = .034, B = .05, o2 = open * open;
    const heave = clamp(Math.abs(api.speed) / 40) * open;    // zijn hoofd duwt mee, zonder trillen
    const R = Math.min(W, H) * .15, R2 = R * R, gone = smooth(clamp((p - .5) / .34));
    api.hole = fw * B * open;
    const scale = Math.max(.8, fw / 1250) * dpr;
    for (let i = 0; i < N; i++) {
      const o = i * 9, z = d[o + 2], q = d[o + 8];
      let u = d[o], v = d[o + 1];
      if (z >= 0) {
        const dx = u - mx, dy = v - my, e2 = (dx / A) ** 2 + (dy / B) ** 2 + .02;
        const s = Math.sqrt((e2 + o2) / e2), near = Math.exp(-e2 * .05);
        u = mx + dx * (1 + (s - 1) * near); v = my + dy * (1 + (s - 1) * near);
        if (dy > 0) v += .02 * open * smooth(clamp(dy / .05)) * Math.exp(-(dx * dx) / .005 - (dy * dy) / .012);   // kaak zakt
        v += Math.sin(t * .8) * .0012 * (1 - v / RATIO) - heave * .006 * z;
      } else { u += Math.sin(t * .1 + q * 40) * .02; v += Math.cos(t * .13 + q * 70) * .02; }
      let x = fx + u * fw + mouse.tx * fw * (.012 + z * .03), y = fy + v * fw + mouse.ty * fw * (.006 + z * .018);
      x += Math.sin(t * .7 + q * 90) * .8; y += Math.cos(t * .6 + q * 130) * .8;
      if (gone) { const g = clamp(gone * 1.7 - q * .7); x += (x - api.mouth[0]) * g * 1.3 + Math.sin(q * 60 + g * 4) * g * 90; y += g * g * H * (.5 + q); }
      const come = calm ? 1 : clamp((age - .5 - q * 1.1) / 1.7), k = .002 + .07 * come * come;
      let vx = d[o + 5], vy = d[o + 6], X = d[o + 3], Y = d[o + 4];
      vx += (x - X) * k; vy += (y - Y) * k;
      if (come < 1) { const cx = X - W / 2, cy = Y - H / 2; vx += -cy * .0016 * (1 - come); vy += cx * .0016 * (1 - come); }
      const ax = X - mouse.x, ay = Y - mouse.y, m2 = ax * ax + ay * ay;
      if (m2 < R2 && mouse.on) {
        const f = (1 - m2 / R2) ** 2, m = Math.sqrt(m2) + 1, push = 3.4 * f * (.5 + q);
        vx += ax / m * push + mouse.vx * f * .07 - ay / m * f * .9; vy += ay / m * push + mouse.vy * f * .07 + ax / m * f * .9;
      }
      vx *= .82; vy *= .82; X += vx; Y += vy;
      d[o + 3] = X; d[o + 4] = Y; d[o + 5] = vx; d[o + 6] = vy;
      const j = i * 4, l = d[o + 7];
      data[j] = X; data[j + 1] = Y;
      data[j + 2] = (z < 0 ? 1.2 + q * 1.6 : 1.15 + l * 1.25 + (q > .97 ? 1.7 : q * .5)) * scale;
      data[j + 3] = (z < 0 ? l : .3 + l * .7) * (1 - gone * .8);
    }
    gl.uniform2f(uRes, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, N);
    if (!calm) requestAnimationFrame(frame); else running = false;
  };
  const wake = () => { if (!running && N) { running = true; requestAnimationFrame(frame); } };

  layout();
  if (gl) Promise.all([image(PHOTO), image(MASK)]).then(([a, b]) => { sample(a, b); setup(); born = performance.now(); wake(); });
  addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', e => {
    if (mouse.on) { mouse.vx = e.clientX - mouse.x; mouse.vy = e.clientY - mouse.y; }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = 1;
  }, { passive: true });
  const off = () => { mouse.on = 0; };
  document.documentElement.addEventListener('pointerleave', off);
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') off(); }); addEventListener('pointercancel', off);
  api.layout = () => { layout(); wake(); };
  if (calm) addEventListener('resize', api.layout);
  return api;
}
