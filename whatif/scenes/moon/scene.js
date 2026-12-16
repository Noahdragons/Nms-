// "What if the Moon disappeared?" — every frame is a pure function of t.
// Shots and events are timed from the narration timeline (out/moon/timeline.json).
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
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let seed = 11;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/moon/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const word = (id, i) => L[id].words[i];
const T_VANISH = word('gone', 0).s;
const S_DARK = L.dark.start - 0.25, S_TIDE = L.tides.start - 0.25, S_TILT = L.tilt.start - 0.25, S_OUT = L.outro.start - 0.1;
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const CW = [L.count.words[0], L.count2.words[0], L.count1.words[0]];
const CUT = {
  c3: CW[0].s - 0.05, c2: CW[1].s - 0.05, c1: CW[2].s - 0.05,
  notExp: wAt('gone', 'not') - 0.05, just: wAt('gone', 'just') - 0.05,
  so: wAt('tides', 'so') - 0.05, seasons: wAt('tilt', 'seasons') - 0.05,
};

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = false;

// =====================================================================
// COAST SCENE
// =====================================================================
const coast = new THREE.Scene();
coast.fog = new THREE.Fog(0x0b1230, 120, 420);
const cam = new THREE.PerspectiveCamera(60, W / H, 0.1, 2000);

const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() } };
coast.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 top, mid, hor; varying vec3 p; void main(){
    float h = normalize(p).y;
    vec3 c = mix(hor, mid, smoothstep(-0.02, 0.12, h));
    c = mix(c, top, smoothstep(0.12, 0.6, h));
    gl_FragColor = vec4(c, 1.); }`,
})));

// stars
const starGeo = new THREE.BufferGeometry();
{
  const pos = [];
  for (let i = 0; i < 2600; i++) {
    const th = rand() * Math.PI * 2, y = 0.03 + Math.pow(rand(), 0.8) * 0.97, r = Math.sqrt(1 - y * y);
    pos.push(Math.cos(th) * r * 850, y * 850, Math.sin(th) * r * 850);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
coast.add(new THREE.Points(starGeo, starMat));
// a faint Milky Way band: more, dimmer stars along a great circle
const mwGeo = new THREE.BufferGeometry();
{
  const pos = [];
  for (let i = 0; i < 12000; i++) {
    const a = rand() * Math.PI, off = (rand() + rand() + rand() - 1.5) * 0.13;
    const v = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.55 + off, -Math.sin(a) - 0.3).normalize();
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.35);
    if (v.y < 0.03) continue;
    pos.push(v.x * 840, v.y * 840, v.z * 840);
  }
  mwGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}
const mwMat = new THREE.PointsMaterial({ color: 0xcfd8ff, size: 1.7, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
coast.add(new THREE.Points(mwGeo, mwMat));

// moon
const MOON_POS = new THREE.Vector3(-30, 105, -520);
function moonTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e9e7df'; g.fillRect(0, 0, 256, 256);
  for (const [x, y, r, a] of [[90, 80, 46, .42], [150, 120, 38, .38], [110, 160, 30, .32], [180, 70, 22, .3], [70, 150, 20, .26], [140, 190, 26, .22], [60, 110, 16, .3]]) {
    g.fillStyle = `rgba(90,95,110,${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 70; i++) {
    const x = rand() * 256, y = rand() * 256, r = 2 + rand() * 7;
    const gr = g.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.2, x, y, r);
    gr.addColorStop(0, 'rgba(95,95,110,0.45)'); gr.addColorStop(0.8, 'rgba(120,120,130,0.2)'); gr.addColorStop(1, 'rgba(255,255,250,0.25)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const limb = g.createRadialGradient(128, 128, 90, 128, 128, 130); limb.addColorStop(0, 'rgba(0,0,0,0)'); limb.addColorStop(1, 'rgba(60,60,75,0.35)');
  g.fillStyle = limb; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const moon = new THREE.Mesh(new THREE.SphereGeometry(26, 48, 24), new THREE.MeshBasicMaterial({ map: moonTexture(), color: new THREE.Color(1.6, 1.6, 1.55), fog: false }));
moon.position.copy(MOON_POS);
moon.rotation.y = -0.6;
coast.add(moon);
function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, 'rgba(200,215,255,.35)'); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xbfd0ff, blending: THREE.AdditiveBlending, transparent: true, fog: false, depthWrite: false }));
moonGlow.scale.set(260, 260, 1); moonGlow.position.copy(MOON_POS).add(new THREE.Vector3(0, 0, 10));
coast.add(moonGlow);
// vanish ring
const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
ring.position.copy(MOON_POS); coast.add(ring);

