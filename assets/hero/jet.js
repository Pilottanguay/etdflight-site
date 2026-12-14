// The jet: loads the glTF, bakes every part into one frame (nose towards +Z, wheels on y = 0, LEN long),
// and paints the ETD livery, the snow and the de-icing fluids in the materials' shaders.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const LEN = 10;

// Shared by every exterior material: weather and timing.
export const weather = {
  uSnow: { value: 0 },      // 0 clean .. 1 fully covered
  uSweep1: { value: 99 },   // Type I spray front, along z (nose +LEN/2 to tail -LEN/2); cleaned where z > front
  uSweep4: { value: 99 },   // Type IV spray front
  uFluid1: { value: 0 },    // Type I film left behind
  uFluid4: { value: 0 },    // Type IV film left behind
  uTime: { value: 0 },
};

const C = (hex) => new THREE.Color(hex);
const colours = {
  uWhite: { value: C('#eef1f4') },
  uNavy: { value: C('#0a1c36') },
  uBlue: { value: C('#1f8fe6') },
  uBlue2: { value: C('#7fd2ff') },
  uSilver: { value: C('#c6ccd3') },
  uGlass: { value: C('#06090d') },
  uUnder: { value: C('#cfd5dc') },
  uOrange: { value: C('#ff8a1e') },
  uGreen: { value: C('#2fbf5a') },
  uSnowCol: { value: C('#f4f7fb') },
};

const NOISE = /* glsl */`
float h3n(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3n(i), h3n(i + vec3(1,0,0)), f.x), mix(h3n(i + vec3(0,1,0)), h3n(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3n(i + vec3(0,0,1)), h3n(i + vec3(1,0,1)), f.x), mix(h3n(i + vec3(0,1,1)), h3n(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return 0.5 * vnoise(p) + 0.25 * vnoise(p * 2.03) + 0.125 * vnoise(p * 4.01) + 0.0625 * vnoise(p * 8.07); }
`;

const WEATHER_GLSL = /* glsl */`
uniform float uSnow, uSweep1, uSweep4, uFluid1, uFluid4, uTime;
uniform vec3 uSnowCol, uOrange, uGreen;
// how much snow lies here: up-facing surfaces first, in drifts
float snowAt(vec3 p, float up){
  float lie = smoothstep(0.2, 0.8, up);
  float drift = 0.35 + 0.75 * fbm(p * vec3(1.6, 2.4, 1.1)) + 0.2 * vnoise(p * 9.0);
  float s = lie * drift;
  float cover = smoothstep(1.0 - uSnow * 0.72, 1.08 - uSnow * 0.72, s);
  float cleaned = max(smoothstep(uSweep1 - 0.25, uSweep1 + 0.25, p.z), smoothstep(uSweep4 - 0.25, uSweep4 + 0.25, p.z));
  return cover * (1.0 - cleaned);
}
`;

// Fuselage profile along z, in a small float texture: centre height, radius, half width.
// Measured on the crown (the top line of the fuselage), which stays clean where fairings and gear wells are not.
function profile(geometry, bins = 96) {
  const pos = geometry.getAttribute('position');
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const crown = new Array(bins).fill(-1e9), half = new Array(bins).fill(0);
  const bin = (z) => Math.min(bins - 1, Math.max(0, Math.floor(((z - bb.min.z) / (bb.max.z - bb.min.z)) * bins)));
  for (let i = 0; i < pos.count; i++) {
    const b = bin(pos.getZ(i)), x = Math.abs(pos.getX(i)), y = pos.getY(i);
    if (x > half[b]) half[b] = x;
  }
  for (let i = 0; i < pos.count; i++) {
    const b = bin(pos.getZ(i)), x = Math.abs(pos.getX(i)), y = pos.getY(i);
    if (x < half[b] * 0.3 && y > crown[b]) crown[b] = y;
  }
  const fill = (arr, bad) => { for (let i = 0; i < bins; i++) if (bad(arr[i])) { let j = i; while (j < bins && bad(arr[j])) j++; arr[i] = arr[Math.min(bins - 1, j)] ?? arr[i - 1]; } };
  fill(crown, (v) => v < -1e8); fill(half, (v) => v <= 0);
  // round body: the radius is the typical half width; the tail cone and nose shrink with it
  const sorted = [...half].sort((a, b) => a - b);
  const R = sorted[Math.floor(bins * 0.75)];
  const smoothArr = (arr, r) => arr.map((_, i) => { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const j = i + k; if (j >= 0 && j < bins) { s += arr[j]; n++; } } return s / n; });
  const cr = smoothArr(smoothArr(smoothArr(crown, 5), 5), 5), hw = smoothArr(smoothArr(half, 3), 3);
  const data = new Float32Array(bins * 4);
  for (let i = 0; i < bins; i++) {
    const r = Math.max(0.05, Math.min(R, hw[i]) * 1.0);
    data[i * 4] = cr[i] - r;
    data[i * 4 + 1] = r;
    data[i * 4 + 2] = Math.max(0.01, hw[i]);
    data[i * 4 + 3] = 1;
  }
  const tex = halfTexture(data, bins);
  // height on the fuselage at any z, read the way the shader reads the texture (linear between texel centres)
  const at = (z, c) => {
    const x = Math.min(bins - 1, Math.max(0, ((z - bb.min.z) / (bb.max.z - bb.min.z)) * bins - 0.5));
    const i = Math.floor(x), f = x - i, j = Math.min(bins - 1, i + 1);
    return data[i * 4 + c] * (1 - f) + data[j * 4 + c] * f;
  };
  return { tex, z0: bb.min.z, z1: bb.max.z, at };
}

