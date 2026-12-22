// "What if you dug the deepest hole on Earth?" — blocky 3D. Every frame is a pure function of t.
// Scenes: `surf` (metres: Arctic tundra, Dave, the Kola rig, the welded cap) and
// `sect` (kilometres: a voxel cross-section of the crust the drill bores through).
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
const sub = (t, a, b) => clamp01((t - a) / (b - a));
const backOut = (x) => { x = clamp01(x); const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/hole/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  deepest: wAt('hook', 'deepest'),
  real: L.real.start - 0.08, kola: wAt('real', 'kola'),
  depth: L.depth.start - 0.08, drilling: wAt('depth', 'drilling'), twelve: wAt('depth', 'twelve'),
  everest: L.everest.start - 0.08, mount: wAt('everest', 'mount'), mariana: wAt('everest', 'mariana'),
  narrow: L.narrow.start - 0.08, nine: wAt('narrow', 'nine'), welded: wAt('narrow', 'welded'), rusty: wAt('narrow', 'rusty'),
  fossil: L.fossil.start - 0.08, tiny: wAt('fossil', 'tiny'),
  mud: L.mud.start - 0.08, hydrogen: wAt('mud', 'hydrogen'),
  hot: L.hot.start - 0.08, one: wAt('hot', 'one'),
  scale: L.scale.start - 0.08, third: wAt('scale', 'third'),
  myth: L.myth.start - 0.08, screams: wAt('myth', 'screams'),
  hoax: L.hoax.start - 0.05,
  outro: L.outro.start - 0.08,
};
const DEPTH = 12.262; // km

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
const lam = (color, emissive = 0) => new THREE.MeshLambertMaterial({ color, emissive });
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
})();
const glow = (parent, color, s, opacity = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(s, s, 1); parent.add(sp); return sp; };