// lights
const hemi = new THREE.HemisphereLight(0x8090ff, 0x1a1830, 0.5);
const moonLight = new THREE.DirectionalLight(0xc8d6ff, 1.6);
moonLight.position.copy(MOON_POS).normalize().multiplyScalar(100);
const sunLight = new THREE.DirectionalLight(0xfff0dd, 0);
coast.add(hemi, moonLight, sunLight);

// ocean (displaced, flat-shaded so the moon glints on facets)
const oceanMat = new THREE.MeshPhongMaterial({ color: 0x0d2350, specular: 0x9fb4ff, shininess: 70, flatShading: true });
const oceanGeo = new THREE.PlaneGeometry(260, 300, 110, 120); oceanGeo.rotateX(-Math.PI / 2); oceanGeo.translate(0, 0, -150);
const ocean = new THREE.Mesh(oceanGeo, oceanMat); coast.add(ocean);
const oceanBase = Float32Array.from(oceanGeo.attributes.position.array);
const farOcean = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1600).rotateX(-Math.PI / 2).translate(0, -0.05, -1050), oceanMat);
coast.add(farOcean);
// ghost water for the tide comparison
const ghostMat = new THREE.MeshBasicMaterial({ color: 0xff6a5a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
const ghost = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2).translate(0, 0, -20), ghostMat);
coast.add(ghost);

// moon path: a broken strip of glints on the water toward the moon
function pathTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512;
  const g = c.getContext('2d');
  for (let i = 0; i < 380; i++) {
    const y = rand() * 512, w = 6 + rand() * 40 * (y / 512 + .3), x = 64 + (rand() - .5) * (30 + y * 0.18);
    g.fillStyle = `rgba(220,230,255,${0.3 + rand() * 0.6})`; g.fillRect(x - w / 2, y, w, 2 + rand() * 3);
  }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; return t;
}
const pathMat = new THREE.MeshBasicMaterial({ map: pathTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xaebfff });
const moonPath = new THREE.Mesh(new THREE.PlaneGeometry(40, 520).rotateX(-Math.PI / 2), pathMat);
coast.add(moonPath);

// beach: y = SLOPE * z (waterline at z=0 when water is at 0)
const SLOPE = 0.06;
const sandGeo = new THREE.PlaneGeometry(400, 90, 80, 30); sandGeo.rotateX(-Math.PI / 2); sandGeo.translate(0, 0, 25);
{ const p = sandGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); p.setY(i, SLOPE * z + 0.08 * Math.sin(x * 0.3) * Math.sin(z * 0.4)); } sandGeo.computeVertexNormals(); }
{ const p = sandGeo.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const wet = 1 - 0.35 * (1 - smooth(-2, 5, p.getZ(i))); const n = (0.85 + 0.15 * hash(Math.floor(p.getX(i) * 2), Math.floor(p.getZ(i) * 2))) * wet; col.push(n, n * 0.97, n * 0.9); }
  sandGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
coast.add(new THREE.Mesh(sandGeo, new THREE.MeshLambertMaterial({ color: 0xc9b48a, vertexColors: true, flatShading: true })));
const foamMat = new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.5, depthWrite: false });
const foam = new THREE.Mesh(new THREE.PlaneGeometry(400, 0.8).rotateX(-Math.PI / 2), foamMat); coast.add(foam);
const rollers = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(400, 0.45).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, depthWrite: false })); coast.add(m); return m; });

// helpers
const box = new THREE.BoxGeometry(1, 1, 1);
function addBox(parent, mat, sx, sy, sz, x, y, z) { const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); return m; }