// Half-float data texture: unlike full floats, every WebGL 2 device (iPhone included) can filter it smoothly.
function halfTexture(data, width) {
  const h = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) h[i] = THREE.DataUtils.toHalfFloat(data[i]);
  const tex = new THREE.DataTexture(h, width, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

// Cabin windows: one straight row, at the level of the highest window
// (each window used to sit at its own height on the fuselage, so the row followed the belly line)
function winRow(prof, z, spacing, count, frac) {
  let y = -1e9;
  for (let k = 0; k < count; k++) { const zk = z - k * spacing; y = Math.max(y, prof.at(zk, 0) + frac * prof.at(zk, 1)); }
  return new THREE.Vector4(z, spacing, count, y);
}

// Wing leading edge along the span: furthest-forward z for each |x|.
function leadingEdge(geometry, bins = 64) {
  const pos = geometry.getAttribute('position');
  geometry.computeBoundingBox();
  const maxX = Math.max(Math.abs(geometry.boundingBox.min.x), geometry.boundingBox.max.x);
  const le = new Array(bins).fill(-1e9);
  for (let i = 0; i < pos.count; i++) {
    const b = Math.min(bins - 1, Math.floor((Math.abs(pos.getX(i)) / maxX) * bins));
    le[b] = Math.max(le[b], pos.getZ(i));
  }
  for (let i = 0; i < bins; i++) if (le[i] < -1e8) le[i] = le[Math.max(0, i - 1)];
  // a thin slice can miss the true edge: keep the furthest-forward value of the neighbours
  const raw = le.slice();
  for (let i = 0; i < bins; i++) for (let k = -3; k <= 3; k++) { const j = i + k; if (j >= 0 && j < bins) le[i] = Math.max(le[i], raw[j]); }
  const data = new Float32Array(bins * 4);
  for (let i = 0; i < bins; i++) data[i * 4] = le[i];
  const tex = halfTexture(data, bins);
  return { tex, maxX };
}

// Plain float copies of a part, so it can be moved freely (the file stores quantized data).
function floatCopy(g) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) {
    const a = g.getAttribute(name);
    if (!a) continue;
    const arr = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { arr[i * 3] = a.getX(i); arr[i * 3 + 1] = a.getY(i); arr[i * 3 + 2] = a.getZ(i); }
    out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  if (g.index) out.setIndex(Array.from(g.index.array));
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  return out;
}

function decalCanvas(logo, reg) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 1024, 512);
  // left half: the ETD logo for the fin
  if (logo) {
    const s = Math.min(480 / logo.width, 480 / logo.height);
    const w = logo.width * s, h = logo.height * s;
    g.drawImage(logo, 256 - w / 2, 256 - h / 2, w, h);
  }
  // right half: registration, painted navy
  g.fillStyle = '#0a1c36';
  g.font = '700 150px "Barlow Condensed", "Arial Narrow", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(reg, 768, 262);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const PART = { fuselage: 0, fin: 1, wing: 2, wingpart: 2, nacelle: 3, stab: 4, gear: 5, metal: 6 };
