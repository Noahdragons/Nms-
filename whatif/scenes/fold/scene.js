// "What if you folded a piece of paper 42 times?" — silly blocky 3D. Every frame is a pure function of t.
// Scenes: `city` (metres: Dave's desk in a plaza, a 30-floor block, the tallest tower, a 1.2 km record road),
// `macro` (millimetres: the paper edge), `space` (kilometres: Earth, the ISS, the Moon) and `gal` (the Milky Way).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeCaptions, show } from '/lib/captions.js';

const W = 1080, H = 1920;
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const smooth = (a, b, x) => ease((x - a) / (b - a));
const sub = (t, a, b) => clamp01((t - a) / (b - a));
const backOut = (x) => { x = clamp01(x); const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const d2r = THREE.MathUtils.degToRad;
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let seed = 1234;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
  const l = (a, b, k) => a + (b - a) * k;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x, y, z, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { s += a * vnoise(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/fold/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  folded: wAt('hook', 'folded'), fortyTwo: wAt('hook', 'forty'),
  base: L.base.start - 0.08, doubles: wAt('base', 'doubles'),
  f7: L.f7.start - 0.08, notebook: wAt('f7', 'notebook'),
  f15: L.f15.start - 0.08, taller: wAt('f15', 'taller'),
  f20: L.f20.start - 0.08, f20b: wAt('f20', 'thirty'),
  f23: L.f23.start - 0.08, tallest: wAt('f23', 'tallest'),
  f30: L.f30.start - 0.08, space: wAt('f30', 'space'), at32: L.f30.words[6].s, station: wAt('f30', 'station'),
  f42: L.f42.start - 0.08, moon: wAt('f42', 'moon'),
  catch: L.catch.start - 0.08,
  strip: L.strip.start - 0.08, stripW: wAt('strip', 'strip'), milky: wAt('strip', 'milky'), wide: wAt('strip', 'wide'),
  record: L.record.start - 0.08, twelve: wAt('record', 'twelve'), student: wAt('record', 'student'), km: wAt('record', 'kilometer'),
  end: L.end.start - 0.08, try: wAt('end', 'try'), eight: wAt('end', 'eight'),
  outro: L.outro.start - 0.08,
};
const BONK1 = 0.42;

// ---------- the fold schedule ----------
const ticks = [];
const seg = (a, b, n0, n1) => { for (let n = n0 + 1; n <= n1; n++) ticks.push({ t: a + (b - a) * (n - n0 - 1) / Math.max(1, n1 - n0 - 1), n }); };
ticks.push({ t: T.doubles, n: 1 });
seg(T.f7 + 0.15, T.notebook - 0.05, 1, 7);
seg(T.f15 + 0.05, T.taller - 0.15, 7, 15);
seg(T.f20 + 0.05, T.f20 + 0.6, 15, 20);
seg(T.f23 + 0.05, T.f23 + 0.6, 20, 23);
seg(T.f30 + 0.05, T.space - 0.2, 23, 30);
seg(T.at32, T.at32 + 0.35, 30, 32);
seg(T.f42 + 0.1, T.moon - 0.2, 32, 42);
function foldsAt(t) { let n = 0, tt = -1; for (const k of ticks) if (t >= k.t) { n = k.n; tt = k.t; } return { n, tt }; }
const nVis = (t) => { const { n, tt } = foldsAt(t); if (n === 0) return 0; const prev = foldsAt(tt - 1e-4).n; return lerp(prev, n, ease((t - tt) / 0.16)); };
const thick = (n) => 1e-4 * Math.pow(2, n); // metres
function fmt(m) {
  if (m < 0.01) return `${(m * 1000).toFixed(1)} mm`;
  if (m < 1) return `${(m * 100).toFixed(1)} cm`;
  if (m < 1000) return `${m.toFixed(m < 10 ? 1 : 0)} m`;
  return `${Math.round(m / 1000).toLocaleString('en-US')} km`;
}

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const box = new THREE.BoxGeometry(1, 1, 1);
function addBox(parent, mat, sx, sy, sz, x, y, z, shadows = true) {
  const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = shadows; m.receiveShadow = shadows; parent.add(m); return m;
}
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
})();
// paper: white with faint sheet lines
const paperTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 4) { g.fillStyle = `rgba(150,140,120,${0.08 + 0.1 * hash(y, 2)})`; g.fillRect(0, y, 64, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
const paperMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: paperTex, emissive: 0x2a2a2a });
const paperFlat = new THREE.MeshLambertMaterial({ color: 0xfbfaf5, emissive: 0x303030 });

