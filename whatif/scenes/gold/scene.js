// "What if all the gold ever mined was one cube?" — every frame is a pure function of t.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeCaptions, show } from '/lib/captions.js';

const W = 1080, H = 1920;
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const smooth = (a, b, x) => ease((x - a) / (b - a));
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let seed = 5;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/gold/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T_MELT = wAt('hook', 'melted') - 0.35;
const T_FORMED = L.hook.end + 0.35;
const CUT = {
  melt: wAt('hook', 'melted') - 0.05, q: L.q.start - 0.1, sky: wAt('q', 'a') - 0.05, reveal: L.reveal.start - 0.1, shorter: wAt('reveal', 'wouldn') - 0.25,
  weight: L.weight.start - 0.1, thats: wAt('weight', "that's") - 0.05, growth: L.growth.start - 0.1, cubeLine: wAt('growth', 'the') - 0.05, outro: L.outro.start - 0.1,
};
const S = 22.5; // cube side, m

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;
scene.fog = new THREE.Fog(0xd9c4a8, 250, 900);
const cam = new THREE.PerspectiveCamera(55, W / H, 0.5, 3000);

// sky: late afternoon
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 p; void main(){ float h = normalize(p).y;
    vec3 hor = vec3(1.0,0.78,0.55), mid = vec3(0.55,0.68,0.9), top = vec3(0.16,0.36,0.78);
    vec3 c = mix(hor, mid, smoothstep(0., 0.15, h)); c = mix(c, top, smoothstep(0.15, 0.6, h));
    gl_FragColor = vec4(c,1.); }`,
})));
scene.add(new THREE.HemisphereLight(0xbcd2ff, 0x6a5a48, 1.1));
const sun = new THREE.DirectionalLight(0xffd6a0, 3.2);
sun.position.set(-160, 120, 90); sun.target.position.set(0, 0, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 500 });
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);

// ---------- city ----------
const box = new THREE.BoxGeometry(1, 1, 1);
function addBox(parent, mat, sx, sy, sz, x, y, z, shadows = true) {
  const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = shadows; m.receiveShadow = shadows; parent.add(m); return m;
}
const BL = 70, ROAD = 14; // block pitch, road width
addBox(scene, new THREE.MeshLambertMaterial({ color: 0x3a3b44 }), 1400, 0.2, 1400, 0, -0.1, 0, false).receiveShadow = true;
function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#b3a998'; g.lineWidth = 2;
  for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const PL = 3 * BL - ROAD; // open square, 3 blocks wide
const plaza = addBox(scene, new THREE.MeshLambertMaterial({ map: tileTexture() }), PL, 0.3, PL, 0, 0.0, 0, false); plaza.receiveShadow = true;
plaza.material.map.repeat.set(40, 40);
const lane = new THREE.MeshBasicMaterial({ color: 0xe8e2d0 });
for (let k = -5; k <= 4; k++) for (let s = -360; s < 360; s += 9) {
  if (k === -1 || k === 0) continue;
  if (Math.abs(s) < PL / 2) continue;
  addBox(scene, lane, 0.3, 0.05, 3.5, k * BL + BL / 2, 0.02, s, false);
  addBox(scene, lane, 3.5, 0.05, 0.3, s, 0.02, k * BL + BL / 2, false);
}
function facadeTexture(hue) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = `hsl(${hue},12%,${62 + rand() * 14}%)`; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 16) for (let x = 3; x < 64; x += 12) {
    const r = rand(); g.fillStyle = r < 0.1 ? '#ffe7b0' : `hsl(${205 + rand() * 15},${30 + rand() * 20}%,${24 + rand() * 20}%)`; g.fillRect(x, y, 8, 10);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t;
}
const facades = [210, 30, 0, 190, 40].map(facadeTexture);
function building(x, z, w, d, h) {
  const tex = facades[Math.floor(rand() * facades.length)].clone(); tex.repeat.set(w / 6, h / 8); tex.needsUpdate = true;
  const m = addBox(scene, new THREE.MeshLambertMaterial({ map: tex }), w, h, d, x, h / 2, z);
  addBox(scene, new THREE.MeshLambertMaterial({ color: 0x55565f }), w * 0.6, 2, d * 0.6, x, h + 1, z);
  return m;
}
const OFFICE = { x: 40, z: -6, w: 20, d: 24, h: 30 };
for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
  if (Math.max(Math.abs(i), Math.abs(j)) <= 1) continue;
  const cx = i * BL, cz = j * BL, inner = BL - ROAD;
  const near = Math.max(Math.abs(i), Math.abs(j)) === 2;
  for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const w = inner / 2 - 4, h = near ? 45 + rand() * 90 : 30 + rand() * 140;
    building(cx + ox * inner / 4, cz + oz * inner / 4, w, w, h);
  }
}
const office = building(OFFICE.x, OFFICE.z, OFFICE.w, OFFICE.d, OFFICE.h);
building(52, 34, 16, 14, 18); building(44, -44, 14, 14, 24);
// trees around the square for scale
const leaf = new THREE.MeshLambertMaterial({ color: 0x4f8a3a }), trunk = new THREE.MeshLambertMaterial({ color: 0x5a3f2c });
for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = 70 + (i % 2) * 14; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x - OFFICE.x) < 18 && Math.abs(z - OFFICE.z) < 18) continue; if (z > 40 && Math.abs(x - 24) < 45) continue; addBox(scene, trunk, 0.5, 3, 0.5, x, 1.5, z); addBox(scene, leaf, 4, 4, 4, x, 5, z); }

// cars on the ring of roads around the plaza
const cars = [];
const carCols = [0xe8453c, 0xf2f2f5, 0x2c2f3a, 0x3b82f6, 0xffc21a, 0x22c55e];
for (let i = 0; i < 48; i++) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: carCols[i % carCols.length] });
  addBox(g, mat, 1.9, 0.9, 4.4, 0, 0.75, 0); addBox(g, mat, 1.7, 0.6, 2.4, 0, 1.45, -0.2);
  scene.add(g);
  cars.push({ g, road: i % 4, off: hash(i, 1) * 600 - 300, v: (6 + hash(i, 2) * 6) * (i % 8 < 4 ? 1 : -1), lane: i % 8 < 4 ? 2.2 : -2.2 });
}
function poseCars(t) {
  for (const c of cars) {
    const s = ((c.off + c.v * t + 300) % 600 + 600) % 600 - 300;
    const roadPos = [PL / 2 + ROAD / 2, -PL / 2 - ROAD / 2, PL / 2 + ROAD / 2, -PL / 2 - ROAD / 2][c.road] + c.lane;
    if (c.road < 2) { c.g.position.set(roadPos, 0, s); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }
    else { c.g.position.set(s, 0, roadPos); c.g.rotation.y = c.v > 0 ? Math.PI / 2 : -Math.PI / 2; }
  }
}
// people on the plaza
const people = [];
for (let i = 0; i < 70; i++) {
  const g = new THREE.Group();
  addBox(g, new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL(hash(i, 3), 0.6, 0.5) }), 0.5, 0.7, 0.3, 0, 1.25, 0);
  addBox(g, new THREE.MeshLambertMaterial({ color: 0x1f2340 }), 0.45, 0.9, 0.28, 0, 0.45, 0);
  addBox(g, new THREE.MeshLambertMaterial({ color: [0xc68a5a, 0x8d5a3b, 0xe8b58c][i % 3] }), 0.34, 0.34, 0.34, 0, 1.8, 0);
  scene.add(g);
  const a = hash(i, 4) * Math.PI * 2, r = 15 + hash(i, 5) * 11;
  people.push({ g, a, r, w: (hash(i, 6) - 0.5) * 0.12 });
}
function posePeople(t) {
  for (const p of people) {
    const a = p.a + p.w * Math.min(t, T_FORMED + 1.5);
    p.g.position.set(Math.cos(a) * p.r, 0.15, Math.sin(a) * p.r);
    p.g.lookAt(t > T_FORMED + 1.5 ? 0 : Math.cos(a + Math.sign(p.w) * 0.3) * p.r, 0.15, t > T_FORMED + 1.5 ? 0 : Math.sin(a + Math.sign(p.w) * 0.3) * p.r);
  }
}

// ---------- the gold ----------
const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 1, roughness: 0.38, envMapIntensity: 1.6 });
const cube = new THREE.Mesh(box, goldMat); cube.castShadow = cube.receiveShadow = true; scene.add(cube);
// falling pieces: coins + bars + rings, then swirling into the cube
const N = 1400;
const coinGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.12, 16);
const barGeo = new THREE.BoxGeometry(1.4, 0.45, 0.7);
const ringGeo = new THREE.TorusGeometry(0.5, 0.12, 8, 18);
const kinds = [coinGeo, barGeo, ringGeo].map((g) => { const m = new THREE.InstancedMesh(g, goldMat, N); m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; });
const pieces = [];
for (let i = 0; i < N; i++) {
  const h = (k) => hash(i, k + 20);
  const a = h(0) * Math.PI * 2, r = 8 + h(1) * 70;
  pieces.push({
    kind: i % 3, x0: Math.cos(a) * r, z0: Math.sin(a) * r, y0: 60 + h(2) * 160, vy: 18 + h(3) * 14,
    tc: T_MELT + h(4) * 0.6, ta: 0, tx: (h(5) - 0.5) * S, ty: h(6) * S, tz: (h(7) - 0.5) * S, spin: h(8) * 10, spinAx: new THREE.Vector3(h(9) - .5, h(10) - .5, h(11) - .5).normalize(),
  });
  pieces[i].ta = Math.min(T_FORMED - 0.05, pieces[i].tc + 0.45 + h(12) * 0.7);
}
pieces.sort((a, b) => a.ta - b.ta);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
function poseGold(t, side) {
  const counts = [0, 0, 0];
  let arrived = 0;
  for (const p of pieces) {
    if (t >= p.ta) { arrived++; continue; }
    const fallT = Math.min(t, p.tc);
    let x = p.x0, z = p.z0, y = Math.max(4, p.y0 - p.vy * fallT);
    if (t > p.tc) {
      const k = ease((t - p.tc) / (p.ta - p.tc));
      const ang = (1 - k) * 2.4;
      const sx = x * Math.cos(ang) - z * Math.sin(ang), sz = x * Math.sin(ang) + z * Math.cos(ang);
      x = lerp(x, p.tx, k) * 0 + lerp(sx, p.tx, k); z = lerp(sz, p.tz, k); y = lerp(y, p.ty, k) + Math.sin(k * Math.PI) * 10;
    }
    q.setFromAxisAngle(p.spinAx, p.spin + t * 4);
    m4.compose(p3.set(x, y, z), q, s3.set(1, 1, 1));
    kinds[p.kind].setMatrixAt(counts[p.kind]++, m4);
  }
  kinds.forEach((m, i) => { m.count = counts[i]; m.instanceMatrix.needsUpdate = true; });
  const frac = arrived / N;
  const s = side * Math.cbrt(frac);
  cube.visible = s > 0.05;
  cube.scale.set(s, s, s); cube.position.set(0, s / 2 + 0.15, 0);
}

// dimension line along the front-bottom edge
const dimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) });
const dim = new THREE.Group(); scene.add(dim);
addBox(dim, dimMat, S, 0.25, 0.25, 0, 0, 0, false); addBox(dim, dimMat, 0.25, 2.5, 0.25, -S / 2, 0, 0, false); addBox(dim, dimMat, 0.25, 2.5, 0.25, S / 2, 0, 0, false);
dim.position.set(0, 1.5, S / 2 + 3);
const dimB = new THREE.Group(); scene.add(dimB);
addBox(dimB, dimMat, 0.3, OFFICE.h, 0.3, 0, 0, 0, false); addBox(dimB, dimMat, 2.5, 0.3, 0.3, 0, OFFICE.h / 2, 0, false); addBox(dimB, dimMat, 2.5, 0.3, 0.3, 0, -OFFICE.h / 2, 0, false);
dimB.position.set(OFFICE.x - OFFICE.w / 2 - 3, OFFICE.h / 2, OFFICE.z + OFFICE.d / 2 + 2);
// ruler at the top corner for the growth shot (10 cm bands)
function rulerTexture() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#111' : '#f4f4f4'; g.fillRect(0, i * 8, 16, 8); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const newLayer = addBox(scene, new THREE.MeshStandardMaterial({ color: 0xffd66a, metalness: 1, roughness: 0.2, emissive: new THREE.Color(1.0, 0.7, 0.15) }), 1, 1, 1, 0, 0, 0, false);
const ruler = addBox(scene, new THREE.MeshBasicMaterial({ map: rulerTexture() }), 0.18, 3.2, 0.18, S / 2 + 0.35, S - 1.6 + 0.15, S / 2 + 0.35, false);

// ---------- post ----------
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.3, 0.4, 0.97));
composer.addPass(new OutputPass());

function camLook(from, to, look0, look1, k) {
  cam.position.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k));
  cam.lookAt(lerp(look0[0], look1[0], k), lerp(look0[1], look1[1], k), lerp(look0[2], look1[2], k));
}
const v3 = new THREE.Vector3();
function placeTag(el, worldPos, o) {
  cam.updateMatrixWorld();
  v3.copy(worldPos).project(cam);
  el.style.left = `${(v3.x * 0.5 + 0.5) * W}px`; el.style.top = `${(-v3.y * 0.5 + 0.5) * H}px`;
  el.style.opacity = v3.z < 1 ? o : 0;
}

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF ALL THE <span class="y">GOLD</span> WAS ONE CUBE?'],
  [CUT.reveal, 'THE SIZE · <span class="y">SMALLER THAN YOU THINK</span>'],
  [CUT.weight, 'THE WEIGHT · <span class="y">ABSURD</span>'],
  [CUT.growth, 'EVERY YEAR · <span class="y">+3,660 t</span>'],
  [CUT.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
const growthYears = (t) => clamp01((t - CUT.growth) / (L.growth.end - CUT.growth)) * 10;

window.renderAt = (t) => {
  const sub = (a, b) => clamp01((t - a) / (b - a));
  const years = t >= CUT.growth ? growthYears(t) : 0;
  const side = S + 0.125 * years;

  // shots
  if (t < CUT.melt) { camLook([34, 3, 46], [30, 3, 40], [0, 40, 0], [0, 34, 0], ease(sub(0, CUT.melt))); cam.fov = 64; }
  else if (t < CUT.q) { camLook([70, 34, 80], [62, 28, 70], [0, 8, 0], [0, 10, 0], ease(sub(CUT.melt, CUT.q))); cam.fov = 52; }
  else if (t < CUT.sky) { camLook([13, 1.6, 21], [12, 1.6, 19.5], [0, 20, -4], [0, 22, -4], ease(sub(CUT.q, CUT.sky))); cam.fov = 72; }
  else if (t < CUT.reveal) { camLook([-94, 1.6, 6], [-96, 1.6, 4], [-126, 40, -14], [-126, 110, -14], ease(sub(CUT.sky, CUT.reveal))); cam.fov = 70; }
  else if (t < CUT.shorter) { const k = ease(sub(CUT.reveal, CUT.shorter)); camLook([28, 8, 46], [140, 240, 230], [0, 8, 0], [10, 10, -20], k); cam.fov = 50; }
  else if (t < CUT.weight) { camLook([18, 15, 94], [19, 15, 88], [19, 12, 0], [19, 12, 0], ease(sub(CUT.shorter, CUT.weight))); cam.fov = 74; }
  else if (t < CUT.thats) { const a = lerp(-1.0, -0.3, ease(sub(CUT.weight, CUT.thats))); camLook([Math.sin(a) * 48, 7, Math.cos(a) * 48], [Math.sin(a) * 48, 7, Math.cos(a) * 48], [0, 14, 0], [0, 14, 0], 0); cam.fov = 58; }
  else if (t < CUT.growth) { camLook([30, 60, 95], [26, 52, 85], [0, 6, 0], [0, 6, 0], ease(sub(CUT.thats, CUT.growth))); cam.fov = 50; }
  else if (t < CUT.outro) { const k = ease(sub(CUT.growth, CUT.outro)); camLook([S / 2 + 4.5, side + 1.2, S / 2 + 6.5], [S / 2 + 4, side + 1.4, S / 2 + 6], [S / 2, side - 0.6, S / 2], [S / 2, side - 0.5, S / 2], k); cam.fov = 48; }
  else { const k = ease(sub(CUT.outro, DURATION)); camLook([40, 55, 70], [55, 330, 95], [0, 10, 0], [0, 10, -10], k); cam.fov = 50; }
  cam.updateProjectionMatrix();

  poseGold(t, side);
  poseCars(t); posePeople(t);
  dim.visible = t >= CUT.reveal + 0.3 && t < CUT.weight;
  dimB.visible = t >= CUT.shorter + 0.2 && t < CUT.weight;
  ruler.visible = t >= CUT.growth && t < CUT.outro;
  newLayer.visible = ruler.visible && years > 0.05;
  if (newLayer.visible) {
    const f = years % 1, glow = Math.exp(-f * 5);
    newLayer.scale.set(side + 0.02, 0.125, side + 0.02); newLayer.position.set(0, side + 0.15 - 0.0625, 0);
    newLayer.material.emissiveIntensity = 0.15 + 1.6 * glow;
  }
  goldMat.emissive.setRGB(0.25, 0.16, 0.02).multiplyScalar(0.6 * Math.max(0, 1 - Math.abs(t - T_FORMED) / 0.4)); // flash as it completes

  // overlays
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05);
  placeTag($('tagCube'), new THREE.Vector3(0, 5, S / 2 + 3), dim.visible ? smooth(CUT.reveal + 0.3, CUT.reveal + 0.6, t) : 0);
  placeTag($('tagBldg'), new THREE.Vector3(OFFICE.x - OFFICE.w / 2 - 3, OFFICE.h + 4, OFFICE.z + OFFICE.d / 2 + 2), dimB.visible ? smooth(CUT.shorter + 0.2, CUT.shorter + 0.5, t) : 0);
  show($('cardSize'), t, CUT.reveal + 0.9, CUT.shorter - 0.05);
  if (show($('cardWeight'), t, CUT.thats - 0.6, CUT.growth - 0.1)) {
    const k = clamp01((t - (CUT.thats - 0.2)) / (L.weight.end - CUT.thats + 0.1));
    const n = Math.round(22 * k);
    $('eiffelN').textContent = n;
    [...$('eiffels').children].forEach((el, i) => { el.style.opacity = i < n ? 1 : 0.15; el.style.transform = `scale(${i === n - 1 ? 1.25 : 1})`; });
  }
  if (show($('cardGrowth'), t, CUT.growth + 0.2, CUT.outro - 0.1, { pop: false })) {
    $('year').textContent = 2026 + Math.floor(years);
    $('side').textContent = `${side.toFixed(2)} m`;
  }

  composer.render();
};
window.DURATION = DURATION;
window.SFX = [
  { t: CUT.melt - 0.1, type: 'whoosh', dur: 1.4, gain: 0.7 },
  { t: T_FORMED, type: 'thump', f: 38, gain: 1.4 },
  { t: T_FORMED, type: 'chime', f: 1760, gain: 0.7 },
  ...[CUT.q, CUT.sky, CUT.reveal, CUT.shorter, CUT.weight, CUT.thats, CUT.growth, CUT.outro].map((c) => ({ t: c - 0.22, type: 'whoosh', dur: 0.4, gain: 0.35 })),
];
window.MUSIC = { style: 'beat', bpm: 112, roots: [49, 41.2, 65.41, 55], gain: 0.9 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