function partOf(name) {
  if (name.startsWith('gear_')) return name.includes('door') ? 'fuselage' : 'gear';
  if (name === 'fuselage' || name === 'door' || name === 'emergency_exit') return 'fuselage';
  if (name === 'fin') return 'fin';
  if (name === 'stabilizer') return 'stab';
  if (name === 'nacelles' || name === 'pylon') return 'nacelle';
  // engines are white all over, inlet and exhaust included
  if (name.startsWith('engine_') || name.startsWith('exhaust')) return 'stab';
  if (name.startsWith('flap') || name.startsWith('wing_trailing_edge')) return 'wingpart';
  return 'wing';
}

function paintMaterial(kind, shared) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1,
  });
  // flaps and trailing edge lie on the wing skin: pushed back a hair so the skin always shows where they overlap
  if (kind === 'wingpart') { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 4; }
  const part = PART[kind] ?? PART.metal;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, weather, colours, shared);
    sh.defines = sh.defines || {};
    sh.defines.PART = part;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vP; varying vec3 vNo; varying float vUp;
${NOISE}
${WEATHER_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vP = position; vNo = normal;
vUp = normalize(mat3(modelMatrix) * objectNormal).y;
transformed += vec3(0.0, 1.0, 0.0) * snowAt(position, vUp) * 0.045 * uSnow;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vP; varying vec3 vNo; varying float vUp;
uniform vec3 uWhite, uNavy, uBlue, uBlue2, uSilver, uGlass, uUnder;
uniform sampler2D uProfile, uLE, uDecal;
uniform vec4 uProf; // z0, z1, wing max |x|, LEN
uniform vec4 uWin;  // first window z, spacing, count, height of the row (one level for every window)
uniform vec4 uLogo; // fin logo centre z, centre y, half width, half height
uniform vec4 uReg;  // registration centre z, centre y, half width, half height
uniform vec4 uScreen;  // windscreen: rear post z, lower edge y, upper edge y
uniform vec4 uScreen2; // windscreen front edge: z at y0, y0, slope
uniform vec4 uSideWin; // cockpit side window: z from, z to, y from, y to
${NOISE}
${WEATHER_GLSL}
float sdBox2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float band(float v, float a, float b, float aa){ return smoothstep(a - aa, a + aa, v) * (1.0 - smoothstep(b - aa, b + aa, v)); }
vec4 decal(vec2 uvRect, vec4 rect, float side){
  vec2 uv = vec2(0.5 - side * (vP.z - rect.x) / (2.0 * rect.z), 0.5 + (vP.y - rect.y) / (2.0 * rect.w));
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  return texture2D(uDecal, vec2(uvRect.x + uv.x * 0.5, uv.y));
}
float gRough = 0.3, gMetal = 0.0, gCoat = 1.0, gCoatR = 0.07;
vec3 livery(vec3 base){
  vec3 col = base;
  float side = vNo.x >= 0.0 ? 1.0 : -1.0;
#if PART == 0
  vec4 pr = texture2D(uProfile, vec2(clamp((vP.z - uProf.x) / (uProf.y - uProf.x), 0.0, 1.0), 0.5));
  float v = (vP.y - pr.r) / pr.g;
  float zn = vP.z / uProf.w;
  float aa = max(fwidth(v) * 1.2, 0.004);
  // the cheat line rises towards the tail like the swoosh of the logo, and dips at the nose
  float line = -0.2 + 0.95 * smoothstep(-0.1, -0.47, zn) - 0.18 * smoothstep(0.26, 0.48, zn);
  float belly = 1.0 - smoothstep(line - aa, line + aa, v);
  float stripe = band(v, line, line + 0.12, aa);
  float pin = band(v, line + 0.17, line + 0.205, aa);
  vec3 blue = mix(uBlue2, uBlue, smoothstep(0.42, -0.45, zn));
  col = mix(uWhite, uNavy, belly);
  col = mix(col, blue, stripe);
  col = mix(col, uSilver, pin);
  gMetal = pin * 0.85; gRough = mix(0.3, 0.22, pin);
  // cabin windows
  float sideness = abs(vP.x) / pr.b;
  if (sideness > 0.55) {
    float k = clamp(floor((uWin.x - vP.z) / uWin.y + 0.5), 0.0, uWin.z - 1.0);
    vec2 d = vec2(vP.z - (uWin.x - k * uWin.y), vP.y - uWin.w);
    float sd = sdBox2(d, vec2(0.083, 0.118), 0.07);
    float waa = max(fwidth(sd), 0.002);
    float glass = 1.0 - smoothstep(-waa, waa, sd);
    float rim = band(sd, 0.0, 0.018, waa);
    col = mix(col, uSilver * 0.8, rim);
    col = mix(col, uGlass, glass);
    gRough = mix(gRough, 0.04, glass); gCoatR = mix(gCoatR, 0.02, glass);
  }
  // cockpit: windscreen and side windows, painted inside the model's own frames
  // the panes reach further forward towards the centre post, as on the real windscreen
  float zf = uScreen2.x - (vP.y - uScreen2.y) * uScreen2.z + 0.2 * (1.0 - smoothstep(0.0, 0.32, abs(vP.x)));
  float ws = smoothstep(uScreen.y, uScreen.y + 0.01, vP.y) * (1.0 - smoothstep(uScreen.z - 0.01, uScreen.z, vP.y))
           * smoothstep(uScreen.x, uScreen.x + 0.012, vP.z) * (1.0 - smoothstep(zf - 0.022, zf - 0.008, vP.z))
           * smoothstep(0.006, 0.013, abs(vP.x));
  float sw = smoothstep(uSideWin.z, uSideWin.z + 0.01, vP.y) * (1.0 - smoothstep(uSideWin.w - 0.01, uSideWin.w, vP.y))
           * smoothstep(uSideWin.x, uSideWin.x + 0.01, vP.z) * (1.0 - smoothstep(uSideWin.y - 0.01, uSideWin.y, vP.z)) * step(0.6, sideness);
  float scr = max(ws, sw);
  col = mix(col, uGlass, scr);
  gRough = mix(gRough, 0.03, scr); gCoatR = mix(gCoatR, 0.02, scr);
#elif PART == 1
  col = uNavy;
  // a sky-blue sweep low on the fin, then the logo
  float zf = vP.z / uProf.w;
  float sweep = band(vP.y - (1.5 + (-zf - 0.17) * 1.25), 0.0, 0.07, 0.006);
  col = mix(col, uBlue2, sweep);
  if (abs(vNo.x) > 0.25) {
    vec4 lg = decal(vec2(0.0), uLogo, side);
    col = mix(col, lg.rgb, lg.a);
  }
#elif PART == 2
  vec4 le = texture2D(uLE, vec2(clamp(abs(vP.x) / uProf.z, 0.0, 1.0), 0.5));
  // white all over, top and bottom, winglets included; only the leading edge is polished metal
  col = uWhite;
  // the leading edge is the part of the skin that faces forward, at the front of the wing
  float edge = smoothstep(0.42, 0.7, vNo.z) * smoothstep(le.r - 0.32, le.r - 0.22, vP.z);
  col = mix(col, uSilver * 1.3, edge);
  // satin, not mirror: the wing skin's facets would show in a sharp reflection
  gMetal = edge * 0.75; gRough = mix(0.42, 0.24, edge); gCoat = 0.5 - edge * 0.3; gCoatR = 0.3;
#elif PART == 3
  col = uWhite;
  if (abs(vNo.x) > 0.35 && sign(vNo.x) == sign(vP.x)) {
    vec4 rg = decal(vec2(0.5, 0.0), uReg, side);
    col = mix(col, rg.rgb, rg.a);
  }
#elif PART == 4
  col = uWhite;
  gRough = 0.42; gCoat = 0.5; gCoatR = 0.3;
#elif PART == 5
  float tyre = 1.0 - smoothstep(0.31, 0.33, vP.y);
  col = mix(vec3(0.42, 0.44, 0.47), vec3(0.025), tyre);
  gMetal = 0.7 * (1.0 - tyre); gRough = mix(0.38, 0.85, tyre); gCoat = 0.0;
#else
  gCoat = 0.0;
#endif
  return col;
}
float gSnow = 0.0, gFilm = 0.0;
vec3 weatherCol(vec3 col){
  // de-icing fluids: a thin coloured film running down the surfaces it was sprayed on
  float wet1 = smoothstep(uSweep1 - 0.3, uSweep1 + 0.3, vP.z) * uFluid1;
  float wet4 = smoothstep(uSweep4 - 0.3, uSweep4 + 0.3, vP.z) * uFluid4;
  float reach = smoothstep(-0.1, 0.55, vUp);
  float streak = 0.72 + 0.28 * vnoise(vec3(vP.x * 9.0, vP.y * 1.4 + uTime * 0.25, vP.z * 9.0));
  wet1 *= reach * streak * (1.0 - wet4);
  wet4 *= reach * streak;
  // the fluid is a thin wet film: the paint shows through clean, with a faint tint, and chrome stays chrome
  float onPaint = 1.0 - gMetal;
  col = mix(col, col * mix(vec3(1.0), uOrange * 1.6, 0.3), wet1 * 0.45 * onPaint);
#if PART == 2 || PART == 4
  // Type IV stays on the wings and the stabiliser as a visible green film
  col = mix(col, col * mix(vec3(1.0), uGreen * 1.9, 0.42), wet4 * 0.75 * onPaint);
#else
  col = mix(col, col * mix(vec3(1.0), uGreen * 1.7, 0.22), wet4 * 0.4 * onPaint);
#endif
  gFilm = max(wet1, wet4);
  gSnow = snowAt(vP, vUp);
  float sparkle = step(0.985, h3n(floor(vP * 160.0))) * 0.6;
  float shade = 0.84 + 0.16 * vnoise(vP * 14.0);
  col = mix(col, uSnowCol * (shade + sparkle), gSnow);
  return col;
}
`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb = weatherCol(livery(diffuseColor.rgb));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
#if PART <= 5
roughnessFactor = gRough;
#endif
roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.22), gFilm);
roughnessFactor = mix(roughnessFactor, 0.82, gSnow);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
#if PART <= 5
metalnessFactor = gMetal;
#endif
metalnessFactor *= 1.0 - gSnow;`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
#if PART <= 5
material.clearcoat = gCoat * (1.0 - gSnow);
material.clearcoatRoughness = gCoatR;
#endif
material.clearcoat = max(material.clearcoat, gFilm * 0.6);
material.clearcoatRoughness = max(material.clearcoatRoughness, gFilm * 0.18);
#endif`);
  };
  m.customProgramCacheKey = () => 'etd-jet-' + kind;
  return m;
}