// pier with people at the end
const wood = new THREE.MeshLambertMaterial({ color: 0x5a3f2c });
const PIER_X = -9;
addBox(coast, wood, 3.2, 0.3, 64, PIER_X, 2.4, -22);
for (let z = 8; z > -55; z -= 5) for (const dx of [-1.4, 1.4]) addBox(coast, wood, 0.35, 6, 0.35, PIER_X + dx, -0.6, z);
addBox(coast, wood, 0.12, 1, 64, PIER_X + 1.55, 3.0, -22); addBox(coast, wood, 0.12, 1, 64, PIER_X - 1.55, 3.0, -22);
const pierLamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.1, 0.7) });
for (let z = 6; z > -30; z -= 15) { addBox(coast, wood, 0.15, 2.4, 0.15, PIER_X + 1.5, 3.7, z); addBox(coast, pierLamp, 0.35, 0.3, 0.35, PIER_X + 1.5, 5.0, z); }
const people = [];
const skin = [0xc68a5a, 0x8d5a3b, 0xe8b58c, 0x5c3a28];
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: [0xffc21a, 0x3b82f6, 0xe8453c, 0x22c55e][i] });
  const pants = new THREE.MeshLambertMaterial({ color: 0x1f2340 });
  const sk = new THREE.MeshLambertMaterial({ color: skin[i] });
  addBox(g, pants, 0.5, 0.85, 0.26, 0, 0.42, 0);
  addBox(g, shirt, 0.56, 0.7, 0.32, 0, 1.2, 0);
  const head = new THREE.Group(); head.position.set(0, 1.78, 0); addBox(head, sk, 0.4, 0.4, 0.4, 0, 0, 0); g.add(head);
  const eye = new THREE.MeshBasicMaterial({ color: 0x15151f }); addBox(head, eye, 0.07, 0.09, 0.02, 0.09, 0.04, 0.205); addBox(head, eye, 0.07, 0.09, 0.02, -0.09, 0.04, 0.205);
  const mouth = addBox(head, eye, 0.14, 0.03, 0.02, 0, -0.1, 0.205);
  const arm = new THREE.Group(); arm.position.set(0.36, 1.5, 0); addBox(arm, shirt, 0.16, 0.65, 0.18, 0, -0.3, 0); g.add(arm);
  g.position.set(PIER_X - 1.1 + i * 0.75, 2.55, -50 + (i % 2) * 0.6);
  g.rotation.y = Math.PI; // facing -z (out to sea)
  coast.add(g);
  people.push({ g, head, arm, i, mouth });
}

// lifeguard tower + rocks
{
  const tw = new THREE.Group(); tw.position.set(15, SLOPE * 9, 9); coast.add(tw);
  const wm = new THREE.MeshLambertMaterial({ color: 0xd8d2c0 }), rm = new THREE.MeshLambertMaterial({ color: 0xc0392b });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addBox(tw, wm, 0.2, 3, 0.2, x, 1.5, z);
  addBox(tw, wm, 2.6, 1.6, 2.6, 0, 3.8, 0); addBox(tw, rm, 3.2, 0.25, 3.2, 0, 4.75, 0);
  addBox(tw, new THREE.MeshLambertMaterial({ color: 0x223 }), 2.0, 0.7, 0.05, 0, 3.9, -1.32);
  const rk = new THREE.MeshLambertMaterial({ color: 0x5a5a66, flatShading: true });
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + rand() * 1.2), rk); m.position.set(22 + rand() * 12, -0.2, -3 + rand() * 7); m.rotation.set(rand() * 3, rand() * 3, rand() * 3); coast.add(m); }
}
const phone = addBox(people[1].arm, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.7, 3) }), 0.1, 0.18, 0.03, 0, -0.68, 0.1);
const phoneLight = new THREE.PointLight(0xcfe0ff, 3, 4, 1.5); phoneLight.position.set(0, -0.68, 0.3); people[1].arm.add(phoneLight);

// headlands: town on the left, lighthouse on the right
const rock = new THREE.MeshLambertMaterial({ color: 0x1b2036 });
addBox(coast, rock, 160, 14, 60, -140, 2, -230);
addBox(coast, rock, 120, 10, 40, 120, 1, -190);
const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.5, 0.8) });
const houseMat = new THREE.MeshLambertMaterial({ color: 0x2b2f4a });
for (let i = 0; i < 16; i++) {
  const x = -200 + i * 8 + rand() * 3, h = 4 + rand() * 6, z = -215 - rand() * 10;
  addBox(coast, houseMat, 6, h, 6, x, 9 + h / 2, z);
  for (let k = 0; k < 2; k++) if (rand() < 0.75) addBox(coast, winMat, 1, 1, 0.2, x - 1.5 + k * 3, 9 + h * 0.55, z + 3.05);
}
const lh = new THREE.Group(); lh.position.set(90, 6, -175); coast.add(lh);
const white = new THREE.MeshLambertMaterial({ color: 0xe9e9f0 }), redM = new THREE.MeshLambertMaterial({ color: 0xc0392b });
for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.4 - k * 0.15, 2.5 - k * 0.15, 3, 12), k % 2 ? redM : white); m.position.y = 1.5 + k * 3; lh.add(m); }
const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.6, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.6) })); lamp.position.y = 19; lh.add(lamp);
const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const beam = new THREE.Group(); beam.position.y = 19; beam.visible = false; lh.add(beam);
for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(3.5, 60, 24, 1, true), beamMat); c.rotation.z = s * Math.PI / 2; c.position.x = s * 30; beam.add(c); }

