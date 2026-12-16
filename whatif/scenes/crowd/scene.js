// "What if all 8 billion people stood shoulder to shoulder?" — isometric diorama style:
// orthographic camera at the true isometric angle, pastel cut-away tiles that drop in.
import * as THREE from 'three';
import { makeCaptions, show } from '/lib/captions.js';

const W = 1080, H = 1920;
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const outBounce = (x) => { x = clamp01(x); const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/crowd/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const CUT = { q: L.q.start - 0.1, reveal: L.reveal.start - 0.1, square: L.square.start - 0.1, packed: wAt('square', 'packed') - 0.1, rest: L.rest.start - 0.1, outro: L.outro.start - 0.1 };
const T_FILL0 = wAt('hook', 'stood') - 0.1, T_FILL1 = L.hook.end;
const T_TOKYO0 = wAt('reveal', 'we'), T_TOKYO1 = wAt('reveal', 'tokyo') + 0.4;

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
scene.add(new THREE.HemisphereLight(0xfff4ec, 0xb8a8d8, 1.7));
const sun = new THREE.DirectionalLight(0xffffff, 2.0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(-0.45, 1, 0.75).normalize();

const box = new THREE.BoxGeometry(1, 1, 1);
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function addBox(parent, m, sx, sy, sz, x, y, z, shadow = true) {
  const o = new THREE.Mesh(box, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z);
  o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
}
// a diorama tile: top surface + layered cut-away sides
function slab(parent, w, d, h, top) {
  const layers = [[0.14, top], [0.46, 0xb98a5e], [0.4, 0x8f7a6c]];
  let y = 0;
  for (const [f, c] of layers) { const th = h * f; addBox(parent, mat(c), w, th, d, 0, y - th / 2, 0, false); y -= th; }
}

// ---------- tile A: a plaza that fills with people (units: metres) ----------
const A = new THREE.Group(); scene.add(A);
slab(A, 34, 34, 5, 0x9fd08a);
addBox(A, mat(0xece6db), 26, 0.06, 26, 0, 0.03, 0, false);
const treeLeaf = mat(0x6dbf73), trunkM = mat(0x9b6b45);
function tree(parent, x, z, s) { addBox(parent, trunkM, 0.25 * s, 1.2 * s, 0.25 * s, x, 0.6 * s, z); const l = new THREE.Mesh(new THREE.SphereGeometry(0.9 * s, 12, 8), treeLeaf); l.position.set(x, 1.7 * s, z); l.castShadow = true; parent.add(l); }
for (let i = 0; i < 14; i++) { const k = i / 14 * 4, side = Math.floor(k), f = k - side; const p = -15 + f * 30; const [x, z] = [[p, -15.5], [15.5, p], [-p, 15.5], [-15.5, -p]][side]; tree(A, x, z, 0.9 + hash(i, 3) * 0.3); }
for (const [x, z, h, c] of [[-11, -11, 6, 0xf6c6a8], [-5, -13.5, 4, 0xc8d8f6], [12.5, -9, 7, 0xf2e1a1]]) addBox(A, mat(c), 4, h, 3, x, h / 2, z);
// people: 0.5 m grid in a 24 m square = 2,304 people (4 per m²)
const GRID = 48, SP = 0.5;
const PEOPLE = [];
for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
  const x = (i - GRID / 2 + 0.5) * SP, z = (j - GRID / 2 + 0.5) * SP;
  PEOPLE.push({ x: x + (hash(i, j, 1) - 0.5) * 0.08, z: z + (hash(i, j, 2) - 0.5) * 0.08, d: Math.hypot(x, z) + hash(i, j, 3) * 3, c: i * GRID + j });
}
PEOPLE.sort((a, b) => a.d - b.d);
const bodyI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.17, 0.62, 10), mat(0xffffff), PEOPLE.length);
const headI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 8), mat(0xffffff), PEOPLE.length);
bodyI.castShadow = headI.castShadow = true; A.add(bodyI, headI);
const shirts = [0xe8505b, 0x4f8fe8, 0xffcf5a, 0x5fc08a, 0xa87fe0, 0xff9a5a, 0x3fc3c8, 0xf2f2f2];
const skins = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
const col = new THREE.Color();
PEOPLE.forEach((p, k) => { bodyI.setColorAt(k, col.set(shirts[p.c % 8])); headI.setColorAt(k, col.set(skins[(p.c * 7) % 5])); });
const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
function posePeople(t) {
  const n = PEOPLE.length;
  PEOPLE.forEach((p, k) => {
    const ta = lerp(T_FILL0, T_FILL1, Math.pow(k / n, 0.8)) - (k < 12 ? 2 : 0); // a dozen people are already there
    const a = (t - ta) / 0.35;
    if (a < 0) { m4.makeScale(0, 0, 0); bodyI.setMatrixAt(k, m4); headI.setMatrixAt(k, m4); return; }
    const y = 2.5 * (1 - outBounce(a));
    const bob = Math.sin(t * 6 + p.c) * 0.02;
    m4.compose(v3.set(p.x, 0.37 + y + bob, p.z), q0, s3.set(1, 1, 1)); bodyI.setMatrixAt(k, m4);
    m4.compose(v3.set(p.x, 0.8 + y + bob, p.z), q0, s3.set(1, 1, 1)); headI.setMatrixAt(k, m4);
  });
  bodyI.instanceMatrix.needsUpdate = headI.instanceMatrix.needsUpdate = true;
}
// a 1 m² tile highlight
const m2 = new THREE.Group(); A.add(m2);
for (const [sx, sz, x, z] of [[1.05, 0.06, 0, -0.5], [1.05, 0.06, 0, 0.5], [0.06, 1.05, -0.5, 0], [0.06, 1.05, 0.5, 0]]) addBox(m2, new THREE.MeshBasicMaterial({ color: 0xffcf5a }), sx, 0.08, sz, x, 0.1, z, false);
const m2Fill = addBox(m2, new THREE.MeshBasicMaterial({ color: 0xffcf5a, transparent: true, opacity: 0.35 }), 1, 0.02, 1, 0, 0.08, 0, false);
m2.position.set(3, 1.0, 3);