// Where the lights go: wingtips, tail cone, top and bottom of the fuselage.
function lightPoints(parts) {
  const wing = parts.find((p) => p.name === 'wing');
  const fus = parts.find((p) => p.name === 'fuselage');
  const out = {};
  if (wing) {
    const pos = wing.geometry.getAttribute('position');
    let mx = 0;
    for (let i = 0; i < pos.count; i++) mx = Math.max(mx, Math.abs(pos.getX(i)));
    // nav lights sit at the front of the wingtip, low on the winglet
    let best = { l: null, r: null };
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      if (Math.abs(x) < mx * 0.965) continue;
      const v = new THREE.Vector3(x, pos.getY(i), pos.getZ(i));
      const key = x > 0 ? 'l' : 'r';
      const score = v.z - v.y * 0.6;
      if (!best[key] || score > best[key].s) best[key] = { v, s: score };
    }
    out.left = best.l?.v; out.right = best.r?.v;
  }
  if (fus) {
    const pos = fus.geometry.getAttribute('position');
    let tail = null, top = null, bottom = null;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (!tail || z < tail.z) tail = new THREE.Vector3(x, y, z);
      if (Math.abs(x) < 0.08 && Math.abs(z) < LEN * 0.08) {
        if (!top || y > top.y) top = new THREE.Vector3(0, y, z);
        if (!bottom || y < bottom.y) bottom = new THREE.Vector3(0, y, z);
      }
    }
    out.tail = tail; out.top = top; out.bottom = bottom;
  }
  return out;
}

