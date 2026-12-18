// The hero scene: one jet, an opening shot and four moods.
// 0 ETD Flight Suite: night, the camera pulls back from the logo on the tail to reveal the jet.
// 1 ETD Flight Day: night ramp, lights on, split-flap board.  2 Legal Till: dawn to sunset, duty-time ring.
// 3 Clean Concept: snow, Type I then Type IV.  4 Preferred Routes: the jet flies CYUL-KBOS over a chart.
// 5 Ops Sched: blue hour; the block schedule on a big screen, three iPhones send, accept and approve a shift swap.
// hero.js owns the page (scroll, buttons, cards) and shares `state`; this file only draws.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const DEG = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const C = (h) => new THREE.Color(h);

// ---------- light and sky of each scene ----------
function palette(o) {
  return {
    top: C(o.top), mid: C(o.mid), hor: C(o.hor), low: C(o.low),
    key: new THREE.Vector3(Math.sin(o.az * DEG) * Math.cos(o.el * DEG), Math.sin(o.el * DEG), Math.cos(o.az * DEG) * Math.cos(o.el * DEG)),
    keyCol: C(o.keyCol), keyInt: o.keyInt, sky: C(o.sky), ground: C(o.ground), hemi: o.hemi,
    env: o.env, box: o.box, exposure: o.exposure, shadow: o.shadow,
  };
}
const NIGHT = palette({ top: '#01050d', mid: '#05152e', hor: '#173a66', low: '#040b17', az: 40, el: 48, keyCol: '#ffd9ab', keyInt: 2.6, sky: '#2a4b7a', ground: '#07090c', hemi: 0.55, env: 0.6, box: 0.8, exposure: 0.95, shadow: 0.85 });
const SNOW = palette({ top: '#141e2b', mid: '#2b394b', hor: '#56647a', low: '#1a222d', az: 25, el: 64, keyCol: '#e2eaf4', keyInt: 1.05, sky: '#9fb0c4', ground: '#3d444d', hemi: 0.85, env: 0.7, box: 0.55, exposure: 0.86, shadow: 0.4 });
const INTRO = palette({ top: '#01040b', mid: '#041026', hor: '#10294d', low: '#030912', az: 55, el: 40, keyCol: '#ffd5a3', keyInt: 1.7, sky: '#22406a', ground: '#06080b', hemi: 0.4, env: 0.5, box: 0.9, exposure: 0.92, shadow: 0.8 });
// Ops Sched: blue hour, cool light, the ramp lit for the night shift
const OPS = palette({ top: '#050d24', mid: '#14245a', hor: '#4a5aa0', low: '#0b1230', az: -120, el: 38, keyCol: '#cfdcff', keyInt: 1.9, sky: '#4a63a6', ground: '#0b0d14', hemi: 0.6, env: 0.6, box: 0.75, exposure: 0.98, shadow: 0.7 });
const CHART = palette({ top: '#00132b', mid: '#011a38', hor: '#03224a', low: '#00132b', az: -30, el: 60, keyCol: '#dcecff', keyInt: 2.0, sky: '#3a5f8f', ground: '#0a1220', hemi: 0.6, env: 0.55, box: 0.5, exposure: 1.0, shadow: 0 });
// Legal Till: a day goes by
const DAY_KEYS = [
  [0.0, { top: '#0c1a3c', mid: '#3a4b84', hor: '#f0a27c', low: '#2a2434', az: 115, el: 3, keyCol: '#ffae74', keyInt: 1.5, sky: '#6f7fb4', ground: '#3a2a2a', hemi: 0.55, env: 0.6, box: 0.5, exposure: 1.0, shadow: 0.7 }],
  [0.42, { top: '#1d5aa6', mid: '#4a8bd1', hor: '#a8cbec', low: '#3a5876', az: 30, el: 55, keyCol: '#fff3e2', keyInt: 2.8, sky: '#a9c8ec', ground: '#4d4a44', hemi: 0.75, env: 0.8, box: 0.4, exposure: 0.9, shadow: 0.9 }],
  [0.82, { top: '#1a2352', mid: '#5b4079', hor: '#ff8b4d', low: '#2a1a2b', az: -65, el: 4, keyCol: '#ff7d3d', keyInt: 1.6, sky: '#7c5f8f', ground: '#3a2622', hemi: 0.5, env: 0.6, box: 0.45, exposure: 1.0, shadow: 0.75 }],
  [1.0, { top: '#0c1535', mid: '#2e2b5a', hor: '#c2634a', low: '#191424', az: -75, el: -1, keyCol: '#a9bce0', keyInt: 0.75, sky: '#4b4473', ground: '#1d1620', hemi: 0.45, env: 0.5, box: 0.6, exposure: 1.05, shadow: 0.45 }],
].map(([t, o]) => [t, palette(o)]);