// =====================================================================
// CITY (metres; north = -z)
// =====================================================================
const city = new THREE.Scene();
city.fog = new THREE.Fog(0xb8cde6, 400, 3000);
const cam = new THREE.PerspectiveCamera(55, W / H, 0.02, 12000);
const skyU = { sunDir: { value: new THREE.Vector3(0.4, 0.55, 0.7).normalize() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 sunDir; varying vec3 p;
    void main(){ vec3 d = normalize(p); float h = d.y;
      vec3 c = mix(vec3(.74,.84,.95), vec3(.36,.6,.92), smoothstep(-0.02, 0.2, h)); c = mix(c, vec3(.14,.34,.78), smoothstep(0.2, 0.8, h));
      float sd = max(dot(d, sunDir), 0.); c += vec3(1., .95, .85) * smoothstep(0.9994, 0.9996, sd) * 5. + vec3(1., .85, .6) * pow(sd, 300.) * 0.8;
      gl_FragColor = vec4(c, 1.); }`,
}));
city.add(sky);
const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x5a5048, 1.0);
const sunLight = new THREE.DirectionalLight(0xfff0dc, 2.6);
sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048); sunLight.shadow.bias = -0.0004;
city.add(hemi, sunLight, sunLight.target);
function setShadow(s, near = 1, far = 4000) { const c = sunLight.shadow.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = near; c.far = far; c.updateProjectionMatrix(); }

addBox(city, new THREE.MeshLambertMaterial({ color: 0x6f6c68 }), 8000, 2, 8000, 0, -1, 0, false).receiveShadow = true;
const plazaMat = new THREE.MeshLambertMaterial({ color: 0xc9b99a });
addBox(city, plazaMat, 70, 0.1, 70, 0, 0.05, 0, false).receiveShadow = true;
for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) addBox(city, new THREE.MeshLambertMaterial({ color: (i + j) & 1 ? 0xd8c8a8 : 0xbfae8e }), 4.6, 0.12, 4.6, i * 5, 0.06, j * 5, false).receiveShadow = true;
function facadeTex(hue) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = `hsl(${hue},${30 + rand() * 25}%,${62 + rand() * 14}%)`; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 16) for (let x = 3; x < 64; x += 12) { g.fillStyle = `hsl(${200 + rand() * 20},${35 + rand() * 20}%,${30 + rand() * 18}%)`; g.fillRect(x, y, 8, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t;
}
const facades = [10, 30, 200, 160, 280, 350, 45].map(facadeTex);
const roofMat = new THREE.MeshLambertMaterial({ color: 0x5c5d66 });
function building(x, z, w, d, h, floorsH = 3.3, fi = null) {
  const map = facades[fi ?? Math.floor(rand() * facades.length)].clone(); map.repeat.set(Math.max(1, Math.round(w / 6)), h / (floorsH * 8 / 8) / 8); map.needsUpdate = true;
  addBox(city, new THREE.MeshLambertMaterial({ map }), w, h, d, x, h / 2, z);
  addBox(city, roofMat, w + 0.6, 0.8, d + 0.6, x, h + 0.4, z);
}
const BL = 46;
for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
  for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = i * BL + ox * 9, z = j * BL + oz * 9;
    if (Math.abs(x) < 60 && Math.abs(z) < 60) continue;
    if (Math.abs(x + 260) < 70 && Math.abs(z + 300) < 70) continue;
    if (Math.abs(x - 600) < 80 && z > -100) continue;
    if (rand() < 0.1) continue;
    building(x, z, 14 - rand() * 3, 14 - rand() * 3, 10 + rand() * 30 + Math.max(0, 50 - Math.hypot(x, z) / 8) * rand());
  }
}
// the 30-floor block beside the plaza (30 × 3.3 m ≈ 100 m)
building(-42, -14, 24, 22, 99, 3.3, 2);
// the tallest skyscraper (828 m), stepped
const towerMat = new THREE.MeshLambertMaterial({ color: 0xb8c6d4, emissive: 0x101820 });
const TOWER = new THREE.Vector3(-260, 0, -300);
{
  let y = 0;
  for (const [w, h] of [[70, 160], [56, 150], [44, 140], [32, 120], [22, 90], [14, 60], [8, 40]]) { addBox(city, towerMat, w, h, w, TOWER.x, y + h / 2, TOWER.z); y += h; }
  addBox(city, towerMat, 3, 828 - y, 3, TOWER.x, y + (828 - y) / 2, TOWER.z);
}
// clouds
const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a6a70 });
for (let i = 0; i < 40; i++) {
  const g = new THREE.Group(); g.position.set((hash(i, 1) - 0.5) * 3000, 900 + hash(i, 2) * 700, (hash(i, 3) - 0.5) * 3000); city.add(g);
  for (let k = 0; k < 5; k++) addBox(g, cloudMat, 60 + hash(i, k) * 80, 25 + hash(i, k + 9) * 20, 50 + hash(i, k + 4) * 60, (k - 2) * 40, hash(i, k + 2) * 15, hash(i, k + 7) * 30, false);
}
// lamp posts in the plaza
const poleMat = new THREE.MeshLambertMaterial({ color: 0x30323c });
for (const [x, z] of [[-14, -10], [14, -10], [-14, 12], [14, 12]]) { addBox(city, poleMat, 0.2, 4.5, 0.2, x, 2.25, z); addBox(city, new THREE.MeshLambertMaterial({ color: 0xfff6d8, emissive: 0x777060 }), 0.7, 0.3, 0.7, x, 4.6, z); }
// a tree or two
for (const [x, z] of [[-9, 6], [10, 4], [-6, -12]]) { addBox(city, new THREE.MeshLambertMaterial({ color: 0x6a4a30 }), 0.4, 2.4, 0.4, x, 1.2, z); addBox(city, new THREE.MeshLambertMaterial({ color: 0x4caf50 }), 2.6, 2.2, 2.6, x, 3.2, z); }

// people
function person(shirtCol, skinCol, hairCol = 0x3a2416) {
  const g = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: shirtCol }), pants = new THREE.MeshLambertMaterial({ color: 0x23284a }), sk = new THREE.MeshLambertMaterial({ color: skinCol });
  const hips = new THREE.Group(); hips.position.y = 0.85; g.add(hips);
  const legL = new THREE.Group(); legL.position.set(-0.13, 0, 0); addBox(legL, pants, 0.24, 0.85, 0.28, 0, -0.42, 0); addBox(legL, new THREE.MeshLambertMaterial({ color: 0x222222 }), 0.26, 0.1, 0.36, 0, -0.82, 0.04); hips.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.13, 0, 0); addBox(legR, pants, 0.24, 0.85, 0.28, 0, -0.42, 0); addBox(legR, new THREE.MeshLambertMaterial({ color: 0x222222 }), 0.26, 0.1, 0.36, 0, -0.82, 0.04); hips.add(legR);
  const torso = new THREE.Group(); hips.add(torso);
  addBox(torso, shirt, 0.6, 0.72, 0.34, 0, 0.36, 0);
  const head = new THREE.Group(); head.position.set(0, 0.76, 0); torso.add(head);
  addBox(head, sk, 0.46, 0.46, 0.44, 0, 0.23, 0);
  addBox(head, new THREE.MeshLambertMaterial({ color: hairCol }), 0.5, 0.12, 0.48, 0, 0.49, -0.01);
  const white = new THREE.MeshBasicMaterial({ color: 0xe2e2e2 }), black = new THREE.MeshBasicMaterial({ color: 0x15151f });
  const eyes = [];
  for (const sx of [-0.11, 0.11]) {
    const e = new THREE.Group(); e.position.set(sx, 0.28, 0.225); head.add(e);
    addBox(e, white, 0.13, 0.14, 0.01, 0, 0, 0, false); const p = addBox(e, black, 0.06, 0.07, 0.012, 0, -0.01, 0.003, false);
    eyes.push({ e, p });
  }
  const brows = [-0.11, 0.11].map((sx) => addBox(head, new THREE.MeshBasicMaterial({ color: hairCol }), 0.14, 0.03, 0.02, sx, 0.39, 0.225, false));
  const mouth = addBox(head, new THREE.MeshBasicMaterial({ color: 0x5a1a1a }), 0.16, 0.04, 0.02, 0, 0.11, 0.225, false);
  const armL = new THREE.Group(); armL.position.set(-0.38, 0.66, 0); addBox(armL, shirt, 0.17, 0.62, 0.2, 0, -0.28, 0); addBox(armL, sk, 0.15, 0.14, 0.18, 0, -0.65, 0); torso.add(armL);
  const armR = new THREE.Group(); armR.position.set(0.38, 0.66, 0); addBox(armR, shirt, 0.17, 0.62, 0.2, 0, -0.28, 0); addBox(armR, sk, 0.15, 0.14, 0.18, 0, -0.65, 0); torso.add(armR);
  city.add(g);
  const P = { g, hips, torso, head, armL, armR, legL, legR, mouth, eyes, brows, sk, skin0: new THREE.Color(skinCol) };
  P.reset = () => {
    g.rotation.set(0, 0, 0); hips.position.y = 0.85; torso.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    for (const a of [armL, armR, legL, legR]) a.rotation.set(0, 0, 0);
    face(P, 0); sk.color.copy(P.skin0);
  };
  return P;
}
// face: 0 neutral, 1 shocked, 2 smug, 3 straining, 4 dizzy
function face(P, mode, k = 1) {
  const [l, r] = P.eyes;
  for (const { e, p } of P.eyes) { e.scale.set(1, 1, 1); p.scale.set(0.06, 0.07, 0.012); p.position.set(0, -0.01, 0.003); e.rotation.z = 0; }
  P.brows.forEach((b, i) => { b.position.y = 0.39; b.rotation.z = 0; });
  P.mouth.scale.set(0.16, 0.04, 0.02); P.mouth.position.y = 0.11; P.mouth.rotation.z = 0;
  if (mode === 1) { for (const { e, p } of P.eyes) { e.scale.set(1 + 0.4 * k, 1 + 0.5 * k, 1); p.scale.set(0.045, 0.05, 0.012); } P.brows.forEach((b) => { b.position.y = 0.39 + 0.06 * k; }); P.mouth.scale.set(0.14, 0.04 + 0.12 * k, 0.02); P.mouth.position.y = 0.1; }
  if (mode === 2) { P.brows[0].position.y = 0.43; P.brows[0].rotation.z = 0.25; P.brows[1].rotation.z = -0.1; l.e.scale.y = 0.6; r.e.scale.y = 0.45; P.mouth.rotation.z = 0.25; P.mouth.scale.x = 0.18; }
  if (mode === 3) { for (const { e } of P.eyes) e.scale.set(1.1, 0.15, 1); P.brows[0].rotation.z = -0.4; P.brows[1].rotation.z = 0.4; P.brows.forEach((b) => { b.position.y = 0.35; }); P.mouth.scale.set(0.22, 0.07, 0.02); }
  if (mode === 4) { for (const { e } of P.eyes) { e.rotation.z = 0.785; e.scale.set(1, 0.3, 1); } P.mouth.scale.set(0.12, 0.09, 0.02); }
}
const dave = person(0xe23b3b, 0xd79a6a);
// desk + chair
const desk = new THREE.Group(); city.add(desk);
const woodMat = new THREE.MeshLambertMaterial({ color: 0xa8774a });
addBox(desk, woodMat, 1.5, 0.06, 0.75, 0, 0.75, 0);
for (const [x, z] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) addBox(desk, woodMat, 0.06, 0.72, 0.06, x, 0.36, z);
const lamp = new THREE.Group(); lamp.position.set(-0.55, 0.78, -0.2); desk.add(lamp);
addBox(lamp, new THREE.MeshLambertMaterial({ color: 0x2f6fd8 }), 0.14, 0.03, 0.14, 0, 0.015, 0); addBox(lamp, new THREE.MeshLambertMaterial({ color: 0x2f6fd8 }), 0.03, 0.34, 0.03, 0, 0.18, 0); addBox(lamp, new THREE.MeshLambertMaterial({ color: 0x2f6fd8 }), 0.2, 0.08, 0.12, 0.06, 0.36, 0.02);
const mug = addBox(desk, new THREE.MeshLambertMaterial({ color: 0xffc53d }), 0.08, 0.1, 0.08, 0.6, 0.83, -0.15);
const notebook = new THREE.Group(); notebook.position.set(-0.22, 0.78, 0.16); desk.add(notebook);
addBox(notebook, new THREE.MeshLambertMaterial({ color: 0xe84a5f }), 0.21, 0.0128, 0.297, 0, 0.0064, 0);
addBox(notebook, paperFlat, 0.2, 0.011, 0.29, 0.006, 0.0064, 0);
const chair = new THREE.Group(); chair.position.set(0, 0, -0.62); city.add(chair);
const chairMat = new THREE.MeshLambertMaterial({ color: 0x33363f });
addBox(chair, chairMat, 0.5, 0.06, 0.5, 0, 0.47, 0); addBox(chair, chairMat, 0.5, 0.6, 0.06, 0, 0.8, -0.24);
for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) addBox(chair, chairMat, 0.04, 0.47, 0.04, x, 0.235, z);
// the paper column (grows out of the desk)
const column = new THREE.Mesh(box, paperMat); column.castShadow = true; column.receiveShadow = true; city.add(column);
const sheet = new THREE.Mesh(box, paperFlat); sheet.scale.set(0.21, 0.001, 0.297); city.add(sheet); // a single sheet in Dave's hands
const chunk = new THREE.Mesh(box, paperMat); city.add(chunk); // the small folded wad for the ending
// sweat and dizzy stars
const sweat = []; for (let i = 0; i < 8; i++) { sweat.push(addBox(city, new THREE.MeshBasicMaterial({ color: 0x7cc8ff }), 0.05, 0.07, 0.05, 0, -10, 0, false)); }
const dizzy = []; for (let i = 0; i < 5; i++) { dizzy.push(addBox(city, new THREE.MeshBasicMaterial({ color: 0xffd23f }), 0.09, 0.09, 0.03, 0, -10, 0, false)); }

// the record road (far east), 1.2 km of paper
const RX = 3000;
addBox(city, new THREE.MeshLambertMaterial({ color: 0x5fa84c }), 300, 0.2, 1500, RX, 0.1, -650, false).receiveShadow = true;
addBox(city, new THREE.MeshLambertMaterial({ color: 0x55565c }), 8, 0.24, 1400, RX, 0.12, -650, false).receiveShadow = true;
for (let z = 0; z > -1300; z -= 20) addBox(city, new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }), 0.2, 0.26, 3, RX, 0.13, z - 5, false);
for (let z = 0; z > -1300; z -= 40) for (const dx of [-5.5, 5.5]) { addBox(city, poleMat, 0.18, 4, 0.18, RX + dx, 2, z); addBox(city, new THREE.MeshLambertMaterial({ color: 0xfff6d8, emissive: 0x555040 }), 0.5, 0.25, 0.5, RX + dx, 4.1, z); }
for (let i = 0; i < 70; i++) { const x = RX + (hash(i, 1) < 0.5 ? -1 : 1) * (16 + hash(i, 2) * 90), z = -hash(i, 3) * 1350; addBox(city, new THREE.MeshLambertMaterial({ color: 0x6a4a30 }), 0.5, 3, 0.5, x, 1.5, z); addBox(city, new THREE.MeshLambertMaterial({ color: [0x4caf50, 0x3f9a3a, 0x66bb4a][i % 3] }), 4, 3.6, 4, x, 4.6, z); }
const STRIP_LEN = 1219;
const strip = addBox(city, paperFlat, 0.45, 0.02, STRIP_LEN, RX, 0.26, -STRIP_LEN / 2 - 1.2, false); strip.receiveShadow = true;
const recStack = addBox(city, paperMat, 0.45, 0.41, 0.45, RX - 0.1, 0.2 + 0.25, 0.4);
const student = person(0x7a4fd8, 0x8d5a3b, 0x1a1210);
const backpack = addBox(student.torso, new THREE.MeshLambertMaterial({ color: 0xffc21a }), 0.5, 0.55, 0.2, 0, 0.36, -0.27);
const friends = [person(0x22c55e, 0xe8b58c, 0x8a5a2a), person(0x3b82f6, 0xc68a5a), person(0xff7a3d, 0x5c3a28)];

// =====================================================================
// MACRO (millimetres): the edge of one sheet next to a ruler
// =====================================================================
const macro = new THREE.Scene();
macro.background = new THREE.Color(0x2b2238);
const mcam = new THREE.PerspectiveCamera(40, W / H, 0.01, 500);
macro.add(new THREE.HemisphereLight(0xfff4e0, 0x403040, 1.2));
const mKey = new THREE.DirectionalLight(0xffffff, 2.2); mKey.position.set(-3, 6, 5); macro.add(mKey);
addBox(macro, new THREE.MeshLambertMaterial({ color: 0xa8774a }), 60, 2, 40, 0, -1, 0, false);
const mSheets = [];
for (let i = 0; i < 2; i++) mSheets.push(addBox(macro, new THREE.MeshLambertMaterial({ color: i ? 0xf3f0e6 : 0xfbfaf5, emissive: 0x222222 }), 30, 0.1, 20, 4, 0.05 + i * 0.1, -6, false));
const ruler = new THREE.Group(); ruler.position.set(-11.8, 0, 3.6); macro.add(ruler);
addBox(ruler, new THREE.MeshLambertMaterial({ color: 0xffd23f }), 0.6, 2.2, 1.2, 0, 1.1, 0, false);
for (let i = 0; i <= 20; i++) { const mm = i * 0.1; addBox(ruler, new THREE.MeshBasicMaterial({ color: 0x1b1f3a }), i % 10 === 0 ? 0.5 : i % 5 === 0 ? 0.35 : 0.22, 0.012, 0.02, 0.32, mm + 0.006, 0.61, false); }

// =====================================================================
// SPACE (kilometres)
// =====================================================================
const space = new THREE.Scene();
const scam = new THREE.PerspectiveCamera(45, W / H, 0.005, 3e6);
{
  const pos = []; for (let i = 0; i < 7000; i++) { const v = new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(2.5e6); pos.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  space.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false })));
}
const sKey = new THREE.DirectionalLight(0xfff4e6, 2.4); sKey.position.set(1, 0.4, 0.8); space.add(sKey);
space.add(new THREE.AmbientLight(0x3a4466, 0.5));
function earthTexture() {
  const w = 1024, h = 512; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = i / w * Math.PI * 2, lat = (0.5 - j / h) * Math.PI;
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const n = fbm(x * 1.8 + 5, y * 1.8 + 1, z * 1.8 + 3, 5);
    const cl = clamp01((fbm(x * 3 + 20, y * 6 + 7, z * 3 + 11) - 0.5) * 3.5);
    let r, gg, b;
    if (Math.abs(y) > 0.9 + (n - 0.5) * 0.1) { r = 235; gg = 240; b = 250; }
    else if (n > 0.53) { const m = clamp01((n - 0.53) * 5); r = 70 + m * 90; gg = 125 + m * 25; b = 60; }
    else { const d = clamp01((0.53 - n) * 5); r = 20 - d * 10; gg = 75 - d * 30; b = 155 - d * 35; }
    img.data.set([lerp(r, 245, cl), lerp(gg, 248, cl), lerp(b, 255, cl), 255], (j * w + i) * 4);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const RE = 6371, RM = 1737, DM = 384400;
const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, 128, 64), new THREE.MeshLambertMaterial({ map: earthTexture() }));
earth.rotation.z = 0.3; space.add(earth);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.016, 96, 48), new THREE.ShaderMaterial({
  transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); v = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  uniforms: { k: { value: 1 } },
  fragmentShader: 'uniform float k; varying vec3 n; varying vec3 v; void main(){ float f = pow(1. - abs(dot(n, v)), 3.); gl_FragColor = vec4(0.35,0.6,1.0,1.) * f * 2.2 * k; }',
}));
earth.add(atmo);
const moonTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b9b7b0'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) { const x = hash(i, 1) * 512, y = hash(i, 2) * 256, r = 3 + hash(i, 3) ** 2 * 26; g.fillStyle = `rgba(80,80,90,${0.25 + hash(i, 4) * 0.3})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(x - r * 0.2, y - r * 0.2, r * 0.7, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const moon = new THREE.Mesh(new THREE.SphereGeometry(RM, 96, 48), new THREE.MeshLambertMaterial({ map: moonTex }));
space.add(moon);
const sColumn = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: 0xffffff, map: paperTex, emissive: 0x777777 })); space.add(sColumn);
const spaceLine = new THREE.Mesh(new THREE.TorusGeometry(RE + 100, 0.6, 6, 720), new THREE.MeshBasicMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.8 }));
spaceLine.rotation.y = Math.PI / 2; space.add(spaceLine);
// the ISS, blocky
const iss = new THREE.Group(); space.add(iss);
{
  const k = 0.001; // metres → km
  const grey = new THREE.MeshLambertMaterial({ color: 0xd8d8d8 }), panel = new THREE.MeshLambertMaterial({ color: 0x2a3e8a, emissive: 0x0a1030 }), gold = new THREE.MeshLambertMaterial({ color: 0xd8b45a });
  addBox(iss, grey, 100 * k, 3 * k, 3 * k, 0, 0, 0, false);
  addBox(iss, gold, 4 * k, 4 * k, 45 * k, 0, 0, 0, false);
  addBox(iss, grey, 5 * k, 5 * k, 14 * k, 0, 0, 22 * k, false);
  for (const x of [-44, -32, 32, 44]) for (const s of [-1, 1]) addBox(iss, panel, 11 * k, 0.4 * k, 34 * k, x * k, 0, s * 19 * k, false);
  const win = addBox(iss, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 0.8) }), 2 * k, 2 * k, 0.3 * k, 0, 0, 29.2 * k, false);
}
const issAlt = 420;