// ---------- tile B: a continent (stylized) ----------
const B = new THREE.Group(); B.position.set(1000, 0, 0); scene.add(B);
slab(B, 120, 90, 14, 0x9fd08a);
for (let i = 0; i < 22; i++) {
  const x = (hash(i, 1) - 0.5) * 100, z = (hash(i, 2) - 0.5) * 70, h = 6 + hash(i, 3) * 12;
  const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.6, h, 6), mat(0xb7a99a)); m.position.set(x, h / 2, z); m.castShadow = true; B.add(m);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(h * 0.6 * 0.35, h * 0.35, 6), mat(0xffffff)); cap.position.set(x, h - h * 0.175, z); B.add(cap);
}
for (let i = 0; i < 70; i++) { const x = (hash(i, 7) - 0.5) * 110, z = (hash(i, 8) - 0.5) * 80; const m = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.5, 6), mat(0x4fa865)); m.position.set(x, 2.25, z); m.castShadow = true; B.add(m); }
addBox(B, mat(0x6ec3f0), 120, 0.1, 3, 0, 0.06, 8, false);

// ---------- tile C: Tokyo's area (units: km) ----------
const C = new THREE.Group(); C.position.set(2000, 0, 0); scene.add(C);
slab(C, 120, 120, 16, 0x9fd08a);
const bayShape = new THREE.Shape([[60, 60], [60, 18], [30, 22], [14, 40], [8, 60]].map(([x, z]) => new THREE.Vector2(x, z)));
const bay = new THREE.Mesh(new THREE.ShapeGeometry(bayShape), new THREE.MeshLambertMaterial({ color: 0x6ec3f0, side: THREE.DoubleSide })); bay.rotation.x = Math.PI / 2; bay.position.y = 0.05; C.add(bay);
// Tokyo outline with the same area (2,194 km²) — stylized shape, not the real map
const R0 = Math.sqrt(2194 / (Math.PI * (1 + (0.16 ** 2 + 0.08 ** 2) / 2)));
const blobPts = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2; const r = R0 * (1 + 0.16 * Math.sin(3 * a + 1) + 0.08 * Math.sin(5 * a + 2)); return new THREE.Vector2(Math.cos(a) * r - 6, Math.sin(a) * r - 6); });
const blobShape = new THREE.Shape(blobPts);
const city = new THREE.Mesh(new THREE.ShapeGeometry(blobShape), new THREE.MeshLambertMaterial({ color: 0xe3dde8, side: THREE.DoubleSide })); city.rotation.x = Math.PI / 2; city.position.y = 0.08; city.receiveShadow = true; C.add(city);
// city blocks inside the outline
const inBlob = (x, z) => { const a = Math.atan2(z + 6, x + 6), r = Math.hypot(x + 6, z + 6); return r < R0 * (1 + 0.16 * Math.sin(3 * a + 1) + 0.08 * Math.sin(5 * a + 2)) - 1; };
const blocks = [];
for (let i = 0; i < 1600; i++) { const x = (hash(i, 1) - 0.5) * 70 - 6, z = (hash(i, 2) - 0.5) * 70 - 6; if (inBlob(x, z)) blocks.push({ x, z, h: 0.3 + Math.pow(hash(i, 3), 3) * 4, c: [0xf6c6a8, 0xc8d8f6, 0xf2e1a1, 0xd9c8f0, 0xffffff][i % 5] }); }
const blockI = new THREE.InstancedMesh(box, mat(0xffffff), blocks.length); blockI.castShadow = blockI.receiveShadow = true; C.add(blockI);
blocks.forEach((b, k) => blockI.setColorAt(k, col.set(b.c)));
// the human carpet: colorful dots, sweeping across the city
const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#f2c9a0'; g.fillRect(0, 0, 512, 512);
  const cols = ['#e8505b', '#4f8fe8', '#ffcf5a', '#5fc08a', '#a87fe0', '#ff9a5a', '#3fc3c8', '#ffffff'];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { g.fillStyle = cols[(x * 7 + y * 13 + (x * y) % 5) % 8]; g.beginPath(); g.arc(x * 8 + 4 + (hash(x, y, 1) - 0.5) * 2, y * 8 + 4 + (hash(x, y, 2) - 0.5) * 2, 3.1, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const sweep = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -1000);
const carpetGeo = new THREE.ShapeGeometry(blobShape);
{ const uv = carpetGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 60, uv.getY(i) / 60); }
const carpet = new THREE.Mesh(carpetGeo, new THREE.MeshLambertMaterial({ map: dotTex, clippingPlanes: [sweep], side: THREE.DoubleSide }));
carpet.rotation.x = Math.PI / 2; carpet.position.y = 0.12; carpet.receiveShadow = true; C.add(carpet);
// the 45 km square, raised and outlined
const sq = new THREE.Group(); C.add(sq);
const sqM = new THREE.MeshBasicMaterial({ color: 0xe8505b });
for (const [sx, sz, x, z] of [[45.8, 0.8, 0, -22.5], [45.8, 0.8, 0, 22.5], [0.8, 45.8, -22.5, 0], [0.8, 45.8, 22.5, 0]]) addBox(sq, sqM, sx, 0.8, sz, x, 0, z, false);
const sqFill = addBox(sq, new THREE.MeshBasicMaterial({ color: 0xe8505b, transparent: true, opacity: 0.18 }), 45, 0.2, 45, 0, 0, 0, false);
sq.position.set(-6, 0.6, -6);