function mixPalette(out, list) {
  // list: [[palette, weight], ...] with weights summing to 1
  out.top.setRGB(0, 0, 0); out.mid.setRGB(0, 0, 0); out.hor.setRGB(0, 0, 0); out.low.setRGB(0, 0, 0);
  out.keyCol.setRGB(0, 0, 0); out.sky.setRGB(0, 0, 0); out.ground.setRGB(0, 0, 0); out.key.set(0, 0, 0);
  out.keyInt = out.hemi = out.env = out.box = out.exposure = out.shadow = 0;
  const tmp = new THREE.Color();
  for (const [p, w] of list) {
    if (w <= 0) continue;
    for (const k of ['top', 'mid', 'hor', 'low', 'keyCol', 'sky', 'ground']) out[k].add(tmp.copy(p[k]).multiplyScalar(w));
    out.key.addScaledVector(p.key, w);
    for (const k of ['keyInt', 'hemi', 'env', 'box', 'exposure', 'shadow']) out[k] += p[k] * w;
  }
  out.key.normalize();
  return out;
}
function dayPalette(out, t) {
  let i = 0;
  while (i < DAY_KEYS.length - 2 && t > DAY_KEYS[i + 1][0]) i++;
  const [t0, a] = DAY_KEYS[i], [t1, b] = DAY_KEYS[i + 1];
  const f = smooth((t - t0) / (t1 - t0));
  return mixPalette(out, [[a, 1 - f], [b, f]]);
}
const blankPalette = () => palette({ top: '#000', mid: '#000', hor: '#000', low: '#000', az: 0, el: 45, keyCol: '#000', keyInt: 0, sky: '#000', ground: '#000', hemi: 0, env: 0, box: 0, exposure: 1, shadow: 0 });

// the two ends of the duty day, to fade from night back to dawn when the loop starts again
const DAY_END = dayPalette(blankPalette(), 1), DAY_START = dayPalette(blankPalette(), 0);

// ---------- camera of each scene: azimuth from the nose towards the left wing, elevation, what to frame ----------
const VIEWS = [
  { az: 34, el: 7, target: new THREE.Vector3(0, 2.75, 0.2), w: 11, h: 8.4, fov: 30 },
  { az: -42, el: 8, target: new THREE.Vector3(0, 2.5, 0), w: 15.5, h: 9.2, fov: 42 },
  { az: 58, el: 23, target: new THREE.Vector3(0, 2.4, 0), w: 12.5, h: 9.2, fov: 30 },
  { az: 10, el: 42, target: new THREE.Vector3(-2, 0, 13), w: 112, h: 92, fov: 30, full: true },
  { az: 90, el: 3, target: new THREE.Vector3(0, 2.1, -3.3), w: 1.8, h: 1.3, fov: 30 }, // opening: set every frame
  { az: 132, el: 34, target: new THREE.Vector3(-0.8, 2.6, 0.7), w: 22.5, h: 18, fov: 34 },  // Ops Sched: the schedule on the ramp, the iPhones and the jet behind
];

const BOARD = {
  0: [['ETD', 'FLIGHT'], [0]],
  1: [['LEGAL TILL', '19:15'], []],
  3: [['CFS-FAA', 'PREF ROUTES'], []],
};
const DEICE = [['SNOW', 'LIGHT SNOW'], ['TYPE I', 'DE-ICE'], ['TYPE IV', 'ANTI-ICE'], ['HOT ON', '0:45-1:35']];

