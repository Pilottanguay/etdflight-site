// What surrounds the jet: split-flap board, duty-time ring, snow, de-icing spray, aircraft lights,
// the ramp, distant airport lights, the route map, and the sky used for reflections.
import * as THREE from 'three';

// Adds light without touching the canvas alpha, so glows add up over the page's sky.
export function glowBlend(m) {
  m.blending = THREE.CustomBlending;
  m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor;
  m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  m.transparent = true; m.depthWrite = false;
  return m;
}
const glow = (o) => { o.userData.glow = true; return o; };

function radialTexture(size = 128, stops = [[0, 1], [0.22, 0.55], [0.55, 0.1], [1, 0]]) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  // light is added, so the brightness lives in the colour, on black
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, a] of stops) r.addColorStop(o, `rgba(255,255,255,${a})`);
  g.fillStyle = r; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  return t;
}
const HALO = () => (HALO.t ||= radialTexture());

// ---------- split-flap board ----------
const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-.';
export class FlapBoard {
  constructor({ cols = 10, rows = 2 } = {}) {
    this.cols = cols; this.rows = rows;
    this.cw = 92; this.ch = 128; this.gap = 8; this.pad = 20;
    const W = this.pad * 2 + cols * this.cw + (cols - 1) * this.gap;
    const H = this.pad * 2 + rows * this.ch + (rows - 1) * (this.gap + 6);
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.glyphs = new Map();
    this.cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) this.cells.push({ r, c, cur: 0, target: 0, p: 0, delay: 0, accent: false, dirty: true });
    const bw = 0.62 * cols, bh = bw * H / W;
    this.group = new THREE.Group();
    // the face sits clear of the housing and always wins the depth test, so it never flickers when seen from far away
    const face = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({
      map: this.tex, toneMapped: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    }));
    face.position.z = 0.1;
    face.renderOrder = 4;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.26, bh + 0.26, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x141a22, metalness: 0.7, roughness: 0.38, transparent: true }));
    housing.castShadow = false;
    housing.renderOrder = 3;
    this.face = face; this.housing = housing;
    this.group.add(housing, face);
    this.size = { w: bw, h: bh };
    this.drawAll();
  }
  glyph(ch, accent) {
    const key = ch + (accent ? '*' : '');
    if (this.glyphs.has(key)) return this.glyphs.get(key);
    const c = document.createElement('canvas'); c.width = this.cw; c.height = this.ch;
    const g = c.getContext('2d');
    const half = this.ch / 2;
    for (const [y0, top] of [[0, true], [half, false]]) {
      const grad = g.createLinearGradient(0, y0, 0, y0 + half);
      grad.addColorStop(0, top ? '#24282f' : '#1b1e24'); grad.addColorStop(1, top ? '#1c2027' : '#121419');
      g.fillStyle = grad;
      g.beginPath(); g.roundRect(0, y0 + (top ? 0 : 1.5), this.cw, half - 1.5, top ? [7, 7, 2, 2] : [2, 2, 7, 7]); g.fill();
    }
    g.save();
    g.beginPath(); g.rect(0, 0, this.cw, this.ch); g.clip();
    g.fillStyle = accent ? '#7fd2ff' : '#eef2f6';
    if (accent) { g.shadowColor = 'rgba(80,190,255,.55)'; g.shadowBlur = 12; }
    g.font = '700 104px "Barlow Condensed", "Arial Narrow", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch, this.cw / 2, this.ch / 2 + 5);
    g.restore();
    // hinge line and a little gloss on the top flap
    g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(0, half - 1.5, this.cw, 3);
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, this.cw, half * 0.45);
    this.glyphs.set(key, c);
    return c;
  }
  setText(lines, accentRows = [], instant = false) {
    for (let r = 0; r < this.rows; r++) {
      const raw = (lines[r] || '').toUpperCase().slice(0, this.cols);
      const left = Math.floor((this.cols - raw.length) / 2);
      const s = ' '.repeat(left) + raw + ' '.repeat(this.cols - raw.length - left);
      for (let c = 0; c < this.cols; c++) {
        const cell = this.cells[r * this.cols + c];
        const t = Math.max(0, CHARS.indexOf(s[c]));
        cell.accent = accentRows.includes(r);
        if (cell.target !== t || instant) {
          cell.target = t;
          cell.delay = instant ? 0 : Math.random() * 0.35 + c * 0.025;
          if (instant) { cell.cur = t; cell.p = 0; }
          cell.dirty = true;
        }
      }
    }
    if (instant) this.drawAll();
  }
  get busy() { return this.cells.some((c) => c.cur !== c.target || c.p > 0); }
  update(dt) {
    let any = false;
    for (const cell of this.cells) {
      if (cell.cur === cell.target && cell.p === 0) continue;
      if (cell.delay > 0) { cell.delay -= dt; continue; }
      cell.p += dt / 0.075;
      if (cell.p >= 1) { cell.cur = (cell.cur + 1) % CHARS.length; cell.p = cell.cur === cell.target ? 0 : cell.p - 1; }
      cell.dirty = true; any = true;
    }
    if (any) { for (const cell of this.cells) if (cell.dirty) this.drawCell(cell); this.tex.needsUpdate = true; }
  }
  setOpacity(o) {
    this.face.material.opacity = o; this.housing.material.opacity = o;
    this.group.visible = o > 0.01;
  }
  drawAll() {
    const g = this.g;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.fillStyle = '#07090c';
    g.beginPath(); g.roundRect(0, 0, this.canvas.width, this.canvas.height, 16); g.fill();
    for (const cell of this.cells) this.drawCell(cell);
    this.tex.needsUpdate = true;
  }
  drawCell(cell) {
    const g = this.g, { cw, ch } = this;
    const x = this.pad + cell.c * (cw + this.gap), y = this.pad + cell.r * (ch + this.gap + 6);
    const half = ch / 2;
    const cur = this.glyph(CHARS[cell.cur], cell.accent);
    const next = this.glyph(CHARS[(cell.cur + 1) % CHARS.length], cell.accent);
    g.fillStyle = '#07090c'; g.fillRect(x - 2, y - 2, cw + 4, ch + 4);
    const p = cell.p;
    if (p <= 0) { g.drawImage(cur, x, y); cell.dirty = false; return; }
    g.drawImage(next, 0, 0, cw, half, x, y, cw, half);          // top: the next character, revealed
    g.drawImage(cur, 0, half, cw, half, x, y + half, cw, half);  // bottom: still the current one
    if (p < 0.5) {
      const s = Math.cos(p * Math.PI);                            // the current top flap falls
      g.drawImage(cur, 0, 0, cw, half, x, y + half - half * s, cw, half * s);
      g.fillStyle = `rgba(0,0,0,${(1 - s) * 0.55})`; g.fillRect(x, y + half - half * s, cw, half * s);
    } else {
      const s = -Math.cos(p * Math.PI);                           // and lands as the next bottom half
      g.drawImage(next, 0, half, cw, half, x, y + half, cw, half * s);
      g.fillStyle = `rgba(0,0,0,${(1 - s) * 0.45})`; g.fillRect(x, y + half, cw, half * s);
    }
    g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x, y + half - 1.5, cw, 3);
    cell.dirty = false;
  }
}

