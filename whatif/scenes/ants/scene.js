// "Every ant vs every human on one scale" — every frame is a pure function of t.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/ants/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T_HUM = wAt('hook', 'human'), T_AND = wAt('hook', 'and') - 0.1, T_ANT = wAt('hook', 'ant');
const T_REL = wAt('drop', 'go');                 // supports pulled, scale tips
const T_OUT = wAt('twist', 'swap');              // humans leave the pan
const T_IN0 = wAt('twist', 'every'), T_IN1 = wAt('twist', 'planet') + 0.3; // animals land
const T_WIN = wAt('twist', 'ants');              // ants side goes down
const CUT = {
  ants: T_AND, q: L.q.start - 0.1, drop: L.drop.start - 0.1, reveal: L.reveal.start - 0.1, wide: wAt('reveal', 'all') - 0.05,
  count: L.count.start - 0.1, twist: L.twist.start - 0.1, outro: L.outro.start - 0.1,
};

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
scene.fog = new THREE.Fog(0xe9c9a0, 120, 520);
const cam = new THREE.PerspectiveCamera(55, W / H, 0.05, 2000);

scene.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 p; void main(){ float h = normalize(p).y;
    vec3 hor = vec3(1.0,0.76,0.5), mid = vec3(0.58,0.7,0.92), top = vec3(0.2,0.4,0.8);
    vec3 c = mix(hor, mid, smoothstep(0., 0.16, h)); c = mix(c, top, smoothstep(0.16, 0.6, h));
    gl_FragColor = vec4(c,1.); }`,
})));
scene.add(new THREE.HemisphereLight(0xc4d8ff, 0x5a6a3a, 1.15));
const sun = new THREE.DirectionalLight(0xffd8a8, 3.0);
sun.position.set(-70, 80, 60); sun.target.position.set(10, 0, 10);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 300 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

const box = new THREE.BoxGeometry(1, 1, 1);
function addBox(parent, mat, sx, sy, sz, x, y, z, shadows = true) {
  const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = shadows; m.receiveShadow = shadows; parent.add(m); return m;
}
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });

// ---------- landscape ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), lam(0x77a94e));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const hillMat = lam(0x6a9c47);
for (let i = 0; i < 14; i++) {
  const a = i / 14 * Math.PI * 2 + 0.3, r = 220 + hash(i, 1) * 160;
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), hillMat);
  m.scale.set(60 + hash(i, 2) * 60, 18 + hash(i, 3) * 26, 60 + hash(i, 4) * 50);
  m.position.set(Math.cos(a) * r, -4, Math.sin(a) * r); scene.add(m);
}
const leaf = lam(0x3f7d33), trunk = lam(0x6b4a2f);
for (let i = 0; i < 60; i++) {
  const a = hash(i, 7) * Math.PI * 2, r = 45 + hash(i, 8) * 110;
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (Math.abs(x - 34) < 14 && Math.abs(z - 30) < 14) continue;      // keep the ant-carpet spot clear
  if (z > 20 && Math.abs(x) < 26) continue;                           // keep the front view clear
  const s = 0.8 + hash(i, 9) * 0.7;
  addBox(scene, trunk, 0.8 * s, 4 * s, 0.8 * s, x, 2 * s, z); addBox(scene, leaf, 5 * s, 5 * s, 5 * s, x, 5.5 * s, z);
}
// little dirt clearing under the scale
const dirt = new THREE.Mesh(new THREE.CircleGeometry(19, 48), lam(0xb89a6a));
dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.02; dirt.receiveShadow = true; scene.add(dirt);

// ---------- the scale ----------
const brass = new THREE.MeshStandardMaterial({ color: 0xd2a64e, metalness: 0.85, roughness: 0.32 });
const wood = new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.8 });
const PIV = new THREE.Vector3(0, 15, 0), HALF = 11, HANG = 7.5, PAN_R = 4.6;
addBox(scene, wood, 10, 1, 6, 0, 0.5, 0);
addBox(scene, wood, 1.6, PIV.y - 1, 1.6, 0, (PIV.y - 1) / 2 + 1, 0);
const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 24), brass);
hub.rotation.x = Math.PI / 2; hub.position.copy(PIV); hub.castShadow = true; scene.add(hub);
const beam = new THREE.Group(); beam.position.copy(PIV); scene.add(beam);
addBox(beam, brass, HALF * 2 + 1, 0.7, 0.9, 0, 0, 0);
addBox(beam, brass, 0.4, 2.6, 0.4, 0, 1.6, 0);                       // pointer
for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 10), brass); k.position.set(s * HALF, 0, 0); k.castShadow = true; beam.add(k); }
function makePan() {
  const g = new THREE.Group();
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(PAN_R, PAN_R * 0.82, 0.6, 40), brass);
  dish.castShadow = dish.receiveShadow = true; g.add(dish);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(PAN_R, 0.16, 8, 48), brass); rim.rotation.x = Math.PI / 2; rim.position.y = 0.3; g.add(rim);
  const pile = new THREE.Group(); pile.position.y = 0.3; g.add(pile);
  scene.add(g); return { g, pile };
}
const panL = makePan(), panR = makePan();
const chainGeo = new THREE.CylinderGeometry(0.07, 0.07, 1, 6);
const chains = [];
for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(chainGeo, brass); m.castShadow = true; scene.add(m); chains.push(m); }
// wooden blocks that hold both pans level until "Let go!"
const supports = [-1, 1].map((s) => addBox(scene, wood, 3, PIV.y - HANG - 0.3, 3, s * HALF, (PIV.y - HANG - 0.3) / 2, 0));

const up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), v3b = new THREE.Vector3();
function poseScale(theta) {
  beam.rotation.z = theta;
  [[panL, -1], [panR, 1]].forEach(([pan, s], pi) => {
    const end = new THREE.Vector3(s * HALF * Math.cos(theta), s * HALF * Math.sin(theta), 0).add(PIV);
    pan.g.position.set(end.x, end.y - HANG, end.z);
    for (let c = 0; c < 4; c++) {
      const a = c / 4 * Math.PI * 2 + Math.PI / 4;
      v3.set(pan.g.position.x + Math.cos(a) * PAN_R * 0.97, pan.g.position.y + 0.3, pan.g.position.z + Math.sin(a) * PAN_R * 0.97);
      const m = chains[pi * 4 + c];
      v3b.subVectors(end, v3); const len = v3b.length();
      m.position.copy(v3).addScaledVector(v3b, 0.5); m.scale.set(1, len, 1);
      m.quaternion.setFromUnitVectors(up, v3b.normalize());
    }
  });
}
// damped swing toward an angle, starting at time t0
const swing = (t, t0, A) => (t < t0 ? 0 : A * (1 - Math.exp(-3.2 * (t - t0)) * Math.cos(7.5 * (t - t0))));
const A_HUM = 0.3, A_ANT = -0.11;
function theta(t) {
  if (t < T_REL) return t > CUT.q ? 0.006 * Math.sin(t * 9) * smooth(CUT.q, CUT.q + 0.5, t) : 0;
  const humans = swing(t, T_REL, A_HUM) * (1 - smooth(T_OUT, T_OUT + 0.9, t));
  return humans + swing(t, T_WIN, A_ANT);
}

// ---------- piles ----------
// heap positions on a pan: a mound, filled from the bottom up
function heap(n, R, Hm, salt) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const r = R * Math.sqrt(hash(i, salt, 1)), a = hash(i, salt, 2) * Math.PI * 2;
    const top = Hm * (1 - Math.pow(r / R, 1.6));
    pts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: top * (0.72 + 0.28 * Math.sqrt(hash(i, salt, 3))), i });
  }
  return pts.sort((p, q) => p.y - q.y);
}
const m4 = new THREE.Matrix4(), m4b = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), s3 = new THREE.Vector3(), col = new THREE.Color();
const G = 30;
// y offset for something landing at ta (falls from above) and leaving at tl (flies up); null = hidden
function flight(t, ta, tl = Infinity) {
  if (t < ta - 1.1) return null;
  if (t < ta) return 0.5 * G * (ta - t) ** 2;
  if (t > tl + 1.1) return null;
  if (t > tl) return 0.5 * G * (t - tl) ** 2 + 6 * (t - tl);
  return 0;
}

// humans: body + head instances
const HUM = heap(650, PAN_R * 0.95, 3.4, 11);
const bodyI = new THREE.InstancedMesh(box, lam(0xffffff), HUM.length);
const headI = new THREE.InstancedMesh(box, lam(0xffffff), HUM.length);
bodyI.castShadow = headI.castShadow = true;
panL.pile.add(bodyI, headI);
const shirts = [0xe8453c, 0x3b82f6, 0xffc21a, 0x22c55e, 0xf2f2f5, 0x8b5cf6, 0xf97316, 0x14b8a6];
const skins = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
HUM.forEach((p, k) => { bodyI.setColorAt(k, col.set(shirts[p.i % shirts.length])); headI.setColorAt(k, col.set(skins[(p.i * 7) % skins.length])); });
function poseHumans(t) {
  let n = 0;
  HUM.forEach((p, k) => {
    const ta = lerp(T_HUM + 0.1, T_AND, k / HUM.length);
    const tl = T_OUT + 0.6 * (1 - k / HUM.length);
    const dy = flight(t, ta, tl);
    if (dy === null) { m4.makeScale(0, 0, 0); bodyI.setMatrixAt(k, m4); headI.setMatrixAt(k, m4); return; }
    e3.set((hash(p.i, 4) - 0.5) * 3, hash(p.i, 5) * 6.3, (hash(p.i, 6) - 0.5) * 3 + (dy > 0 ? dy * 0.2 : 0));
    q4.setFromEuler(e3);
    m4.compose(v3.set(p.x, p.y + 0.3 + dy, p.z), q4, s3.set(0.55, 0.85, 0.34));
    bodyI.setMatrixAt(k, m4);
    m4b.compose(v3.set(0, 0.68, 0), new THREE.Quaternion(), s3.set(0.62, 0.42, 1.1));
    headI.setMatrixAt(k, m4.clone().multiply(m4b));
    n++;
  });
  bodyI.instanceMatrix.needsUpdate = headI.instanceMatrix.needsUpdate = true;
  return n;
}
bodyI.instanceColor.needsUpdate = headI.instanceColor.needsUpdate = true;

// ants: one merged geometry, black with a reddish sheen
function antGeometry() {
  const parts = [];
  const add = (sx, sy, sz, x, y, z) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(x, y, z); parts.push(g); };
  add(0.34, 0.26, 0.44, 0, 0.16, -0.36);   // gaster
  add(0.16, 0.14, 0.3, 0, 0.14, -0.02);    // thorax
  add(0.24, 0.2, 0.22, 0, 0.16, 0.24);     // head
  for (const s of [-1, 1]) for (const z of [-0.12, 0, 0.12]) add(0.42, 0.04, 0.04, s * 0.2, 0.06, z); // legs
  add(0.03, 0.03, 0.22, -0.07, 0.24, 0.42); add(0.03, 0.03, 0.22, 0.07, 0.24, 0.42); // antennae
  return mergeGeometries(parts);
}
const antGeo = antGeometry();
const antMat = new THREE.MeshStandardMaterial({ color: 0x2a140c, roughness: 0.35, metalness: 0.1 });
const ANT = heap(3200, PAN_R * 0.95, 2.6, 23);
const antI = new THREE.InstancedMesh(antGeo, antMat, ANT.length); antI.castShadow = true;
panR.pile.add(antI);
function poseAntHeap(t) {
  ANT.forEach((p, k) => {
    const ta = lerp(T_ANT + 0.05, CUT.q + 0.4, k / ANT.length);
    const dy = flight(t, ta);
    if (dy === null) { m4.makeScale(0, 0, 0); antI.setMatrixAt(k, m4); return; }
    const wig = 0.15 * Math.sin(t * 9 + p.i);
    e3.set((hash(p.i, 4) - 0.5) * 1.2, hash(p.i, 5) * 6.3 + wig, (hash(p.i, 6) - 0.5) * 1.2);
    m4.compose(v3.set(p.x, p.y + 0.15 + dy, p.z), q4.setFromEuler(e3), s3.setScalar(0.85));
    antI.setMatrixAt(k, m4);
  });
  antI.instanceMatrix.needsUpdate = true;
}

// wild animals for round two: elephants, deer, birds
const animals = [];
function makeAnimal(kind, i) {
  const g = new THREE.Group();
  if (kind === 'elephant') {
    const m = lam(0x8a8d93);
    addBox(g, m, 1.5, 1.2, 2.3, 0, 1.3, 0); addBox(g, m, 1.0, 0.95, 0.8, 0, 1.6, 1.4);
    addBox(g, m, 0.32, 1.1, 0.32, 0, 1.0, 1.9); addBox(g, m, 0.15, 0.8, 0.6, 0.6, 1.7, 1.2); addBox(g, m, 0.15, 0.8, 0.6, -0.6, 1.7, 1.2);
    for (const [x, z] of [[-0.5, -0.8], [0.5, -0.8], [-0.5, 0.8], [0.5, 0.8]]) addBox(g, m, 0.4, 0.8, 0.4, x, 0.4, z);
  } else if (kind === 'deer') {
    const m = lam(0xa0673a), d = lam(0x4a3020);
    addBox(g, m, 0.6, 0.6, 1.3, 0, 1.0, 0); addBox(g, m, 0.3, 0.6, 0.3, 0, 1.45, 0.65); addBox(g, m, 0.35, 0.32, 0.5, 0, 1.75, 0.85);
    addBox(g, d, 0.06, 0.5, 0.06, 0.12, 2.1, 0.8); addBox(g, d, 0.06, 0.5, 0.06, -0.12, 2.1, 0.8);
    for (const [x, z] of [[-0.2, -0.5], [0.2, -0.5], [-0.2, 0.5], [0.2, 0.5]]) addBox(g, m, 0.14, 0.7, 0.14, x, 0.35, z);
  } else {
    const c = [0xe84a5f, 0x3aa0e8, 0xf5c542, 0xf2f2f2][i % 4];
    const m = lam(c);
    addBox(g, m, 0.4, 0.4, 0.7, 0, 0.3, 0); addBox(g, m, 0.3, 0.3, 0.3, 0, 0.55, 0.35); addBox(g, lam(0xf59e0b), 0.1, 0.1, 0.2, 0, 0.55, 0.58);
    addBox(g, m, 1.2, 0.06, 0.4, 0, 0.42, -0.05);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  panL.pile.add(g); return g;
}
{
  const spots = heap(46, PAN_R * 0.8, 2.6, 37);
  spots.forEach((p, k) => {
    const kind = k < 9 ? 'elephant' : k < 24 ? 'deer' : 'bird';
    const g = makeAnimal(kind, k);
    animals.push({ g, p, kind, ta: lerp(T_IN0, T_IN1, k / spots.length), yaw: hash(k, 3) * 6.3 });
  });
}
function poseAnimals(t) {
  for (const a of animals) {
    const dy = flight(t, a.ta);
    a.g.visible = dy !== null;
    if (!a.g.visible) continue;
    const base = a.kind === 'elephant' ? a.p.y * 0.4 : a.kind === 'deer' ? a.p.y * 0.7 + 0.4 : a.p.y + 1.2;
    a.g.position.set(a.p.x, base + dy, a.p.z); a.g.rotation.set(0, a.yaw, dy > 0 ? 0.3 : 0);
    if (a.kind === 'bird') a.g.children[3].scale.y = 0.06 + 0.5 * Math.abs(Math.sin(t * 18 + a.yaw)) * (dy > 0 ? 1 : 0.15);
  }
}

// ---------- the ant carpet around one person ----------
const SPOT = new THREE.Vector3(34, 0, 30);
const person = new THREE.Group(); person.position.copy(SPOT); scene.add(person);
{
  const pants = lam(0x2f3b5c), shirt = lam(0xe8453c), skin = lam(0xe0ac69), dark = lam(0x1b1b1b), hair = lam(0x3b2414);
  addBox(person, pants, 0.22, 0.85, 0.24, -0.14, 0.43, 0); addBox(person, pants, 0.22, 0.85, 0.24, 0.14, 0.43, 0);
  addBox(person, dark, 0.24, 0.1, 0.34, -0.14, 0.05, 0.04); addBox(person, dark, 0.24, 0.1, 0.34, 0.14, 0.05, 0.04);
  addBox(person, shirt, 0.56, 0.62, 0.3, 0, 1.16, 0);
  addBox(person, shirt, 0.16, 0.6, 0.18, -0.38, 1.15, 0); addBox(person, shirt, 0.16, 0.6, 0.18, 0.38, 1.15, 0);
  addBox(person, skin, 0.36, 0.38, 0.34, 0, 1.68, 0); addBox(person, hair, 0.38, 0.12, 0.36, 0, 1.9, -0.01);
  addBox(person, dark, 0.06, 0.07, 0.02, -0.08, 1.72, 0.175, false); addBox(person, dark, 0.06, 0.07, 0.02, 0.08, 1.72, 0.175, false);
  addBox(person, dark, 0.14, 0.03, 0.02, 0, 1.58, 0.175, false);
}
person.rotation.y = 0.62;
const CARPET = 14000, CARPET_R = 7.5;
const carpet = new THREE.InstancedMesh(antGeo, antMat, CARPET); carpet.castShadow = false;
scene.add(carpet);
const C0 = wAt('count', 'twenty'), C1 = L.count.end;
function poseCarpet(t) {
  carpet.visible = t >= CUT.count - 0.2 && t < CUT.twist + 0.2;
  if (!carpet.visible) return;
  const k = ease(clamp01((t - C0 + 0.6) / (C1 - C0 + 0.3)));
  for (let i = 0; i < CARPET; i++) {
    const f = i / CARPET;
    if (f > 0.03 + 0.97 * k) { m4.makeScale(0, 0, 0); carpet.setMatrixAt(i, m4); continue; }
    const r = 0.45 + (CARPET_R - 0.45) * Math.sqrt(f) + (hash(i, 1) - 0.5) * 0.4;
    const a = hash(i, 2) * Math.PI * 2 + Math.sin(t * 0.8 + i) * 0.01;
    const yaw = hash(i, 3) * 6.3 + Math.sin(t * 6 + i) * 0.4;
    m4.compose(v3.set(SPOT.x + Math.cos(a) * r, 0.01, SPOT.z + Math.sin(a) * r), q4.setFromEuler(e3.set(0, yaw, 0)), s3.setScalar(0.13));
    carpet.setMatrixAt(i, m4);
  }
  carpet.instanceMatrix.needsUpdate = true;
}

// ---------- post ----------
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.4, 0.97));
composer.addPass(new OutputPass());

function camLook(from, to, look0, look1, k) {
  cam.position.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k));
  cam.lookAt(lerp(look0[0], look1[0], k), lerp(look0[1], look1[1], k), lerp(look0[2], look1[2], k));
}
function placeTag(el, worldPos, o) {
  cam.updateMatrixWorld();
  v3.copy(worldPos).project(cam);
  el.style.left = `${(v3.x * 0.5 + 0.5) * W}px`; el.style.top = `${(-v3.y * 0.5 + 0.5) * H}px`;
  el.style.opacity = v3.z < 1 && Math.abs(v3.x) < 0.92 ? o : 0;
}

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, ''],
  [CUT.q, 'COMMENT: <span class="y">ANTS</span> OR <span class="blue">HUMANS</span>?'],
  [CUT.reveal, 'WINNER · <span class="blue">HUMANS</span>'],
  [CUT.count, 'BUT THERE ARE <span class="y">SO MANY</span> ANTS'],
  [CUT.twist, 'ROUND 2 · <span class="y">WILD ANIMALS</span>'],
  [CUT.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
function slam(el, t, t0, t1) {
  const k = clamp01((t - t0) / 0.14);
  const o = t < t0 || t > t1 ? 0 : Math.min(k * 1.5, clamp01((t1 - t) / 0.15));
  el.style.opacity = o;
  const shake = t > t0 && t < t0 + 0.25 ? Math.sin(t * 90) * 8 * (1 - (t - t0) / 0.25) : 0;
  el.style.transform = `translateX(${shake}px) scale(${lerp(2.2, 1, 1 - (1 - k) ** 3)})`;
}

const WIDE = [[-31, 8, 41], [-28, 8, 37], [-1, 8.5, 0], [-1, 8.5, 0]];
window.renderAt = (t) => {
  const sub = (a, b) => clamp01((t - a) / (b - a));
  // shots
  if (t < CUT.ants) { camLook([-26, 4, 24], [-21, 6, 19], [-11, 9, 0], [-11, 8, 0], ease(sub(0, CUT.ants))); cam.fov = 60; }
  else if (t < CUT.q) { camLook([25, 4, 22], [20, 6, 18], [11, 8, 0], [11, 8, 0], ease(sub(CUT.ants, CUT.q))); cam.fov = 60; }
  else if (t < CUT.drop) { camLook(...WIDE, ease(sub(CUT.q, CUT.drop))); cam.fov = 62; }
  else if (t < CUT.reveal) { camLook([0, 2.5, 54], [0, 2.2, 51], [0, 10, 0], [0, 9, 0], ease(sub(CUT.drop, CUT.reveal))); cam.fov = 64; }
  else if (t < CUT.wide) { camLook([-24, 2.2, 18], [-21, 2.6, 15], [-10, 4, 0], [-10, 4.5, 0], ease(sub(CUT.reveal, CUT.wide))); cam.fov = 56; }
  else if (t < CUT.count) { camLook([30, 8, 38], [27, 8, 34], [0, 7, 0], [0, 7, 0], ease(sub(CUT.wide, CUT.count))); cam.fov = 62; }
  else if (t < CUT.twist) {
    const k = ease(sub(CUT.count, CUT.twist));
    camLook([SPOT.x + 1.6, 0.45, SPOT.z + 2.4], [SPOT.x + 6, 6.5, SPOT.z + 9], [SPOT.x, 1.0, SPOT.z], [SPOT.x, 0, SPOT.z], k); cam.fov = lerp(50, 62, k);
  }
  else if (t < CUT.outro) { camLook([-30, 8, 38], [-26, 8, 33], [0, 8, 0], [0, 8, 0], ease(sub(CUT.twist, CUT.outro))); cam.fov = 62; }
  else { camLook([-26, 8, 33], [-40, 40, 62], [0, 8, 0], [0, 4, 0], ease(sub(CUT.outro, DURATION))); cam.fov = 62; }
  cam.updateProjectionMatrix();

  // scale + piles
  poseScale(theta(t));
  const out = smooth(T_REL - 0.15, T_REL + 0.35, t);
  supports.forEach((s, i) => { s.position.z = out * 5 * (i ? -1 : 1); s.position.y = (PIV.y - HANG - 0.3) / 2 - out * 0.5; s.visible = out < 1; });
  poseHumans(t); poseAntHeap(t); poseAnimals(t); poseCarpet(t);

  // overlays
  captions(t);
  slam($('slamA'), t, T_HUM - 0.05, CUT.q - 0.1);
  slam($('slamV'), t, T_AND + 0.1, CUT.q - 0.1);
  slam($('slamB'), t, T_ANT - 0.05, CUT.q - 0.1);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, pill[1] ? (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05 : -1);
  const tagOn = (t >= CUT.q && t < CUT.reveal) || (t >= CUT.wide && t < CUT.count) || (t >= CUT.twist && t < CUT.outro);
  $('tagL').textContent = t >= T_IN0 ? 'WILD BIRDS + MAMMALS' : 'ALL HUMANS';
  placeTag($('tagL'), v3b.copy(panL.g.position).add(new THREE.Vector3(2.2, -1.6, 4)), tagOn && !(t > T_OUT && t < T_IN0) ? 1 : 0);
  placeTag($('tagR'), v3b.copy(panR.g.position).add(new THREE.Vector3(-1.5, -1.6, 4)), tagOn ? 1 : 0);
  show($('cardReveal'), t, wAt('reveal', 'all') + 0.1, CUT.count - 0.1);
  if (show($('cardCount'), t, C0 - 0.2, CUT.twist - 0.1)) {
    const k = clamp01((t - wAt('count', "that's")) / (wAt('count', 'million') + 0.3 - wAt('count', "that's")));
    $('perPerson').textContent = Math.round(2500000 * ease(k)).toLocaleString('en-US');
  }
  show($('cardTwist'), t, T_WIN - 0.1, CUT.outro - 0.1);

  composer.render();
};
window.DURATION = DURATION;
window.SFX = [
  { t: T_HUM, type: 'rumble', dur: T_AND - T_HUM + 0.3, gain: 0.6 },
  { t: T_ANT, type: 'crackle', dur: CUT.q + 0.4 - T_ANT, gain: 0.9 },
  { t: T_HUM - 0.05, type: 'thump', f: 70, gain: 1.0 }, { t: T_AND + 0.1, type: 'thump', f: 70, gain: 0.7 }, { t: T_ANT - 0.05, type: 'thump', f: 70, gain: 1.0 },
  { t: T_REL - 0.1, type: 'scrape', dur: 0.5, gain: 0.6 },
  { t: T_REL + 0.25, type: 'thump', f: 42, gain: 1.5 },
  { t: L.reveal.start, type: 'chime', f: 1568, gain: 0.8 },
  { t: T_OUT + 0.1, type: 'whoosh', dur: 1.0, gain: 0.6 },
  { t: T_IN0, type: 'rumble', dur: T_IN1 - T_IN0 + 0.3, gain: 0.5 },
  { t: T_WIN + 0.2, type: 'thump', f: 42, gain: 1.3 }, { t: T_WIN + 0.1, type: 'chime', f: 1760, gain: 0.7 },
  ...[CUT.ants, CUT.q, CUT.drop, CUT.reveal, CUT.wide, CUT.count, CUT.twist, CUT.outro].map((c) => ({ t: c - 0.22, type: 'whoosh', dur: 0.4, gain: 0.35 })),
];
window.MUSIC = { style: 'beat', bpm: 118, roots: [55, 41.2, 49, 36.71], gain: 0.85 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