export async function start({ canvas, sky, state, version }) {
  const [{ loadJet, weather, LEN }, fx] = await Promise.all([import('./jet.js' + version), import('./fx.js' + version)]);
  const lite = state.lite;

  // ---------- renderer ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let quality = 1;
  const maxRatio = lite ? 1.5 : 1.75;
  const ratio = () => Math.min(window.devicePixelRatio || 1, maxRatio) * quality;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.3, 900);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.5);
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 80 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 3;
  scene.add(hemi, key, key.target);

  // ---------- environment (reflections follow the sky) ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = fx.makeEnvScene();
  let envRT = null, envSig = '', envAge = 99;
  function refreshEnv(p, force) {
    const sig = [p.top, p.hor, p.low, p.keyCol].map((c) => c.getHexString()).join('') + p.key.toArray().map((v) => v.toFixed(2)).join('') + p.box.toFixed(2);
    if (!force && (sig === envSig || envAge < (active === 1 ? 30 : 8))) return;
    envSig = sig; envAge = 0;
    env.u.uTop.value.copy(p.top); env.u.uHor.value.copy(p.hor); env.u.uLow.value.copy(p.low);
    env.u.uSun.value.copy(p.key); env.u.uSunCol.value.copy(p.keyCol).multiplyScalar(Math.min(1.5, p.keyInt * 0.35)); env.u.uBox.value = p.box;
    const rt = pmrem.fromScene(env.scene, 0.02, 0.1, 100, { size: lite ? 128 : 256 });
    scene.environment = rt.texture;
    if (envRT) envRT.dispose();
    envRT = rt;
  }

  // ---------- the jet ----------
  const J = await loadJet({ url: '/assets/models/jet.glb', logoUrl: '/assets/hero/etd-logo.png' });
  const jet = J.jet;
  scene.add(jet);
  const jetTop = J.bounds.max.y;
  const lights = fx.makeAircraftLights(J.lights, { pointLights: !lite });
  jet.add(lights.group);
  const lu = J.shared.uLogo.value;
  const logoAt = new THREE.Vector3(0, lu.y, lu.x);
  const logoLights = [-1, 1].map((side) => {
    const l = new THREE.SpotLight(0xfff1dc, 0, 5, 0.55, 0.7, 1.5);
    l.position.set(side * 0.75, logoAt.y - 0.75, logoAt.z + 1.0);
    l.target.position.copy(logoAt);
    jet.add(l, l.target);
    return l;
  });

  // ---------- surroundings ----------
  const ramp = fx.makeRamp({ res: lite ? 1024 : 2048 });
  scene.add(ramp);
  const airport = fx.makeAirportLights(lite ? 160 : 300);
  scene.add(airport);
  const board = new fx.FlapBoard({ cols: 11 });
  const boardHome = new THREE.Vector3(0, jetTop + 1.55 + board.size.h / 2, 0.3);
  // over the chart, high and big enough to read from up there: above Sherbrooke, or above Albany on narrow screens
  const boardChartWide = new THREE.Vector3(26, 12, -24), boardChartNarrow = new THREE.Vector3(-30, 14, 4);
  board.group.position.copy(boardHome);
  scene.add(board.group);
  const ring = fx.makeRing(6.7, 0.16);
  ring.position.y = 1.05;
  const alarm = fx.makeAlarmDisc(6.55);
  alarm.position.y = 0.03;
  scene.add(alarm);
  // red wash under the jet when the duty day has run out (kept in the scene so shaders never recompile)
  const alarmLight = new THREE.PointLight(0xff2414, 0, 10, 1.6);
  alarmLight.position.set(0, 0.35, 0);
  scene.add(alarmLight);
  scene.add(ring);
  const snow = fx.makeSnow(lite ? 1800 : 7000);
  scene.add(snow);
  const spray = new fx.Spray(lite ? 500 : 1600);
  scene.add(spray.points);
  const map = fx.makeMap();
  scene.add(map.group);
  const bodies = fx.makeSkyBodies();
  // Ops Sched: the week of shifts lies on the ramp under the jet, as if the jet were parked on it, read from the
  // camera of that scene (top of the schedule away from it); the three iPhones float above its far edge
  // While the owner decides, ?ops=flap (split-flap roster) or ?ops=paper (paper schedule, then the app) shows another idea.
  const opsLang = document.documentElement.lang === 'fr' ? 'fr' : 'en';
  const opsMode = new URLSearchParams(location.search).get('ops') || 'ground';
  const opsDir = new THREE.Vector3(Math.sin(132 * DEG), 0, Math.cos(132 * DEG));        // towards the camera of that scene
  const opsRight = new THREE.Vector3(opsDir.z, 0, -opsDir.x);                            // the camera's right
  let grid;
  if (opsMode === 'flap') {
    grid = fx.makeRosterBoard(opsLang);
    grid.group.scale.setScalar(0.5);
    grid.group.position.set(0, jetTop + 1.4 + grid.size.h * 0.25, 0.3);
    grid.group.rotation.y = 132 * DEG;
    VIEWS[5] = { az: 132, el: 9, target: new THREE.Vector3(0, 4.4, 0), w: 13, h: 10.5, fov: 34 };
  } else if (opsMode === 'paper') {
    grid = fx.makePaperBoard(opsLang);
    grid.group.scale.setScalar(0.95);
    grid.group.position.copy(opsDir).multiplyScalar(7).addScaledVector(opsRight, 5.2);
    grid.group.position.y = grid.group.userData.baseY * 0.95;
    grid.group.rotation.y = 132 * DEG - 0.18;
    VIEWS[5] = { az: 132, el: 7, target: new THREE.Vector3().copy(opsDir).multiplyScalar(4).addScaledVector(opsRight, 2.4).setY(3.4), w: 14.5, h: 8.5, fov: 34 };
  } else {
    grid = fx.makeShiftGrid(opsLang, { phoneScale: 0.36, phoneLift: 1.3 });
    grid.group.position.set(Math.sin(132 * DEG) * 1.5, 0.05, Math.cos(132 * DEG) * 1.5);
    grid.group.rotation.set(-Math.PI / 2, 132 * DEG, 0, 'YXZ');
    grid.group.scale.setScalar(2.1);
  }
  scene.add(grid.group);
  scene.add(bodies.group);

  // ---------- post-processing: bloom on lights only ----------
  let composer = null, bloomComposer = null, bloomPass = null, bloomOn = !lite;
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const swapped = new Map(), hiddenObjs = [];
  function setupBloom() {
    const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
    bloomComposer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.HalfFloatType }));
    bloomComposer.renderToScreen = false;
    bloomComposer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(sz.x, sz.y), 0.8, 0.45, 0.0);
    bloomComposer.addPass(bloomPass);
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new ShaderPass(new THREE.ShaderMaterial({
      uniforms: { baseTexture: { value: null }, bloomTexture: { value: bloomComposer.renderTarget2.texture } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D baseTexture, bloomTexture; varying vec2 vUv; void main(){ vec4 b = texture2D(baseTexture, vUv); vec4 g = texture2D(bloomTexture, vUv); gl_FragColor = vec4(b.rgb + g.rgb, b.a); }',
    }), 'baseTexture'));
    composer.addPass(new OutputPass());
  }
  const useBloom = () => bloomOn && composer;
  function darken(o) {
    if (o.userData.glow) return;
    if (o.isMesh) { swapped.set(o, o.material); o.material = darkMat; }
    else if ((o.isPoints || o.isSprite || o.isLine) && o.visible) { o.visible = false; hiddenObjs.push(o); }
  }
  function restore() {
    for (const [o, m] of swapped) o.material = m;
    swapped.clear();
    for (const o of hiddenObjs) o.visible = true;
    hiddenObjs.length = 0;
  }

  // ---------- sizing ----------
  let lastW = 0, lastH = 0, lastR = 0;
  function resize() {
    const w = Math.max(1, Math.round(state.w)), h = Math.max(1, Math.round(state.h)), r = ratio();
    if (w === lastW && h === lastH && r === lastR) return;
    lastW = w; lastH = h; lastR = r;
    renderer.setPixelRatio(r);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, w / 2 - state.cx, h / 2 - state.cy, w, h);
    camera.updateProjectionMatrix();
    if (bloomOn) {
      if (!composer) setupBloom();
      composer.setPixelRatio(r); composer.setSize(w, h);
      bloomComposer.setPixelRatio(r * 0.5); bloomComposer.setSize(w, h);
    }
    const px = renderer.domElement.height / (2 * Math.tan((camera.fov * DEG) / 2));
    snow.material.uniforms.uScale.value = px;
    spray.mat.uniforms.uScale.value = px;
    airport.material.uniforms.uScale.value = px;
  }

  // ---------- timing ----------
  // scenes 0-3 are the apps, 4 the opening shot, 5 Ops Sched; the page's first tab is the opening
  const NS = 6;
  const W = [0, 0, 0, 0, 1, 0];       // how much of each scene is showing
  const tau = [0, 0, 0, 0, 0, 0];     // time since each scene came forward
  let active = -1, tab = -1, deicePhase = -1, t = 0;
  const reducedTau = [3, 11.5, 13.5, 5, 9, 12];
  const sceneOf = (k) => (k === 0 ? 4 : k === 5 ? 5 : k - 1);
  function activate(i) {
    active = i;
    tau[i] = state.reduced ? (Number.isFinite(state.at) ? state.at : reducedTau[i]) : 0;
    if (BOARD[i]) board.setText(...BOARD[i], state.reduced);
    if (i === 2) deicePhase = -1;
  }

  const P = blankPalette(), Pday = blankPalette();
  const camState = { az: VIEWS[0].az, el: VIEWS[0].el, target: VIEWS[0].target.clone() };
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), idQ = new THREE.Quaternion(), flightQ = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  let px = 0, py = 0, skyCss = '', vcx = state.cx, vcy = state.cy, moonFade = 1;
  const nozzle = new THREE.Vector3(), aim = new THREE.Vector3();
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(), lightA = new THREE.Vector3(), lightB = new THREE.Vector3(), yawQ = new THREE.Quaternion();
  const dirAzEl = (v, az, el) => v.set(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG));

  function update(dt) {
    if (state.active !== tab) { tab = state.active; activate(sceneOf(tab)); }
    for (let i = 0; i < NS; i++) {
      const target = i === active ? 1 : 0;
      W[i] = state.reduced ? target : W[i] + (target - W[i]) * (1 - Math.exp(-dt * 1.7));
    }
    if (!state.reduced) { tau[active] += dt; t += dt; }
    const e = W.map(smooth);
    const sum = e.reduce((a, b) => a + b, 0) || 1;
    const n = e.map((x) => x / sum);

    // Legal Till, in a loop: the day goes by and the ring empties (blue, yellow, red); once it is empty
    // the inside of the ring lights up red; then night gives way to the next dawn and the ring fills again
    const DAY = 15, c2 = tau[1] % DAY;
    const reset = smooth(clamp((c2 - 12.2) / 2.4));
    const tod = smooth(clamp(c2 / 7.5));
    dayPalette(Pday, tod);
    if (reset > 0) mixPalette(Pday, [[DAY_END, 1 - reset], [DAY_START, reset]]);
    // the sun climbs from the left of the jet, arcs over it and sets on the right;
    // as it goes down, the moon comes up where the sun rose
    const look = VIEWS[1].az + 180;
    const sT = clamp(tod / 0.86);
    const sunAz = look + lerp(17, -11, sT), sunEl = 11 * Math.sin(Math.PI * sT) - 0.6;
    const mT = smooth(clamp((c2 - 5.8) / 4));
    const moonAz = look + lerp(16, 11, mT), moonEl = lerp(-2, 8.5, mT);
    dirAzEl(sunDir, sunAz, sunEl); dirAzEl(moonDir, moonAz, moonEl);
    // the light comes from whichever is up, steeper than it looks so the shadows stay on the ramp
    // hand over from sun to moon gradually around sunset, and soften the shadow while it swings round
    // never lower than ~14 degrees, so the shadow stays inside the area where it is computed
    dirAzEl(lightA, sunAz, clamp(sunEl * 4.6, 14, 52));
    dirAzEl(lightB, moonAz, clamp(moonEl * 4, 16, 34));
    const handover = smooth((1.5 - sunEl) / 3);
    Pday.key.copy(lightA).lerp(lightB, handover).normalize();
    Pday.shadow *= 1 - 0.85 * Math.sin(Math.PI * handover);
    const fillDay = 1 - smooth(clamp(c2 / 8.2));
    const fill = Math.max(fillDay, reset);
    const alarmOn = smooth(clamp((0.1 - fillDay) / 0.1)) * (1 - reset) * e[1];
    const pulse = state.reduced ? 1 : 0.88 + 0.12 * Math.sin(t * 1.6);
    ring.material.uniforms.uFill.value = fill;
    ring.material.uniforms.uOpacity.value = e[1];
    ring.material.uniforms.uAlarm.value = alarmOn * pulse;
    alarm.material.uniforms.uI.value = alarmOn * pulse;
    alarm.visible = alarmOn > 0.002;
    alarmLight.intensity = lite ? 0 : alarmOn * pulse * 1.4;
    moonFade = 1 - reset;

    // Clean Concept: snow, Type I, Type IV, holdover running
    const t3 = tau[2];
    const snowAmt = smooth(t3 / 4.2);
    const s1 = t3 < 4.5 ? 99 : lerp(LEN * 0.62, -LEN * 0.62, clamp((t3 - 4.5) / 4));
    const s4 = t3 < 8.5 ? 99 : lerp(LEN * 0.62, -LEN * 0.62, clamp((t3 - 8.5) / 4));
    weather.uSnow.value = snowAmt * e[2];
    weather.uSweep1.value = s1; weather.uSweep4.value = s4;
    weather.uFluid1.value = (t3 > 4.5 ? 1 : 0) * e[2];
    weather.uFluid4.value = (t3 > 8.5 ? 1 : 0) * e[2];
    weather.uTime.value = t;
    const phase = t3 < 4.5 ? 0 : t3 < 8.5 ? 1 : t3 < 12.5 ? 2 : 3;
    if (active === 2 && phase !== deicePhase) { deicePhase = phase; board.setText(DEICE[phase], [], state.reduced); }
    // Ops Sched: the board flips through the swap; a still frame shows it approved
    grid.update(tau[5], e[5], dt, state.reduced);
    snow.material.uniforms.uTime.value = t;
    snow.material.uniforms.uOpacity.value = e[2] * (phase === 3 ? 0.7 : 1);
    snow.visible = e[2] > 0.01;
    const sweeping = active === 2 && (phase === 1 || phase === 2) && !state.reduced;
    if (sweeping) {
      const z = phase === 1 ? s1 : s4;
      const overWing = z < 1.2 && z > -2.4;
      const swing = 0.5 + 0.5 * Math.sin(t * 2.6);
      nozzle.set(3.9, 4.6, z + 0.6);
      aim.set(overWing ? lerp(0.3, 3.2, swing) : 0.25, overWing ? lerp(1.75, 1.0, swing) : 1.7, z);
      spray.emit(lite ? 260 : 700, dt, nozzle, aim, phase === 1 ? 0 : 1);
    }
    spray.update(state.reduced ? 0 : dt, 0.02);
    const ru = ramp.userData.uniforms;
    ru.uSnowG.value = snowAmt * e[2];
    ru.uWet.value = Math.max(e[2] * 0.8, e[0] * 0.55, e[4] * 0.6, e[5] * 0.45);
    ru.uOpacity.value = 1 - e[3];
    ramp.visible = e[3] < 0.995;

    // Preferred Routes: the jet takes the published route
    const u = (0.3 + tau[3] / 17) % 1;
    map.progress.value = u;
    map.setOpacity(e[3]);
    const f = e[3];
    if (f > 0.001) {
      const p = map.curve.getPointAt(u), tan = map.curve.getTangentAt(u);
      const sc = lerp(1, 0.8, f);
      m4.lookAt(tmpV.copy(p).add(tan), p, THREE.Object3D.DEFAULT_UP);
      flightQ.setFromRotationMatrix(m4);
      tmpV.copy(p); tmpV.y -= 1.0 * 0.8;
      jet.position.set(0, 0, 0).lerp(tmpV, f);
      jet.quaternion.slerpQuaternions(idQ, flightQ, f);
      jet.scale.setScalar(sc);
    } else { jet.position.set(0, 0, 0); jet.quaternion.identity(); jet.scale.setScalar(1); }
    for (const g of J.gear) g.visible = f < 0.35;

    // board: up in scenes 1 to 3, gone over the chart
    board.update(dt || 0.016);
    // going to the chart, the board fades out by the jet and fades in over the map (it never sweeps across the view)
    const overChart = e[3] > 0.5;
    board.group.position.copy(overChart ? (state.wide ? boardChartWide : boardChartNarrow) : boardHome);
    board.group.scale.setScalar(overChart ? (state.wide ? 6.2 : 4.6) : 1);
    // in the opening shot the board is not there yet: it flips in with ETD Flight Day
    board.setOpacity(smooth(Math.abs(e[3] - 0.5) * 2.5 - 0.25) * (1 - e[4]) * (1 - e[5]));

    // lights
    const night = 1 - smooth((tod - 0.05) / 0.25) * (1 - smooth((tod - 0.75) / 0.2));
    lights.update(t, { nav: clamp(e[0] + e[4] + e[1] * 0.85 + e[3] + e[5]), beacon: clamp(e[0] + e[4] + e[3] + e[5]), strobe: e[3] }, lerp(1, 1.6, f));
    airport.material.uniforms.uOpacity.value = clamp(e[0] + e[4] * 0.9 + e[1] * night * 0.8 + e[2] * 0.25 + e[5] * 0.85) * (1 - e[3]);
    // logo lights wash the fin at night, as on the real aircraft
    const logoLit = clamp(e[4] + e[0] * 0.85 + e[1] * night * 0.6 + e[5] * 0.7) * (1 - e[3]);
    for (const l of logoLights) l.intensity = logoLit * 9;
    airport.visible = airport.material.uniforms.uOpacity.value > 0.01;

    // sky and light
    mixPalette(P, [[NIGHT, n[0]], [Pday, n[1]], [SNOW, n[2]], [CHART, n[3]], [INTRO, n[4]], [OPS, n[5]]]);
    hemi.color.copy(P.sky); hemi.groundColor.copy(P.ground); hemi.intensity = P.hemi;
    key.color.copy(P.keyCol); key.intensity = P.keyInt;
    key.shadow.intensity = P.shadow;
    key.target.position.copy(jet.position);
    key.position.copy(jet.position).addScaledVector(P.key, 30);
    scene.environmentIntensity = P.env;
    renderer.toneMappingExposure = P.exposure;
    envAge++;
    refreshEnv(P, false);
    const css = ['top', 'mid', 'hor', 'low'].map((k) => '#' + P[k].getHexString()).join(',');
    if (css !== skyCss) {
      skyCss = css;
      const [a, b, c, d] = css.split(',');
      sky.style.setProperty('--sky-top', a); sky.style.setProperty('--sky-mid', b);
      sky.style.setProperty('--sky-hor', c); sky.style.setProperty('--sky-low', d);
    }

    // camera: blend the four views, then a little life (drift, pointer, scroll)
    // opening: hold on the ETD logo, then pull back slowly until the whole jet is on its stand
    const zi = smooth(clamp((tau[4] - 0.8) / 6.8));
    const vo = VIEWS[4];
    vo.az = lerp(90, 50, zi); vo.el = lerp(2, 8, zi);
    vo.target.set(0, lerp(logoAt.y, 2.5, zi), lerp(logoAt.z, -0.3, zi));
    vo.w = Math.exp(lerp(Math.log(1.7), Math.log(12), zi)); vo.h = vo.w * 0.72;

    let az = 0, el = 0, ld = 0, fov = 0;
    camState.target.set(0, 0, 0);
    const aspect = state.w / state.h;
    const wFrac = state.wFrac || 0.52, hFrac = state.hFrac || 0.8;
    for (let i = 0; i < NS; i++) {
      const v = VIEWS[i];
      const tanH = Math.tan((v.fov * DEG) / 2);
      const hf = v.full ? (state.hFracFull || hFrac) : hFrac;
      const d = Math.max(v.h / (2 * tanH * hf), v.w / (2 * tanH * aspect * wFrac));
      az += v.az * n[i]; el += v.el * n[i]; ld += Math.log(d) * n[i]; fov += v.fov * n[i];
      camState.target.addScaledVector(v.target, n[i]);
    }
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov = fov; camera.updateProjectionMatrix();
      const pxs = renderer.domElement.height / (2 * Math.tan((fov * DEG) / 2));
      snow.material.uniforms.uScale.value = pxs; spray.mat.uniforms.uScale.value = pxs; airport.material.uniforms.uScale.value = pxs;
    }
    if (!state.reduced) {
      px += (state.px - px) * (1 - Math.exp(-dt * 3)); py += (state.py - py) * (1 - Math.exp(-dt * 3));
      const calm = 1 - n[4] * (1 - zi) * 0.85;   // keep the close-up on the logo steady
      az += (Math.sin(t * 0.09) * 3 + px * 3 + (state.sub - 0.5) * 7 * (1 - n[3])) * calm;
      el += py * 1.5 * calm;
    }
    const dist = Math.exp(ld);
    camera.position.set(
      camState.target.x + Math.sin(az * DEG) * Math.cos(el * DEG) * dist,
      camState.target.y + Math.sin(el * DEG) * dist,
      camState.target.z + Math.cos(az * DEG) * Math.cos(el * DEG) * dist);
    // follow the framing smoothly when the text panel changes size
    const k = state.reduced ? 1 : 1 - Math.exp(-dt * 5);
    const cyGoal = lerp(state.cy, state.cyFull ?? state.cy, n[3]);
    vcx += (state.cx - vcx) * k; vcy += (cyGoal - vcy) * k;
    camera.setViewOffset(state.w, state.h, state.w / 2 - vcx, state.h / 2 - vcy, state.w, state.h);
    camera.lookAt(camState.target);
    bodies.update(camera.position, sunDir, Pday.keyCol, e[1] * smooth((sunEl + 1) / 2.5), moonDir, e[1] * moonFade * smooth((moonEl + 1.5) / 2.5), smooth(sunEl / 9));
    // on the ramp the board stands upright facing the camera; over the chart it also tips back towards it
    yawQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(camera.position.x - board.group.position.x, camera.position.z - board.group.position.z));
    board.group.quaternion.slerpQuaternions(yawQ, camera.quaternion, overChart ? 1 : 0);
  }

  function render() {
    resize();
    if (useBloom()) {
      scene.traverse(darken);
      bloomComposer.render();
      restore();
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  // ---------- loop, paused when the hero is off screen ----------
  let warmRun = 0, bestDt = 1e9, last = performance.now(), lastChanged = -1, slow = 0, frames = 0, statT = 0, statN = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last;
    const dt = Math.min(0.05, raw / 1000); last = now;
    if (!state.visible || document.hidden) return;
    if (state.reduced) {
      // still scene: draw only when something changed
      if (state.changed === lastChanged && !board.busy && frames > 3) return;
      lastChanged = state.changed;
      update(0); frames++;
      render();
      if (frames > 3) document.documentElement.dataset.heroReady = '1';
      return;
    }
    if (state.hold) {
      // behind the opening logo: draw, but keep the clock at zero until frames come at a steady pace
      update(0); render(); frames++;
      // steady = several frames in a row close to the fastest one seen, whatever the device's pace
      if (frames > 3) bestDt = Math.min(bestDt, raw);
      warmRun = frames > 3 && raw < bestDt * 1.6 + 4 ? warmRun + 1 : 0;
      if (warmRun >= 6 && frames > 12 && state.onWarm) state.onWarm();
      return;
    }
    update(dt); render(); frames++;
    // keep it smooth: lower the resolution, then drop the bloom, if frames run long
    statT += dt; statN++;
    if (statT > 2 && frames > 120) {
      const avg = statT / statN;
      if (avg > 1 / 45) {
        slow++;
        if (quality > 0.7) quality -= 0.15;
        else if (bloomOn) { bloomOn = false; }
      }
      statT = 0; statN = 0;
    }
  }
  tab = state.active; activate(sceneOf(tab));
  update(0);
  refreshEnv(P, true);
  {
    const hid = [];
    scene.traverse((o) => { if (!o.visible) { o.visible = true; hid.push(o); } });
    renderer.compile(scene, camera);
    if (composer) { scene.traverse(darken); renderer.compile(scene, camera); restore(); }
    for (const o of hid) o.visible = false;
  }
  render();
  requestAnimationFrame(frame);
}