// tide gauge pole (shot C)
function poleTexture() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#d63a2f' : '#f2f2f2'; g.fillRect(0, i * 16, 16, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
const POLE = new THREE.Vector3(2, 0, -6);
const pole = addBox(coast, new THREE.MeshLambertMaterial({ map: poleTexture() }), 0.25, 4, 0.25, POLE.x, 0.2, POLE.z);
const markOld = addBox(coast, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.5, 0.4) }), 0.7, 0.07, 0.7, POLE.x, 1.0, POLE.z);
const markNew = addBox(coast, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 0.4) }), 0.7, 0.07, 0.7, POLE.x, 0.33, POLE.z);
pole.visible = false;
const tideLines = new THREE.Group(); coast.add(tideLines);
for (const [h, c] of [[1.0, new THREE.Color(2.2, 0.5, 0.4)], [0.33, new THREE.Color(2.2, 1.8, 0.4)]]) {
  const m = new THREE.MeshBasicMaterial({ color: c });
  for (let x = -30; x < 40; x += 2.2) addBox(tideLines, m, 1.3, 0.06, 0.25, x, h + 0.04, h / SLOPE);
}
tideLines.visible = false;

// =====================================================================
// SPACE SCENE
// =====================================================================
const space = new THREE.Scene();
const scam = new THREE.PerspectiveCamera(40, W / H, 0.1, 3000);
{
  const pos = [];
  for (let i = 0; i < 4000; i++) { const v = new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(1500); pos.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  space.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false })));
}
// procedural earth texture (3D value noise sampled on the sphere: no seams)
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
  const l = (a, b, k) => a + (b - a) * k;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { s += a * vnoise(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
function earthTextures() {
  const w = 512, h = 256;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  const cc = document.createElement('canvas'); cc.width = w; cc.height = h; const gc = cc.getContext('2d'); const cimg = gc.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = i / w * Math.PI * 2, lat = (0.5 - j / h) * Math.PI;
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const n = fbm(x * 1.8 + 5, y * 1.8 + 1, z * 1.8 + 3);
    const ice = Math.abs(y) > 0.86 + (n - 0.5) * 0.1;
    let r, gg, b;
    if (ice) { r = 235; gg = 240; b = 250; }
    else if (n > 0.53) { const m = (n - 0.53) * 4; const dry = Math.abs(y) < 0.4 && fbm(x * 4, y * 4, z * 4) > 0.5; r = dry ? 190 - m * 40 : 70 + m * 60; gg = dry ? 160 - m * 30 : 125 + m * 30; b = dry ? 100 : 60; }
    else { const d = clamp01((0.53 - n) * 5); r = 20 - d * 10; gg = 70 - d * 25; b = 150 - d * 30; }
    const k = (j * w + i) * 4; img.data.set([r, gg, b, 255], k);
    const cl = fbm(x * 3 + 20, y * 3 + 7, z * 3 + 11); const ca = clamp01((cl - 0.52) * 4) * 255;
    cimg.data.set([255, 255, 255, ca], k);
  }
  g.putImageData(img, 0, 0); gc.putImageData(cimg, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return [t, new THREE.CanvasTexture(cc)];
}
const [earthTex, cloudTex] = earthTextures();
const tiltGroup = new THREE.Group(); space.add(tiltGroup);
const earth = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), new THREE.MeshPhongMaterial({ map: earthTex, specular: 0x333344, shininess: 18 }));
const clouds = new THREE.Mesh(new THREE.SphereGeometry(10.12, 64, 32), new THREE.MeshLambertMaterial({ map: cloudTex, transparent: true, depthWrite: false }));
tiltGroup.add(earth, clouds);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(10.9, 64, 32), new THREE.ShaderMaterial({
  transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); v = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float f = pow(1. - abs(dot(n, v)), 2.5); gl_FragColor = vec4(0.35,0.6,1.0,1.) * f * 1.4; }',
}));
space.add(atmo);
const axisMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 0.4) });
const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 30, 12), axisMat); tiltGroup.add(axis);
for (const s of [1, -1]) { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 12), axisMat); cone.position.y = s * 15.4; if (s < 0) cone.rotation.z = Math.PI; tiltGroup.add(cone); }
const refMat = new THREE.LineDashedMaterial({ color: 0x9aa3c7, dashSize: 0.6, gapSize: 0.5 });
const refLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -15, 0), new THREE.Vector3(0, 15, 0)]), refMat);
refLine.computeLineDistances(); space.add(refLine);
const sun2 = new THREE.DirectionalLight(0xfff4e6, 3.2); sun2.position.set(-40, 8, 25); space.add(sun2);
space.add(new THREE.AmbientLight(0x223355, 0.35));

