// De jongen van korrels, bemonsterd uit de foto van Menno op zijn vierde.
// Alles drijft in een stroming. Beweeg over hem heen en je ziet zijn kunst in hem zitten.
// Scroll je, dan gaat hij trillen, springen zijn ogen open en komt alles eruit (zie ook spill.js).
const PHOTO = 'art/menno-4.jpg', MASK = 'art/menno-4-mask.png', WORD = 'BABY';
const RATIO = 1181 / 1774;
const MOUTH = [.514, .562], EYES = [[.4655, .4195], [.5672, .418]];   // plek in de foto (0..1)
const GRAIN = [.925, .91, .866];
const DUST = -1, LETTER = 2, NEAR = 3;             // soorten korrels, naast het gezicht zelf (diepte 0..1)
const D = 12, V = 6, TRAIL = 7, GX = 40, GY = 28;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export function startBoy(calm, works) {
  const canvas = document.querySelector('.boy'), stage = canvas.parentElement;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  const api = { mouth: [0, 0], eyes: [[0, 0], [0, 0]], progress: 0, force: 0, gaze: 0, kick: 0, face: 0, shake: [0, 0] };
  let W, H, dpr, fx, fy, fw, N = 0, d, data, tint, inside, born = 0, open = 0, last = 0, running = false;
  const mouse = { x: -9999, y: -9999, tx: 0, ty: 0, on: 0, seen: 0, power: 0 };
  const trail = new Float32Array(TRAIL * 3), flow = new Float32Array(GX * GY * 2);

  const layout = () => {
    W = stage.offsetWidth; H = stage.offsetHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const phone = W < 860;
    // Desktop: het gezicht staat op de gulden snede van de breedte
    fw = phone ? Math.min(W * 2.15, (H - 97 - W * .23) / RATIO) : Math.min(H * 1.36, W * 1.02);
    fx = (phone ? W * .5 : W * .618) - fw * MOUTH[0];
    fy = H - fw * RATIO + (phone ? 0 : H * .02);
    const at = ([u, v]) => [fx + fw * u, fy + fw * RATIO * v];
    api.mouth = at(MOUTH); api.eyes = EYES.map(at); api.face = fw;
    gl?.viewport(0, 0, canvas.width, canvas.height);
  };

  // Het kleed van kunst dat in hem zit: rijen werken naast elkaar, zo breed als de foto
  const weave = async () => {
    const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 1024 }), g = c.getContext('2d', { willReadFrequently: true });
    const loud = works.filter(w => ['painting', 'drawing', 'collage', 'digital'].includes(w.kind)).sort((a, b) => (b.color?.[1] ?? 0) - (a.color?.[1] ?? 0));
    const pics = (await Promise.all(loud.slice(0, 26).map(w => image(`${w.images[0].src}-s.jpg`).catch(() => null)))).filter(Boolean);
    const rows = 5, h = c.height / rows;
    for (let r = 0, k = 0; r < rows; r++) for (let x = -h * ((r * .618) % 1); x < c.width; k++) {
      const im = pics[(k * 7) % pics.length], t = .1, w = h * im.width / im.height;      // rand eraf, dan blijft er kleur over
      g.drawImage(im, im.width * t, im.height * t, im.width * (1 - 2 * t), im.height * (1 - 2 * t), x, r * h, w, h);
      x += w;
    }
    return c;
  };

  const sample = (photo, mask, art) => {
    const w = 720, h = Math.round(w * RATIO), c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(photo, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data;
    g.clearRect(0, 0, w, h); g.drawImage(mask, 0, 0, w, h); const mk = g.getImageData(0, 0, w, h).data;
    const ax = art.getContext('2d').getImageData(0, 0, art.width, art.height).data;
    const lum = new Float32Array(w * h), soft = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) lum[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;
    // Plaatselijk contrast: ogen, neus en vingers blijven leesbaar in zo weinig korrels
    const R = 18, sum = new Float32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) for (let x = 0, s = 0; x < w; x++) { s += lum[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + s; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = Math.max(0, x - R), b = Math.min(w, x + R), t = Math.max(0, y - R), u = Math.min(h, y + R);
      soft[y * w + x] = (sum[u * (w + 1) + b] - sum[t * (w + 1) + b] - sum[u * (w + 1) + a] + sum[t * (w + 1) + a]) / ((b - a) * (u - t));
    }
    const small = W < 860, face = small ? 17000 : 44000, letters = small ? 1100 : 2800, dust = small ? 1100 : 3200, near = small ? 60 : 150;
    N = face + letters + dust + near;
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
    // Het woord in zijn ogen
    const t = Object.assign(document.createElement('canvas'), { width: 420, height: 150 }).getContext('2d', { willReadFrequently: true });
    t.font = '900 150px Satoshi, Arial'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.scale(Math.min(1, 410 / t.measureText(WORD).width), 1);
    t.fillText(WORD, 210 / t.getTransform().a, 80);
    const tx = t.getImageData(0, 0, 420, 150).data;
    while (i < face2 + letters) {
      const x = Math.random() * 420 | 0, y = Math.random() * 150 | 0;
      if (tx[(y * 420 + x) * 4 + 3] < 128) continue;
      const e = EYES[i % 2];
      put(e[0] + (x / 420 - .5) * .084, e[1] * RATIO + (y / 150 - .53) * .041, LETTER, 1, 1);
    }
    while (i < face2 + letters + dust) { const far = Math.random(); put(Math.random(), Math.random(), DUST, .16 + far * far * .5, .5 + far * far * 1.1); }
    while (i < N) put(Math.random(), Math.random(), NEAR, .05 + Math.random() * .1, 5 + Math.random() ** 2.6 * 30);
    // Vaste ballen in zijn lijf, die pas groeien waar je kijkt
    const list = [], step = small ? .0098 : .0056;
    for (let v = step; v < RATIO; v += step * .866) for (let u = (Math.round(v / (step * .866)) % 2) * step / 2; u < 1; u += step) {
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
    P1 = program(`${LENS}attribute vec4 a;attribute vec2 b;attribute vec3 c;uniform vec2 r;varying vec4 v;varying float s;
      void main(){gl_Position=vec4(a.x/r.x*2.-1.,1.-a.y/r.y*2.,0,1);gl_PointSize=a.z;float m=b.y>.5?lens(a.xy):0.;
      v=vec4(mix(vec3(${GRAIN.join()}),c,b.x),a.w*(1.-m*.93));s=a.z;}`,
      `varying vec4 v;varying float s;void main(){float q=length(gl_PointCoord-.5);float e=v.a*smoothstep(.5,s>16.?.12:.3,q);gl_FragColor=vec4(v.rgb,1)*e;}`, ['r', 'L']);
    P2 = program(`${LENS}attribute vec3 a;uniform vec2 r;uniform vec4 f;uniform vec4 k;varying vec2 t;varying float s;varying float g;
      void main(){vec2 p=f.xy+a.xy*f.z;p+=vec2(sin(a.y*40.+k.x*1.3),cos(a.x*36.+k.x*1.1))*f.z*.0016+k.zw;
      float m=lens(p);gl_Position=vec4(p.x/r.x*2.-1.,1.-p.y/r.y*2.,0,1);
      s=m*(.72+.5*a.z)*k.y*f.z*f.w*1.16;gl_PointSize=m>.01?s:0.;if(m<.01)gl_Position=vec4(2,2,2,1);
      t=vec2(a.x+sin(a.y*9.+k.x*.35)*.018,a.y*${(1 / RATIO).toFixed(4)}+sin(a.x*7.+k.x*.3)*.022);g=s/(f.z*f.w);}`,
      `uniform sampler2D i;varying vec2 t;varying float s;varying float g;void main(){vec2 q=gl_PointCoord-.5;float e=smoothstep(.5,.5-1.2/max(s,2.),length(q));
      gl_FragColor=vec4(texture2D(i,t+q*vec2(g,g*${(1 / RATIO).toFixed(4)})).rgb,1)*e;}`, ['r', 'L', 'f', 'k', 'i']);
    buf = gl.createBuffer(); tintBuf = gl.createBuffer(); inBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tintBuf); gl.bufferData(gl.ARRAY_BUFFER, tint, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, inBuf); gl.bufferData(gl.ARRAY_BUFFER, inside.points, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.MIRRORED_REPEAT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  const attr = (loc, size, type, norm, stride, off) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, stride, off); };

  const frame = now => {
    if (stage.getBoundingClientRect().bottom < 0) { running = false; return; }
    const dt = Math.min(.04, (now - last) / 1000 || .016), tick = dt * 60; last = now;
    const t = now / 1000, age = calm ? 9 : (now - born) / 1000, p = api.progress;
    // Kracht: bouwt op, barst los, en ebt weg als alles eruit is
    const force = calm ? 0 : smooth(clamp(p / .1)) * (1 - smooth(clamp((p - .56) / .14)));
    const rage = force * (.45 + .55 * smooth(clamp((p - .08) / .06)));
    api.force = rage; api.kick *= .88 ** tick;
    api.gaze += (smooth(clamp((p - .045) / .05)) * (1 - smooth(clamp((p - .58) / .1))) - api.gaze) * .16 * tick;
    const wide = calm ? .3 : (clamp(.13 + .1 * Math.sin(t * .9)) + smooth(clamp((p - .07) / .05)) * (.95 + .12 * Math.sin(t * 9) * rage)) * smooth(clamp((age - 1.6) / 1.2));
    open += (wide - open) * .13 * tick;
    const gone = smooth(clamp((p - .6) / .24)), eye = api.gaze;
    // Zijn hoofd trilt; iedere klap tegen het glas komt terug
    const sh = (rage * 5.5 + api.kick * 9) * Math.min(1, fw / 900);
    const jx = (Math.sin(t * 61) + Math.sin(t * 97 + 1)) * .5 * sh, jy = (Math.sin(t * 71 + 2) + Math.sin(t * 109)) * .5 * sh;
    api.shake = [jx, jy];
    mouse.tx += ((mouse.on ? (mouse.x / W - .5) : Math.sin(t * .3) * .12) - mouse.tx) * .05;
    mouse.ty += ((mouse.on ? (mouse.y / H - .5) : 0) - mouse.ty) * .05;

    // De kijker: volgt je muis met een staart. Laat je hem met rust, dan dwaalt hij zelf door hem heen
    const idle = !mouse.on && now - mouse.seen > 2600, LR = Math.min(W, H) * (W < 860 ? .27 : .2);
    const gx = idle ? api.mouth[0] + Math.sin(t * .43) * fw * .2 : mouse.x, gy = idle ? fy + fw * RATIO * (.52 + .27 * Math.sin(t * .31 + 1)) : mouse.y;
    mouse.power += (((mouse.on || idle) && age > 3.6 && !calm ? (idle ? .72 : 1) * (1 - smooth(clamp((p - .015) / .05))) : 0) - mouse.power) * .06 * tick;
    if (mouse.power < .02) for (let i = 0; i < TRAIL; i++) { trail[i * 3] = gx; trail[i * 3 + 1] = gy; }
    for (let i = 0; i < TRAIL; i++) {
      const k = i * 3, ox = i ? trail[k - 3] : gx, oy = i ? trail[k - 2] : gy, s = 1 - (1 - (i ? .3 : .24)) ** tick;
      trail[k] += (ox - trail[k]) * s; trail[k + 1] += (oy - trail[k + 1]) * s;
      trail[k + 2] = LR * mouse.power * (1 - i * .09) * (1 + .06 * Math.sin(t * 1.7 + i));
    }

    // Eén stroming voor alles
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) {
      const k = (y * GX + x) * 2, a = Math.sin(x * .27 + t * .35) + Math.cos(y * .33 - t * .28 + x * .1) + Math.sin((x + y) * .16 + t * .2);
      flow[k] = Math.cos(a * 1.3) + .35; flow[k + 1] = Math.sin(a * 1.3) - .2;
    }
    const mx = MOUTH[0], my = MOUTH[1] * RATIO, A = .036, B = .052, o2 = open * open, e2o = eye * eye;
    const scale = Math.max(.72, fw / 1250) * dpr, jolt = rage * .012 * tick, drag = .82 ** tick, air = .985 ** tick;
    const cx = api.mouth[0], cy = api.mouth[1] + fw * .012;
    for (let i = 0; i < N; i++) {
      const o = i * D, z = d[o + 2], q = d[o + 8], l = d[o + 7], j = i * V;
      let X = d[o + 3], Y = d[o + 4], vx = d[o + 5], vy = d[o + 6], heat = d[o + 10], alpha, size = d[o + 11];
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
        if (z === LETTER) {
          const e = EYES[i % 2], g = eye * (1 + rage * .07 * Math.sin(t * 13));
          u = e[0] + (u - e[0]) * g; v = e[1] * RATIO + (v - e[1] * RATIO) * g; fade = eye;
          size = W < 860 ? 1.6 : 1.22;
        } else {
          let dx = u - mx, dy = v - my;
          const k2 = (dx / A) ** 2 + (dy / B) ** 2 + .02, s = Math.sqrt((k2 + o2) / k2), near = Math.exp(-k2 * .05);
          u = mx + dx * (1 + (s - 1) * near); v = my + dy * (1 + (s - 1) * near);
          if (dy > 0) v += .024 * open * smooth(clamp(dy / .05)) * Math.exp(-(dx * dx) / .005 - (dy * dy) / .012);   // kaak zakt
          if (eye > .01 && dy < -.03 && dy > -.2) for (const e of EYES) {                                             // ogen springen open
            dx = u - e[0]; dy = v - e[1] * RATIO;
            const w2 = (dx / .049) ** 2 + (dy / .031) ** 2 + .02;
            if (w2 < 1.1) fade = 1 - eye * .97;            // binnenin is het leeg, voor het woord
            if (w2 < 14) { const g = 1 + (Math.sqrt((w2 + e2o) / w2) - 1) * Math.exp(-w2 * .22); u = e[0] + dx * g; v = e[1] * RATIO + dy * g; }
          }
          v += Math.sin(t * .8) * .0012 * (1 - v / RATIO);
        }
        const near = z === LETTER ? 1 : z;
        const c = (clamp(v / RATIO * GY | 0, 0, GY - 1) * GX + clamp(u * GX | 0, 0, GX - 1)) * 2;
        let x = fx + u * fw + mouse.tx * fw * (.01 + near * .034), y = fy + v * fw + mouse.ty * fw * (.005 + near * .02);
        if (z !== LETTER) {
          const f = (1.4 + 3.4 * q * q) * (1.5 - near); x += flow[c] * f; y += flow[c + 1] * f;
          if (q > .87) {                              // een deel laat steeds los en stroomt met de rest mee
            const r = (t * (.1 + (q - .87) * .5) + q * 91) % 1, far = r * r * fw * (.05 + (q - .87) * .9);
            x += flow[c] * far; y += flow[c + 1] * far - far * .25; fade = Math.sin(r * 3.1416);
          }
        }
        x += jx * (.35 + near); y += jy * (.35 + near);
        if (rage) { const b = rage * (.7 + q * q * 4); x += Math.sin(t * (47 + q * 60) + q * 400) * b * (z === LETTER ? .12 : 1); y += Math.cos(t * (53 + q * 50) + q * 700) * b * (z === LETTER ? .12 : 1); }
        if (gone) { const g = clamp(gone * 1.7 - q * .7); x += (x - cx) * g * .8 + Math.sin(q * 60 + g * 4) * g * 90; y += g * g * H * (.6 + q); }
        const come = calm ? 1 : clamp((age - .5 - q * 1.1) / 1.7), k = .002 + .075 * come * come;
        vx += (x - X) * k * tick; vy += (y - Y) * k * tick;
        if (come < 1) { const rx = X - W / 2, ry = Y - H / 2; vx += -ry * .0016 * (1 - come); vy += rx * .0016 * (1 - come); }
        if (rage > .05 && z !== LETTER) {
          const luck = Math.random();
          if (luck < jolt * .55 && p > .09) {         // uit zijn mond, in kleur
            const a = -.35 + Math.random() * 3.84, s = (9 + Math.random() * 30) * rage * (W < 860 ? .6 : 1);
            X = cx + (Math.random() - .5) * fw * .05 * open; Y = cy + (Math.random() - .3) * fw * .06 * open;
            vx = Math.cos(a) * s * 1.25; vy = Math.sin(a) * s * .75 - 5; d[o + 9] = .7 + Math.random() * 1.5; heat = 1;
          } else if (luck > 1 - jolt * .13) {          // of los uit zijn gezicht geschud
            const a = Math.random() * 6.283, s = (6 + Math.random() * 20) * rage;
            vx += Math.cos(a) * s; vy += Math.sin(a) * s; d[o + 9] = .25 + Math.random() * .7;
          }
        }
        vx *= drag; vy *= drag; X += vx * tick; Y += vy * tick;
        heat = Math.max(0, heat - .02 * tick);
        alpha = (z === LETTER ? 1 : .26 + l * .5 + near * .24) * fade * (1 - gone * .8);
      }
      d[o + 3] = X; d[o + 4] = Y; d[o + 5] = vx; d[o + 6] = vy; d[o + 10] = heat;
      data[j] = X; data[j + 1] = Y; data[j + 2] = Math.max(1, size * 1.55 * scale); data[j + 3] = alpha; data[j + 4] = heat; data[j + 5] = heat > .4 ? 0 : 1;
    }

    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (mouse.power > .02) {
      gl.useProgram(P2.p); gl.uniform2f(P2.r, W, H); gl.uniform3fv(P2.L, trail); gl.uniform4f(P2.f, fx + mouse.tx * fw * .02, fy + mouse.ty * fw * .01, fw, dpr);
      gl.uniform4f(P2.k, t, inside.step, jx, jy); gl.bindBuffer(gl.ARRAY_BUFFER, inBuf); attr(P2.a('a'), 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, inside.n);
    }
    gl.useProgram(P1.p); gl.uniform2f(P1.r, W, H); gl.uniform3fv(P1.L, trail);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    attr(P1.a('a'), 4, gl.FLOAT, false, V * 4, 0); attr(P1.a('b'), 2, gl.FLOAT, false, V * 4, 16);
    gl.bindBuffer(gl.ARRAY_BUFFER, tintBuf); attr(P1.a('c'), 3, gl.UNSIGNED_BYTE, true, 4, 0);
    gl.drawArrays(gl.POINTS, 0, N);
    if (!calm) requestAnimationFrame(frame); else running = false;
  };
  const wake = () => { if (!running && N && P1) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  layout();
  if (gl) Promise.all([image(PHOTO), image(MASK), weave(), document.fonts.load('900 100px Satoshi').catch(() => {})]).then(([a, b, art]) => {
    sample(a, b, art); setup(art); born = performance.now(); wake();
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