// =====================================================================
// GALAXY
// =====================================================================
const gal = new THREE.Scene();
const gcam = new THREE.PerspectiveCamera(45, W / H, 0.1, 5000);
{
  const pos = []; for (let i = 0; i < 4000; i++) { const v = new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(3000); pos.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  gal.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false })));
}
const galaxy = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vp; void main(){ vp = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vp;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){ float r = length(vp) / 50.; float a = atan(vp.y, vp.x);
      float arms = pow(0.5 + 0.5 * cos(2. * (a - 2.6 * log(r + 0.05))), 3.);
      float disc = exp(-r * 2.6) * smoothstep(1.15, 0.7, r);
      float dust = 0.6 + 0.4 * n(vp * 0.6) ;
      float bulge = exp(-r * r * 60.) * 1.1;
      float sp = step(0.985, h(floor(vp * 4.))) * disc * 2.;
      vec3 c = vec3(0.55, 0.7, 1.0) * disc * (0.2 + 1.0 * arms) * dust + vec3(1.0, 0.85, 0.6) * bulge + vec3(1.) * sp;
      gl_FragColor = vec4(c, 1.); }`,
}));
gal.add(galaxy);
const gStrip = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.3) })); gal.add(gStrip);
const youDot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd23f, blending: THREE.AdditiveBlending, depthWrite: false })); gal.add(youDot);

// =====================================================================
// post + overlays
// =====================================================================
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
const rp = new RenderPass(city, cam); composer.addPass(rp);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.4, 0.5, 0.9); composer.addPass(bloom);
composer.addPass(new OutputPass());
const v3 = new THREE.Vector3();
let tagQ = null;
function placeTag(el, worldPos, vis, c, dx = 30, dy = 0) {
  if (tagQ) { tagQ.push([el, worldPos.clone(), vis, c, dx, dy]); return; }
  c.updateMatrixWorld(); v3.copy(worldPos).project(c);
  el.style.left = `${(v3.x * 0.5 + 0.5) * W + dx}px`; el.style.top = `${(-v3.y * 0.5 + 0.5) * H + dy}px`;
  el.style.opacity = v3.z < 1 ? vis : 0;
}
const shake = (t, amt, f = 23) => [amt * (Math.sin(t * f) + 0.5 * Math.sin(t * f * 2.3 + 1)), amt * (Math.cos(t * f * 1.1) + 0.5 * Math.sin(t * f * 1.9))];
const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF YOU FOLDED PAPER <span class="y">42 TIMES?</span>'],
  [T.base, 'EVERY FOLD <span class="y">DOUBLES</span> IT'],
  [T.f30, 'NEXT STOP: <span class="blue">SPACE</span>'],
  [T.catch, 'THE <span class="red">CATCH</span>'],
  [T.record, 'THE <span class="y">REAL</span> RECORD'],
  [T.end, 'YOUR <span class="y">TURN</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
const TAGS = ['tagPaper', 'tagBook', 'tagDave', 'tagStack', 'tagBldg', 'tagTower', 'tagSpace', 'tagISS', 'tagMoon', 'tagStrip', 'tagRoll'];
const DESK_TOP = 0.78;

function placeColumn(h, wScale = 1) {
  const w = Math.max(0.21, h / 45) * wScale, d = Math.max(0.297, h / 45 * 1.41) * wScale;
  column.scale.set(w, Math.max(h, 1e-5), d); column.position.set(0.12, DESK_TOP + h / 2, 0.14);
  paperTex.repeat.set(1, 1);
}
function seatDave(k = 0) { // sitting at the desk, facing +z
  dave.reset(); dave.g.position.set(0, 0, -0.62); dave.hips.position.y = 0.52;
  dave.legL.rotation.x = dave.legR.rotation.x = -1.45; dave.torso.rotation.x = 0.05;
}

window.renderAt = (t) => {
  for (const id of TAGS) $(id).style.opacity = 0;
  $('flash').style.opacity = 0; $('note').style.opacity = 0;
  bloom.strength = 0.35;
  column.visible = false; sheet.visible = false; chunk.visible = false;
  for (const s of sweat) s.position.y = -10; for (const s of dizzy) s.position.y = -10;
  student.g.visible = false; friends.forEach((f) => { f.g.visible = false; });
  dave.g.visible = true; chair.position.set(0, 0, -0.62); chair.rotation.set(0, 0, 0);
  const nv = nVis(t), hNow = thick(nv);

  const isTeaser = t < T.folded - 0.05;
  const isMacro = t >= T.base && t < T.f7;
  const isSpace = (t >= T.f30 && t < T.catch) || isTeaser;
  const isGal = t >= T.strip && t < T.record;

  if (isMacro) {
    // ===================== MACRO =====================
    rp.scene = macro; rp.camera = mcam; renderer.toneMappingExposure = 1.0;
    const k = ease(sub(t, T.base, T.f7));
    mcam.position.set(lerp(-7.2, -7.9, k), 0.16, lerp(9.5, 8.5, k)); mcam.lookAt(-10.4, 0.2, 4); mcam.fov = 40; mcam.updateProjectionMatrix();
    const fk = ease(sub(t, T.doubles - 0.05, T.doubles + 0.3));
    mSheets[1].visible = fk > 0;
    // the top half flips over onto the bottom: rotate about the fold edge (x = 19)
    mSheets[1].position.set(lerp(4 + 30, 4, fk), 0.15 + Math.sin(fk * Math.PI) * 2.5, -6);
    mSheets[1].rotation.z = lerp(Math.PI, 0, fk);
    mSheets[0].scale.x = lerp(30, 30, fk);
    placeTag($('tagPaper'), new THREE.Vector3(-9.6, 0.1, 4.1), smooth(T.base + 0.6, T.base + 0.9, t), mcam, -380, -110);
  } else if (isGal) {
    // ===================== GALAXY =====================
    rp.scene = gal; rp.camera = gcam; renderer.toneMappingExposure = 1.0; bloom.strength = 0.9;
    const k = ease(sub(t, T.strip, T.record));
    const dist = lerp(45, 125, ease(sub(t, T.strip, T.stripW + 0.8)));
    gcam.position.set(Math.sin(k * 0.2) * dist * 0.3, dist * 0.92, dist * 0.42); gcam.lookAt(0, 0, 6); gcam.fov = 45; gcam.updateProjectionMatrix();
    galaxy.rotation.y = t * 0.02;
    const you = new THREE.Vector3(-26, 0.3, 0);
    youDot.position.copy(you); youDot.scale.setScalar(lerp(6, 4, k));
    const sk = ease(sub(t, T.stripW, T.wide));
    const len = 107 * sk;
    gStrip.scale.set(1.4, 0.25, Math.max(0.01, len)); gStrip.position.set(0, 0.4, 53.5 - len / 2); gStrip.visible = sk > 0.001;
    youDot.position.set(0, 0.4, 53.5);
    placeTag($('tagStrip'), new THREE.Vector3(0, 0.4, 53.5 - len * 0.5), smooth(T.milky - 0.2, T.milky + 0.1, t), gcam, -480, 0);
  } else if (isSpace) {
    // ===================== SPACE =====================
    rp.scene = space; rp.camera = scam; renderer.toneMappingExposure = 1.0; bloom.strength = 0.5;
    earth.scale.setScalar(1); moon.scale.setScalar(1); atmo.material.uniforms.k.value = (t >= T.f30 && t < T.at32 - 0.1) ? 0.7 : 1; iss.visible = false; spaceLine.visible = false; sColumn.visible = true;
    moon.position.set(0, DM, 0); earth.rotation.y = t * 0.03;
    let near = 1, far = 3e6;
    if (isTeaser) {
      // the column arrives at the Moon: BONK
      const k = ease(sub(t, 0, BONK1));
      const top = lerp(DM - 30000, DM - RM, k * k);
      sColumn.scale.set(600, top - (DM - 60000), 600); sColumn.position.set(0, (top + DM - 60000) / 2, 0);
      const j = t > BONK1 ? Math.exp(-(t - BONK1) * 6) : 0;
      moon.position.y = DM + 900 * j * Math.sin((t - BONK1) * 30) + 600 * sub(t, BONK1, BONK1 + 0.4);
      scam.position.set(5200, DM - 9000, 9000); scam.lookAt(0, DM - 2600, 0);
      const [sx, sy] = shake(t, 250 * j); scam.position.x += sx; scam.position.y += sy;
      near = 50;
    } else if (t < T.at32 - 0.1) {
      // 30 folds: pokes into space (~107 km)
      const hk = thick(nv) / 1000;
      sColumn.scale.set(10, Math.max(0.01, hk), 10); sColumn.position.set(0, RE + hk / 2, 0);
      spaceLine.visible = true;
      const k = ease(sub(t, T.f30, T.at32));
      scam.position.set(lerp(-150, 60, k), RE + lerp(650, 600, k), lerp(1500, 1350, k)); scam.lookAt(0, RE + lerp(-60, -30, k), 0);
      placeTag($('tagSpace'), new THREE.Vector3(-40, RE + 100, 0), smooth(T.space - 0.4, T.space, t), scam, -330, -50);
      near = 1;
    } else if (t < T.f42) {
      // 32 folds: it zips past the space station
      iss.visible = true;
      const hk = thick(nv) / 1000;
      sColumn.scale.set(0.012, Math.max(0.01, hk), 0.012); sColumn.position.set(0, RE + hk / 2, 0);
      const pass = sub(t, T.at32 + 0.15, T.at32 + 0.6);
      iss.position.set(0.09, RE + issAlt, 0.02);
      const j = t > T.at32 + 0.25 ? Math.exp(-(t - T.at32 - 0.25) * 3) : 0;
      iss.rotation.set(0.25 * j * Math.sin(t * 20), 0.4, 0.15 * j * Math.sin(t * 17));
      const k = ease(sub(t, T.at32 - 0.1, T.f42));
      scam.position.set(0.09 + lerp(0.13, 0.17, k), RE + issAlt + lerp(-0.02, 0.01, k), lerp(0.2, 0.24, k)); scam.lookAt(0.05, RE + issAlt + 0.02, 0);
      placeTag($('tagISS'), iss.position.clone().add(new THREE.Vector3(0, -0.03, 0)), smooth(T.station - 0.4, T.station - 0.1, t), scam, -180, 80);
      near = 0.005; far = 30000;
    } else {
      // 42 folds: Earth to the Moon (bodies enlarged)
      earth.scale.setScalar(4); moon.scale.setScalar(5);
      const hk = Math.min(thick(nv) / 1000, DM - RM * 5 - RE * 4);
      sColumn.scale.set(1500, Math.max(1, hk), 1500); sColumn.position.set(0, RE * 4 + hk / 2, 0);
      const j = t > T.moon ? Math.exp(-(t - T.moon) * 5) : 0;
      moon.position.y = DM + 6000 * j * Math.sin((t - T.moon) * 30) + 9000 * sub(t, T.moon, T.moon + 0.5);
      const k = ease(sub(t, T.f42, T.catch));
      scam.position.set(lerp(330000, 260000, k), DM * 0.48, lerp(560000, 520000, k)); scam.lookAt(0, DM * 0.56, 0);
      const [sx, sy] = shake(t, 5000 * j); scam.position.x += sx; scam.position.y += sy;
      placeTag($('tagMoon'), moon.position, smooth(T.moon - 0.4, T.moon - 0.1, t), scam, -440, 40);
      $('note').style.opacity = 1;
      near = 100;
    }
    scam.near = near; scam.far = far; scam.fov = 45; scam.updateProjectionMatrix();
  } else {
    // ===================== CITY =====================
    tagQ = [];
    rp.scene = city; rp.camera = cam; renderer.toneMappingExposure = 1.0;
    let pos = new THREE.Vector3(), look = new THREE.Vector3(), fov = 55, sh = 8;
    seatDave();
    city.fog.near = 400; city.fog.far = 3000;
    if (t < T.base) {
      // HOOK: Dave holds up a sheet… FOLD → it erupts into the sky
      const burst = t >= T.fortyTwo;
      sheet.visible = !burst; sheet.position.set(0, 1.15, -0.25); sheet.rotation.set(-1.3, 0, 0);
      dave.armL.rotation.set(-1.4, 0, 0.25); dave.armR.rotation.set(-1.4, 0, -0.25);
      face(dave, 2);
      if (burst) {
        const bt = t - T.fortyTwo;
        const n = Math.min(26, bt * 40);
        column.visible = true; placeColumn(thick(n));
        face(dave, 1, ease(bt / 0.15));
        dave.armL.rotation.set(-2.6, 0, 0.5); dave.armR.rotation.set(-2.6, 0, -0.5);
        chair.rotation.x = -0.35 * ease(bt / 0.2); dave.g.rotation.x = -0.3 * ease(bt / 0.2); dave.g.position.z = -0.62 - 0.15 * ease(bt / 0.2);
        $('flash').style.opacity = 0.6 * (1 - sub(bt, 0, 0.18));
      }
      const up = ease(sub(t, T.fortyTwo + 0.12, T.base - 0.05));
      pos.set(lerp(1.0, 3.0, up), lerp(1.4, 1.2, up), lerp(2.9, 5.5, up));
      look.set(0.05, lerp(1.1, 220, up * up), 0);
      fov = lerp(52, 70, up); sh = 6;
      if (burst) { const [x, y] = shake(t, 0.05 * (1 - sub(t, T.fortyTwo, T.base))); pos.x += x; pos.y += y; }
    } else if (t < T.f15) {
      // 7 folds: as thick as a notebook (desk close-up)
      column.visible = true; placeColumn(hNow);
      dave.armL.rotation.set(-0.35, 0, 0.15); dave.armR.rotation.set(-0.35, 0, -0.15);
      const { tt } = foldsAt(t); const pk = Math.exp(-Math.max(0, t - tt) * 10);
      dave.armL.rotation.x -= 0.5 * pk; dave.armR.rotation.x -= 0.5 * pk;
      face(dave, t > T.notebook ? 2 : 0);
      const k = ease(sub(t, T.f7, T.f15));
      pos.set(lerp(0.6, 0.5, k), lerp(0.98, 0.95, k), lerp(0.75, 0.65, k)); look.set(-0.05, 0.86, 0.08); fov = 50; sh = 3;
      placeTag($('tagBook'), new THREE.Vector3(-0.22, DESK_TOP + 0.02, 0.3), smooth(T.notebook - 0.2, T.notebook + 0.1, t), cam, -110, 50);
      placeTag($('tagStack'), new THREE.Vector3(0.12, DESK_TOP + hNow + 0.02, 0.14), smooth(T.notebook - 0.2, T.notebook + 0.1, t), cam, -300, -40);
      $('tagStack').innerHTML = `paper: <span class="y">${fmt(hNow)}</span>`;
    } else if (t < T.f20) {
      // 15 folds: taller than Dave
      column.visible = true; placeColumn(hNow);
      dave.g.position.set(-1.0, 0, 0.3); dave.g.rotation.y = 0.5; dave.hips.position.y = 0.85; dave.legL.rotation.x = dave.legR.rotation.x = 0; dave.torso.rotation.x = 0;
      const look2 = smooth(T.taller - 0.3, T.taller + 0.1, t);
      dave.head.rotation.x = -0.7 * look2; face(dave, 1, look2);
      dave.armL.rotation.set(0, 0, 0.3 + 0.4 * look2); dave.armR.rotation.set(0, 0, -0.3 - 0.4 * look2);
      chair.position.set(0, 0, -0.7);
      const k = ease(sub(t, T.f15, T.f20));
      pos.set(lerp(2.4, 3.0, k), lerp(1.2, 1.4, k), lerp(4.6, 5.6, k)); look.set(-0.3, lerp(1.6, 2.1, k), 0); fov = 55; sh = 8;
      placeTag($('tagDave'), new THREE.Vector3(-1.0, 1.85, 0.3), smooth(T.taller, T.taller + 0.2, t), cam, -330, 0);
            $('tagStack').innerHTML = `paper: <span class="y">${fmt(hNow)}</span>`;
    } else if (t < T.f23) {
      // 20 folds: taller than a 30-floor building
      column.visible = true; placeColumn(hNow);
      dave.g.position.set(-1.0, 0, 0.3); dave.g.rotation.y = 0.5; dave.hips.position.y = 0.85; dave.legL.rotation.x = dave.legR.rotation.x = 0; dave.torso.rotation.x = 0; dave.head.rotation.x = -1.0; face(dave, 1);
      const k = ease(sub(t, T.f20, T.f23));
      pos.set(lerp(36, 44, k), lerp(1.8, 2.5, k), lerp(46, 52, k)); look.set(-16, lerp(46, 52, k), -4); fov = 78; sh = 140;
      placeTag($('tagBldg'), new THREE.Vector3(-42, 99, -3), smooth(T.f20b - 0.3, T.f20b, t), cam, -170, -50);
            $('tagStack').innerHTML = `paper: <span class="y">${fmt(hNow)}</span>`;
    } else if (t < T.f30) {
      // 23 folds: beats the tallest skyscraper
      column.visible = true; placeColumn(hNow);
      const k = ease(sub(t, T.f23, T.f30));
      pos.set(lerp(1100, 1250, k), lerp(30, 60, k), lerp(-850, -980, k)); look.set(-130, lerp(380, 430, k), -150); fov = 52; sh = 1200;
      city.fog.near = 1500; city.fog.far = 9000;
      placeTag($('tagTower'), new THREE.Vector3(TOWER.x, 620, TOWER.z), smooth(T.tallest - 0.3, T.tallest, t), cam, -470, 150);
            $('tagStack').innerHTML = `paper: <span class="y">${fmt(hNow)}</span>`;
    } else if (t < T.strip) {
      // THE CATCH: Dave, eyebrow up
      column.visible = false; sheet.visible = true; sheet.position.set(0.05, DESK_TOP + 0.002, 0.1); sheet.rotation.set(0, 0.2, 0);
      face(dave, 2); dave.head.rotation.y = 0.15; dave.armR.rotation.set(-0.9, 0, -0.15);
      const k = ease(sub(t, T.catch, T.strip));
      pos.set(0.4, 1.45, lerp(2.1, 1.8, k)); look.set(0, 1.78, -0.6); fov = 45; sh = 3;
    } else if (t < T.end) {
      // THE RECORD: 12 folds, paper over a kilometre long
      dave.g.visible = false;
      student.g.visible = true; student.reset(); student.g.position.set(RX + 0.8, 0, 0.6); student.g.rotation.y = -0.4;
      const cheer = smooth(T.twelve - 0.2, T.twelve + 0.1, t);
      student.armL.rotation.set(0, 0, 2.6 * cheer); student.armR.rotation.set(0, 0, -2.6 * cheer); face(student, cheer > 0.5 ? 1 : 0, 0.5);
      student.g.position.y = 0.12 + 0.12 * Math.abs(Math.sin(t * 9)) * cheer;
      friends.forEach((f, i) => {
        f.g.visible = true; f.reset(); f.g.position.set(RX - 1.2 - i * 0.8, 0.12 + 0.1 * Math.abs(Math.sin(t * 8 + i)) * cheer, 1.6 + (i % 2) * 0.6); f.g.rotation.y = 0.3 - i * 0.1;
        f.armL.rotation.z = 2.4 * cheer; f.armR.rotation.z = -2.4 * cheer;
      });
      const k = ease(sub(t, T.record, T.student)), k2 = ease(sub(t, T.student, T.end));
      pos.set(RX + lerp(4.6, 10, k2), lerp(2.2, 30, k2 * k2) + 0.3 * k, lerp(8.5, 22, k2)); look.set(RX + lerp(0, -1, k2), lerp(0.1, 0, k2), lerp(0.2, -400, k2 * k2)); fov = lerp(55, 50, k2); sh = lerp(8, 300, k2);
      city.fog.near = 600; city.fog.far = 2600;
      placeTag($('tagRoll'), new THREE.Vector3(RX, 0.3, -500), smooth(T.km - 0.4, T.km - 0.1, t), cam, -170, -60);
    } else {
      // YOUR TURN: Dave tries fold #8… and falls over
      chunk.visible = true;
      const strain = smooth(T.try - 0.2, T.try + 0.2, t), fall = smooth(T.eight + 0.15, T.eight + 0.55, t);
      dave.armL.rotation.set(-1.3, 0, 0.35 - 0.2 * strain); dave.armR.rotation.set(-1.3, 0, -0.35 + 0.2 * strain);
      face(dave, fall > 0.5 ? 4 : strain > 0.3 ? 3 : 2);
      dave.sk.color.copy(dave.skin0).lerp(new THREE.Color(0xe8402a), strain * (1 - fall) * (0.6 + 0.4 * Math.sin(t * 6)));
      const [jx, jy] = shake(t, 0.012 * strain * (1 - fall), 45);
      dave.g.position.x += jx; dave.torso.position.y = jy;
      chair.rotation.x = -1.45 * fall; chair.position.y = 0;
      dave.g.rotation.x = -1.45 * fall; dave.g.position.z = -0.62 - 0.55 * fall;
      chunk.scale.set(0.05, 0.0128 * (1 + 0.15 * strain * Math.sin(t * 30)), 0.06);
      if (fall < 0.05) { const hp = new THREE.Vector3(0, 1.15, -0.25); chunk.position.copy(hp); chunk.rotation.set(-1.3, 0, 0); }
      else { const u = sub(t, T.eight + 0.15, T.eight + 0.9); chunk.position.set(0.1 + u * 0.2, lerp(1.15, 2.4, Math.sin(u * Math.PI)) * (1 - u) + DESK_TOP * u, lerp(-0.25, 0.2, u)); chunk.rotation.set(u * 9, u * 4, 0); }
      if (strain > 0.2 && fall < 0.5) sweat.forEach((s, i) => { const u = (t * 1.6 + i / sweat.length) % 1; const a = i * 2.4; s.position.set(Math.cos(a) * (0.28 + u * 0.3), 1.75 + u * 0.25 - u * u * 0.6, -0.62 + Math.sin(a) * 0.2); });
      if (fall > 0.9) dizzy.forEach((s, i) => { const a = t * 4 + i * 1.256; s.position.set(Math.cos(a) * 0.3, 0.42, -2.45 + Math.sin(a) * 0.3); s.rotation.y = a; });
      const k = ease(sub(t, T.end, DURATION));
      const fk = ease(sub(t, T.eight + 0.1, T.outro + 0.4));
      pos.set(lerp(0.7, 1.0, fk), lerp(1.4, 2.3, fk), lerp(1.4, -0.7, fk)); look.set(0, lerp(1.2, 0.25, fk), lerp(-0.4, -2.2, fk)); fov = 50; sh = 4;
    }
    // sky + sun shadow
    sunLight.position.copy(look).addScaledVector(skyU.sunDir.value, sh * 3); sunLight.target.position.copy(look);
    setShadow(sh, 0.1, sh * 8);
    cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.near = sh > 100 ? 1 : 0.02; cam.updateProjectionMatrix();
    sky.position.copy(cam.position);
    const q = tagQ; tagQ = null; for (const a of q) placeTag(...a);
  }

  // ---------- overlays ----------
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  const mOn = show($('meter'), t, T.base + 0.3, T.catch - 0.05);
  if (mOn) {
    const { n, tt } = foldsAt(t);
    $('meterN').textContent = n; $('meterH').textContent = fmt(thick(n));
    $('meter').style.transform = `scale(${1 + 0.12 * Math.exp(-Math.max(0, t - tt) * 12)})`;
  }
  // FOLD! pops on the first fold and the big milestones
  const pops = [T.doubles, T.notebook - 0.05, T.taller - 0.15, T.f20 + 0.6, T.f23 + 0.6];
  const pk = pops.find((p) => t >= p && t < p + 0.55);
  $('pop').style.opacity = pk !== undefined ? 1 - sub(t, pk + 0.35, pk + 0.55) : 0;
  if (pk !== undefined) $('pop').style.transform = `scale(${backOut(sub(t, pk, pk + 0.2))}) rotate(-6deg)`;
  const bonk = (t >= BONK1 && t < T.folded - 0.05) ? BONK1 : (t >= T.moon && t < T.catch) ? T.moon : null;
  $('bonk').style.opacity = bonk !== null ? 1 : 0;
  if (bonk !== null) $('bonk').style.transform = `scale(${backOut(sub(t, bonk, bonk + 0.2))}) rotate(${-8 + 4 * Math.sin(t * 20) * Math.exp(-(t - bonk) * 4)}deg)`;
  show($('problem'), t, T.catch + 0.3, T.strip - 0.05, { pop: true });
  show($('twelve'), t, T.twelve - 0.05, T.student - 0.1, { pop: true });
  show($('nope'), t, T.eight, T.outro - 0.05, { pop: true });
  show($('srcA'), t, T.f20 + 0.3, T.catch - 0.1, { pop: false });
  show($('srcB'), t, T.milky - 0.6, T.record - 0.1, { pop: false });
  show($('srcC'), t, T.student, T.end - 0.1, { pop: false });

  composer.render();
};
window.DURATION = DURATION;
const foldSfx = ticks.map((k) => ({ t: k.t, type: 'blip', f: 320 + k.n * 28, slope: 600, dur: 0.07, gain: 0.35 }));
window.SFX = [
  { t: 0, type: 'whoosh', dur: 0.45, gain: 0.6 },
  { t: BONK1, type: 'thump', f: 70, gain: 1.4 }, { t: BONK1, type: 'blip', f: 520, slope: -900, dur: 0.35, gain: 0.55 },
  { t: T.folded - 0.1, type: 'whoosh', dur: 0.3, gain: 0.4 },
  { t: T.fortyTwo, type: 'thump', f: 40, gain: 1.4 }, { t: T.fortyTwo, type: 'swell', dur: 0.9, gain: 0.9 }, { t: T.fortyTwo + 0.05, type: 'whoosh', dur: 0.8, gain: 0.8 },
  { t: T.base - 0.15, type: 'whoosh', dur: 0.35, gain: 0.35 },
  ...foldSfx,
  { t: T.notebook, type: 'chime', f: 988, gain: 0.45 },
  { t: T.taller, type: 'blip', f: 300, slope: 500, dur: 0.4, gain: 0.4 },
  { t: T.f20 - 0.15, type: 'whoosh', dur: 0.4, gain: 0.4 },
  { t: T.f23 - 0.15, type: 'whoosh', dur: 0.5, gain: 0.45 },
  { t: T.tallest, type: 'chime', f: 1175, gain: 0.4 },
  { t: T.f30 - 0.15, type: 'whoosh', dur: 0.6, gain: 0.5 },
  { t: T.at32 + 0.2, type: 'whoosh', dur: 0.4, gain: 0.7 }, { t: T.at32 + 0.3, type: 'blip', f: 700, slope: -500, dur: 0.25, gain: 0.35 },
  { t: T.f42 - 0.15, type: 'whoosh', dur: 0.5, gain: 0.45 },
  { t: T.moon, type: 'thump', f: 60, gain: 1.6 }, { t: T.moon, type: 'blip', f: 480, slope: -800, dur: 0.4, gain: 0.6 },
  { t: T.catch, type: 'scrape', dur: 0.45, gain: 0.7 },
  { t: T.strip - 0.15, type: 'whoosh', dur: 0.8, gain: 0.5 },
  { t: T.stripW, type: 'swell', dur: 2.6, gain: 0.5 },
  { t: T.record - 0.15, type: 'whoosh', dur: 0.4, gain: 0.4 },
  { t: T.twelve, type: 'chime', f: 1047, gain: 0.55 }, { t: T.twelve + 0.1, type: 'chime', f: 1319, gain: 0.45 },
  { t: T.km - 0.3, type: 'whoosh', dur: 1.0, gain: 0.4 },
  { t: T.end - 0.1, type: 'whoosh', dur: 0.3, gain: 0.3 },
  { t: T.try, type: 'rumble', dur: 1.0, gain: 0.5 },
  { t: T.eight + 0.15, type: 'blip', f: 900, slope: -1400, dur: 0.5, gain: 0.5 },
  { t: T.eight + 0.55, type: 'thump', f: 55, gain: 1.2 },
  { t: T.eight + 0.7, type: 'chime', f: 1568, gain: 0.3 }, { t: T.eight + 0.85, type: 'chime', f: 1760, gain: 0.25 },
];
window.MUSIC = { style: 'beat', bpm: 112, roots: [43.65, 49.0, 38.89, 41.2], gain: 0.75 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