// =====================================================================
// SURFACE (metres)
// =====================================================================
const surf = new THREE.Scene();
surf.fog = new THREE.Fog(0x8a93c0, 60, 420);
const cam = new THREE.PerspectiveCamera(50, W / H, 0.02, 3000);
const skyU = { time: { value: 0 }, aur: { value: 0.4 } };
surf.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float time, aur; varying vec3 p;
    void main(){ vec3 d = normalize(p); float h = d.y;
      vec3 c = mix(vec3(.86,.56,.48), vec3(.42,.42,.72), smoothstep(0.0, 0.18, h));
      c = mix(c, vec3(.12,.14,.36), smoothstep(0.18, 0.7, h));
      float band = sin(d.x*6. + time*.4 + sin(d.z*4. + time*.3)*1.5);
      float a = smoothstep(0.25, 0.4, h) * (1.-smoothstep(0.55, 0.8, h)) * smoothstep(0.2, 1., band) * aur;
      c += vec3(.1,.75,.4) * a * 0.42;
      gl_FragColor = vec4(c, 1.); }`,
})));
const hemi = new THREE.HemisphereLight(0xc8d4ff, 0x6a6070, 1.1);
const sun = new THREE.DirectionalLight(0xffd8b0, 2.2);
sun.position.set(-60, 30, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
{ const c = sun.shadow.camera; c.left = -60; c.right = 60; c.top = 80; c.bottom = -20; c.near = 1; c.far = 300; }
surf.add(hemi, sun, sun.target);
// snowy ground of chunky tiles
const snowMats = [0xeef3ff, 0xe2e9fa, 0xf6f8ff, 0xd8e0f4].map((c) => lam(c));
for (let i = -14; i <= 14; i++) for (let j = -14; j <= 10; j++) {
  const hgt = 0.3 + hash(i, j, 1) * 0.25;
  addBox(surf, snowMats[Math.floor(hash(i, j, 2) * 4)], 4, hgt, 4, i * 4, -hgt / 2 + 0.0, j * 4, false).receiveShadow = true;
}
addBox(surf, lam(0xdfe6f6), 2000, 1, 2000, 0, -0.9, 0, false).receiveShadow = true;
// rocks + pines
for (let i = 0; i < 30; i++) {
  const x = (hash(i, 1) - 0.5) * 160, z = -10 - hash(i, 2) * 140;
  if (Math.abs(x) < 25 && z > -70) continue;
  if (hash(i, 3) < 0.5) addBox(surf, lam(0x6c6e7c), 1 + hash(i, 4) * 3, 0.8 + hash(i, 5) * 2, 1 + hash(i, 6) * 3, x, 0.4, z);
  else { addBox(surf, lam(0x5a4030), 0.5, 2, 0.5, x, 1, z); for (let k = 0; k < 3; k++) addBox(surf, lam(0x2f6a4a), 3 - k * 0.8, 1.4, 3 - k * 0.8, x, 2 + k * 1.2, z); }
}
// the rig: building + lattice tower
const RIG = new THREE.Vector3(0, 0, -46);
const rig = new THREE.Group(); rig.position.copy(RIG); surf.add(rig);
addBox(rig, lam(0x8c96a8), 40, 14, 22, 0, 7, 0);
addBox(rig, lam(0x6b7488), 40.4, 1.2, 22.4, 0, 14.4, 0);
for (let i = -3; i <= 3; i++) addBox(rig, lam(0xffe6a0, 0x8a6a30), 2.4, 1.6, 0.2, i * 5, 9, 11.1, false);
const red = lam(0xd8402f), white = lam(0xf2f2f2);
for (let k = 0; k < 10; k++) {
  const y0 = 15 + k * 5.5, w = 12 - k * 0.8, mat = k % 2 ? white : red;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addBox(rig, mat, 0.7, 5.6, 0.7, sx * w / 2, y0 + 2.75, sz * w / 2);
  for (const s of [-1, 1]) { addBox(rig, mat, w, 0.5, 0.5, 0, y0 + 5.5, s * w / 2); addBox(rig, mat, 0.5, 0.5, w, s * w / 2, y0 + 5.5, 0); }
}
addBox(rig, red, 5, 2, 5, 0, 71, 0);
const rigLight = glow(rig, 0xc01818, 3, 0.6); rigLight.position.set(0, 73, 0);
// the hole site: concrete pad + flange + cap
const pad = addBox(surf, lam(0x9a9a9c), 3.2, 0.3, 3.2, 0, 0.15, 0);
const flange = new THREE.Group(); surf.add(flange);
for (const [sx, sz, w, d] of [[0, -0.2, 0.7, 0.17], [0, 0.2, 0.7, 0.17], [-0.2, 0, 0.17, 0.4], [0.2, 0, 0.17, 0.4]]) addBox(flange, lam(0x5e5048), w, 0.25, d, sx, 0.42, sz);
const holeTop = addBox(surf, new THREE.MeshBasicMaterial({ color: 0x050508 }), 0.23, 0.02, 0.23, 0, 0.54, 0, false);
const rustTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 4) { const v = hash(x, y, 3); g.fillStyle = v < 0.3 ? '#6e3a1e' : v < 0.6 ? '#8a4a24' : v < 0.85 ? '#a35d2c' : '#5a4a40'; g.fillRect(x, y, 4, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
})();
const cap = new THREE.Group(); surf.add(cap);
addBox(cap, new THREE.MeshLambertMaterial({ map: rustTex }), 0.9, 0.12, 0.9, 0, 0, 0);
for (const [x, z] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36], [0, -0.38], [0, 0.38], [-0.38, 0], [0.38, 0]]) addBox(cap, lam(0x4a3a30), 0.07, 0.06, 0.07, x, 0.08, z);
addBox(cap, new THREE.MeshLambertMaterial({ map: rustTex }), 0.25, 0.1, 0.25, 0, 0.1, 0);
// Dave + shovel
function person(shirtCol, skinCol, hairCol = 0x3a2416) {
  const g = new THREE.Group();
  const shirt = lam(shirtCol), pants = lam(0x23284a), sk = lam(skinCol);
  const hips = new THREE.Group(); hips.position.y = 0.85; g.add(hips);
  const mkLeg = (x) => { const l = new THREE.Group(); l.position.set(x, 0, 0); addBox(l, pants, 0.24, 0.85, 0.28, 0, -0.42, 0); addBox(l, lam(0x222222), 0.26, 0.1, 0.36, 0, -0.82, 0.04); hips.add(l); return l; };
  const legL = mkLeg(-0.13), legR = mkLeg(0.13);
  const torso = new THREE.Group(); hips.add(torso);
  addBox(torso, shirt, 0.6, 0.72, 0.34, 0, 0.36, 0);
  addBox(torso, lam(0xffffff), 0.62, 0.08, 0.36, 0, 0.62, 0);
  const head = new THREE.Group(); head.position.set(0, 0.76, 0); torso.add(head);
  addBox(head, sk, 0.46, 0.46, 0.44, 0, 0.23, 0);
  addBox(head, lam(hairCol), 0.5, 0.12, 0.48, 0, 0.49, -0.01);
  addBox(head, lam(0xe23b3b), 0.52, 0.14, 0.5, 0, 0.56, 0); // beanie
  addBox(head, lam(0xffffff), 0.16, 0.12, 0.16, 0, 0.68, 0);
  const whiteM = new THREE.MeshBasicMaterial({ color: 0xe2e2e2 }), black = new THREE.MeshBasicMaterial({ color: 0x15151f });
  const eyes = [];
  for (const sx of [-0.11, 0.11]) { const e = new THREE.Group(); e.position.set(sx, 0.28, 0.225); head.add(e); addBox(e, whiteM, 0.13, 0.14, 0.01, 0, 0, 0, false); const p = addBox(e, black, 0.06, 0.07, 0.012, 0, -0.01, 0.003, false); eyes.push({ e, p }); }
  const brows = [-0.11, 0.11].map((sx) => addBox(head, new THREE.MeshBasicMaterial({ color: hairCol }), 0.14, 0.03, 0.02, sx, 0.39, 0.225, false));
  const mouth = addBox(head, new THREE.MeshBasicMaterial({ color: 0x5a1a1a }), 0.16, 0.04, 0.02, 0, 0.11, 0.225, false);
  const mkArm = (x) => { const a = new THREE.Group(); a.position.set(x, 0.66, 0); addBox(a, shirt, 0.17, 0.62, 0.2, 0, -0.28, 0); addBox(a, lam(0x3050a0), 0.17, 0.14, 0.2, 0, -0.62, 0); torso.add(a); return a; };
  const armL = mkArm(-0.38), armR = mkArm(0.38);
  surf.add(g);
  const P = { g, hips, torso, head, armL, armR, legL, legR, mouth, eyes, brows };
  P.reset = () => { g.rotation.set(0, 0, 0); hips.position.y = 0.85; torso.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); for (const a of [armL, armR, legL, legR]) a.rotation.set(0, 0, 0); face(P, 0); };
  return P;
}
// face: 0 neutral, 1 shocked, 2 smug, 3 straining
function face(P, mode, k = 1) {
  const [l, r] = P.eyes;
  for (const { e, p } of P.eyes) { e.scale.set(1, 1, 1); p.scale.set(0.06, 0.07, 0.012); p.position.set(0, -0.01, 0.003); e.rotation.z = 0; }
  P.brows.forEach((b) => { b.position.y = 0.39; b.rotation.z = 0; });
  P.mouth.scale.set(0.16, 0.04, 0.02); P.mouth.position.y = 0.11; P.mouth.rotation.z = 0;
  if (mode === 1) { for (const { e, p } of P.eyes) { e.scale.set(1 + 0.4 * k, 1 + 0.5 * k, 1); p.scale.set(0.045, 0.05, 0.012); } P.brows.forEach((b) => { b.position.y = 0.39 + 0.06 * k; }); P.mouth.scale.set(0.14, 0.04 + 0.12 * k, 0.02); P.mouth.position.y = 0.1; }
  if (mode === 2) { P.brows[0].position.y = 0.43; P.brows[0].rotation.z = 0.25; P.brows[1].rotation.z = -0.1; l.e.scale.y = 0.6; r.e.scale.y = 0.45; P.mouth.rotation.z = 0.25; P.mouth.scale.x = 0.18; }
  if (mode === 3) { for (const { e } of P.eyes) e.scale.set(1.1, 0.15, 1); P.brows[0].rotation.z = -0.4; P.brows[1].rotation.z = 0.4; P.brows.forEach((b) => { b.position.y = 0.35; }); P.mouth.scale.set(0.22, 0.07, 0.02); }
}
const dave = person(0x2f7de1, 0xd79a6a);
const shovel = new THREE.Group(); surf.add(shovel);
addBox(shovel, lam(0x8a5a30), 0.06, 1.3, 0.06, 0, 0.65, 0);
addBox(shovel, lam(0x9aa0aa), 0.3, 0.36, 0.04, 0, -0.1, 0.02);
const miniHole = addBox(surf, new THREE.MeshBasicMaterial({ color: 0x3a2a24 }), 0.5, 0.02, 0.4, 1.6, 0.02, 0.9, false);
const dirt = Array.from({ length: 14 }, (_, i) => addBox(surf, lam(0x6a4a34), 0.08, 0.08, 0.08, 0, -5, 0, false));
const shockLines = Array.from({ length: 6 }, () => addBox(surf, new THREE.MeshBasicMaterial({ color: 0xffd23f }), 0.03, 0.18, 0.03, 0, -5, 0, false));

// =====================================================================
// CROSS-SECTION (kilometres)
// =====================================================================
const sect = new THREE.Scene();
sect.background = new THREE.Color(0x10142e);
const scam = new THREE.PerspectiveCamera(50, W / H, 0.05, 2000);
sect.add(new THREE.HemisphereLight(0xdfe6ff, 0x403040, 0.8));
const sl = new THREE.DirectionalLight(0xffffff, 1.3); sl.position.set(-20, 30, 40); sect.add(sl);
// sky behind the top of the slab
const skyBox = addBox(sect, new THREE.MeshBasicMaterial({ color: 0x5a6aa8 }), 400, 80, 1, 0, 40, -30, false);
const COLS = 21, ROWS = 62;
const inst = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0xffffff }), COLS * 2 * ROWS + 200);
const mtx = new THREE.Matrix4(), col = new THREE.Color();
let ni = 0;
function rockColor(x, y) {
  const n = hash(x, y, 5), d = -y;
  if (d < 0.6) return col.set(n < 0.5 ? 0xf2f6ff : 0xe0e8fa);
  if (d < 2) return col.set(n < 0.5 ? 0x7a5a44 : 0x6a4c3a);
  if (d >= 36) return col.setHSL(0.03 + n * 0.04, 0.85, 0.42 + n * 0.12);
  const band = Math.floor((d + Math.sin(x * 0.4) * 0.8) / 3) % 3;
  const base = [[0.03, 0.38, 0.56], [0.6, 0.2, 0.42], [0.08, 0.32, 0.36]][band];
  return col.setHSL(base[0], base[1], base[2] - d * 0.004 + (n - 0.5) * 0.06);
}
for (let i = -COLS; i <= COLS; i++) for (let j = 0; j < ROWS; j++) {
  const y = -j - 0.5;
  mtx.compose(new THREE.Vector3(i, y, -0.5), new THREE.Quaternion(), new THREE.Vector3(0.98, 0.98, 1));
  inst.setMatrixAt(ni, mtx); inst.setColorAt(ni, rockColor(i, y)); ni++;
}
// a snowy top layer receding into depth
for (let i = -COLS; i <= COLS; i++) for (let k = 1; k <= 4; k++) {
  mtx.compose(new THREE.Vector3(i, -0.5 + (hash(i, k) < 0.3 ? 0.2 : 0), -0.5 - k), new THREE.Quaternion(), new THREE.Vector3(0.98, 1, 0.98));
  inst.setMatrixAt(ni, mtx); inst.setColorAt(ni, col.set(hash(i, k, 9) < 0.5 ? 0xf2f6ff : 0xdfe7fa)); ni++;
}
inst.count = ni; sect.add(inst);
// the hole + drill bit
const sHole = addBox(sect, new THREE.MeshBasicMaterial({ color: 0x07070c }), 0.3, 1, 0.1, 0, 0, 0.06, false);
const bit = new THREE.Group(); sect.add(bit);
addBox(bit, lam(0xffc53d, 0x6a4a00), 0.36, 0.3, 0.12, 0, 0, 0.08, false);
const bitGlow = glow(bit, 0xffd070, 1.2, 0.8); bitGlow.position.z = 0.2;
// mini rig on top (not to scale)
const mrig = new THREE.Group(); sect.add(mrig);
addBox(mrig, lam(0xd8402f), 0.5, 1.6, 0.5, 0, 0.8, -0.5); addBox(mrig, lam(0x8c96a8), 1.4, 0.5, 1, 0, 0.25, -0.5);
// upside-down Everest
const ev = new THREE.Group(); sect.add(ev);
{
  const steps = 9;
  for (let k = 0; k < steps; k++) {
    const h = 8.849 / steps, w = 3.4 * (1 - k / steps) + 0.25;
    addBox(ev, lam(k >= steps - 2 ? 0xf6f8ff : 0x7c7a86), w, h, 0.4, 0, -(k + 0.5) * h, 0.3);
  }
}
const trench = new THREE.Group(); sect.add(trench);
for (let x = -8; x <= 8; x += 1.2) addBox(trench, new THREE.MeshBasicMaterial({ color: 0x5fc8ff }), 0.7, 0.12, 0.05, x, -10.9, 0.3, false);
// microfossils
const fossils = new THREE.Group(); sect.add(fossils);
const fosList = Array.from({ length: 16 }, (_, i) => {
  const g = new THREE.Group(); fossils.add(g);
  const m = lam([0x7ee07a, 0x5fe0d0, 0xb8f06a][i % 3], [0x2a6a28, 0x1a6a60, 0x4a6a20][i % 3]);
  addBox(g, m, 0.16, 0.16, 0.05, 0, 0, 0, false); for (let k = 0; k < 4; k++) addBox(g, m, 0.06, 0.12, 0.04, Math.cos(k * 1.57) * 0.13, Math.sin(k * 1.57) * 0.13, 0, false);
  const a = hash(i, 1) * Math.PI * 2, r = 0.4 + hash(i, 2) * 1.3;
  g.position.set(Math.cos(a) * r, -6 + Math.sin(a) * r * 0.8, 0.12); g.userData.ph = hash(i, 3) * 6;
  return g;
});
const fosGlow = glow(fossils, 0x7ee0a0, 4, 0.5); fosGlow.position.set(0, -6, 0.15);
// hydrogen bubbles
const h2 = Array.from({ length: 22 }, (_, i) => addBox(sect, new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true }), 0.12, 0.12, 0.05, 0, -50, 0.12, false));
// heat glow
const heat = glow(sect, 0xff5a20, 14, 0); heat.position.set(0, -12.5, 0.3);
const heatLight = new THREE.PointLight(0xff6a2a, 0, 12); heatLight.position.set(0, -12, 3); sect.add(heatLight);
// crust bracket
const bracket = new THREE.Group(); sect.add(bracket);
addBox(bracket, new THREE.MeshBasicMaterial({ color: 0xffd23f }), 0.35, 36, 0.05, 9, -18, 0.2, false);
addBox(bracket, new THREE.MeshBasicMaterial({ color: 0xffd23f }), 1.4, 0.35, 0.05, 8.5, -0.2, 0.2, false);
addBox(bracket, new THREE.MeshBasicMaterial({ color: 0xffd23f }), 1.4, 0.35, 0.05, 8.5, -36, 0.2, false);
const moho = addBox(sect, new THREE.MeshBasicMaterial({ color: 0xffb070 }), 44, 0.15, 0.05, 0, -36, 0.15, false);

// ---------- post ----------
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
const rp = new RenderPass(surf, cam); composer.addPass(rp);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.4, 0.5, 0.88); composer.addPass(bloom);
composer.addPass(new OutputPass());
const v3 = new THREE.Vector3();
function placeTag(id, p, vis, c, dx = 30, dy = 0) {
  const el = $(id); c.updateMatrixWorld(); v3.copy(p).project(c);
  el.style.left = `${(v3.x * 0.5 + 0.5) * W + dx}px`; el.style.top = `${(-v3.y * 0.5 + 0.5) * H + dy}px`;
  el.style.opacity = v3.z < 1 ? vis : 0;
}
const TAGS = ['tagRig', 'tagHole', 'tagEv', 'tagTr', 'tagWide', 'tagCap', 'tagFos', 'tagH2', 'tagCrust', 'tagMantle'];
const STAMPS = ['deep', 'kola', 'hot', 'third', 'screams', 'hoax'];
const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF YOU DUG THE <span class="y">DEEPEST HOLE?</span>'],
  [T.real, 'IT <span class="y">EXISTS</span>'],
  [T.depth, 'HOW <span class="y">DEEP?</span>'],
  [T.narrow, 'HOW <span class="y">WIDE?</span>'],
  [T.fossil, 'WHAT THEY <span class="y">FOUND</span>'],
  [T.hot, 'WHY IT <span class="red">STOPPED</span>'],
  [T.scale, 'FOR <span class="y">SCALE</span>'],
  [T.myth, 'THE <span class="red">MYTH</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
function stamp(id, t, a, b, rot = -4) {
  const e = $(id);
  if (t < a || t > b) { e.style.opacity = 0; return; }
  const k = backOut((t - a) / 0.3);
  e.style.opacity = Math.min(1, (t - a) / 0.06) * (1 - sub(t, b - 0.1, b));
  e.style.transform = `scale(${lerp(1.8, 1, k)}) rotate(${rot}deg)`;
}
const fmtM = (m) => Math.round(m).toLocaleString('en-US') + ' m';
const look = (c, p, tg) => { c.position.copy(p); c.lookAt(tg); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- render ----------
window.renderAt = (t) => {
  captions(t);
  TAGS.forEach((id) => ($(id).style.opacity = 0));
  STAMPS.forEach((id) => ($(id).style.opacity = 0));
  $('gauge').style.opacity = 0;
  skyU.time.value = t;
  let flash = 0, shake = 0;
  const inSect = (t >= T.depth && t < T.narrow) || (t >= T.fossil && t < T.myth);

  if (!inSect) {
    rp.scene = surf; rp.camera = cam; bloom.strength = 0.35; renderer.toneMappingExposure = 1.0;
    dave.reset(); dave.g.position.set(1.1, 0, 0.6); dave.g.rotation.y = -0.4;
    shovel.visible = false; cap.visible = false; holeTop.visible = true; miniHole.visible = false;
    dirt.forEach((d) => d.position.set(0, -5, 0)); shockLines.forEach((s) => s.position.set(0, -5, 0));
    skyU.aur.value = 0.35;
    if (t < T.narrow) {
      // ===== hook + reveal of the rig =====
      dave.g.position.set(1.6, 0, 0.4); dave.g.rotation.y = -0.6;
      miniHole.visible = true; holeTop.visible = false; cap.visible = true; cap.position.set(0, 0.6, 0);
      const dig = t < T.real ? Math.sin(t * 9) : 0;
      dave.torso.rotation.x = 0.35 + 0.25 * dig; dave.armL.rotation.x = -0.9 - 0.4 * dig; dave.armR.rotation.x = -0.9 - 0.4 * dig;
      dave.hips.position.y = 0.8;
      face(dave, t > T.deepest && t < T.real ? 3 : t >= T.kola ? 1 : 0, 1);
      shovel.visible = true;
      dave.g.updateMatrixWorld();
      const hand = V(0, -0.62, 0.1).applyMatrix4(dave.armR.matrixWorld);
      shovel.position.copy(hand); shovel.rotation.set(0.6 + 0.4 * dig, -0.6, 0); shovel.position.y -= 0.3;
      dirt.forEach((d, i) => { const ph = ((t * 1.4 + i / 14) % 1); if (t < T.real) d.position.set(1.6 + 0.2 + ph * (hash(i, 1) - 0.3) * 1.5, 0.1 + Math.sin(ph * Math.PI) * 0.9, 0.9 + ph * (hash(i, 2) - 0.5)); });
      miniHole.scale.set(0.5, 0.02, 0.4);
      if (t < T.real) {
        const k = sub(t, 0, T.real);
        look(cam, V(lerp(5.0, 5.4, k), lerp(1.7, 1.9, k), lerp(5.6, 6.2, k)), V(1.3, 0.75, 0.3));
      } else {
        const k = ease(sub(t, T.real, T.kola + 0.4));
        dave.torso.rotation.x = 0; dave.armL.rotation.x = dave.armR.rotation.x = 0; dave.hips.position.y = 0.85; dave.g.rotation.y = lerp(-0.6, -2.6, k);
        dave.head.rotation.x = -0.4 * k;
        look(cam, V(lerp(5.4, 22, k), lerp(2.0, 9, k), lerp(6.2, 34, k)), V(lerp(1.3, 0, k), lerp(0.75, 26, k), lerp(0.4, -40, k)));
      }
      stamp('deep', t, T.deepest, T.real - 0.05, -4);
      stamp('kola', t, T.kola, T.depth - 0.05, -3);
    } else if (t < T.fossil) {
      // ===== nine inches wide, welded shut =====
      dave.g.position.set(0.55, 0, 0.35); dave.g.rotation.y = -0.9;
      face(dave, t > T.nine && t < T.welded ? 1 : 0, 1);
      dave.head.rotation.x = 0.45;
      const drop = sub(t, T.welded, T.welded + 0.25);
      cap.visible = t > T.welded - 0.4;
      cap.position.set(0, lerp(3, 0.6, drop * drop), 0);
      if (t > T.welded + 0.25 && t < T.welded + 0.4) { flash = 0.25; shake = 0.015; }
      const k = ease(sub(t, T.narrow, T.narrow + 1.0));
      look(cam, V(lerp(0.6, 0.55, k), lerp(2.4, 1.35, k), lerp(-1.5, -1.25, k)), V(0, 0.4, 0.05));
      placeTag('tagWide', V(0.15, 0.6, 0), sub(t, T.nine, T.nine + 0.15) * (1 - sub(t, T.welded - 0.4, T.welded - 0.2)), cam, 20);
      placeTag('tagCap', V(0.3, 0.75, 0), sub(t, T.welded + 0.3, T.welded + 0.45), cam, 20);
      // sparks when it lands
      shockLines.forEach((s, i) => { const a = i / 6 * Math.PI * 2, ph = sub(t, T.welded + 0.25, T.welded + 0.6); if (ph > 0 && ph < 1) { s.position.set(Math.cos(a) * (0.5 + ph * 0.4), 0.65, Math.sin(a) * (0.5 + ph * 0.4)); s.rotation.set(Math.PI / 2, 0, -a); } });
    } else {
      // ===== myth + hoax + outro =====
      cap.visible = true; cap.position.set(0, 0.6, 0); holeTop.visible = false;
      const outro = t >= T.outro;
      if (t < T.hoax + 0.4) {
        // kneel with an ear on the cap
        dave.g.position.set(0.75, 0, 0.1); dave.g.rotation.y = -Math.PI / 2;
        dave.hips.position.y = 0.42; dave.legL.rotation.x = dave.legR.rotation.x = -1.5; dave.torso.rotation.z = 0; dave.torso.rotation.x = 0.85;
        dave.head.rotation.z = 0.9; dave.armL.rotation.x = -1.2;
        face(dave, t > T.screams ? 1 : 0, 1);
        const k = ease(sub(t, T.myth, T.myth + 1.2));
        look(cam, V(lerp(0.5, 0.3, k), lerp(1.7, 1.5, k), lerp(4.0, 3.5, k)), V(0.4, 0.55, 0));
        if (t > T.screams) { shake = 0.006; shockLines.forEach((s, i) => { const ph = (t * 2 + i / 6) % 1; s.position.set(-0.1 + Math.cos(i) * 0.3, 0.8 + ph * 0.5, 0.0 + Math.sin(i) * 0.3); s.rotation.set(0, 0, i); }); }
      } else {
        dave.g.position.set(0.9, 0, 0.5); dave.g.rotation.y = -0.6;
        face(dave, 2, 1);
        dave.armR.rotation.z = outro ? 2.6 + 0.3 * Math.sin(t * 12) : 0.4; dave.armL.rotation.z = -0.2;
        const k = ease(sub(t, T.outro - 0.3, T.outro + 1.4));
        skyU.aur.value = lerp(0.35, 1.2, k);
        look(cam, V(lerp(2.6, 1.3, k), lerp(1.6, 0.95, k), lerp(3.8, 4.4, k)), V(lerp(0.6, 0.4, k), lerp(1.0, 5, k), lerp(0.3, -30, k)));
      }
      stamp('screams', t, T.screams, T.hoax - 0.02, -3);
      stamp('hoax', t, T.hoax, T.outro - 0.05, -8);
      if (t > T.hoax && t < T.hoax + 0.12) flash = 0.2;
    }
  } else {
    rp.scene = sect; rp.camera = scam; bloom.strength = 0.55; renderer.toneMappingExposure = 1.0;
    // drill progress
    const dk = t < T.narrow ? ease(sub(t, T.depth + 0.3, T.twelve + 0.35)) : 1;
    const d = DEPTH * dk;
    sHole.scale.set(0.3, Math.max(0.01, d), 0.1); sHole.position.y = -d / 2;
    bit.position.y = -d; bitGlow.material.opacity = t < T.narrow ? 0.85 : 0.3;
    ev.visible = t >= T.mount - 0.3 && t < T.narrow;
    ev.position.set(-3.6, 12 * (1 - ease(sub(t, T.mount - 0.3, T.mount + 0.3))), 0);
    trench.visible = t >= T.mariana - 0.1 && t < T.narrow;
    trench.scale.x = ease(sub(t, T.mariana - 0.1, T.mariana + 0.3)) + 0.001;
    fossils.visible = t >= T.fossil;
    fosList.forEach((f) => { const s = t > T.tiny - 0.2 ? backOut(sub(t, T.tiny - 0.2 + f.userData.ph * 0.05, T.tiny + 0.2 + f.userData.ph * 0.05)) : 0; f.scale.setScalar(s + 0.001); f.rotation.z = t * 0.6 + f.userData.ph; });
    fosGlow.material.opacity = t > T.tiny ? 0.35 + 0.15 * Math.sin(t * 4) : 0;
    const bubOn = t >= T.mud;
    h2.forEach((b, i) => { const ph = (t * 0.5 + hash(i, 1)) % 1; b.position.set((hash(i, 2) - 0.5) * 1.6, -12.3 + ph * 2.6, 0.15); b.scale.setScalar(bubOn ? 0.1 + 0.14 * hash(i, 3) : 0.001); b.material.opacity = bubOn ? 1 - ph : 0; });
    const hk = sub(t, T.hot, T.one + 0.6);
    heat.material.opacity = 0.85 * hk; heatLight.intensity = 60 * hk;
    heat.scale.setScalar(10 + 4 * hk + 0.6 * Math.sin(t * 6));
    const scaleOn = t >= T.scale;
    bracket.visible = scaleOn; moho.visible = scaleOn;
    bracket.scale.y = ease(sub(t, T.scale + 0.3, T.third)) + 0.001; bracket.position.y = 0;
    mrig.visible = true;
    let cpos, ctg;
    if (t < T.everest) {
      const k = ease(sub(t, T.depth, T.twelve + 0.4));
      cpos = V(1.2, lerp(-1.5, -6.5, k), lerp(12, 19, k)); ctg = V(0, lerp(-3, -6.6, k), 0);
    } else if (t < T.narrow) {
      const k = ease(sub(t, T.everest, T.everest + 0.8));
      cpos = V(lerp(-1.0, 0, k), lerp(-6.5, -7.8, k), lerp(19, 30, k)); ctg = V(lerp(-1.0, 0, k), lerp(-6.6, -7.9, k), 0);
    } else if (t < T.mud) {
      const k = ease(sub(t, T.fossil, T.fossil + 1.4));
      cpos = V(0.2, lerp(-3, -6, k), lerp(16, 5.5, k)); ctg = V(0, lerp(-5, -6, k), 0);
    } else if (t < T.scale) {
      const k = ease(sub(t, T.mud, T.mud + 0.8));
      cpos = V(0.1, lerp(-6, -11.4, k), lerp(5.5, 6.5, k)); ctg = V(0, lerp(-6, -11.6, k), 0);
      if (t > T.one) shake = 0.03;
    } else {
      const k = ease(sub(t, T.scale, T.scale + 1.6));
      cpos = V(lerp(0, 2, k), lerp(-11.4, -24, k), lerp(6.5, 62, k)); ctg = V(lerp(0, 2, k), lerp(-11.6, -24, k), 0);
    }
    if (shake) { cpos.x += Math.sin(t * 61) * shake; cpos.y += Math.cos(t * 53) * shake; }
    look(scam, cpos, ctg);
    // gauge
    if (t < T.narrow) {
      $('gauge').style.opacity = sub(t, T.depth, T.depth + 0.2);
      $('gK1').textContent = 'DEPTH'; $('gK2').textContent = 'YEAR';
      $('gN').textContent = fmtM(d * 1000);
      $('gH').textContent = String(Math.round(lerp(1970, 1989, dk)));
    }
    placeTag('tagHole', V(0.3, -DEPTH, 0), sub(t, T.twelve + 0.2, T.twelve + 0.4) * (1 - sub(t, T.mount - 0.4, T.mount - 0.2)), scam, 20);
    placeTag('tagEv', V(0.4, -8.85, 0.3), sub(t, T.mount + 0.2, T.mount + 0.4) * (t < T.narrow ? 1 : 0), scam, 10, -30);
    placeTag('tagTr', V(0.4, -10.9, 0.3), sub(t, T.mariana + 0.1, T.mariana + 0.3) * (t < T.narrow ? 1 : 0), scam, 10, -32);
    placeTag('tagFos', V(-1.2, -4.6, 0.2), sub(t, T.tiny, T.tiny + 0.2) * (1 - sub(t, T.mud - 0.1, T.mud)), scam, 0);
    placeTag('tagH2', V(-1.2, -10.4, 0.2), sub(t, T.hydrogen - 0.1, T.hydrogen + 0.1) * (1 - sub(t, T.hot - 0.1, T.hot)), scam, 0);
    placeTag('tagCrust', V(8.6, -18, 0.2), sub(t, T.third - 0.3, T.third), scam, -300);
    placeTag('tagMantle', V(-2, -42, 0.2), sub(t, T.scale + 1.2, T.scale + 1.5), scam, 0);
    stamp('hot', t, T.one, T.scale - 0.05, -5);
    stamp('third', t, T.third, T.myth - 0.05, -3);
  }

  // pills + sources
  const pill = [...pills].reverse().find((p) => t >= p[0]);
  $('pillText').innerHTML = pill[1];
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  show($('srcDepth'), t, T.twelve, T.fossil - 0.1);
  show($('srcFind'), t, T.tiny, T.scale - 0.1);
  show($('srcHoax'), t, T.hoax, T.outro - 0.1);
  $('flash').style.opacity = flash;
  if (shake && !inSect) { cam.position.x += Math.sin(t * 61) * shake; cam.position.y += Math.cos(t * 53) * shake; }
  composer.render();
};

window.DURATION = DURATION;
window.SFX = [
  ...[0.2, 0.55, 0.9, 1.25, 1.6].map((x) => ({ t: x, type: 'scrape', dur: 0.15, gain: 0.35 })),
  { t: T.deepest, type: 'thump', f: 80, gain: 0.6 },
  { t: T.real + 0.1, type: 'whoosh', dur: 1.2, gain: 0.5 },
  { t: T.kola, type: 'swell', dur: 1.0, gain: 0.45 },
  { t: T.depth + 0.3, type: 'rumble', dur: T.twelve - T.depth, gain: 0.55 },
  { t: T.twelve + 0.35, type: 'thump', f: 60, gain: 0.8 },
  { t: T.mount - 0.3, type: 'whoosh', dur: 0.6, gain: 0.5 },
  { t: T.mount + 0.3, type: 'thump', f: 70, gain: 0.7 },
  { t: T.mariana, type: 'blip', f: 500, slope: -200, dur: 0.4, gain: 0.3 },
  { t: T.nine, type: 'blip', f: 900, dur: 0.12, gain: 0.3 },
  { t: T.welded + 0.25, type: 'thump', f: 140, gain: 1.0 },
  { t: T.welded + 0.25, type: 'scrape', dur: 0.4, gain: 0.5 },
  { t: T.fossil, type: 'whoosh', dur: 1.0, gain: 0.4 },
  { t: T.tiny, type: 'chime', f: 990, gain: 0.4 },
  { t: T.mud, type: 'crackle', dur: 1.6, gain: 0.3 },
  { t: T.hydrogen, type: 'blip', f: 600, slope: 500, dur: 0.2, gain: 0.3 },
  { t: T.hot, type: 'rumble', dur: 2.6, gain: 0.6 },
  { t: T.one, type: 'thump', f: 55, gain: 0.8 },
  { t: T.scale, type: 'whoosh', dur: 1.6, gain: 0.5 },
  { t: T.third, type: 'chime', f: 660, gain: 0.4 },
  { t: T.screams, type: 'swell', dur: 1.0, gain: 0.4 },
  { t: T.hoax, type: 'thump', f: 90, gain: 1.0 },
  { t: T.hoax + 0.02, type: 'blip', f: 300, slope: -200, dur: 0.35, gain: 0.4 },
  { t: T.outro + 0.1, type: 'chime', f: 784, gain: 0.45 },
];
window.MUSIC = { style: 'beat', bpm: 104, roots: [36.71, 41.2, 32.7, 38.89], gain: 0.75 };
window.renderAt(0);
window.sceneReady = true;
