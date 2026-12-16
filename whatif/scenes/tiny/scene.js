// "What if you shrank to the size of an ant?" (clay / stop-motion style)
// Soft matte "plasticine" materials with a fingerprint bump map, warm soft-shadow lighting,
// motion stepped at 12 fps with a slight per-frame "boil" so it reads as hand-animated clay.
import * as THREE from 'three';
import { makeCaptions } from '/lib/captions.js';

const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const spring = (dt, f = 14, d = 7) => (dt <= 0 ? 0 : 1 - Math.exp(-d * dt) * Math.cos(f * dt));
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const W = 1080, H = 1920;

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/tiny/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const CUT = { fall: L.fall.start - 0.1, why: L.why.start - 0.1, water: L.water.start - 0.1, rain: L.rain.start - 0.1, food: L.food.start - 0.1, real: L.real.start - 0.1, end: L.end.start - 0.1 };

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 400);
scene.add(new THREE.HemisphereLight(0xfff1dc, 0x8a6048, 1.3));
const sun = new THREE.DirectionalLight(0xffe2bd, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0008;
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 80 });
scene.add(sun, sun.target);

// fingerprint bump texture
const fp = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const cx = hash(i, 1) * 512, cy = hash(i, 2) * 512, r0 = 8 + hash(i, 3) * 30;
    for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},0.10)`; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy, r0 + k * 6, (r0 + k * 6) * 0.7, hash(i, 4) * 3, 0, Math.PI * (1.2 + hash(i, k) * 0.8)); x.stroke(); }
  }
  const d = x.getImageData(0, 0, 512, 512);
  for (let i = 0; i < d.data.length; i += 4) { const n = (hash(i, 9) - 0.5) * 26; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
})();
const mats = new Map();
const clay = (color, extra = {}) => {
  const key = color + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, bumpMap: fp, bumpScale: 1.2, ...extra }));
  return mats.get(key);
};
function mesh(geo, color, parent, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], extra } = {}) {
  const m = new THREE.Mesh(geo, clay(color, extra)); m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const S = (r, w = 24, h = 18) => new THREE.SphereGeometry(r, w, h);
const Cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 16);
const Cyl = (r1, r2, h, n = 24) => new THREE.CylinderGeometry(r1, r2, h, n);
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d, 2, 2, 2);

// ---------- characters ----------
function makeGuy() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) mesh(Cap(0.09, 0.22), '#2f4f9a', body, { pos: [s * 0.1, 0.2, 0] });
  for (const s of [-1, 1]) mesh(S(0.1), '#3a2a22', body, { pos: [s * 0.1, 0.06, 0.04], scale: [1, 0.6, 1.4] });
  const torso = mesh(Cap(0.2, 0.22), '#e04a3a', body, { pos: [0, 0.56, 0] });
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * 0.24, 0.7, 0); body.add(a);
    mesh(Cap(0.065, 0.26), '#e04a3a', a, { pos: [0, -0.16, 0] });
    mesh(S(0.07), '#f2b88a', a, { pos: [0, -0.34, 0] });
    return a;
  });
  const head = new THREE.Group(); head.position.set(0, 1.0, 0); body.add(head);
  mesh(S(0.21), '#f2b88a', head);
  mesh(S(0.215, 24, 12), '#5a3420', head, { pos: [0, 0.05, -0.02], scale: [1.02, 0.75, 1.02] });
  for (const s of [-1, 1]) { mesh(S(0.055), '#ffffff', head, { pos: [s * 0.075, 0.0, 0.17] }); mesh(S(0.03), '#1a1a1a', head, { pos: [s * 0.075, -0.005, 0.215] }); }
  mesh(S(0.05), '#c75a4a', head, { pos: [0, -0.1, 0.18], scale: [1.2, 0.5, 0.6] });
  return { g, body, arms, head, torso };
}
function makeAnt() {
  const g = new THREE.Group(), C = '#3b2418';
  mesh(S(0.16), C, g, { pos: [0.48, 0.32, 0], scale: [1.1, 1, 1] });
  mesh(S(0.15), C, g, { pos: [0.18, 0.3, 0], scale: [1.4, 0.9, 0.9] });
  mesh(S(0.3), C, g, { pos: [-0.3, 0.36, 0], scale: [1.4, 1, 1] });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) mesh(Cyl(0.025, 0.02, 0.5, 8), C, g, { pos: [0.3 - i * 0.16, 0.16, s * 0.2], rot: [s * 0.9, 0, (i - 1) * 0.4] });
    mesh(Cyl(0.02, 0.015, 0.4, 8), C, g, { pos: [0.66, 0.5, s * 0.08], rot: [s * 0.4, 0, -0.9] });
    mesh(S(0.04), '#ffffff', g, { pos: [0.6, 0.37, s * 0.1] });
  }
  return g;
}
function makeMouse() {
  const g = new THREE.Group();
  mesh(S(0.5), '#a9a4a8', g, { pos: [0, 0.45, 0], scale: [1.4, 0.95, 1] });
  mesh(S(0.3), '#b3aeb2', g, { pos: [0.7, 0.62, 0] });
  for (const s of [-1, 1]) { mesh(S(0.17), '#f2a1b1', g, { pos: [0.6, 0.95, s * 0.2], scale: [0.4, 1, 1] }); mesh(S(0.05), '#1a1a1a', g, { pos: [0.92, 0.7, s * 0.12] }); }
  mesh(S(0.06), '#f27a91', g, { pos: [1.0, 0.6, 0] });
  const tail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.65, 0.4, 0), new THREE.Vector3(-1.1, 0.3, 0.2), new THREE.Vector3(-1.4, 0.6, 0.1)]), 20, 0.04, 8);
  mesh(tail, '#f2a1b1', g);
  const stars = new THREE.Group(); stars.position.set(0.7, 1.3, 0); g.add(stars);
  for (let i = 0; i < 4; i++) mesh(new THREE.OctahedronGeometry(0.1), '#ffd04a', stars, { pos: [Math.cos(i * 1.57) * 0.4, 0, Math.sin(i * 1.57) * 0.4] });
  return { g, stars };
}

// ---------- sets ----------
const SET = (i) => i * 100;
function ground(x, color, size = 60) { const m = mesh(new THREE.PlaneGeometry(size, size, 8, 8), color, scene, { pos: [x, 0, 0], rot: [-Math.PI / 2, 0, 0] }); m.material = clay(color, { bumpScale: 2 }); return m; }
function pebbles(x, n, col, spread = 5) { for (let i = 0; i < n; i++) mesh(S(0.08 + hash(i, x) * 0.12), col, scene, { pos: [x + (hash(i, 1, x) - 0.5) * spread * 2, 0.03, (hash(i, 2, x) - 0.6) * spread], scale: [1.2, 0.5, 1] }); }
// backdrop: a curved "paper sky" sweep behind each set
function sweep(x, color) {
  const geo = new THREE.CylinderGeometry(30, 30, 60, 48, 1, true, -Math.PI / 2 - 1.2, 2.4);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1, side: THREE.BackSide, bumpMap: fp, bumpScale: 0.6 }));
  m.position.set(x, 25, 8); scene.add(m);
}
// set 0: grass, you + ant
ground(SET(0), '#7cc46a'); pebbles(SET(0), 30, '#b9a38a'); sweep(SET(0), '#a8d8f0');
for (let i = 0; i < 40; i++) mesh(Cap(0.04, 0.5 + hash(i, 5) * 0.6), '#5fae4f', scene, { pos: [SET(0) + (hash(i, 6) - 0.5) * 8, 0.3, -1.5 - hash(i, 7) * 3], rot: [0, 0, (hash(i, 8) - 0.5) * 0.4] });
const guy0 = makeGuy(); scene.add(guy0.g);
const ant0 = makeAnt(); ant0.position.set(SET(0) + 0.55, 0, 0.25); ant0.scale.setScalar(0.5); ant0.rotation.y = -0.5; scene.add(ant0);
const poof = Array.from({ length: 12 }, (_, i) => mesh(S(0.12), '#ffffff', scene, { pos: [SET(0), 0, 0] }));
// set 1: skyscraper
ground(SET(1), '#9aa0a8'); sweep(SET(1), '#9fd0ee');
const bld = mesh(Box(5, 36, 5), '#c9d3dc', scene, { pos: [SET(1), 18, -1] });
for (let y = 1; y < 36; y += 1.6) for (let k = -1.6; k <= 1.6; k += 1.1) mesh(Box(0.6, 0.9, 0.12), '#5e86b0', scene, { pos: [SET(1) + k, y, 1.52] });
for (let i = 0; i < 3; i++) mesh(Box(1.2, 1, 1.2), ['#e9d36a', '#e07a5f', '#81b29a'][i], scene, { pos: [SET(1) + 5 + i * 1.8, 0.5, 2] });
const guy1 = makeGuy(); scene.add(guy1.g);
const airArrows = Array.from({ length: 4 }, (_, i) => { const g = new THREE.Group(); mesh(Cyl(0.05, 0.05, 0.6, 10), '#ffffff', g); mesh(new THREE.ConeGeometry(0.14, 0.25, 14), '#ffffff', g, { pos: [0, 0.42, 0] }); scene.add(g); return g; });
// set 2: water drop
ground(SET(2), '#d9b98c'); pebbles(SET(2), 12, '#a88b6a', 3); sweep(SET(2), '#f3d9a8');
const drop2 = mesh(S(1.1, 40, 30), '#57b5ff', scene, { pos: [SET(2) - 0.4, 0.82, 0], scale: [1.15, 0.78, 1], extra: { transparent: true, opacity: 0.62, roughness: 0.15, bumpScale: 0.2 } });
mesh(S(0.16), '#ffffff', scene, { pos: [SET(2) - 0.75, 1.35, 0.7], scale: [1.4, 0.7, 0.6] });
const guy2 = makeGuy(); scene.add(guy2.g);
// set 3: rain
ground(SET(3), '#86b86f'); pebbles(SET(3), 20, '#8f7d68', 4); sweep(SET(3), '#9aa7bf');
const guy3 = makeGuy(); scene.add(guy3.g);
const tearGeo = new THREE.LatheGeometry(Array.from({ length: 16 }, (_, i) => { const u = i / 15; return new THREE.Vector2(Math.sin(u * Math.PI) * 0.35 * (1 - u * 0.55) + 0.001, u * 0.95); }), 24);
const RAIN = [[-0.9, -0.4, 0.0], [1.0, -0.8, 0.35], [-0.2, -1.6, 0.7], [0.75, -0.3, 1.0], [0.45, 0.3, wAt('rain', 'heavier') - 13.59 - 0.35], [-1.2, 0.2, 1.75], [0.9, -1.2, 2.2], [-0.6, -0.9, 2.7], [1.3, 0.1, 3.1], [-0.3, -0.2, 3.5]];
const drops3 = RAIN.map(() => mesh(tearGeo, '#4aa8ff', scene, { extra: { transparent: true, opacity: 0.8, roughness: 0.2, bumpScale: 0.2 } }));
const splash3 = RAIN.map(() => mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 24), '#4aa8ff', scene, { rot: [Math.PI / 2, 0, 0], extra: { transparent: true, opacity: 0.8, roughness: 0.2 } }));
// set 4: cold + cookie
ground(SET(4), '#e8cfa6'); sweep(SET(4), '#c9e4f5');
const guy4 = makeGuy(); scene.add(guy4.g);
const heat = Array.from({ length: 6 }, (_, i) => mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16, Math.PI), '#ff8a3d', scene));
const cookie = new THREE.Group(); scene.add(cookie);
mesh(Cyl(1.1, 1.15, 0.3, 32), '#d39a55', cookie, { pos: [0, 0.15, 0] });
for (let i = 0; i < 9; i++) mesh(S(0.12), '#4a2a18', cookie, { pos: [(hash(i, 1) - 0.5) * 1.5, 0.32, (hash(i, 2) - 0.5) * 1.5], scale: [1, 0.6, 1] });
const bite = mesh(Cyl(0.45, 0.45, 0.5, 20), '#e8cfa6', cookie, { pos: [-1.05, 0.15, 0.2] });
// set 5: mine shaft cross-section
const X5 = SET(5);
mesh(Box(30, 1, 6), '#6a4a32', scene, { pos: [X5, -0.5, 0] });
mesh(Box(30, 30, 1), '#3d2a1e', scene, { pos: [X5, 4, -1.5] });
const layerCols = ['#8a5a3a', '#a06a42', '#7a4e34', '#b07a4c', '#6e4a30'];
for (const s of [-1, 1]) for (let i = 0; i < 5; i++) mesh(Box(8, 2.6, 3), layerCols[(i + (s > 0 ? 1 : 0)) % 5], scene, { pos: [X5 + s * 4.9, 1.3 + i * 2.6, 0] });
for (const s of [-1, 1]) mesh(Box(8, 0.4, 3), '#7cc46a', scene, { pos: [X5 + s * 4.9, 13.2, 0] });
mesh(Box(4, 2.2, 3), '#3d2a1e', scene, { pos: [X5 + 2.8, 1.1, -0.2] });
sweep(X5, '#a8d8f0');
const mouse = makeMouse(); scene.add(mouse.g);
// set 6: umbrella + snack
ground(SET(6), '#7cc46a'); pebbles(SET(6), 20, '#b9a38a'); sweep(SET(6), '#b3c3d9');
const guy6 = makeGuy(); scene.add(guy6.g);
const umb = new THREE.Group(); scene.add(umb);
mesh(Cyl(0.02, 0.02, 1.0, 8), '#8a5a3a', umb, { pos: [0, 0.5, 0] });
const canopy = mesh(new THREE.ConeGeometry(0.75, 0.35, 8, 1, true), '#ff6fae', umb, { pos: [0, 1.1, 0] }); canopy.material = clay('#ff6fae', { side: THREE.DoubleSide });
const crumb = mesh(new THREE.DodecahedronGeometry(0.14), '#d39a55', scene);
const drops6 = Array.from({ length: 8 }, (_, i) => mesh(tearGeo, '#4aa8ff', scene, { scale: [0.6, 0.6, 0.6], extra: { transparent: true, opacity: 0.8, roughness: 0.2, bumpScale: 0.2 } }));

const BG = ['#a8d8f0', '#9fd0ee', '#f3d9a8', '#9aa7bf', '#c9e4f5', '#a8d8f0', '#b3c3d9'].map((c) => new THREE.Color(c));
// ---------- labels ----------
const LBL = [];
function label(text, bg, top, a, b, rot = -3) { const d = document.createElement('div'); d.className = 'lbl'; d.textContent = text; d.style.background = bg; d.style.top = top + 'px'; $('labels').appendChild(d); LBL.push({ d, a, b, rot }); }
label('SHRINK!', '#ffd04a', 260, wAt('hook', 'shrank') - 0.05, CUT.fall - 0.05, -4);
label('SKYSCRAPER', '#bfe3ff', 230, wAt('fall', 'skyscraper') - 0.1, CUT.why - 0.05, 3);
label('TOTALLY FINE ✓', '#b9f0a8', 360, wAt('fall', 'walk') - 0.05, CUT.why - 0.05, -3);
label('SLOW FALL ✓', '#b9f0a8', 230, wAt('why', 'barely') - 0.1, CUT.water - 0.05, -3);
label('AIR PUSHES BACK', '#bfe3ff', 360, wAt('why', 'air') - 0.1, CUT.water - 0.05, 3);
label('WATER = GLUE', '#bfe3ff', 230, wAt('water', 'glue') - 0.1, CUT.rain - 0.05, -4);
label('STUCK ✗', '#ffb3b3', 360, wAt('water', 'trap') - 0.1, CUT.rain - 0.05, 3);
label('RAINDROP > YOU', '#bfe3ff', 230, wAt('rain', 'heavier') - 0.1, CUT.food - 0.05, 3);
label('HEAT: ESCAPING', '#ffcf9e', 230, wAt('food', 'heat') - 0.1, CUT.real - 0.05, -3);
label('EAT: NONSTOP', '#ffd04a', 360, wAt('food', 'eat') - 0.05, CUT.real - 0.05, 3);
label('1926 · J.B.S. HALDANE', '#fff0c9', 230, wAt('real', 'nineteen') - 0.1, CUT.end - 0.05, -2);
label('MINE SHAFT', '#e8c9a8', 360, wAt('real', 'mine') - 0.1, CUT.end - 0.05, 3);
label('UMBRELLA ✓', '#ffb3d9', 230, wAt('end', 'umbrella') - 0.1, L.outro.start - 0.1, -3);
label('SNACKS ✓', '#ffd04a', 360, wAt('end', 'snacks') - 0.1, L.outro.start - 0.1, 3);
label('FOLLOW FOR MORE', '#fff0c9', 260, L.outro.start - 0.05, DURATION + 1, -3);
label('WHAT IFS!', '#ffd04a', 400, wAt('outro', 'what') - 0.05, DURATION + 1, 3);

// paper grain on top
{ const c = $('grain').getContext('2d'), d = c.createImageData(540, 960); for (let i = 0; i < d.data.length; i += 4) { const v = 110 + hash(i, 3) * 40; d.data.set([v, v, v, 255], i); } c.putImageData(d, 0, 0); }

// ---------- animation helpers ----------
let frameSeed = 0;
function boil(obj, id, amt = 0.025) {
  const k = 1 + (hash(frameSeed, id) - 0.5) * amt;
  obj.scale.multiplyScalar(k);
  obj.rotation.z += (hash(frameSeed, id, 7) - 0.5) * amt * 0.6;
}
function placeGuy(G, x, y, z, s, { ry = 0, armL = 0.25, armR = -0.25, squash = 1, lean = 0, walk = 0, tq = 0 } = {}) {
  G.g.position.set(x, y, z); G.g.rotation.set(0, ry, lean); G.g.scale.set(s / Math.sqrt(squash), s * squash, s / Math.sqrt(squash));
  G.arms[0].rotation.set(0, 0, -armL); G.arms[1].rotation.set(0, 0, -armR);
  G.body.position.y = walk ? Math.abs(Math.sin(tq * 10)) * 0.06 : 0;
}
function aim(pos, target) { cam.position.set(...pos); cam.lookAt(...target); }
function light(x) { sun.position.set(x + 5, 14, 9); sun.target.position.set(x, 0, 0); }

const captions = makeCaptions($('captions'), TL, { maxWords: 3, maxChars: 14 });
window.renderAt = (t) => {
  const tq = Math.floor(t * 12) / 12;       // stop-motion: 12 poses per second
  frameSeed = Math.floor(t * 12);
  for (const G of [guy0, guy1, guy2, guy3, guy4, guy6]) G.g.visible = false;
  for (const o of [mouse.g, umb, crumb, cookie, ...drops3, ...splash3, ...drops6, ...heat, ...airArrows, ...poof]) o.visible = false;
  const setI = t < CUT.fall ? 0 : t < CUT.water ? 1 : t < CUT.rain ? 2 : t < CUT.food ? 3 : t < CUT.real ? 4 : t < CUT.end ? 5 : 6;
  scene.background = BG[setI];

  if (t < CUT.fall) {
    // hook: you shrink down to ant size
    light(SET(0));
    const k = spring(tq - (wAt('hook', 'shrank') - 0.1), 12, 6);
    const s = lerp(1.6, 0.42, k);
    guy0.g.visible = true;
    placeGuy(guy0, SET(0), 0, 0, s, { ry: 0.25, armL: lerp(0.3, 1.2, k), armR: lerp(-0.3, -1.2, k), squash: 1 + Math.sin(k * 9) * 0.08 * (1 - k) });
    boil(guy0.g, 1);
    ant0.scale.setScalar(0.5); boil(ant0, 2);
    const pk = clamp01((tq - (wAt('hook', 'shrank') - 0.05)) / 0.5);
    poof.forEach((p, i) => { const a = i / 12 * Math.PI * 2; p.visible = pk > 0 && pk < 1; p.position.set(SET(0) + Math.cos(a) * pk * 1.2, 0.6 + Math.sin(a) * pk * 0.8, 0.3); p.scale.setScalar(1 - pk * 0.8); });
    const ck = ease((tq - (wAt('hook', 'shrank') + 0.1)) / 0.6);
    aim([SET(0) + lerp(0.6, 0.55, ck), lerp(1.6, 0.4, ck), lerp(5.2, 1.9, ck)], [SET(0) + lerp(0, 0.3, ck), lerp(1.3, 0.3, ck), 0]);
  } else if (t < CUT.water) {
    // skyscraper fall, then the slow-fall explainer
    light(SET(1));
    guy1.g.visible = true;
    const X = SET(1) + 0.6, Z = 2.2;
    if (t < CUT.why) {
      const j = wAt('fall', 'fall'), land = wAt('fall', 'and');
      const u = clamp01((tq - j) / (land - j));
      let y = lerp(36, 0, u * u), x = X, squash = 1, walk = 0;
      if (tq > land) { squash = 1 - 0.35 * Math.exp(-(tq - land) * 6) * Math.cos((tq - land) * 18); }
      if (tq > wAt('fall', 'walk') - 0.1) { x = X + (tq - wAt('fall', 'walk') + 0.1) * 0.7; walk = 1; }
      placeGuy(guy1, x, y, Z, 0.5, { ry: walk ? 1.3 : 0.3, armL: u > 0 && u < 1 ? 2.6 : 0.3, armR: u > 0 && u < 1 ? -2.6 : -0.3, squash, walk, tq });
      boil(guy1.g, 3);
      const camY = Math.max(0.5, y + 0.4);
      if (u <= 0) aim([X + 1.4, 36.6, Z + 2.6], [X, 36.3, Z]);
      else aim([X + 2.2, camY + 0.6, Z + 3.6], [X + 0.3, camY - 0.1, Z]);
      
    } else {
      const y = 14 - (tq - CUT.why) * 0.35;
      placeGuy(guy1, X, y, Z, 0.5, { ry: 0.4, armL: 2.4 + Math.sin(tq * 6) * 0.2, armR: -2.4 - Math.sin(tq * 6) * 0.2 });
      guy1.g.rotation.z = Math.sin(tq * 2.5) * 0.25;
      boil(guy1.g, 4);
      airArrows.forEach((a, i) => { a.visible = tq > wAt('why', 'air') - 0.2; a.position.set(X - 0.45 + i * 0.3, y - 0.7 + ((tq * 0.8 + i * 0.25) % 1) * 0.4, Z); a.scale.setScalar(0.6); boil(a, 10 + i); });
      aim([X + 1.0, y + 0.7, Z + 2.6], [X, y + 0.25, Z]);
    }
  } else if (t < CUT.rain) {
    // stuck in a water drop
    light(SET(2));
    guy2.g.visible = true;
    const stuck = tq > wAt('water', 'trap') - 0.2;
    const pull = stuck ? Math.max(0, Math.sin(tq * 4)) * 0.2 : 0;
    placeGuy(guy2, SET(2) + 0.55 + pull, 0, 0.35, 0.5, { ry: 0.9, armL: 2.2 + Math.sin(tq * 9) * 0.6, armR: -1.2 - Math.sin(tq * 7) * 0.5, lean: -pull * 0.8 });
    boil(guy2.g, 5);
    drop2.scale.set(1.15 + pull * 0.4, 0.78, 1); boil(drop2, 6, 0.015);
    aim([SET(2) + 1.3, 1.0, 3.4], [SET(2) + 0.3, 0.55, 0]);
  } else if (t < CUT.food) {
    // raindrops the size of boulders
    light(SET(3));
    guy3.g.visible = true;
    const t3 = tq - CUT.rain;
    const hitK = clamp01((tq - (wAt('rain', 'heavier') - 0.05)) / 0.5);
    placeGuy(guy3, SET(3) + Math.sin(t3 * 2.2) * 0.15, 0, 0.2, 0.5, { ry: 0.3, armL: 2.5, armR: -2.5, squash: 1 - 0.25 * Math.sin(hitK * Math.PI) });
    boil(guy3.g, 7);
    RAIN.forEach(([dx, dz, t0], i) => {
      const age = t3 - t0, fallT = 0.45;
      const d = drops3[i], sp = splash3[i];
      d.visible = age > -fallT && age < 0; sp.visible = age >= 0 && age < 0.5;
      d.position.set(SET(3) + dx, Math.max(0, -age / fallT) * 7, dz);
      d.rotation.set(Math.PI, 0, 0); d.position.y += 0.95;
      sp.position.set(SET(3) + dx, 0.06, dz); sp.scale.setScalar(1 + age * 4); sp.material.opacity = 0.8 * (1 - age / 0.5);
    });
    aim([SET(3) + 0.5, 1.2, 3.4], [SET(3), 0.7, 0]);
  } else if (t < CUT.real) {
    // cold, then eating nonstop
    light(SET(4));
    guy4.g.visible = true;
    const eat = tq > wAt('food', 'eat') - 0.4;
    const shiver = eat ? 0 : Math.sin(tq * 80) * 0.03;
    placeGuy(guy4, SET(4) + shiver + (eat ? -0.35 : 0), 0, 0.2, 0.5, { ry: eat ? -0.8 : 0.2, armL: eat ? 1.3 + Math.sin(tq * 14) * 0.3 : 0.9, armR: eat ? -1.3 - Math.sin(tq * 14) * 0.3 : -0.9, squash: eat ? 1 + Math.sin(tq * 14) * 0.04 : 0.95 });
    boil(guy4.g, 8);
    heat.forEach((h, i) => { const u = (tq * 0.7 + i / 6) % 1; h.visible = !eat; h.position.set(SET(4) + (i % 2 ? 0.25 : -0.25) + Math.sin(u * 8) * 0.05, 0.4 + u * 1.2, 0.2); h.scale.setScalar(1 - u * 0.6); h.rotation.set(0, 0, Math.sin(u * 6) * 0.5); });
    const ck = spring(tq - (wAt('food', 'eat') - 0.4), 10, 6);
    cookie.visible = eat; cookie.position.set(SET(4) - 1.9 + (1 - ck) * -3, 0, 0); cookie.rotation.set(0, 0.4, 0);
    bite.scale.setScalar(1 + Math.max(0, tq - wAt('food', 'eat')) * 0.25);
    boil(cookie, 9, 0.012);
    aim([SET(4) + 0.4, 1.1, 3.2], [SET(4) - 0.4, 0.55, 0]);
  } else if (t < CUT.end) {
    // Haldane's mouse down the mine shaft
    light(X5);
    const d0 = wAt('real', 'drop') - 0.1, d1 = wAt('real', 'shaft') + 0.1;
    const u = clamp01((tq - d0) / (d1 - d0));
    let my = lerp(13.4, 0, u * u), mx = X5 - (u <= 0 ? 0.7 : 0), sq = 1;
    if (tq > d1) sq = 1 - 0.3 * Math.exp(-(tq - d1) * 6) * Math.cos((tq - d1) * 18);
    const walkT = wAt('real', 'walk') - 0.1;
    if (tq > walkT) mx = X5 + (tq - walkT) * 1.6;
    mouse.g.visible = true;
    mouse.g.position.set(mx, my, 0.3); mouse.g.scale.set(0.6, 0.6 * sq, 0.6); mouse.g.rotation.set(0, 0, u > 0 && u < 1 ? Math.sin(tq * 9) * 0.3 : 0);
    mouse.stars.visible = tq > d1 && tq < walkT + 0.4; mouse.stars.rotation.y = tq * 6;
    boil(mouse.g, 11);
    const camY = u <= 0 ? 13.5 : Math.max(1.4, my + 0.9);
    aim([X5 + 1.5, camY + 1.6, 9.5], [X5, camY - 0.3, 0]);
  } else {
    // bring an umbrella. and snacks.
    light(SET(6));
    guy6.g.visible = true;
    placeGuy(guy6, SET(6), 0, 0, 0.6, { ry: 0.3, armL: 2.6, armR: tq > wAt('end', 'snacks') - 0.2 ? -1.6 + Math.sin(tq * 8) * 0.3 : -0.4 });
    boil(guy6.g, 12);
    umb.visible = true;
    umb.position.set(SET(6) - 0.3, 0.55, 0.05); umb.rotation.set(0, 0, 0.1); boil(umb, 13, 0.015);
    const hand = new THREE.Vector3(0, -0.34, 0); guy6.arms[1].localToWorld(hand);
    crumb.visible = tq > wAt('end', 'snacks') - 0.2; crumb.position.copy(hand); crumb.position.y += 0.08;
    drops6.forEach((d, i) => { const u = (tq * 0.9 + i / 8) % 1; d.position.set(SET(6) - 0.3 + (hash(i, 3) - 0.5) * 1.6, 3 - u * 3.2, (hash(i, 4) - 0.5) * 0.6); d.rotation.set(Math.PI, 0, 0); d.position.y += 0.6; d.visible = d.position.y > 1.3 || Math.abs(d.position.x - SET(6) + 0.3) > 0.7; });
    const ok = ease((tq - L.outro.start) / 0.6);
    aim([SET(6) + 0.8, lerp(1.1, 1.6, ok), lerp(3.2, 4.4, ok)], [SET(6) - 0.1, lerp(0.75, 1.1, ok), 0]);
  }
  renderer.render(scene, cam);
  for (const l of LBL) {
    const on = t >= l.a && t < l.b;
    l.d.style.opacity = on ? 1 : 0;
    if (on) l.d.style.transform = `translateX(-50%) rotate(${l.rot}deg) scale(${lerp(0.3, 1, spring(Math.floor((t - l.a) * 12) / 12, 16, 7))})`;
  }
  captions(t);
};
window.DURATION = DURATION;
window.SFX = [
  { t: wAt('hook', 'shrank'), type: 'blip', f: 900, slope: -1600, dur: 0.4, gain: 0.9 },
  { t: wAt('hook', 'shrank') + 0.05, type: 'whoosh', dur: 0.4, gain: 0.5 },
  ...[CUT.fall, CUT.why, CUT.water, CUT.rain, CUT.food, CUT.real, CUT.end].map((c) => ({ t: c - 0.15, type: 'whoosh', dur: 0.35, gain: 0.35 })),
  { t: wAt('fall', 'fall'), type: 'whoosh', dur: 1.2, gain: 0.7 },
  { t: wAt('fall', 'and'), type: 'thump', f: 120, gain: 0.7 },
  { t: wAt('water', 'glue'), type: 'scrape', dur: 0.5, gain: 0.4 },
  ...RAIN.map(([, , t0]) => ({ t: CUT.rain + t0, type: 'thump', f: 90, gain: 0.6 })),
  { t: wAt('food', 'eat'), type: 'crackle', dur: 1.0, gain: 0.5 },
  { t: wAt('real', 'drop'), type: 'whoosh', dur: 1.2, gain: 0.6 },
  { t: wAt('real', 'shaft') + 0.1, type: 'thump', f: 100, gain: 0.8 },
  { t: wAt('real', 'walk'), type: 'chime', f: 1046, gain: 0.6 },
  { t: wAt('end', 'snacks'), type: 'blip', f: 700, slope: 1200, dur: 0.2, gain: 0.6 },
];
window.MUSIC = { style: 'beat', bpm: 104, roots: [65.41, 55, 43.65, 49], gain: 0.7 };
await document.fonts.load('700 60px Fredoka');
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