// =====================================================================
// post + frame logic
// =====================================================================
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
const rp = new RenderPass(coast, cam); composer.addPass(rp);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.5, 0.9));
composer.addPass(new OutputPass());

const NIGHT_MOON = { top: [0.02, 0.035, 0.11], mid: [0.06, 0.09, 0.22], hor: [0.13, 0.17, 0.34] };
const NIGHT_DARK = { top: [0.003, 0.004, 0.012], mid: [0.008, 0.01, 0.03], hor: [0.025, 0.03, 0.07] };
const DAWN = { top: [0.08, 0.12, 0.35], mid: [0.45, 0.35, 0.55], hor: [1.0, 0.55, 0.3] };
const DAY = { top: [0.12, 0.35, 0.85], mid: [0.4, 0.62, 0.95], hor: [0.78, 0.86, 0.95] };
const mixSky = (A, B, k) => ['top', 'mid', 'hor'].forEach((s) => skyU[s].value.setRGB(...A[s].map((v, i) => lerp(v, B[s][i], k))));

let waterY = 0, waveT = 0;
function updateOcean(t, amp) {
  const p = oceanGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = oceanBase[i * 3], z = oceanBase[i * 3 + 2];
    const d = clamp01((-z + 4) / 30); // calmer near the shore
    const y = amp * (0.35 * Math.sin(x * 0.18 + t * 1.3 + z * 0.05) + 0.25 * Math.sin(z * 0.27 - t * 1.7) + 0.15 * Math.sin((x + z) * 0.5 + t * 2.3)) * (0.35 + 0.65 * d);
    p.setY(i, y + waterY);
  }
  p.needsUpdate = true;
}