// ---------- tile D: the world (stylized continents) ----------
const D = new THREE.Group(); D.position.set(3000, 0, 0); scene.add(D);
slab(D, 200, 110, 20, 0x6ec3f0);
const cont = (pts, x, z, s) => { const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a * s + x, b * s + z))); const g = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }); const m = new THREE.Mesh(g, mat(0x9fd08a)); m.rotation.x = Math.PI / 2; m.position.y = 1.25; m.castShadow = m.receiveShadow = true; D.add(m); };
const blob = (n, seed) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; const r = 1 + 0.25 * Math.sin(3 * a + seed) + 0.12 * Math.sin(7 * a + seed * 2); return [Math.cos(a) * r, Math.sin(a) * r]; });
cont(blob(40, 1), -62, -22, 17); cont(blob(40, 2), -48, 22, 12); cont(blob(40, 3), 0, -26, 13); cont(blob(40, 4), 6, 10, 15); cont(blob(40, 5), 44, -22, 26); cont(blob(40, 6), 70, 28, 10);
const JAPAN = new THREE.Vector3(75, 1.3, -18);
cont(blob(24, 8), 75, -18, 3.2);
const dot = addBox(D, new THREE.MeshBasicMaterial({ color: 0xe8505b }), 0.6, 0.4, 0.6, JAPAN.x, 2.6, JAPAN.z, false);
const pin = new THREE.Group(); D.add(pin);
const pinHead = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), mat(0xe8505b)); pinHead.position.y = 12; pinHead.castShadow = true; pin.add(pinHead);
const pinStem = new THREE.Mesh(new THREE.ConeGeometry(1.1, 10, 12), mat(0xe8505b)); pinStem.rotation.x = Math.PI; pinStem.position.y = 6.5; pin.add(pinStem);
pin.position.set(JAPAN.x, 2, JAPAN.z);