export async function loadJet({ url, logoUrl, registration = 'C-GETD' }) {
  const [gltf, logo] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url),
    new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = logoUrl; }),
  ]);
  try { await document.fonts.load('700 150px "Barlow Condensed"'); } catch { /* the fallback font will do */ }
  const src = gltf.scene;
  src.updateMatrixWorld(true);
  const parts = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    const g = floatCopy(o.geometry).applyMatrix4(o.matrixWorld);
    parts.push({ name: o.name, gear: !!o.userData.gear, geometry: g });
  });

  // orient: the fuselage is the longest horizontal axis, the fin is at the back
  const box = () => { const b = new THREE.Box3(); parts.forEach((p) => { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); }); return b; };
  let b = box(); let size = b.getSize(new THREE.Vector3());
  if (size.x > size.z) parts.forEach((p) => p.geometry.rotateY(Math.PI / 2));
  b = box(); size = b.getSize(new THREE.Vector3());
  let sumZ = 0, cnt = 0;
  const topY = b.max.y - size.y * 0.15;
  for (const p of parts) {
    const pos = p.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > topY) { sumZ += pos.getZ(i); cnt++; }
  }
  const centreZ = (b.min.z + b.max.z) / 2;
  if (cnt && sumZ / cnt > centreZ) parts.forEach((p) => p.geometry.rotateY(Math.PI));
  // centre on x and z, wheels on the ground, LEN long
  b = box(); size = b.getSize(new THREE.Vector3());
  const k = LEN / size.z;
  const m = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2));
  parts.forEach((p) => { p.geometry.applyMatrix4(m); p.geometry.computeBoundingBox(); p.geometry.computeBoundingSphere(); });

  const fus = parts.find((p) => p.name === 'fuselage') || parts.reduce((a, c) => (c.geometry.getAttribute('position').count > a.geometry.getAttribute('position').count ? c : a));
  const prof = profile(fus.geometry);
  const wing = parts.find((p) => p.name === 'wing');
  const le = wing ? leadingEdge(wing.geometry) : { tex: prof.tex, maxX: 5 };
  const decalTex = decalCanvas(logo, registration);

  // livery placements, in jet units (LEN = 10), measured on the CL30 and scaled with it
  const fin = parts.find((p) => p.name === 'fin');
  const fb = fin ? fin.geometry.boundingBox : new THREE.Box3(new THREE.Vector3(0, 1.4, -4.7), new THREE.Vector3(0, 2.95, -1.8));
  const nac = parts.find((p) => p.name === 'nacelles');
  const nb = nac ? nac.geometry.boundingBox : new THREE.Box3(new THREE.Vector3(-1, 1.2, -2.6), new THREE.Vector3(1, 1.6, -0.8));
  const shared = {
    uProfile: { value: prof.tex }, uLE: { value: le.tex }, uDecal: { value: decalTex },
    uProf: { value: new THREE.Vector4(prof.z0, prof.z1, le.maxX, LEN) },
    uWin: { value: winRow(prof, 2.38, 0.47, 7, 0.24) },
    uLogo: { value: new THREE.Vector4(fb.min.z + (fb.max.z - fb.min.z) * 0.55, fb.min.y + (fb.max.y - fb.min.y) * 0.42, 0.43, 0.43) },
    uReg: { value: new THREE.Vector4((nb.min.z + nb.max.z) / 2 + 0.06, (nb.min.y + nb.max.y) / 2 + 0.02, 0.36, 0.36) },
    uScreen: { value: new THREE.Vector4(3.79, 1.168, 1.384, 0) },
    uScreen2: { value: new THREE.Vector4(4.316, 1.169, 1.566, 0) },
    uSideWin: { value: new THREE.Vector4(3.468, 3.742, 1.178, 1.372) },
  };

  const mats = {};
  const mat = (kind) => (mats[kind] ||= paintMaterial(kind, shared));
  const jet = new THREE.Group();
  jet.name = 'jet';
  const gear = [];
  for (const p of parts) {
    const kind = partOf(p.name);
    const mesh = new THREE.Mesh(p.geometry, mat(kind));
    mesh.name = p.name;
    mesh.castShadow = true;
    mesh.receiveShadow = kind !== 'wingpart';
    jet.add(mesh);
    if (p.gear) gear.push(mesh);
  }
  const bounds = new THREE.Box3().setFromObject(jet);
  return { jet, gear, bounds, lights: lightPoints(parts), materials: mats, shared };
}