// ---------- duty-time ring ----------
export function makeRing(radius = 6.6, width = 0.16) {
  const geo = new THREE.RingGeometry(radius - width / 2, radius + width / 2, 320, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = glowBlend(new THREE.ShaderMaterial({
    uniforms: { uFill: { value: 1 }, uOpacity: { value: 0 }, uR: { value: radius }, uW: { value: width },
      uCol: { value: new THREE.Color('#58c4ff') }, uWarn: { value: new THREE.Color('#ffc83d') }, uRed: { value: new THREE.Color('#ff2e22') }, uAlarm: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uFill, uOpacity, uR, uW, uAlarm; uniform vec3 uCol, uWarn, uRed; varying vec3 vP;
      void main(){
        float a = atan(vP.x, vP.z);
        float f = fract(-a / 6.2831853);
        float across = 1.0 - abs((length(vP.xz) - uR) / (uW * 0.5));
        float core = smoothstep(0.0, 0.6, across);
        float on = step(f, uFill);
        float head = on * exp(-(uFill - f) * 55.0);
        float tick = smoothstep(0.93, 1.0, cos(f * 6.2831853 * 24.0)) * 0.6;
        // blue while there is time, yellow in the last third, red at the end
        vec3 col = uFill > 0.3 ? mix(uWarn, uCol, smoothstep(0.3, 0.5, uFill)) : mix(uRed, uWarn, smoothstep(0.06, 0.3, uFill));
        float i = on * (1.1 + head * 5.0) + (1.0 - on) * (0.1 + uAlarm * 0.45) + tick * (0.25 + on * 0.5);
        gl_FragColor = vec4(col * i * core * uOpacity, 0.0);
      }`,
    side: THREE.DoubleSide,
  }));
  const ring = glow(new THREE.Mesh(geo, mat));
  ring.renderOrder = 2;
  return ring;
}

// ---------- falling snow ----------
export function makeSnow(count) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * 24;
    pos[i * 3 + 1] = Math.random() * 16;
    pos[i * 3 + 2] = (Math.random() * 2 - 1) * 24;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uScale: { value: 800 }, uFall: { value: 1 } },
    vertexShader: `
      attribute float aSeed; uniform float uTime, uScale, uFall; varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y - uTime * uFall * (0.9 + aSeed * 0.9), 16.0);
        p.x += sin(uTime * 0.7 + aSeed * 40.0) * 0.45 + uTime * 0.35 * uFall;
        p.x = mod(p.x + 24.0, 48.0) - 24.0;
        p.z += cos(uTime * 0.5 + aSeed * 23.0) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.035 + aSeed * 0.045) * uScale / -mv.z;
        vA = smoothstep(0.0, 1.0, p.y) * smoothstep(16.0, 13.0, p.y) * (0.55 + 0.45 * aSeed);
      }`,
    fragmentShader: `
      uniform float uOpacity; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.12, d) * vA * uOpacity;
        gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * a, a);
      }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