// ---------- camera ----------
const ISO = new THREE.Vector3(1, 1, 1).normalize();
function iso(target, viewH) {
  cam.position.copy(target).addScaledVector(ISO, 1000);
  cam.up.set(0, 1, 0); cam.lookAt(target);
  const hw = viewH * W / H / 2;
  cam.left = -hw; cam.right = hw; cam.top = viewH / 2; cam.bottom = -viewH / 2; cam.updateProjectionMatrix();
  sun.position.copy(target).addScaledVector(SUN_DIR, viewH * 2); sun.target.position.copy(target);
  const s = viewH * 0.9; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: viewH * 5 }); sun.shadow.camera.updateProjectionMatrix();
}
function project(p) { cam.updateMatrixWorld(); v3.copy(p).project(cam); return [(v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H, v3.z]; }
function placeTag(el, p, o) { const [x, y] = project(p); el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.opacity = o; }

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF ALL <span class="y">8 BILLION</span> OF US STOOD TOGETHER?'],
  [CUT.q, 'HOW MUCH SPACE? <span class="y">GUESS</span>'],
  [CUT.reveal, 'ANSWER · <span class="y">ONE CITY</span>'],
  [CUT.rest, 'THE REST OF EARTH · <span class="y">EMPTY</span>'],
  [CUT.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
// tiles drop in with a bounce at each cut
function drop(group, t0, t) { const k = clamp01((t - t0) / 0.45); group.position.y = (1 - outBounce(k)) * 60 * (group === A ? 0.3 : 1); }

window.renderAt = (t) => {
  const sub = (a, b) => clamp01((t - a) / (b - a));
  posePeople(t);
  // which tile
  let tile = A, target = new THREE.Vector3(0, 0, 0), viewH = 52;
  if (t < CUT.q) { const k = ease(sub(0, CUT.q)); viewH = lerp(40, 46, k); target.set(0, 1, 0); }
  else if (t < CUT.reveal) { tile = B; viewH = lerp(190, 210, sub(CUT.q, CUT.reveal)); target.set(1000, 0, 0); }
  else if (t < CUT.packed) { tile = C; viewH = lerp(200, 185, ease(sub(CUT.reveal, CUT.packed))); target.set(2000 - 4, 0, -4); }
  else if (t < CUT.rest) { tile = A; const k = ease(sub(CUT.packed, CUT.rest)); viewH = lerp(24, 17, k); target.set(3, 0.6, 3); }
  else { tile = D; const k = ease(sub(CUT.outro, DURATION)); viewH = lerp(250, 290, ease(sub(CUT.rest, DURATION))); target.set(3000 + 22 + 6 * k, 0, -14); }
  for (const g of [A, B, C, D]) g.visible = g === tile;
  const cutAt = { [A.id]: t < CUT.q ? -1 : CUT.packed, [B.id]: CUT.q, [C.id]: CUT.reveal, [D.id]: CUT.rest }[tile.id];
  drop(tile, cutAt, t);
  iso(target, viewH);

  // Tokyo: the human carpet sweeps west → east and buildings sink under it
  const sweepX = lerp(-40, 30, ease(sub(T_TOKYO0, T_TOKYO1)));
  sweep.normal.set(-1, 0, 0); sweep.constant = 2000 + sweepX;
  blocks.forEach((b, k) => {
    const covered = clamp01((sweepX - b.x) / 4);
    m4.compose(v3.set(b.x, b.h * (1 - covered) / 2 + 0.1, b.z), q0, s3.set(0.9, Math.max(0.001, b.h * (1 - covered)), 0.9));
    blockI.setMatrixAt(k, m4);
  });
  blockI.instanceMatrix.needsUpdate = true;
  const sqOn = t >= wAt('square', 'forty') - 0.2;
  sq.visible = tile === C && sqOn; sq.position.y = 0.6 + (1 - outBounce(clamp01((t - wAt('square', 'forty') + 0.2) / 0.5))) * 25;
  m2.visible = tile === A && t >= wAt('square', 'four') - 0.1;
  m2Fill.material.opacity = 0.25 + 0.2 * Math.sin(t * 8);
  const pk = clamp01((t - CUT.rest - 0.4) / 0.5);
  pin.position.y = 2 + (1 - outBounce(pk)) * 40; pin.visible = pk > 0;
  pinHead.scale.setScalar(1 + 0.12 * Math.sin(t * 7));

  // overlays
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05);
  const cn = Math.round(8.2e9 * Math.pow(clamp01((t - T_FILL0) / (T_FILL1 - T_FILL0)), 2));
  $('cnum').textContent = cn.toLocaleString('en-US');
  show($('counter'), t, T_FILL0 - 0.1, CUT.q - 0.05, { pop: false });
  show($('bigQ'), t, CUT.q + 0.1, CUT.reveal - 0.05);
  placeTag($('tagM2'), new THREE.Vector3(3, 2.4, 3), m2.visible ? 1 : 0);
  placeTag($('tagTokyo'), new THREE.Vector3(2000 - 6, 3, -6 - R0 * 0.6), tile === C && t > wAt('reveal', 'tokyo') - 0.1 && !sqOn ? 1 : 0);
  placeTag($('tagSq'), new THREE.Vector3(2000 - 6 + 22.5, 2, -6), sq.visible && t > wAt('square', 'kilometers') ? 1 : 0);
  placeTag($('tagPin'), new THREE.Vector3(3000 + JAPAN.x, 17, JAPAN.z), pin.visible && pk >= 1 ? 1 : 0);
  show($('cardSq'), t, wAt('square', 'kilometers') + 0.2, CUT.packed - 0.05);

  renderer.render(scene, cam);
};
window.DURATION = DURATION;
window.SFX = [
  { t: T_FILL0, type: 'crackle', dur: T_FILL1 - T_FILL0, gain: 0.6 },
  ...[CUT.q, CUT.reveal, CUT.packed, CUT.rest].map((c) => ({ t: c + 0.18, type: 'thump', f: 60, gain: 1.0 })),
  ...[CUT.q, CUT.reveal, CUT.packed, CUT.rest, CUT.outro].map((c) => ({ t: c - 0.22, type: 'whoosh', dur: 0.4, gain: 0.35 })),
  { t: T_TOKYO0, type: 'rumble', dur: T_TOKYO1 - T_TOKYO0, gain: 0.6 },
  { t: wAt('square', 'forty'), type: 'thump', f: 50, gain: 1.1 },
  { t: CUT.rest + 0.6, type: 'chime', f: 1568, gain: 0.7 },
];
window.MUSIC = { style: 'beat', bpm: 116, roots: [55, 41.2, 49, 43.65], gain: 0.85 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