function camLook(c, from, to, look0, look1, k) {
  c.position.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k));
  c.lookAt(lerp(look0[0], look1[0], k), lerp(look0[1], look1[1], k), lerp(look0[2], look1[2], k));
}
const v3 = new THREE.Vector3();
function placeTag(el, worldPos, visible) {
  cam.updateMatrixWorld();
  v3.copy(worldPos).project(cam);
  el.style.left = `${(v3.x * 0.5 + 0.5) * W + 30}px`;
  el.style.top = `${(-v3.y * 0.5 + 0.5) * H}px`;
  el.style.opacity = visible;
}

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF THE <span class="y">MOON</span> VANISHED?'],
  [S_DARK, 'EFFECT 1 · <span class="y">DARKER NIGHTS</span>'],
  [S_TIDE, 'EFFECT 2 · <span class="y">WEAKER TIDES</span>'],
  [S_TILT, 'EFFECT 3 · <span class="y">A WOBBLY EARTH</span>'],
  [S_OUT, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;

window.renderAt = (t) => {
  const gone = t >= T_VANISH;
  const moonK = gone ? 0 : 1; // the moon blinks out; it does not fade
  const afterVanish = clamp01((t - T_VANISH) / 0.5);

  // ---------- coast ----------
  if (t < S_TILT) {
    rp.scene = coast; rp.camera = cam;
    let tideAmpNow = 1.0, tod = 0; // tod: 0 = night, then dawn -> day during the time-lapse
    const sub = (a, b) => clamp01((t - a) / (b - a));
    const WIDE = [[7, 7.5, 26], [5, 6.5, 18], [-6, 24, -200], [-8, 27, -200]];
    const FRONT = [[PIER_X + 0.9, 3.7, -59], [PIER_X + 0.6, 3.7, -57.5], [PIER_X - 0.1, 3.9, -50], [PIER_X - 0.1, 4.0, -50]];
    let shot;
    if (t < CUT.c3) shot = { p: [[5, 6.5, 18], [5, 6.5, 18], MOON_POS.toArray(), MOON_POS.toArray()], k: sub(0, CUT.c3), fov: lerp(10, 7.5, ease(sub(0, CUT.c3))) };
    else if (t < CUT.c2) shot = { p: WIDE, k: sub(CUT.c3, CUT.c2) * 0.3, fov: 58 };
    else if (t < CUT.c1) shot = { p: FRONT, k: sub(CUT.c2, CUT.c1), fov: 44 };
    else if (t < CUT.notExp) shot = { p: [[5, 6.5, 18], [5, 6.5, 18], MOON_POS.toArray(), MOON_POS.toArray()], k: 0, fov: lerp(6, 5, ease(sub(CUT.c1, CUT.notExp))) };
    else if (t < CUT.just) shot = { p: WIDE, k: 0.4 + 0.3 * sub(CUT.notExp, CUT.just), fov: 58 };
    else if (t < S_DARK) shot = { p: FRONT, k: sub(CUT.just, S_DARK), fov: 42 };
    else if (t < S_TIDE) shot = { p: [[PIER_X + 1.5, 4.6, -40], [PIER_X + 1.2, 4.4, -42], [PIER_X - 8, 60, -200], [PIER_X - 12, 80, -200]], k: ease(sub(S_DARK, S_TIDE)), fov: 62 };
    else if (t < CUT.so) { shot = { p: [[7.5, 1.9, 2.5], [7.0, 2.0, 1.5], [POLE.x - 1, 0.5, POLE.z - 5], [POLE.x - 1, 0.6, POLE.z - 5]], k: ease(sub(S_TIDE, CUT.so)), fov: 50 }; }
    else shot = { p: [[22, 24, 36], [18, 21, 32], [0, 0, -2], [0, 0, -4]], k: ease(sub(CUT.so, S_TILT)), fov: 46 };
    camLook(cam, ...shot.p, shot.k);
    cam.fov = shot.fov;
    if (t >= S_TIDE) tod = (t - S_TIDE) / (S_TILT - S_TIDE);
    cam.updateProjectionMatrix();

    // time of day during C: 10 PM -> 10 AM (12 hours)
    const hours = tod * 12;
    const sunElev = Math.sin(((2 + hours) - 6) / 24 * Math.PI * 2); // >0 after ~6 AM
    const dayK = smooth(-0.15, 0.35, sunElev);
    const dawnK = Math.max(0, 1 - Math.abs(sunElev - 0.02) / 0.22);

    // sky + light
    if (dayK > 0 || dawnK > 0) { mixSky(NIGHT_DARK, DAY, dayK); const tmp = { top: skyU.top.value.toArray(), mid: skyU.mid.value.toArray(), hor: skyU.hor.value.toArray() }; mixSky(tmp, DAWN, dawnK * 0.8); }
    else mixSky(NIGHT_MOON, NIGHT_DARK, afterVanish);
    const ramp = smooth(0, T_VANISH, t), fi = Math.floor(t * 14);
    const fl = gone ? 0 : (hash(fi, 77) < 0.1 + 0.4 * ramp ? 0.15 + 0.45 * hash(fi, 78) : 1);
    const closeMoon = t < CUT.c3 || (t >= CUT.c1 && t < CUT.notExp);
    const mb = closeMoon ? 0.95 : 1.6;
    moon.material.color.setRGB(mb * fl, mb * fl, mb * 0.97 * fl);
    moonGlow.material.opacity = 0.3 + 0.7 * fl;
    moon.position.copy(MOON_POS).add(new THREE.Vector3((hash(fi, 79) - 0.5) * 2 * (1 - fl), (hash(fi, 80) - 0.5) * 2 * (1 - fl), 0));
    moonLight.intensity = 1.6 * moonK * (0.4 + 0.6 * fl);
    hemi.intensity = lerp(lerp(0.55, 0.2, afterVanish), 1.3, dayK);
    hemi.color.setRGB(lerp(0.5, 0.75, dayK), lerp(0.56, 0.85, dayK), 1);
    sunLight.intensity = 2.6 * dayK; sunLight.color.setRGB(1, lerp(0.6, 0.95, dayK), lerp(0.4, 0.88, dayK));
    sunLight.position.set(80, 60 * Math.max(0.05, sunElev), -200);
    coast.fog.color.copy(skyU.hor.value);
    renderer.toneMappingExposure = closeMoon ? 0.9 : lerp(lerp(1.1, 1.45, afterVanish), 1.0, dayK);
    starMat.opacity = (gone ? 1 : 0.35) * (1 - dayK);
    mwMat.opacity = (gone ? 0.9 : 0.0) * (1 - dayK);
    starMat.size = gone ? 2.6 : 2.0;

    // moon, glow, path, vanish ring
    moon.visible = !gone; moonGlow.visible = !gone && !closeMoon;
    pathMat.opacity = moonK * 0.75 * (0.3 + 0.7 * fl);
    pathMat.map.offset.y = (t * 0.035) % 1;
    const toMoon = new THREE.Vector3(MOON_POS.x - cam.position.x, 0, MOON_POS.z - cam.position.z).normalize();
    moonPath.position.set(cam.position.x + toMoon.x * 280, waterY + 0.25, cam.position.z + toMoon.z * 280);
    moonPath.rotation.y = Math.atan2(toMoon.x, toMoon.z);
    const rk = (t - T_VANISH) / 0.7;
    ring.visible = rk >= 0 && rk < 1;
    if (ring.visible) { const s = 26 + rk * (closeMoon ? 14 : 90); ring.scale.set(s, s, 1); ring.material.opacity = (1 - rk) * 0.9; ring.lookAt(cam.position); }
    $('flash').style.opacity = 0;

    // tide
    if (t >= S_TIDE) {
      const k = (t - S_TIDE) / (S_TILT - S_TIDE);
      const ph = k * 12 / 12.42 * Math.PI * 2 - Math.PI / 2;
      tideAmpNow = 0.33;
      waterY = tideAmpNow * Math.sin(ph);
      ghost.position.y = 1.0 * Math.sin(ph);
      ghostMat.opacity = 0;
      pole.visible = markOld.visible = markNew.visible = true;
    } else { waterY = 0; ghostMat.opacity = 0; pole.visible = markOld.visible = markNew.visible = false; }
    updateOcean(t, 1.0);
    const zWater = waterY / SLOPE;
    foam.position.set(0, waterY + 0.04, zWater - 0.3);
    foamMat.opacity = 0.35 + 0.25 * Math.sin(t * 3);
    rollers.forEach((m, i) => { const ph = (t * 0.35 + i / 3) % 1; m.position.set(0, waterY + 0.05, zWater - 6 + ph * 6); m.material.opacity = 0.55 * Math.sin(ph * Math.PI); });
    tideLines.visible = t >= CUT.so && t < S_TILT;
    phone.visible = t >= T_VANISH + 0.6; phoneLight.intensity = phone.visible ? 3 : 0;
    beam.rotation.y = t * 1.6;
    beamMat.opacity = lerp(0.05, 0.1, afterVanish) * (1 - dayK);

    // people: look up at the moon; after it vanishes, look around / point
    for (const p of people) {
      const react = T_VANISH + 0.25 + p.i * 0.18;
      const r = smooth(react, react + 0.5, t);
      p.head.rotation.x = -0.45 + 0.25 * r * Math.sin(t * 2 + p.i);
      p.head.rotation.y = r * 0.6 * Math.sin(t * 1.3 + p.i * 2);
      p.arm.rotation.x = p.i === 1 ? -2.6 * smooth(react, react + 0.4, t) : 0;
      p.arm.rotation.z = p.i === 1 ? 0.2 : 0;
      p.mouth.scale.set(0.14 - 0.06 * r, 0.03 + 0.08 * r, 0.02); // jaw drops
    }

    // tags on the pole for the tide comparison
    const tagsOn = t >= S_TIDE ? smooth(S_TIDE + 0.6, S_TIDE + 1.0, t) * (1 - smooth(S_TILT - 0.4, S_TILT - 0.1, t)) : 0;
    if (t < CUT.so) {
      placeTag($('tagOld'), v3.set(POLE.x - 0.2, 1.0, POLE.z), tagsOn);
      placeTag($('tagNew'), new THREE.Vector3(POLE.x - 0.2, 0.33, POLE.z), tagsOn);
    } else {
      placeTag($('tagOld'), v3.set(1, 1.0, 1.0 / SLOPE), tagsOn);
      placeTag($('tagNew'), new THREE.Vector3(-1, 0.33, 0.33 / SLOPE), tagsOn);
    }
    // ghost & tag highlight lines at the high-tide marks
  } else {
    // ---------- space ----------
    rp.scene = space; rp.camera = scam;
    $('tagOld').style.opacity = $('tagNew').style.opacity = 0;
    renderer.toneMappingExposure = 1.0;
    const u = (t - S_TILT) / (DURATION - S_TILT);
    const k = ease(u);
    if (t < CUT.seasons) { const q = ease((t - S_TILT) / (CUT.seasons - S_TILT)); scam.position.set(lerp(-8, 2, q), lerp(4, 2, q), lerp(62, 68, q)); scam.lookAt(0, 8, 0); }
    else if (t < S_OUT) { const q = ease((t - CUT.seasons) / (S_OUT - CUT.seasons)); scam.position.set(lerp(18, 15, q), lerp(9, 8, q), lerp(30, 27, q)); scam.lookAt(0, 3, 0); }
    else { const q = ease((t - S_OUT) / (DURATION - S_OUT)); scam.position.set(0, lerp(6, 12, q), lerp(70, 115, q)); scam.lookAt(0, lerp(8, 14, q), 0); }
    scam.updateProjectionMatrix();
    const wild = smooth(0.12, 0.35, u);
    const target = 38 + 22 * Math.sin(9 * u + 1.3) + 10 * Math.sin(23 * u + 0.4);
    const tilt = lerp(23.4, target, wild);
    tiltGroup.rotation.z = -THREE.MathUtils.degToRad(tilt);
    earth.rotation.y = t * 2.2; clouds.rotation.y = t * 2.35;
    $('tiltDeg').textContent = `${Math.round(tilt)}°`;
    const myr = Math.round(lerp(0, 40, smooth(0.05, 0.95, u)));
    $('tiltYears').textContent = myr === 0 ? 'today' : `+${myr} million years`;
  }

  // ---------- overlays ----------
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });

  // countdown digits, synced to the spoken words
  const cw = CW;
  const counting = t >= cw[0].s - 0.05 && t < T_VANISH;
  $('count').style.opacity = counting ? 1 : 0;
  if (counting) {
    const idx = cw.reduce((acc, w, i) => (t >= w.s - 0.05 ? i : acc), 0);
    $('count').textContent = 3 - idx;
    const lk = clamp01((t - cw[idx].s + 0.05) / 0.2);
    $('count').style.transform = `scale(${1.3 - 0.3 * (1 - (1 - lk) ** 3)})`;
  }
  $('captions').style.visibility = counting ? 'hidden' : 'visible';

  show($('cardDark'), t, word('dark', 3).s - 0.1, S_TIDE - 0.15);
  show($('cardTide'), t, word('tides', 3).s - 0.1, word('tides', 3).s + 3.4);
  const clockOn = show($('clock'), t, word('tides', 3).s + 3.4, S_TILT - 0.1, { pop: false });
  if (clockOn) {
    const k = (t - S_TIDE) / (S_TILT - S_TIDE);
    const hours = k * 12, hh = (2 + hours) % 24, h12 = ((Math.floor(hh) + 11) % 12) + 1;
    $('clockTime').textContent = `${h12}:${String(Math.floor((hh % 1) * 60)).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`;
    $('clockSub').textContent = `TIME-LAPSE · +${Math.floor(hours)} h`;
  }
  show($('tiltRead'), t, S_TILT + 0.3, DURATION + 1, { pop: false });
  show($('cardTilt'), t, S_TILT + 1.0, S_OUT - 0.1, { pop: false });

  composer.render();
};
window.DURATION = DURATION;
window.SFX = [
  { t: 0, type: 'crackle', dur: T_VANISH, gain: 0.5 },
  ...[CUT.c3, CUT.c2, CUT.c1, CUT.notExp, CUT.just, S_DARK, CUT.so, CUT.seasons, S_OUT].map((c) => ({ t: c - 0.22, type: 'whoosh', dur: 0.4, gain: 0.35 })),
  { t: T_VANISH, type: 'swell', dur: 1.6, gain: 0.8 },
  { t: T_VANISH, type: 'thump', f: 42, gain: 1.2 },
  { t: T_VANISH, type: 'chime', f: 1568, gain: 0.8 },
  { t: S_TIDE - 0.3, type: 'whoosh', dur: 1.0, gain: 0.6 },
  { t: S_TILT, type: 'rumble', dur: 4, gain: 0.8 },
];
window.MUSIC = { style: 'beat', bpm: 104, roots: [36.71, 29.14, 43.65, 32.7], gain: 0.85 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