// ---------- de-icing spray ----------
export class Spray {
  constructor(max) {
    this.max = max; this.n = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.age = new Float32Array(max);
    this.kind = new Uint8Array(max);
    this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    const geo = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.aPos); geo.setAttribute('aCol', this.aCol); geo.setAttribute('aSize', this.aSize);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 800 } },
      vertexShader: `attribute vec4 aCol; attribute float aSize; uniform float uScale; varying vec4 vC;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / -mv.z; vC = aCol; }`,
      fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d) * vC.a; gl_FragColor = vec4(vC.rgb * a, a); }`,
      transparent: true, depthWrite: false, premultipliedAlpha: true,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.acc = 0;
    this.colours = [new THREE.Color('#ff8a1e'), new THREE.Color('#33c25e'), new THREE.Color('#e8eef5')];
  }
  emit(rate, dt, nozzle, target, kind) {
    this.acc += rate * dt;
    while (this.acc >= 1 && this.n < this.max) {
      this.acc -= 1;
      const i = this.n++;
      const steam = kind === 0 && Math.random() < 0.18;
      this.kind[i] = steam ? 2 : kind;
      const j = (a) => (Math.random() * 2 - 1) * a;
      this.p[i * 3] = nozzle.x + j(0.05); this.p[i * 3 + 1] = nozzle.y + j(0.05); this.p[i * 3 + 2] = nozzle.z + j(0.05);
      const dx = target.x - nozzle.x + j(0.7), dy = target.y - nozzle.y + j(0.3), dz = target.z - nozzle.z + j(0.9);
      const sp = steam ? 0.5 : 1.75;
      this.v[i * 3] = dx * sp; this.v[i * 3 + 1] = dy * sp + (steam ? 1.2 : 1.6); this.v[i * 3 + 2] = dz * sp;
      this.life[i] = steam ? 1.6 + Math.random() : 0.55 + Math.random() * 0.25;
      this.age[i] = 0;
    }
    if (this.acc > 1) this.acc = 1;
  }
  update(dt, floorY = 0) {
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) continue;
      const k = this.kind[i];
      const g = k === 2 ? -0.6 : 7.5;
      this.v[i * 3 + 1] -= g * dt;
      if (k === 2) { this.v[i * 3] *= 0.97; this.v[i * 3 + 2] *= 0.97; }
      for (let a = 0; a < 3; a++) this.p[i * 3 + a] += this.v[i * 3 + a] * dt;
      if (this.p[i * 3 + 1] < floorY) this.p[i * 3 + 1] = floorY;
      if (w !== i) {
        for (let a = 0; a < 3; a++) { this.p[w * 3 + a] = this.p[i * 3 + a]; this.v[w * 3 + a] = this.v[i * 3 + a]; }
        this.age[w] = this.age[i]; this.life[w] = this.life[i]; this.kind[w] = k;
      }
      w++;
    }
    this.n = w;
    const P = this.aPos.array, Cc = this.aCol.array, S = this.aSize.array;
    for (let i = 0; i < this.n; i++) {
      const k = this.kind[i], t = this.age[i] / this.life[i];
      const c = this.colours[k];
      P[i * 3] = this.p[i * 3]; P[i * 3 + 1] = this.p[i * 3 + 1]; P[i * 3 + 2] = this.p[i * 3 + 2];
      const a = k === 2 ? 0.09 * Math.sin(t * Math.PI) : 0.85 * (1 - t * t);
      Cc[i * 4] = c.r; Cc[i * 4 + 1] = c.g; Cc[i * 4 + 2] = c.b; Cc[i * 4 + 3] = a;
      S[i] = k === 2 ? 0.14 + t * 0.5 : 0.05 + t * 0.06;
    }
    this.points.geometry.setDrawRange(0, this.n);
    this.aPos.needsUpdate = true; this.aCol.needsUpdate = true; this.aSize.needsUpdate = true;
  }
}

// ---------- aircraft lights: navigation, beacon, strobes ----------
export function makeAircraftLights(pts, { pointLights = true } = {}) {
  const group = new THREE.Group();
  const items = [];
  const add = (pos, colour, kind, haloSize) => {
    if (!pos) return;
    const c = new THREE.Color(colour);
    const bulb = glow(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: c.clone() })));
    bulb.position.copy(pos);
    const halo = glow(new THREE.Sprite(glowBlend(new THREE.SpriteMaterial({ map: HALO(), color: c.clone() }))));
    halo.position.copy(pos);
    halo.renderOrder = 3;
    group.add(bulb, halo);
    items.push({ bulb, halo, c, kind, haloSize });
  };
  const L = pts.left, R = pts.right, T = pts.tail;
  add(L, '#ff2a14', 'nav', 0.32);
  add(R, '#12ff63', 'nav', 0.32);
  add(T && T.clone().add(new THREE.Vector3(0, 0.02, -0.02)), '#fff4e0', 'nav', 0.26);
  add(pts.top && pts.top.clone().add(new THREE.Vector3(0, 0.05, 0)), '#ff1a0a', 'beacon', 0.5);
  add(pts.bottom && pts.bottom.clone().add(new THREE.Vector3(0, -0.05, 0)), '#ff1a0a', 'beacon', 0.5);
  add(L && L.clone().add(new THREE.Vector3(0, 0, -0.12)), '#ffffff', 'strobe', 1.1);
  add(R && R.clone().add(new THREE.Vector3(0, 0, -0.12)), '#ffffff', 'strobe', 1.1);
  add(T && T.clone().add(new THREE.Vector3(0, 0.1, 0.05)), '#ffffff', 'strobe', 0.9);
  const lamps = [];
  if (pointLights) {
    const mk = (pos, col) => { if (!pos) return; const l = new THREE.PointLight(col, 0, 6, 2); l.position.copy(pos); group.add(l); lamps.push(l); return l; };
    mk(L, 0xff2a14); mk(R, 0x12ff63);
    if (pts.bottom) mk(pts.bottom.clone().add(new THREE.Vector3(0, -0.2, 0)), 0xff1a0a);
  }
  function update(t, { nav = 0, beacon = 0, strobe = 0 }, scale = 1) {
    const beaconPulse = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 0.85)), 10);
    const sp = t % 1.3;
    const strobePulse = (sp < 0.05 || (sp > 0.13 && sp < 0.18)) ? 1 : 0;
    for (const it of items) {
      let k = it.kind === 'nav' ? nav : it.kind === 'beacon' ? beacon * beaconPulse : strobe * strobePulse;
      const hdr = it.kind === 'nav' ? 4 : it.kind === 'beacon' ? 6 : 10;
      it.bulb.material.color.copy(it.c).multiplyScalar(hdr * k);
      it.bulb.visible = k > 0.003;
      it.halo.material.color.copy(it.c).multiplyScalar(k * (it.kind === 'strobe' ? 1.2 : 0.8));
      const s = it.haloSize * (0.6 + 0.4 * Math.min(1, k)) * scale;
      it.halo.scale.set(s, s, s);
      it.halo.visible = k > 0.003;
    }
    if (lamps.length) {
      lamps[0] && (lamps[0].intensity = nav * 2.2);
      lamps[1] && (lamps[1].intensity = nav * 2.2);
      lamps[2] && (lamps[2].intensity = beacon * beaconPulse * 5);
    }
  }
  return { group, update };
}

// ---------- the ramp ----------
export function makeRamp({ size = 64, res = 2048, noseZ = 4.0 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = res;
  const g = c.getContext('2d');
  const px = res / size;                       // pixels per unit
  const X = (x) => (x + size / 2) * px, Z = (z) => (size / 2 - z) * px;
  g.fillStyle = '#7d8187'; g.fillRect(0, 0, res, res);
  // concrete grain and stains
  for (let i = 0; i < res * res / 60; i++) {
    const v = 105 + Math.random() * 60 | 0;
    g.fillStyle = `rgba(${v},${v},${v + 4},${0.05 + Math.random() * 0.06})`;
    g.fillRect(Math.random() * res, Math.random() * res, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  for (let i = 0; i < 26; i++) {
    const x = X((Math.random() * 2 - 1) * 9), y = Z((Math.random() * 2 - 1) * 9), r = (0.3 + Math.random() * 1.6) * px;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(40,40,44,.22)'); rg.addColorStop(1, 'rgba(40,40,44,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, r, r * (0.5 + Math.random() * 0.5), Math.random() * 3, 0, Math.PI * 2); g.fill();
  }
  // slab joints
  g.strokeStyle = 'rgba(35,36,40,.45)'; g.lineWidth = Math.max(1, px * 0.035);
  const slab = 3.8;
  for (let v = -size / 2; v <= size / 2; v += slab) {
    g.beginPath(); g.moveTo(X(v), 0); g.lineTo(X(v), res); g.stroke();
    g.beginPath(); g.moveTo(0, Z(v)); g.lineTo(res, Z(v)); g.stroke();
  }
  // yellow lead-in line, curving in from the taxi lane, with the stop bar under the nose wheel
  g.strokeStyle = '#d9a51c'; g.lineWidth = px * 0.16; g.lineCap = 'round';
  g.beginPath(); g.moveTo(X(-size / 2), Z(-17)); g.lineTo(X(-9), Z(-17));
  g.bezierCurveTo(X(-1.5), Z(-17), X(0), Z(-12), X(0), Z(-6)); g.lineTo(X(0), Z(noseZ)); g.stroke();
  g.beginPath(); g.moveTo(X(-9), Z(-17)); g.lineTo(X(size / 2), Z(-17)); g.stroke();
  g.lineWidth = px * 0.22;
  g.beginPath(); g.moveTo(X(-0.8), Z(noseZ + 0.2)); g.lineTo(X(0.8), Z(noseZ + 0.2)); g.stroke();
  // red equipment restraint line around the stand
  g.strokeStyle = 'rgba(190,40,40,.85)'; g.lineWidth = px * 0.1; g.setLineDash([px * 0.6, px * 0.35]);
  g.strokeRect(X(-7.5), Z(7.5), 15 * px, 22 * px);
  g.setLineDash([]);
  // stand number
  g.save(); g.translate(X(0), Z(noseZ + 1.6)); g.rotate(Math.PI);
  g.fillStyle = '#d9a51c'; g.font = `700 ${px * 1.6}px "Barlow Condensed", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('12', 0, 0); g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const uniforms = { uFade: { value: new THREE.Vector2(13, 31) }, uSnowG: { value: 0 }, uWet: { value: 0 }, uOpacity: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, transparent: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; uniform vec2 uFade; uniform float uSnowG, uWet, uOpacity;
float rh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(rh(i), rh(i+vec2(1,0)), f.x), mix(rh(i+vec2(0,1)), rh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float sn = smoothstep(0.15, 0.95, rn(vW.xz * 0.22) * 0.55 + rn(vW.xz * 1.3) * 0.3 + rn(vW.xz * 7.0) * 0.15) * 0.6 + 0.4;
diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - uWet * 0.35), vec3(0.72, 0.75, 0.79), sn * uSnowG * 0.85);
float r = length(vW.xz);
diffuseColor.a *= (1.0 - smoothstep(uFade.x, uFade.y, r)) * uOpacity;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.45, uWet);`);
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.userData.uniforms = uniforms;
  return mesh;
}

// ---------- distant airport lights (night) ----------
export function makeAirportLights(count = 260) {
  const pos = [], col = [], size = [];
  const push = (x, y, z, c, s) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); size.push(s); };
  const blue = new THREE.Color('#3d6bff').multiplyScalar(5), amber = new THREE.Color('#ffb35c').multiplyScalar(4),
    white = new THREE.Color('#fff1dc').multiplyScalar(5), green = new THREE.Color('#2dff8a').multiplyScalar(4);
  for (let x = -90; x <= 90; x += 3.2) { push(x, 0.05, -34, blue, 0.32); push(x + 1.6, 0.05, -38, blue, 0.32); }
  for (let x = -120; x <= 120; x += 4) push(x, 0.05, -78, white, 0.45);
  for (let x = -120; x <= 120; x += 8) push(x, 0.05, -60, green, 0.3);
  for (let i = 0; i < 9; i++) { const a = -2.4 + i * 0.6, r = 70 + (i % 3) * 12; push(Math.sin(a) * r, 3.5, Math.cos(a) * r - 10, amber, 2.2); }
  for (let i = 0; i < count - pos.length / 3; i++) { const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 60; push(Math.cos(a) * r, 0.1 + Math.random() * 2, Math.sin(a) * r, Math.random() < 0.5 ? amber : white, 0.4 + Math.random() * 0.4); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
  const mat = glowBlend(new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 800 }, uOpacity: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `attribute vec3 aCol; attribute float aSize; uniform float uScale; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.5, aSize * uScale / -mv.z); vC = aCol; }`,
    fragmentShader: `uniform float uOpacity; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = exp(-d * d * 28.0); gl_FragColor = vec4(vC * a * uOpacity, 0.0); }`,
  }));
  const pts = glow(new THREE.Points(geo, mat));
  pts.frustumCulled = false;
  return pts;
}

// ---------- route map (Preferred Routes) ----------
const LAT0 = 43.916, LON0 = -72.373, K = 28;
export const geo2world = (lat, lon, y = 0) => new THREE.Vector3((lon - LON0) * Math.cos(LAT0 * Math.PI / 180) * K, y, -(lat - LAT0) * K);

function labelSprite(text, { box = false, sub = '', colour = '#a9bdd6', height = 2.2 } = {}) {
  const fs = 64, padX = box ? 28 : 0, dot = box ? 0 : 22;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font = `${box ? 700 : 600} ${fs}px "Barlow Semi Condensed", "Barlow", sans-serif`;
  g.font = font;
  const tw = g.measureText(text).width + text.length * 6;
  const W = Math.ceil(tw + padX * 2 + dot * 2 + 8), H = box ? (sub ? 150 : 100) : 90;
  c.width = W; c.height = H;
  g.font = font; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = '6px';
  if (box) {
    g.fillStyle = 'rgba(0,19,43,.9)'; g.strokeStyle = '#7fd2ff'; g.lineWidth = 5;
    g.beginPath(); g.roundRect(3, 3, W - 6, 94, 14); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.fillText(text, W / 2, 52);
    if (sub) { g.font = `600 38px "Barlow Semi Condensed", sans-serif`; g.fillStyle = '#7fd2ff'; g.fillText(sub, W / 2, 126); }
  } else {
    g.fillStyle = '#d5e2f2'; g.beginPath(); g.arc(dot, H / 2, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = colour; g.textAlign = 'left'; g.fillText(text, dot * 2 + 6, H / 2 + 3);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
  const h = height * (H / 90);
  s.scale.set(h * W / H, h, 1);
  s.center.set(box ? 0.5 : dot / W, box ? -0.25 : 0.5);
  s.renderOrder = 5;
  return s;
}

function routeTube(points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  return { curve, mesh: new THREE.Mesh(new THREE.TubeGeometry(curve, 420, radius, 8, false), material) };
}

export function makeMap() {
  const group = new THREE.Group();
  const fade = { value: 0 };
  // the chart: navy, a fine grid that fades out at the edges
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.ShaderMaterial({
    uniforms: { uOpacity: fade },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uOpacity; varying vec2 vP;
      float gl(vec2 p, float s){ vec2 g = abs(fract(p / s - 0.5) - 0.5) / fwidth(p / s); return 1.0 - min(min(g.x, g.y), 1.0); }
      void main(){
        float r = length(vP);
        float edge = 1.0 - smoothstep(70.0, 150.0, r);
        vec3 base = vec3(0.004, 0.03, 0.075);
        vec3 col = base + vec3(0.05, 0.22, 0.42) * (gl(vP, 5.0) * 0.18 + gl(vP, 25.0) * 0.4);
        float a = edge * uOpacity;
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true,
  }));
  grid.rotation.x = -Math.PI / 2; grid.position.y = -0.04; grid.renderOrder = -1;
  group.add(grid);

  const sprites = [];
  const cities = [['OTTAWA', 45.42, -75.7], ['MONTRÉAL', 45.56, -73.52], ['SHERBROOKE', 45.4, -71.89], ['BURLINGTON', 44.48, -73.21],
    ['MONTPELIER', 44.26, -72.58], ['PORTLAND', 43.66, -70.26], ['CONCORD', 43.21, -71.54], ['ALBANY', 42.65, -73.75],
    ['WORCESTER', 42.26, -71.8], ['HARTFORD', 41.76, -72.68], ['PROVIDENCE', 41.82, -71.41], ['QUÉBEC', 46.81, -71.21]];
  for (const [n, la, lo] of cities) { const s = labelSprite(n); s.position.copy(geo2world(la, lo, 0.3)); group.add(s); sprites.push(s); }
  const yul = labelSprite('CYUL', { box: true, sub: 'DEP', height: 3 }); yul.position.copy(geo2world(45.468, -73.741, 0.5));
  const bos = labelSprite('KBOS', { box: true, sub: 'ARR', height: 3 }); bos.position.copy(geo2world(42.364, -71.005, 0.5));
  group.add(yul, bos); sprites.push(yul, bos);

  // the published route, lit behind the aircraft, and an alternative in dashes
  const main = [[45.468, -73.741, 0], [45.1, -73.42, 3.5], [44.5, -72.82, 8], [43.78, -72.2, 9], [43.08, -71.66, 7], [42.62, -71.27, 3], [42.364, -71.005, 0]]
    .map(([la, lo, y]) => geo2world(la, lo, y));
  const alt = [[45.468, -73.741, 0], [44.85, -73.95, 6], [43.85, -73.35, 8.5], [43.0, -72.4, 7.5], [42.55, -71.55, 3], [42.364, -71.005, 0]]
    .map(([la, lo, y]) => geo2world(la, lo, y));
  const progress = { value: 0 };
  const lineMat = glowBlend(new THREE.ShaderMaterial({
    uniforms: { uProg: progress, uOpacity: fade, uCol: { value: new THREE.Color('#46cfff') } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uProg, uOpacity; uniform vec3 uCol; varying vec2 vUv;
      void main(){
        float lit = step(vUv.x, uProg);
        float trail = smoothstep(uProg - 0.35, uProg, vUv.x);
        float i = lit * (0.45 + 1.2 * trail) + (1.0 - lit) * 0.14;
        gl_FragColor = vec4(uCol * i * uOpacity, 0.0);
      }`,
  }));
  const r1 = routeTube(main, 0.32, lineMat);
  glow(r1.mesh); group.add(r1.mesh);
  const dashMat = glowBlend(new THREE.ShaderMaterial({
    uniforms: { uOpacity: fade, uCol: { value: new THREE.Color('#8fb3e0') } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uOpacity; uniform vec3 uCol; varying vec2 vUv;
      void main(){ if (fract(vUv.x * 70.0) > 0.55) discard; gl_FragColor = vec4(uCol * 0.55 * uOpacity, 0.0); }`,
  }));
  const r2 = routeTube(alt, 0.2, dashMat);
  group.add(r2.mesh);
  // the route's shadow on the chart and thin drop lines, to read the altitude
  const flat = main.map((p) => new THREE.Vector3(p.x, 0.02, p.z));
  const shadowMat = glowBlend(new THREE.MeshBasicMaterial({ color: new THREE.Color('#1d5e8f') }));
  const r3 = routeTube(flat, 0.12, shadowMat); group.add(r3.mesh);
  const drops = [];
  for (let i = 1; i < 40; i++) { const p = r1.curve.getPointAt(i / 40); drops.push(p.x, p.y, p.z, p.x, 0.02, p.z); }
  const dropGeo = new THREE.BufferGeometry(); dropGeo.setAttribute('position', new THREE.Float32BufferAttribute(drops, 3));
  const dropMat = glowBlend(new THREE.LineBasicMaterial({ color: new THREE.Color('#2a6fa8') }));
  group.add(new THREE.LineSegments(dropGeo, dropMat));
  // waypoints
  const wpMat = glowBlend(new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fe3ff') }));
  for (let i = 1; i < main.length - 1; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), wpMat); m.position.copy(r1.curve.getPointAt(i / (main.length - 1))); group.add(glow(m)); }

  const mats = [shadowMat, dropMat, wpMat];
  function setOpacity(o) {
    fade.value = o;
    for (const s of sprites) s.material.opacity = o;
    shadowMat.color.set('#1d5e8f').multiplyScalar(o);
    dropMat.color.set('#2a6fa8').multiplyScalar(o * 0.8);
    wpMat.color.set('#9fe3ff').multiplyScalar(o * 1.6);
    group.visible = o > 0.005;
  }
  setOpacity(0);
  return { group, curve: r1.curve, progress, setOpacity, mats };
}

// ---------- sky for reflections (environment map) ----------
export function makeEnvScene() {
  const scene = new THREE.Scene();
  const u = {
    uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uLow: { value: new THREE.Color() },
    uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uBox: { value: 1 },
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uTop, uHor, uLow, uSunCol, uSun; uniform float uBox; varying vec3 vD;
      void main(){
        float y = vD.y;
        vec3 sky = mix(uHor, uTop, smoothstep(0.0, 0.55, y));
        vec3 ground = mix(uLow * 0.55, uHor * 0.35, smoothstep(-0.25, 0.0, y));
        vec3 col = y > 0.0 ? sky : ground;
        float s = max(dot(vD, normalize(uSun)), 0.0);
        col += uSunCol * (pow(s, 800.0) * 30.0 + pow(s, 12.0) * 0.6);
        // two long soft light strips, the kind that make paint read as paint
        float strip1 = smoothstep(0.06, 0.0, abs(vD.y - 0.55)) * smoothstep(0.2, 0.6, vD.z + 0.4);
        float strip2 = smoothstep(0.05, 0.0, abs(vD.y - 0.28)) * smoothstep(0.1, 0.5, -vD.x + 0.2);
        col += vec3(1.0, 0.98, 0.95) * (strip1 * 1.6 + strip2 * 1.1) * uBox;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  scene.add(dome);
  return { scene, u };
}

// ---------- sun and moon (Legal Till) ----------
// Kept far away along a direction, so they sit in the sky; the jet and the board pass in front of them.
function moonTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = 96;
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  const glowG = g.createRadialGradient(128, 128, r * 0.9, 128, 128, 128);
  glowG.addColorStop(0, 'rgba(200,215,255,.22)'); glowG.addColorStop(1, 'rgba(200,215,255,0)');
  g.fillStyle = glowG; g.fillRect(0, 0, 256, 256);
  const disc = g.createRadialGradient(110, 110, 10, 128, 128, r);
  disc.addColorStop(0, '#fbfbf5'); disc.addColorStop(1, '#d9dbd6');
  g.fillStyle = disc; g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.fill();
  // seas
  g.save(); g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.clip();
  for (const [x, y, rr, a] of [[100, 95, 26, 0.16], [140, 112, 20, 0.13], [118, 150, 30, 0.12], [160, 150, 14, 0.1], [88, 140, 12, 0.1], [150, 80, 10, 0.08]]) {
    const m = g.createRadialGradient(x, y, 0, x, y, rr);
    m.addColorStop(0, `rgba(120,125,135,${a})`); m.addColorStop(1, 'rgba(120,125,135,0)');
    g.fillStyle = m; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function makeSkyBodies() {
  const sunDisc = glow(new THREE.Sprite(glowBlend(new THREE.SpriteMaterial({ map: radialTexture(128, [[0, 1], [0.38, 1], [0.5, 0.35], [0.7, 0.06], [1, 0]]) }))));
  const sunHalo = glow(new THREE.Sprite(glowBlend(new THREE.SpriteMaterial({ map: radialTexture(128, [[0, 0.7], [0.12, 0.3], [0.4, 0.07], [1, 0]]) }))));
  const moon = glow(new THREE.Sprite(glowBlend(new THREE.SpriteMaterial({ map: moonTexture() }))));
  for (const s of [sunDisc, sunHalo, moon]) { s.renderOrder = -2; s.frustumCulled = false; }
  const group = new THREE.Group();
  group.add(sunHalo, sunDisc, moon);
  const D = 600, deg = Math.PI / 180;
  const hot = new THREE.Color();
  function place(s, from, dir, sizeDeg) {
    s.position.copy(from).addScaledVector(dir, D);
    const k = 2 * D * Math.tan((sizeDeg * deg) / 2);
    s.scale.set(k, k, 1);
  }
  function update(from, sunDir, sunCol, sunVis, moonDir, moonVis, sunLow) {
    // low sun: bigger, redder, softer; high sun: small and white-hot
    place(sunDisc, from, sunDir, lerpN(3.4, 2.2, sunLow));
    place(sunHalo, from, sunDir, lerpN(16, 10, sunLow));
    hot.copy(sunCol).lerp(new THREE.Color(1, 0.97, 0.9), sunLow);
    if (sunLow < 0.6) hot.lerp(new THREE.Color(1, 0.42, 0.12), (0.6 - sunLow) * 0.9);
    sunDisc.material.color.copy(hot).multiplyScalar(lerpN(1.8, 5, sunLow) * sunVis);
    sunHalo.material.color.copy(hot).multiplyScalar(lerpN(0.9, 0.5, sunLow) * sunVis);
    place(moon, from, moonDir, 2.6);
    moon.material.color.setScalar(1.25 * moonVis);
    sunDisc.visible = sunHalo.visible = sunVis > 0.003;
    moon.visible = moonVis > 0.003;
  }
  return { group, update };
}
const lerpN = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

// ---------- Legal Till: the inside of the ring lights up red once the duty day has run out ----------
export function makeAlarmDisc(radius = 6.6) {
  const geo = new THREE.CircleGeometry(radius, 96);
  geo.rotateX(-Math.PI / 2);
  const mat = glowBlend(new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 }, uR: { value: radius }, uCol: { value: new THREE.Color('#ff4a3a') } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uI, uR; uniform vec3 uCol; varying vec3 vP;
      void main(){
        float r = length(vP.xz) / uR;
        // a soft band of light along the inside of the ring, fading towards the jet, barely tinting the middle
        float band = smoothstep(0.4, 0.97, r) * smoothstep(1.0, 0.97, r);
        float a = band * band * 0.2 + 0.025 * (1.0 - r);
        gl_FragColor = vec4(uCol * a * uI, 0.0);
      }`,
  }));
  // no bloom on it: a quiet wash of light on the concrete, not a lamp
  const disc = new THREE.Mesh(geo, mat);
  disc.renderOrder = 1;
  return disc;
}
