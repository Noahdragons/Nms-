// "What if Earth had rings like Saturn?" — every frame is a pure function of t.
// Shots and events are timed from the narration timeline (out/rings/timeline.json).
//
// Ground shots draw the ring analytically in the sky shader: the observer stands on a
// unit Earth (centre C = (0,-1,0), up = +y, north = -z, east = +x), the ring lies in the
// equatorial plane (normal A = (0, sin lat, -cos lat)) and spans 1.24–2.27 Earth radii,
// the same proportions as Saturn's C, B and A rings. Sun, season and latitude are real
// geometry, so the arch, the night-side shadow notch and the winter shadow all fall
// where they would.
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
const backOut = (x) => { x = clamp01(x); const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const d2r = THREE.MathUtils.degToRad;
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let seed = 31;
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
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/rings/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  rings: wAt('hook', 'rings') - 0.05, saturn: wAt('hook', 'saturn'),
  look: L.look.start - 0.08, glowing: wAt('look', 'glowing'), entire: wAt('look', 'entire'),
  where: L.where.start - 0.08, equator: wAt('where', 'equator') - 0.08, thinLine: wAt('where', 'thin'), farther: wAt('where', 'farther') - 0.08, arch: wAt('where', 'arch'),
  night: L.night.start - 0.08, brighter: wAt('night', 'brighter'),
  shadow: L.shadow.start - 0.08, shadowW: wAt('shadow', 'shadow'), colder: wAt('shadow', 'colder') - 0.08,
  thin: L.thin.start - 0.08, weird: wAt('thin', 'weirdly'), saturn2: wAt('thin', 'saturn') - 0.08, two: wAt('thin', 'two'), ten: wAt('thin', 'ten'), thick: wAt('thin', 'thick'),
  twist: L.twist.start - 0.08, did: wAt('twist', 'did') - 0.05, four: wAt('twist', 'four'),
  proof: L.proof.start - 0.08, craters: wAt('proof', 'craters') - 0.05, equator2: wAt('proof', 'equator') - 0.05, falling: wAt('proof', 'falling') - 0.05,
  end: L.end.start - 0.08, ringW: wAt('end', 'ring'), long: wAt('end', 'long'), outro: L.outro.start - 0.08,
};
T.breakup = T.four + 1.0; // the asteroid crosses the Roche limit and comes apart

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ring density: faint C ring, bright B ring, Cassini Division, A ring with the Encke Gap (radii in planet radii)
const RING_IN = 1.24, RING_OUT = 2.27;
const RING_GLSL = `
float ringDens(float r, float fw){
  float e = max(fw, 0.003);
  float c = smoothstep(1.24 - e, 1.24 + e, r) * (1. - smoothstep(1.53 - e, 1.53 + e, r)) * (0.16 + 0.1 * smoothstep(1.3, 1.52, r));
  float b = smoothstep(1.53 - e, 1.56 + e, r) * (1. - smoothstep(1.95 - e, 1.95 + e, r)) * (0.72 + 0.28 * smoothstep(1.58, 1.82, r));
  float a = smoothstep(2.03 - e, 2.03 + e, r) * (1. - smoothstep(2.27 - e, 2.27 + e, r)) * 0.6;
  float enc = 1. - 0.85 * smoothstep(2.20 - e, 2.20 + e, r) * (1. - smoothstep(2.215 - e, 2.215 + e, r));
  float amp = clamp(1. - fw * 90., 0., 1.);
  float fine = 1. + amp * (0.16 * sin(r * 230.) * sin(r * 53. + 1.) + 0.1 * sin(r * 610. + 2.));
  return (c + b + a) * enc * fine;
}`;
function ringDens(r) {
  const s = (a, b, x) => ease((x - a) / (b - a));
  const c = s(1.237, 1.243, r) * (1 - s(1.527, 1.533, r)) * (0.16 + 0.1 * s(1.3, 1.52, r));
  const b = s(1.527, 1.563, r) * (1 - s(1.947, 1.953, r)) * (0.72 + 0.28 * s(1.58, 1.82, r));
  const a = s(2.027, 2.033, r) * (1 - s(2.267, 2.273, r)) * 0.6;
  return c + b + a;
}

// local sky geometry: latitude phi, hour angle H (0 = noon, + = afternoon), solar declination dec
const localAxis = (phi) => new THREE.Vector3(0, Math.sin(phi), -Math.cos(phi));
function sunVec(phi, Hh, dec) {
  const u = new THREE.Vector3(0, Math.cos(phi), Math.sin(phi)), e = new THREE.Vector3(1, 0, 0);
  return u.multiplyScalar(Math.cos(dec) * Math.cos(Hh)).addScaledVector(e, -Math.cos(dec) * Math.sin(Hh)).addScaledVector(localAxis(phi), Math.sin(dec)).normalize();
}
// how much ring material lies along direction d (0..1)
function ringAlongDir(d, phi) {
  const A = localAxis(phi), sp = Math.sin(phi), dA = d.dot(A);
  if (Math.abs(sp) < 1e-4 || Math.abs(dA) < 1e-6) return 0;
  const tt = -sp / dA; if (tt <= 0) return 0;
  const r = Math.hypot(tt * d.x, tt * d.y + 1, tt * d.z);
  return ringDens(r);
}

// =====================================================================
// CITY / GROUND SCENE (1 unit = 1 m)
// =====================================================================
const city = new THREE.Scene();
city.fog = new THREE.Fog(0x8a7a90, 300, 1600);
const cam = new THREE.PerspectiveCamera(60, W / H, 0.05, 7000);
city.add(cam);
const skyU = {
  top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() },
  sunDir: { value: new THREE.Vector3(0, 1, 0) }, ringCol: { value: new THREE.Color(1, 0.95, 0.88) },
  phi: { value: d2r(30) }, ringAmt: { value: 0 }, sweep: { value: 1 }, ringGain: { value: 1 }, lineAmt: { value: 0 }, sunAmt: { value: 1 },
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 64, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 top, mid, hor, sunDir, ringCol; uniform float phi, ringAmt, sweep, ringGain, lineAmt, sunAmt; varying vec3 p;
    ${RING_GLSL}
    void main(){
      vec3 d = normalize(p); float h = d.y;
      vec3 c = mix(hor, mid, smoothstep(-0.02, 0.14, h)); c = mix(c, top, smoothstep(0.14, 0.65, h));
      float sd = max(dot(d, sunDir), 0.);
      c += sunAmt * (vec3(1., .88, .7) * smoothstep(0.99955, 0.9997, sd) * 6. + vec3(1., .7, .45) * pow(sd, 14.) * 0.3 + vec3(1., .9, .75) * pow(sd, 300.) * 1.2);
      float sp = sin(phi); vec3 A = vec3(0., sp, -cos(phi)); vec3 C = vec3(0., -1., 0.);
      float dA = dot(d, A);
      float tt = -sp / dA;
      if (tt > 0. && abs(sp) > 1e-4) {
        vec3 hit = tt * d; vec3 q = hit - C; float r = length(q);
        float dn = ringDens(r, fwidth(r));
        float qs = dot(q, sunDir); float perp = length(q - qs * sunDir);
        float lit = qs < 0. ? mix(0.05, 1., smoothstep(0.97, 1.05, perp)) : 1.;
        float face = sp * dot(sunDir, A) > 0. ? 1. : 0.42;
        float edge = mix(1.2, -2.5, sweep);
        float mask = smoothstep(edge, edge + 0.35, hit.x);
        float alpha = clamp(dn * 1.05, 0., 0.97) * ringAmt * mask * smoothstep(-0.004, 0.035, h);
        vec3 rc = ringCol * ringGain * lit * face * (0.8 + 0.25 * dn);
        c = mix(c, rc, alpha);
      }
      c += lineAmt * ringCol * (exp(-pow(dA / 0.0022, 2.)) * 1.9 + exp(-pow(dA / 0.018, 2.)) * 0.1) * smoothstep(0., 0.05, h);
      gl_FragColor = vec4(c, 1.);
    }`,
}));
city.add(sky);
const STAR_N = 2600;
const starGeo = new THREE.BufferGeometry();
const starDirs = [];
{
  const pos = [];
  for (let i = 0; i < STAR_N; i++) { const th = rand() * Math.PI * 2, y = 0.03 + Math.pow(rand(), 0.8) * 0.97, r = Math.sqrt(1 - y * y); const d = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r); starDirs.push(d); pos.push(d.x * 4700, d.y * 4700, d.z * 4700); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  starGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(STAR_N * 3).fill(1), 3));
}
const starMat = new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false, vertexColors: true });
const stars = new THREE.Points(starGeo, starMat); city.add(stars);
let starKey = '';
function updateStars(phi, amt) {
  const key = `${phi.toFixed(4)}|${amt.toFixed(3)}`; if (key === starKey) return; starKey = key;
  const col = starGeo.attributes.color;
  for (let i = 0; i < STAR_N; i++) { const b = (0.55 + 0.45 * hash(i, 5)) * (1 - clamp01(ringAlongDir(starDirs[i], phi) * 1.05 * amt)); col.setXYZ(i, b, b, b * 1.05); }
  col.needsUpdate = true;
}

// lights
const hemi = new THREE.HemisphereLight(0x8090ff, 0x2a2430, 0.6);
const sunLight = new THREE.DirectionalLight(0xffe2c0, 1.0);
sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
Object.assign(sunLight.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 50, far: 1200 });
sunLight.shadow.bias = -0.0005;
const ringLight = new THREE.DirectionalLight(0xdfe8ff, 0);
city.add(hemi, sunLight, sunLight.target, ringLight, ringLight.target);

const box = new THREE.BoxGeometry(1, 1, 1);
function addBox(parent, mat, sx, sy, sz, x, y, z, shadows = true) {
  const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = shadows; m.receiveShadow = shadows; parent.add(m); return m;
}
const snowable = []; // [material, normal colour]
const snowMat = (m) => { snowable.push([m, m.color.clone()]); return m; };
const landMat = snowMat(new THREE.MeshLambertMaterial({ color: 0x4a4a52 }));
addBox(city, landMat, 1600, 14, 1600, 0, -7, 0);
const walkMat = snowMat(new THREE.MeshLambertMaterial({ color: 0x8f8a82 }));

function facadeTextures(hue) {
  const mk = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; return c; };
  const c = mk(), e = mk(); const g = c.getContext('2d'), ge = e.getContext('2d');
  g.fillStyle = `hsl(${hue},${14 + rand() * 18}%,${58 + rand() * 18}%)`; g.fillRect(0, 0, 64, 128);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 16) for (let x = 3; x < 64; x += 12) {
    g.fillStyle = `hsl(${205 + rand() * 15},${25 + rand() * 20}%,${22 + rand() * 16}%)`; g.fillRect(x, y, 8, 10);
    if (rand() < 0.45) { ge.fillStyle = `hsl(${35 + rand() * 15},90%,${55 + rand() * 20}%)`; ge.fillRect(x, y, 8, 10); }
  }
  const tx = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t; };
  return [tx(c), tx(e)];
}
const facades = [210, 25, 5, 190, 40, 160, 280].map(facadeTextures);
const bMats = [];
const roofMats = [0x55565f, 0x6b6a70, 0x3c3e48].map((c) => snowMat(new THREE.MeshLambertMaterial({ color: c })));
function building(x, z, w, d, h, roofIdx = 0) {
  const [m0, e0] = facades[Math.floor(rand() * facades.length)];
  const map = m0.clone(), em = e0.clone(); map.repeat.set(w / 6, h / 8); em.repeat.copy(map.repeat); map.needsUpdate = em.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0.5 });
  bMats.push(mat);
  addBox(city, mat, w, h, d, x, h / 2, z);
  const roofMat = roofMats[roofIdx];
  addBox(city, roofMat, w + 0.6, 0.8, d + 0.6, x, h + 0.4, z);
  if (rand() < 0.6) addBox(city, roofMat, w * 0.35, 3, d * 0.35, x + (rand() - 0.5) * w * 0.4, h + 2, z + (rand() - 0.5) * d * 0.4);
}
// Dave's rooftop: we look south (+z) from it
const ROOF = { x: 0, z: -40, w: 26, d: 22, h: 30 };
building(ROOF.x, ROOF.z, ROOF.w, ROOF.d, ROOF.h, 1);
const roofTop = ROOF.h + 0.8;
const parapet = snowMat(new THREE.MeshLambertMaterial({ color: 0x77767c }));
for (const [sx, sz, x, z] of [[ROOF.w, 0.4, 0, ROOF.d / 2], [0.4, ROOF.d, -ROOF.w / 2, 0], [0.4, ROOF.d, ROOF.w / 2, 0]]) addBox(city, parapet, sx, 1.1, sz, ROOF.x + x, roofTop + 0.55, ROOF.z + z);
addBox(city, new THREE.MeshLambertMaterial({ color: 0x9aa0a8 }), 3, 2.2, 2, ROOF.x - 8, roofTop + 1.1, ROOF.z - 6);
const BL = 40, ROAD = 10;
for (let i = -6; i <= 6; i++) for (let j = -5; j <= 9; j++) {
  const cx = i * BL, cz = j * BL;
  const inner = BL - ROAD;
  addBox(city, walkMat, inner + 3, 0.25, inner + 3, cx, 0.12, cz, false).receiveShadow = true;
  for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = cx + ox * inner / 4, z = cz + oz * inner / 4;
    if (Math.abs(x - ROOF.x) < 22 && Math.abs(z - ROOF.z) < 20) continue;
    if (rand() < 0.08) continue;
    let h = 12 + rand() * (24 + Math.abs(j) * 8);
    if (Math.abs(x) < 90 && z > ROOF.z + 8 && z < 220) h = 5 + rand() * 9; // low old town south of Dave's roof
    const w = inner / 2 - 2 - rand() * 3;
    building(x, z, w, w, h);
  }
}
for (const [x, z, h] of [[-150, -160, 170], [130, -200, 210], [210, 60, 120], [-220, 120, 150]]) building(x, z, 26, 26, h, 2);
// street lamps along the north-south street at x = 20
const lampHead = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.0) });
const poleMat = new THREE.MeshLambertMaterial({ color: 0x30323c });
for (let z = -20; z <= 200; z += 22) for (const dx of [-5.4, 5.4]) { addBox(city, poleMat, 0.25, 6, 0.25, 20 + dx, 3, z + (dx > 0 ? 11 : 0)); addBox(city, lampHead, 0.9, 0.35, 0.9, 20 + dx, 6.1, z + (dx > 0 ? 11 : 0), false); }
// parked cars
for (let k = 0; k < 10; k++) {
  const g = new THREE.Group(); const col = [0xe8453c, 0x3b82f6, 0xf2f2f5, 0xffc21a, 0x22c55e][k % 5];
  addBox(g, snowMat(new THREE.MeshLambertMaterial({ color: col })), 1.9, 0.9, 4.2, 0, 0.75, 0);
  addBox(g, new THREE.MeshLambertMaterial({ color: 0x223040 }), 1.7, 0.7, 2.2, 0, 1.5, -0.2);
  g.position.set(20 + (k % 2 ? 3.6 : -3.6), 0, 10 + k * 17 + hash(k, 3) * 6); city.add(g);
}

// blocky people
function person(shirtCol, skinCol, x, y, z, ry, parent = city) {
  const g = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: shirtCol });
  const pants = new THREE.MeshLambertMaterial({ color: 0x23284a });
  const sk = new THREE.MeshLambertMaterial({ color: skinCol });
  const legL = new THREE.Group(); legL.position.set(-0.13, 0.85, 0); addBox(legL, pants, 0.24, 0.85, 0.28, 0, -0.42, 0); g.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.13, 0.85, 0); addBox(legR, pants, 0.24, 0.85, 0.28, 0, -0.42, 0); g.add(legR);
  addBox(g, shirt, 0.6, 0.72, 0.34, 0, 1.2, 0);
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); g.add(head);
  addBox(head, sk, 0.42, 0.42, 0.42, 0, 0.22, 0);
  const eye = new THREE.MeshBasicMaterial({ color: 0x15151f });
  addBox(head, eye, 0.07, 0.09, 0.02, 0.1, 0.26, 0.215, false); addBox(head, eye, 0.07, 0.09, 0.02, -0.1, 0.26, 0.215, false);
  const mouth = addBox(head, eye, 0.14, 0.03, 0.02, 0, 0.11, 0.215, false);
  const armL = new THREE.Group(); armL.position.set(-0.38, 1.5, 0); addBox(armL, shirt, 0.17, 0.66, 0.2, 0, -0.3, 0); addBox(armL, sk, 0.15, 0.14, 0.18, 0, -0.68, 0); g.add(armL);
  const armR = new THREE.Group(); armR.position.set(0.38, 1.5, 0); addBox(armR, shirt, 0.17, 0.66, 0.2, 0, -0.3, 0); addBox(armR, sk, 0.15, 0.14, 0.18, 0, -0.68, 0); g.add(armR);
  g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  return { g, head, armL, armR, legL, legR, mouth };
}
const dave = person(0xe23b3b, 0xd79a6a, 0, 0, 0, 0);
addBox(dave.head, new THREE.MeshLambertMaterial({ color: 0x3a2416 }), 0.46, 0.12, 0.46, 0, 0.47, 0); // hair
const walkers = [];
for (let i = 0; i < 9; i++) {
  const p = person(new THREE.Color().setHSL(hash(i, 3), 0.6, 0.5), [0xc68a5a, 0x8d5a3b, 0xe8b58c, 0x5c3a28][i % 4], 0, 0.25, 0, 0);
  walkers.push({ p, x: 20 + (i % 2 ? 7.2 : -7.2) + (hash(i, 1) - 0.5), z: 2 + i * 9 + hash(i, 2) * 5, ry: Math.PI + (hash(i, 4) - 0.5) * 0.8 });
}

// equator beach set, far from the city
const EX = 6000;
const sandMat = new THREE.MeshLambertMaterial({ color: 0xe3cf98 });
addBox(city, sandMat, 600, 2, 600, EX, -1, 0, false).receiveShadow = true;
const seaMat = new THREE.MeshPhongMaterial({ color: 0x1f8fb0, shininess: 80, specular: 0x88aacc });
addBox(city, seaMat, 600, 1, 400, EX, -0.4, 260, false);
const palmTrunk = new THREE.MeshLambertMaterial({ color: 0x8a6a48 }), palmLeaf = new THREE.MeshLambertMaterial({ color: 0x3a9a44, emissive: 0x1d5a24, side: THREE.DoubleSide });
function palm(x, z, h, lean, rot) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; city.add(g);
  let px = 0, py = 0;
  for (let i = 0; i < 9; i++) { const k = i / 9; const nx = lean * h * k * k; addBox(g, palmTrunk, 0.55 - k * 0.15, h / 9 + 0.05, 0.55 - k * 0.15, nx, py + h / 18, 0).rotation.z = -lean * 2 * k * 0.6; px = nx; py += h / 9; }
  const top = new THREE.Group(); top.position.set(lean * h, h, 0); g.add(top);
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Group(); f.rotation.y = i / 8 * Math.PI * 2 + hash(i, x | 0) * 0.3; top.add(f);
    const lf = addBox(f, palmLeaf, 0.9, 0.08, 4.2, 0, 0, 2.0, false); lf.rotation.x = 0.35; lf.position.y = -0.6;
  }
  addBox(top, new THREE.MeshLambertMaterial({ color: 0x5a3f2c }), 0.6, 0.6, 0.6, 0, -0.2, 0.3, false);
}
for (const [x, z, h, lean, rot] of [[-6, 7, 11, 0.12, 0.4], [7, 9, 13, -0.1, 2.8], [-10, 16, 9, 0.18, 1.2], [11, 15, 10, -0.15, -0.6], [3, 22, 12, 0.05, 2.0], [-4, -6, 10, 0.1, 0.9], [8, -5, 12, -0.08, 3.6]]) palm(EX + x, z, h, lean, rot);
// a beach hut
addBox(city, new THREE.MeshLambertMaterial({ color: 0xb78b5a }), 4, 2.6, 3.4, EX - 9, 1.3, 4);
addBox(city, new THREE.MeshLambertMaterial({ color: 0xd8c27a }), 5, 0.5, 4.4, EX - 9, 2.9, 4).rotation.z = 0.08;

// snow for the winter shot
const SNOW_N = 1800;
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SNOW_N * 3), 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 4, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false }));
city.add(snow);

// sky moods
const DUSK = { top: [0.06, 0.07, 0.22], mid: [0.42, 0.26, 0.42], hor: [1.0, 0.5, 0.28] };
const DAY = { top: [0.09, 0.24, 0.62], mid: [0.3, 0.5, 0.85], hor: [0.7, 0.8, 0.92] };
const NIGHT = { top: [0.004, 0.006, 0.022], mid: [0.01, 0.016, 0.045], hor: [0.035, 0.045, 0.09] };
const RNIGHT = { top: [0.01, 0.016, 0.05], mid: [0.03, 0.045, 0.1], hor: [0.08, 0.1, 0.17] };
const WINTER = { top: [0.12, 0.18, 0.34], mid: [0.3, 0.36, 0.48], hor: [0.55, 0.58, 0.64] };
const setSky = (A) => ['top', 'mid', 'hor'].forEach((s) => skyU[s].value.setRGB(...A[s]));

// =====================================================================
// SPACE SCENE (Earth radius = 10)
// =====================================================================
const space = new THREE.Scene();
const scam = new THREE.PerspectiveCamera(40, W / H, 0.1, 20000);
{
  const pos = []; for (let i = 0; i < 7000; i++) { const v = new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(9000); pos.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  space.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false })));
}
const R = 10;
function earthTexture(off, ancient) {
  const w = 1024, h = 512;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = i / w * Math.PI * 2, lat = (0.5 - j / h) * Math.PI;
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const n = fbm(x * 1.8 + off, y * 1.8 + 1 + off * 0.3, z * 1.8 + 3, 5);
    const cl = clamp01((fbm(x * 3 + 20 + off, y * 6 + 7, z * 3 + 11) - 0.5) * 3.5);
    const th = ancient ? 0.55 + y * 0.12 : 0.53;
    let r, gg, b;
    if (Math.abs(y) > 0.88 + (n - 0.5) * 0.1 || (ancient && y < -0.72 + (n - 0.5) * 0.2)) { r = 235; gg = 240; b = 250; }
    else if (n > th) { const m = clamp01((n - th) * 5); r = ancient ? 150 - m * 30 : 70 + m * 90; gg = ancient ? 120 - m * 20 : 125 + m * 25; b = ancient ? 80 : 60; }
    else { const d = clamp01((th - n) * 5); r = 20 - d * 10; gg = 75 - d * 30; b = 155 - d * 35; }
    const k = (j * w + i) * 4; img.data.set([lerp(r, 245, cl), lerp(gg, 248, cl), lerp(b, 255, cl), 255], k);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const earthU = {
  map: { value: earthTexture(5, false) }, map2: { value: earthTexture(41, true) }, mixK: { value: 0 },
  sunDir: { value: new THREE.Vector3(1, 0, 0) }, ringShadow: { value: 0 }, band: { value: 0 }, eqGlow: { value: 0 }, Rr: { value: R }, amb: { value: 0.03 },
};
const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 64), new THREE.ShaderMaterial({
  uniforms: earthU,
  vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vO;
    void main(){ vUv = uv; vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform sampler2D map, map2; uniform float mixK, ringShadow, band, eqGlow, Rr, amb; uniform vec3 sunDir;
    varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vO;
    ${RING_GLSL}
    void main(){
      vec3 c = mix(texture2D(map, vUv).rgb, texture2D(map2, vUv).rgb, mixK);
      vec3 n = normalize(vN); float d = dot(n, sunDir);
      float lit = smoothstep(-0.12, 0.2, d) * (0.35 + 0.65 * max(d, 0.));
      float s = 1.;
      if (abs(sunDir.y) > 1e-3) { float k = -vW.y / sunDir.y; if (k > 0.) { vec3 q = vW + k * sunDir; float r = length(q.xz) / Rr; s = 1. - 0.88 * clamp(ringDens(r, 0.002) * 1.1, 0., 1.) * ringShadow; } }
      float lat = asin(clamp(vO.y, -1., 1.));
      float inBand = smoothstep(0.54, 0.5, abs(lat));
      c = mix(c, c * vec3(1.25, 1.1, 0.55) + vec3(0.12, 0.08, 0.), band * inBand * 0.6);
      vec3 col = c * (amb + lit * s);
      col += vec3(1., .8, .3) * eqGlow * exp(-pow(lat / 0.025, 2.)) * (0.4 + 0.6 * smoothstep(-0.2, 0.3, d));
      gl_FragColor = vec4(col, 1.);
    }`,
}));
space.add(earth);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.08, 64, 32), new THREE.ShaderMaterial({
  transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, uniforms: { k: { value: 1 } },
  vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); v = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform float k; varying vec3 n; varying vec3 v; void main(){ float f = pow(1. - abs(dot(n, v)), 2.5); gl_FragColor = vec4(0.35,0.6,1.0,1.) * f * 1.5 * k; }',
}));
space.add(atmo);

function ringMaterial(col) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { sunDir: { value: new THREE.Vector3(1, 0, 0) }, Rr: { value: R }, ctr: { value: new THREE.Vector3() }, col: { value: new THREE.Color(col) }, amt: { value: 1 }, gain: { value: 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform vec3 sunDir, ctr, col; uniform float Rr, amt, gain; varying vec3 vW;
      ${RING_GLSL}
      void main(){
        vec3 q = vW - ctr; float r = length(q.xz) / Rr;
        float dn = ringDens(r, fwidth(r));
        float qs = dot(q, sunDir); float perp = length(q - qs * sunDir);
        float sh = qs < 0. ? smoothstep(Rr * 0.97, Rr * 1.03, perp) : 1.;
        float face = sunDir.y * (cameraPosition.y - ctr.y) > 0. ? 1. : 0.45;
        float grazing = mix(0.45, 1., smoothstep(0., 0.12, abs(sunDir.y)));
        vec3 c = col * gain * (0.05 + 0.95 * sh * face * grazing) * (0.85 + 0.3 * dn);
        gl_FragColor = vec4(c, clamp(dn * 1.05, 0., 0.97) * amt);
      }`,
  });
}
const ringGeo = new THREE.RingGeometry(R * 1.2, R * 2.32, 512, 4).rotateX(-Math.PI / 2);
const earthRing = new THREE.Mesh(ringGeo, ringMaterial(0xf2e6d2)); space.add(earthRing);

// Saturn
const SAT_BANDS = [[90, '#a8a58f'], [70, '#c9bf9c'], [55, '#e0d2a8'], [40, '#d2bf8e'], [28, '#ead9ae'], [18, '#d9c08a'], [8, '#f1e2b8'], [-8, '#e9d6a6'], [-18, '#d6bd88'], [-30, '#e8d8ae'], [-45, '#cfbe94'], [-62, '#bdb394']].map(([a, c]) => [a, new THREE.Color(c)]);
function saturnTexture() {
  const w = 512, h = 256; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  const col = new THREE.Color();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = i / w * Math.PI * 2, latD = 90 - j / h * 180, lat = d2r(latD);
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const lat2 = latD + (fbm(x * 3, y * 12, z * 3, 3) - 0.5) * 4;
    let k = 0; while (k < SAT_BANDS.length - 1 && lat2 < SAT_BANDS[k + 1][0]) k++;
    const nx = SAT_BANDS[k + 1]; col.copy(SAT_BANDS[k][1]); if (nx) col.lerp(nx[1], smooth(nx[0] + 3, nx[0] - 3, lat2));
    col.multiplyScalar(0.93 + 0.1 * fbm(x * 2, y * 30, z * 2, 3));
    img.data.set([col.r * 255, col.g * 255, col.b * 255, 255], (j * w + i) * 4);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const satU = { map: { value: saturnTexture() }, sunDir: { value: new THREE.Vector3(1, 0, 0) }, Rr: { value: R } };
const saturn = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48), new THREE.ShaderMaterial({
  uniforms: satU,
  vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
  fragmentShader: `uniform sampler2D map; uniform vec3 sunDir; uniform float Rr; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
    ${RING_GLSL}
    void main(){ vec3 c = texture2D(map, vUv).rgb; vec3 n = normalize(vN); float d = dot(n, sunDir);
      float lit = smoothstep(-0.1, 0.2, d) * (0.4 + 0.6 * max(d, 0.));
      float s = 1.; if (abs(sunDir.y) > 1e-3) { float k = -vW.y / sunDir.y; if (k > 0.) { vec3 q = vW + k * sunDir; s = 1. - 0.8 * clamp(ringDens(length(q.xz) / Rr, 0.002), 0., 1.); } }
      gl_FragColor = vec4(c * (0.02 + lit * s) * 1.1, 1.); }`,
}));
saturn.scale.y = 0.9;
space.add(saturn);
const satRing = new THREE.Mesh(ringGeo, ringMaterial(0xe8dcc2)); space.add(satRing);

// asteroid + debris that becomes the ancient ring
const rockMat = new THREE.MeshLambertMaterial({ color: 0x8a7f74, flatShading: true });
const asteroid = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), rockMat);
{ const p = asteroid.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(0.8 + 0.4 * vnoise(v.x * 2 + 5, v.y * 2, v.z * 2)); p.setXYZ(i, v.x, v.y, v.z); } asteroid.geometry.computeVertexNormals(); }
space.add(asteroid);
const spaceSun = new THREE.DirectionalLight(0xfff4e6, 3); space.add(spaceSun, new THREE.AmbientLight(0x223355, 0.4));
const DEB_N = 3000;
const debGeo = new THREE.BufferGeometry(); debGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(DEB_N * 3), 3));
const debris = new THREE.Points(debGeo, new THREE.PointsMaterial({ color: new THREE.Color(1.4, 1.25, 1.05), size: 2.6, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
space.add(debris);
const debMeta = [];
for (let i = 0; i < DEB_N; i++) {
  let r; do { r = lerp(RING_IN, RING_OUT, rand()); } while (rand() > ringDens(r) + 0.05);
  debMeta.push({ r: r * R, a: rand() * Math.PI * 2, y: (rand() - 0.5), s: rand() });
}
const RAST = 16; // breakup radius
// falling ring debris (proof)
const FALL_M = 150, FALL_K = 6;
const fallGeo = new THREE.BufferGeometry();
fallGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(FALL_M * FALL_K * 3), 3));
fallGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(FALL_M * FALL_K * 3), 3));
const falling = new THREE.Points(fallGeo, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
space.add(falling);
// craters: 21 markers within 30° of the old equator (children of the Earth so they turn with it)
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const craters = [];
for (let i = 0; i < 21; i++) {
  const lat = d2r((hash(i, 11) * 2 - 1) * 27), lon = (hash(i, 12) * 2 - 1) * 1.15;
  const n = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
  const g = new THREE.Group(); g.position.copy(n).multiplyScalar(R * 1.004); g.lookAt(n.clone().multiplyScalar(R * 2)); earth.add(g);
  g.add(new THREE.Mesh(new THREE.RingGeometry(0.32, 0.5, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.35, 0.25), side: THREE.DoubleSide, transparent: true, depthWrite: false })));
  g.add(new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 0.6, 0.4), transparent: true, depthWrite: false })));
  craters.push({ g, n, at: hash(i, 13) });
}
// ±30° latitude lines (in world space; Earth's axis is +y)
const latLines = [30, -30].map((dg) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(R * Math.cos(d2r(dg)) * 1.003, 0.045, 8, 256), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.7, 0.4), transparent: true, depthWrite: false }));
  m.rotation.x = Math.PI / 2; m.position.y = R * Math.sin(d2r(dg)) * 1.003; space.add(m); return m;
});

// =====================================================================
// post + overlays
// =====================================================================
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
const rp = new RenderPass(city, cam); composer.addPass(rp);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.5, 0.5, 0.88); composer.addPass(bloom);
composer.addPass(new OutputPass());

const v3 = new THREE.Vector3();
function placeTag(el, worldPos, vis, c, dx = 30, dy = 0) {
  c.updateMatrixWorld(); v3.copy(worldPos).project(c);
  el.style.left = `${(v3.x * 0.5 + 0.5) * W + dx}px`;
  el.style.top = `${(-v3.y * 0.5 + 0.5) * H + dy}px`;
  el.style.opacity = v3.z < 1 ? vis : 0;
}
const shake = (t, amt, f = 23) => [amt * (Math.sin(t * f) + 0.5 * Math.sin(t * f * 2.3 + 1)), amt * (Math.cos(t * f * 1.1) + 0.5 * Math.sin(t * f * 1.9))];
const dirAt = (az, el) => new THREE.Vector3(Math.sin(d2r(az)) * Math.cos(d2r(el)), Math.sin(d2r(el)), Math.cos(d2r(az)) * Math.cos(d2r(el))); // az 0 = south (+z), az 90 = east (+x), az -90 = west

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF EARTH HAD <span class="y">RINGS?</span>'],
  [T.where, '1 · <span class="y">WHERE YOU LIVE</span>'],
  [T.night, '2 · <span class="y">BRIGHTER NIGHTS</span>'],
  [T.shadow, '3 · <span class="y">DARK WINTERS</span>'],
  [T.thin, '4 · <span class="y">RAZOR THIN</span>'],
  [T.twist, '5 · <span class="y">THE TWIST</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;

const PHI = d2r(30);
const SUMMER = d2r(18);
function poseGround(t, m) {
  setSky(m.sky);
  skyU.phi.value = m.phi; skyU.ringAmt.value = m.ring; skyU.sweep.value = m.sweep ?? 1; skyU.ringGain.value = m.gain ?? 1;
  skyU.ringCol.value.setRGB(...(m.ringCol ?? [1, 0.95, 0.88])); skyU.lineAmt.value = m.line ?? 0; skyU.sunAmt.value = m.sunAmt ?? 1;
  skyU.sunDir.value.copy(m.sun);
  city.fog.color.copy(skyU.hor.value).multiplyScalar(0.85); city.fog.near = m.fogNear ?? 300; city.fog.far = m.fogFar ?? 1600;
  const sunUp = smooth(-0.02, 0.06, m.sun.y);
  const through = 1 - 0.85 * clamp01(ringAlongDir(m.sun, m.phi) * 1.05 * m.ring);
  sunLight.intensity = (m.sunI ?? 2.2) * sunUp * through;
  sunLight.color.setRGB(...(m.sunCol ?? [1, 0.88, 0.75]));
  sunLight.position.copy(cam.position).addScaledVector(m.sun, 500); sunLight.target.position.copy(cam.position);
  hemi.intensity = m.hemi; hemi.color.setRGB(...(m.hemiCol ?? [0.6, 0.7, 1]));
  ringLight.intensity = m.ringLight ?? 0; ringLight.position.copy(cam.position).add(dirAt(0, 35).multiplyScalar(100)); ringLight.target.position.copy(cam.position);
  for (const b of bMats) b.emissiveIntensity = m.win;
  for (const [mat, c0] of snowable) mat.color.copy(m.snow ? new THREE.Color(0xe8eef6) : c0);
  renderer.toneMappingExposure = m.exposure ?? 1;
  starMat.opacity = m.stars ?? 0; updateStars(m.phi, m.ring);
  sky.position.copy(cam.position); stars.position.copy(cam.position);
}

window.renderAt = (t) => {
  for (const id of ['tagEq', 'tagN', 'tagShadow', 'tagEarthShadow', 'tagToday', 'tag30a', 'tag30b']) $(id).style.opacity = 0;
  $('flash').style.opacity = 0;
  const ground = t < T.where || (t >= T.equator && t < T.shadow) || (t >= T.colder && t < T.thin) || t >= T.end;
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  let fov = 60;
  bloom.strength = 0.5;

  if (ground) {
    rp.scene = city; rp.camera = cam;
    cam.up.set(0, 1, 0);
    snow.visible = false;
    dave.g.visible = true; dave.g.position.set(ROOF.x + 0.5, roofTop, ROOF.z + 6.5); dave.g.rotation.set(0, 0, 0);
    dave.head.rotation.set(-0.45, 0, 0); dave.armL.rotation.set(0, 0, 0); dave.armR.rotation.set(0, 0, 0); dave.legL.rotation.x = dave.legR.rotation.x = 0;
    dave.mouth.scale.set(0.14, 0.03, 0.02);
    for (const w of walkers) { w.p.g.visible = false; }
    const duskSun = sunVec(PHI, Math.acos((Math.sin(d2r(1.5)) - Math.sin(SUMMER) * Math.sin(PHI)) / (Math.cos(SUMMER) * Math.cos(PHI))), SUMMER);
    let m;
    if (t < T.look) {
      // HOOK: over Dave's shoulder on the roof at dusk; the ring sweeps across the sky
      const k = sub(t, 0, T.look);
      pos.set(ROOF.x - 0.2, roofTop + 2.4, ROOF.z + 2.4 + k * 0.6);
      look.copy(pos).add(dirAt(-2, 21).multiplyScalar(100));
      fov = lerp(72, 68, k);
      const sw = ease(sub(t, 0.1, T.saturn + 0.1));
      m = { sky: DUSK, phi: PHI, ring: 1, sweep: sw, gain: 0.8, ringCol: [1.1, 0.88, 0.74], sun: duskSun, sunI: 1.8, sunCol: [1, 0.6, 0.35], hemi: 0.75, hemiCol: [0.75, 0.6, 0.9], win: 0.55, stars: 0.12, exposure: 1.0 };
      if (t > T.rings) { const [sx, sy] = shake(t, 0.05 * (1 - sub(t, T.rings + 0.2, T.saturn + 0.6))); pos.x += sx; pos.y += sy; }
      dave.mouth.scale.set(0.1, 0.03 + 0.1 * smooth(T.rings + 0.2, T.rings + 0.5, t), 0.02);
      dave.head.rotation.x = -0.45 - 0.12 * smooth(T.rings, T.saturn, t);
    } else if (t < T.where) {
      // LOOK: street level, Dave steps out; pan across the arch
      const k = ease(sub(t, T.look, T.where));
      pos.set(20 + lerp(-1.5, 1.5, k), 1.6 + k * 0.3, lerp(-8, -4, k));
      look.copy(pos).add(dirAt(lerp(28, -28, k), lerp(14, 22, k)).multiplyScalar(100));
      fov = lerp(74, 80, smooth(T.entire - 0.6, T.entire + 0.3, t));
      dave.g.position.set(20.6, 0.25, lerp(-4, 3, sub(t, T.look, T.glowing + 0.4))); dave.g.rotation.y = lerp(0, 0.2, k);
      const walk = 1 - sub(t, T.glowing, T.glowing + 0.4);
      const sw = Math.sin(t * 9) * 0.6 * walk; dave.legL.rotation.x = sw; dave.legR.rotation.x = -sw; dave.armL.rotation.x = -sw; dave.armR.rotation.x = sw;
      dave.head.rotation.x = lerp(0, -0.5, sub(t, T.glowing - 0.2, T.glowing + 0.4));
      for (const w of walkers) { w.p.g.visible = true; w.p.g.position.set(w.x, 0.25, w.z); w.p.g.rotation.y = w.ry; w.p.head.rotation.x = -0.5; }
      m = { sky: DUSK, phi: PHI, ring: 1, gain: 0.8, ringCol: [1.1, 0.88, 0.74], sun: duskSun, sunI: 1.6, sunCol: [1, 0.6, 0.35], hemi: 0.75, hemiCol: [0.75, 0.6, 0.9], win: 0.6, stars: 0.12, exposure: 1.0 };
    } else if (t < T.farther) {
      // EQUATOR: lying on the sand, looking up; the ring is a thin line overhead
      const k = ease(sub(t, T.equator, T.farther));
      pos.set(EX + 0.4, 0.5, -2.2);
      look.copy(pos).add(dirAt(0, lerp(66, 71, k)).multiplyScalar(100));
      fov = 72;
      dave.g.position.set(EX - 0.9, 0, 0.6); dave.g.rotation.y = 0.3; dave.head.rotation.x = -0.9;
      dave.armR.rotation.set(0, 0, -2.6 * smooth(T.thinLine - 0.3, T.thinLine, t)); // points up
      const eqSun = sunVec(0, d2r(-35), d2r(5));
      m = { phi: 0, sky: DAY, ring: 0, line: smooth(T.equator, T.equator + 0.25, t), ringCol: [1.1, 1.05, 1.0], sun: eqSun, sunI: 2.4, sunCol: [1, 0.95, 0.85], hemi: 0.9, hemiCol: [0.65, 0.78, 1], win: 0, stars: 0, exposure: 1.0, fogNear: 200, fogFar: 900 };
    } else if (t < T.night) {
      // FARTHER NORTH: back on the roof, summer afternoon — a giant arch
      const k = ease(sub(t, T.farther, T.night));
      pos.set(ROOF.x + 1.4, roofTop + 2.0, ROOF.z + 1.5 + k * 1.2);
      look.copy(pos).add(dirAt(lerp(10, -6, k), lerp(20, 24, k)).multiplyScalar(100));
      fov = lerp(66, 74, smooth(T.arch - 0.5, T.arch + 0.3, t));
      dave.head.rotation.x = -0.55;
      m = { phi: PHI, sky: DAY, ring: 1, gain: 0.78, ringCol: [1.05, 1.0, 0.94], sun: sunVec(PHI, d2r(55), SUMMER), sunI: 2.4, sunCol: [1, 0.93, 0.82], hemi: 0.9, hemiCol: [0.65, 0.75, 1], win: 0.1, stars: 0, exposure: 0.95 };
    } else if (t < T.shadow) {
      // NIGHT: ringshine over the city; Earth's own shadow bites into the ring
      const k = ease(sub(t, T.night, T.shadow));
      pos.set(20 + lerp(-2, 1, k), lerp(5, 9, k), lerp(-12, -6, k));
      look.copy(pos).add(dirAt(lerp(24, 18, k), 22).multiplyScalar(100));
      fov = 76;
      const before = t < T.brighter - 0.1;
      const s = sub(t, T.brighter - 0.1, T.brighter + 0.6);
      m = { phi: PHI, sky: before ? NIGHT : RNIGHT, ring: before ? 0 : 1, sweep: 1, gain: lerp(1.6, 1.05, s), ringCol: [0.95, 0.95, 1.0], sun: sunVec(PHI, d2r(165), SUMMER), sunAmt: 0,
        hemi: before ? 0.12 : 0.55, hemiCol: [0.55, 0.62, 1], ringLight: before ? 0 : 0.8, win: 1.0, stars: 1.0, exposure: before ? 1.1 : 1.0 };
      if (!before) placeTag($('tagEarthShadow'), pos.clone().add(dirAt(27, 25).multiplyScalar(1000)), smooth(wAt('night', 'bouncing'), wAt('night', 'bouncing') + 0.3, t), cam, -150, -70);
      if (!before) $('flash').style.opacity = 0.5 * (1 - sub(t, T.brighter - 0.1, T.brighter + 0.25));
      dave.g.visible = false;
      for (const w of walkers) { w.p.g.visible = true; w.p.g.position.set(w.x, 0.25, w.z); w.p.g.rotation.y = w.ry; w.p.head.rotation.x = before ? 0 : -0.5; }
    } else if (t < T.thin) {
      // WINTER: snow, the low noon sun is stuck behind the ring
      const k = ease(sub(t, T.colder, T.thin));
      pos.set(20 + lerp(0, -1, k), 1.7, lerp(-6, -2, k));
      look.copy(pos).add(dirAt(lerp(26, 32, k), 19).multiplyScalar(100));
      fov = 76;
      const dec = d2r(-23.4);
      m = { phi: PHI, sky: WINTER, ring: 1, gain: 0.75, ringCol: [0.8, 0.85, 0.95], sun: sunVec(PHI, d2r(-40), dec), sunI: 2.2, sunCol: [0.9, 0.95, 1], hemi: 0.75, hemiCol: [0.6, 0.7, 1], win: 0.4, stars: 0, exposure: 0.95, snow: true, fogNear: 60, fogFar: 700 };
      snow.visible = true;
      const sp = snowGeo.attributes.position;
      for (let i = 0; i < SNOW_N; i++) { const fall = (t * (1.2 + hash(i, 3)) + hash(i, 4) * 30) % 30; sp.setXYZ(i, pos.x + (hash(i, 1) - 0.5) * 60 + Math.sin(t + i) * 0.5, 28 - fall, pos.z + 2 + hash(i, 2) * 60); }
      sp.needsUpdate = true;
      dave.g.position.set(21.6, 0.25, 4); dave.g.rotation.y = 0.5; dave.armL.rotation.set(0, 0, 0.5); dave.armR.rotation.set(0, 0, -0.5); dave.head.rotation.x = -0.2;
      for (const w of walkers) { w.p.g.visible = true; w.p.g.position.set(w.x, 0.25, w.z); w.p.g.rotation.y = w.ry; w.p.head.rotation.x = 0; }
    } else {
      // END + OUTRO: the real sky tonight; a ghost of the ring that was
      const k = ease(sub(t, T.end, T.outro));
      const up = ease(sub(t, T.outro - 0.2, DURATION));
      pos.set(ROOF.x - 0.2, roofTop + 2.4 + up * 6, ROOF.z + 2.4 - up * 4);
      look.copy(pos).add(dirAt(-2, lerp(lerp(16, 22, k), 50, up)).multiplyScalar(100));
      fov = 70;
      const ghost = 0.16 * smooth(T.ringW - 0.2, T.ringW + 0.5, t) * (1 - smooth(T.long, T.long + 0.9, t));
      m = { phi: PHI, sky: NIGHT, ring: ghost, gain: 0.8, ringCol: [0.6, 0.8, 1.2], sun: sunVec(PHI, d2r(150), SUMMER), sunAmt: 0, hemi: 0.4, hemiCol: [0.5, 0.55, 1], win: 1.0, stars: 1.0, exposure: 1.1 };
      dave.head.rotation.x = -0.5;
    }
    cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.updateProjectionMatrix();
    poseGround(t, m);
  } else {
    // ======================= SPACE =======================
    rp.scene = space; rp.camera = scam;
    renderer.toneMappingExposure = 1.0; bloom.strength = 0.55;
    const sc = scam; sc.up.set(0, 1, 0);
    earth.visible = atmo.visible = true; earthRing.visible = true; saturn.visible = satRing.visible = false;
    asteroid.visible = false; debris.visible = false; falling.visible = false;
    latLines.forEach((l) => { l.visible = false; });
    craters.forEach((c) => { c.g.visible = false; });
    earthU.mixK.value = 0; earthU.band.value = 0; earthU.eqGlow.value = 0; earthU.ringShadow.value = 1;
    earthRing.material.uniforms.amt.value = 1;
    let sun = new THREE.Vector3(Math.cos(d2r(20)) * Math.sin(d2r(35)), Math.sin(d2r(20)), Math.cos(d2r(20)) * Math.cos(d2r(35))); // northern summer
    let rot = t * 0.05;
    if (t < T.equator) {
      // WHERE: the ringed Earth, pins at the equator and farther north
      const k = ease(sub(t, T.where, T.equator));
      const az = lerp(0.25, 0.05, k), el = d2r(lerp(16, 13, k)), dist = lerp(135, 112, k);
      sc.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
      sc.lookAt(0, 3, 0); fov = 40;
      const camAz = Math.atan2(sc.position.x, sc.position.z);
      const surf = (latD, lonOff) => new THREE.Vector3(Math.cos(d2r(latD)) * Math.sin(camAz + lonOff), Math.sin(d2r(latD)), Math.cos(d2r(latD)) * Math.cos(camAz + lonOff)).multiplyScalar(R);
      placeTag($('tagEq'), surf(0, -0.35), smooth(wAt('where', 'live') - 0.3, wAt('where', 'live'), t), sc, -260, 0);
      placeTag($('tagN'), surf(30, 0.2), smooth(wAt('where', 'live'), wAt('where', 'live') + 0.3, t), sc, 30, 0);
      $('note').style.opacity = 1;
    } else if (t < T.colder) {
      // SHADOW: northern winter, the Sun sits below the ring plane
      const k = ease(sub(t, T.shadow, T.colder));
      sun = new THREE.Vector3(Math.cos(d2r(-23.4)) * Math.sin(d2r(-25)), Math.sin(d2r(-23.4)), Math.cos(d2r(-23.4)) * Math.cos(d2r(-25)));
      const az = lerp(-0.5, -0.2, k), el = d2r(lerp(30, 24, k)), dist = lerp(105, 80, k);
      sc.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
      sc.lookAt(0, 4, 0); fov = 40;
      earthU.ringShadow.value = smooth(T.shadow + 0.2, T.shadowW + 0.3, t);
      const camAz = Math.atan2(sc.position.x, sc.position.z);
      placeTag($('tagShadow'), new THREE.Vector3(Math.cos(d2r(22)) * Math.sin(camAz - 0.1), Math.sin(d2r(22)), Math.cos(d2r(22)) * Math.cos(camAz - 0.1)).multiplyScalar(R), smooth(T.shadowW, T.shadowW + 0.3, t), sc, 60, -40);
      $('note').style.opacity = 1;
    } else if (t < T.saturn2) {
      // THIN: Earth's ring turns edge-on and nearly vanishes
      const k = ease(sub(t, T.thin, T.saturn2 - 0.2));
      const el = d2r(lerp(22, 0.25, k)), dist = lerp(120, 132, k);
      sc.position.set(Math.sin(0.5) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(0.5) * Math.cos(el) * dist);
      sc.lookAt(0, 0, 0); fov = 40;
      $('note').style.opacity = 1;
    } else if (t < T.twist) {
      // SATURN: the real thing, tilting to edge-on at "ten meters"
      earth.visible = atmo.visible = earthRing.visible = false; saturn.visible = satRing.visible = true;
      sun = new THREE.Vector3(Math.sin(d2r(40)), Math.sin(d2r(12)), Math.cos(d2r(40))).normalize();
      satU.sunDir.value.copy(sun); satRing.material.uniforms.sunDir.value.copy(sun);
      saturn.rotation.y = t * 0.1;
      const k1 = ease(sub(t, T.saturn2, T.two + 0.6)), k2 = ease(sub(t, T.ten - 0.7, T.thick + 0.2));
      const el = d2r(lerp(lerp(34, 24, k1), 0.12, k2)), dist = lerp(135, 122, k1) + 6 * k2, az = lerp(0.35, 0.2, k1);
      sc.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
      sc.lookAt(0, lerp(-6, 0, k2), 0); fov = 40;
      if (t >= T.ten) { const [sx, sy] = shake(t, 0.15 * (1 - sub(t, T.thick, T.thick + 0.6)) * (t > T.thick ? 1 : 0)); sc.position.x += sx; sc.position.y += sy; }
    } else {
      // TWIST + PROOF: rewind 466 million years; an asteroid breaks up into a ring; the craters line up
      const ringIn = smooth(T.proof + 0.5, T.proof + 2.2, t);
      earthRing.material.uniforms.amt.value = ringIn * (1 - 0.5 * smooth(T.craters, T.craters + 0.6, t) * (1 - smooth(T.falling - 0.4, T.falling, t)));
      earthU.ringShadow.value = ringIn;
      earthU.mixK.value = smooth(T.did + 0.2, T.four + 0.8, t);
      rot = -0.35 + 0.025 * (t - T.proof) + 2 * Math.PI * 3 * (1 - ease(sub(t, T.did + 0.1, T.four + 1.1)));
      sun = new THREE.Vector3(Math.cos(d2r(8)) * Math.sin(d2r(28)), Math.sin(d2r(8)), Math.cos(d2r(8)) * Math.cos(d2r(28)));
      const kA = ease(sub(t, T.twist, T.did)), kB = ease(sub(t, T.four - 0.4, T.proof + 1.5)), kC = ease(sub(t, T.proof + 1.2, T.craters + 0.6)), kD = ease(sub(t, T.falling - 0.6, T.end));
      let el = lerp(lerp(lerp(14, 10, kA), 26, kB), 27, kC), dist = lerp(lerp(lerp(75, 66, kA), 128, kB), 84, kC) - 8 * kD;
      let az = lerp(lerp(lerp(-0.2, 0, kA), 0.25, kB), 0, kC);
      el = d2r(el);
      sc.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
      sc.lookAt(0, lerp(lerp(0, -6, kB), -5, kC), 0); fov = 40;
      if (t >= T.did && t < T.did + 0.6) { $('flash').style.opacity = 0.6 * (1 - sub(t, T.did, T.did + 0.35)); }
      placeTag($('tagToday'), new THREE.Vector3(0, R * 1.25, 0), smooth(T.twist + 0.4, T.twist + 0.7, t) * (1 - smooth(T.did - 0.2, T.did, t)), sc, -150, 0);
      // asteroid approach + breakup
      const aBreak = 0.9;
      if (t >= T.four - 0.5 && t < T.breakup) {
        asteroid.visible = true;
        const u = sub(t, T.four - 0.5, T.breakup);
        const a = aBreak - (1 - u) * 1.3, rr = lerp(60, RAST, u);
        asteroid.position.set(Math.cos(a) * rr, (1 - u) * 14, Math.sin(a) * rr);
        asteroid.rotation.set(t * 2, t * 1.3, 0); asteroid.scale.setScalar(1 + 0.15 * Math.sin(t * 30) * u * u);
        spaceSun.position.copy(sun).multiplyScalar(100);
      }
      if (t >= T.breakup) {
        debris.visible = true;
        const s = ease(sub(t, T.breakup, T.proof + 2.4));
        const pa = debGeo.attributes.position;
        for (let i = 0; i < DEB_N; i++) {
          const d = debMeta[i];
          const spread = clamp01(s * (0.6 + 0.8 * d.s));
          let da = d.a - aBreak; da = Math.atan2(Math.sin(da), Math.cos(da));
          const a = aBreak + da * spread + (t - T.breakup) * 0.12 + (1 - spread) * (d.s - 0.5) * 0.15 * sub(t, T.breakup, T.breakup + 0.4);
          const rr = lerp(RAST + (d.s - 0.5) * 1.5 * sub(t, T.breakup, T.breakup + 0.4), d.r, spread);
          pa.setXYZ(i, Math.cos(a) * rr, d.y * 0.6 * (1 - spread), Math.sin(a) * rr);
        }
        pa.needsUpdate = true;
        debris.material.opacity = 0.9 * (1 - 0.8 * smooth(T.proof + 1.6, T.craters + 0.5, t));
        if (t < T.breakup + 0.5) $('flash').style.opacity = 0.35 * (1 - sub(t, T.breakup, T.breakup + 0.3));
      }
      // proof overlays
      const bandK = smooth(T.craters - 0.2, T.craters + 0.4, t);
      earthU.band.value = bandK * 0.8;
      latLines.forEach((l) => { l.visible = bandK > 0; l.material.opacity = bandK; });
      craters.forEach((c, i) => {
        const at = T.craters + 0.1 + c.at * 1.4;
        c.g.visible = t >= at;
        if (c.g.visible) c.g.scale.setScalar(backOut(sub(t, at, at + 0.3)) * (1 + 0.12 * Math.sin(t * 5 + i)));
      });
      earthU.eqGlow.value = smooth(T.equator2 - 0.1, T.equator2 + 0.3, t) * 1.6;
      if (bandK > 0) {
        const camAz = Math.atan2(sc.position.x, sc.position.z);
        placeTag($('tag30a'), new THREE.Vector3(Math.cos(d2r(30)) * Math.sin(camAz + 0.95), Math.sin(d2r(30)), Math.cos(d2r(30)) * Math.cos(camAz + 0.95)).multiplyScalar(R), bandK, sc, 10, -30);
        placeTag($('tag30b'), new THREE.Vector3(Math.cos(d2r(-30)) * Math.sin(camAz + 0.95), Math.sin(d2r(-30)), Math.cos(d2r(-30)) * Math.cos(camAz + 0.95)).multiplyScalar(R), bandK, sc, 10, 30);
      }
      if (t >= T.falling - 0.2) {
        falling.visible = true;
        const fa = fallGeo.attributes.position, fc = fallGeo.attributes.color;
        const on = smooth(T.falling - 0.2, T.falling + 0.3, t);
        const camAz = Math.atan2(sc.position.x, sc.position.z);
        for (let i = 0; i < FALL_M; i++) {
          const ph = (t - T.falling) * 0.7 + hash(i, 91);
          const u0 = ph - Math.floor(ph), cyc = Math.floor(ph);
          const a0 = camAz + (hash(i, 92, cyc) - 0.5) * 2.6, lat = d2r((hash(i, 93, cyc) - 0.5) * 50), r0 = R * (1.3 + hash(i, 94, cyc) * 0.4);
          for (let k = 0; k < FALL_K; k++) {
            const u = clamp01(u0 - k * 0.025);
            const rr = lerp(r0, R * 1.01, u * u);
            const la = lat * u, a = a0 + 0.3 * u;
            fa.setXYZ(i * FALL_K + k, Math.cos(la) * Math.sin(a) * rr, Math.sin(la) * rr, Math.cos(la) * Math.cos(a) * rr);
            const b = on * (1 - k / FALL_K) * (u0 > 0.97 ? 0 : 1);
            fc.setXYZ(i * FALL_K + k, 2.4 * b, (1.3 + 0.6 * u) * b * (1 - u * 0.4), 0.6 * b);
          }
        }
        fa.needsUpdate = fc.needsUpdate = true;
      }
      $('note').style.opacity = t >= T.proof ? 1 : 0;
    }
    if (t >= T.saturn2 && t < T.twist) $('note').style.opacity = 0;
    earth.rotation.y = rot;
    earthU.sunDir.value.copy(sun); earthRing.material.uniforms.sunDir.value.copy(sun);
    sc.fov = fov; sc.updateProjectionMatrix();
  }
  if (ground) $('note').style.opacity = 0;

  // ---------- overlays ----------
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  show($('badgeEq'), t, T.equator + 0.1, T.farther - 0.05);
  show($('badgeN'), t, T.farther + 0.1, T.night - 0.05);
  const thinOn = show($('cardThin'), t, T.two - 0.1, T.twist - 0.1);
  if (thinOn) $('thinRow').style.opacity = smooth(T.ten - 0.1, T.ten + 0.15, t);
  const yOn = show($('years'), t, T.did + 0.1, T.proof + 0.6, { pop: false });
  if (yOn) $('yearsN').textContent = Math.round(466 * ease(sub(t, T.did + 0.15, T.four + 1.1))).toLocaleString('en-US') + ',000,000';
  show($('cardClue'), t, T.craters + 0.2, T.end - 0.1);

  composer.render();
};
window.DURATION = DURATION;
window.SFX = [
  { t: 0, type: 'thump', f: 48, gain: 0.8 },
  { t: T.rings - 0.3, type: 'swell', dur: 0.6, gain: 0.6 },
  { t: T.rings, type: 'whoosh', dur: 1.2, gain: 0.7 },
  { t: T.rings + 0.1, type: 'rumble', dur: 2.0, gain: 0.8 },
  { t: T.saturn, type: 'chime', f: 988, gain: 0.6 },
  { t: T.saturn + 0.08, type: 'chime', f: 1319, gain: 0.45 },
  { t: T.look - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.glowing, type: 'swell', dur: 0.8, gain: 0.4 },
  { t: T.entire - 0.1, type: 'whoosh', dur: 0.9, gain: 0.4 },
  { t: T.where - 0.2, type: 'whoosh', dur: 0.5, gain: 0.45 },
  { t: wAt('where', 'live') - 0.2, type: 'blip', f: 660, slope: 900, dur: 0.12, gain: 0.4 },
  { t: wAt('where', 'live') + 0.1, type: 'blip', f: 880, slope: 900, dur: 0.12, gain: 0.4 },
  { t: T.equator - 0.2, type: 'whoosh', dur: 0.4, gain: 0.4 },
  { t: T.thinLine, type: 'blip', f: 1200, slope: 2400, dur: 0.15, gain: 0.45 },
  { t: T.farther - 0.2, type: 'whoosh', dur: 0.4, gain: 0.4 },
  { t: T.arch - 0.1, type: 'swell', dur: 0.6, gain: 0.5 },
  { t: T.arch, type: 'thump', f: 60, gain: 0.8 },
  { t: T.night - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.brighter - 0.1, type: 'chime', f: 1175, gain: 0.7 },
  { t: T.brighter - 0.05, type: 'chime', f: 1568, gain: 0.5 },
  { t: T.brighter - 0.1, type: 'swell', dur: 0.9, gain: 0.5 },
  { t: T.shadow - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.shadowW, type: 'thump', f: 45, gain: 1.0 },
  { t: T.shadowW, type: 'rumble', dur: 1.6, gain: 0.6 },
  { t: T.colder - 0.2, type: 'whoosh', dur: 0.7, gain: 0.5 },
  { t: T.thin - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.saturn2 - 0.2, type: 'whoosh', dur: 0.5, gain: 0.45 },
  { t: T.saturn2, type: 'chime', f: 784, gain: 0.5 },
  { t: T.two - 0.1, type: 'blip', f: 520, slope: 1200, dur: 0.15, gain: 0.45 },
  { t: T.ten - 0.6, type: 'whoosh', dur: 0.8, gain: 0.4 },
  { t: T.thick, type: 'blip', f: 1600, slope: -800, dur: 0.18, gain: 0.5 },
  { t: T.twist - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.did - 0.25, type: 'swell', dur: 0.4, gain: 0.6 },
  { t: T.did, type: 'thump', f: 40, gain: 1.2 },
  { t: T.did + 0.1, type: 'scrape', dur: 2.6, gain: 0.35 },
  ...[0.2, 0.4, 0.6, 0.8, 1.0].map((q) => ({ t: lerp(T.did + 0.15, T.four + 1.1, q), type: 'blip', f: 500 + q * 700, slope: 500, dur: 0.07, gain: 0.3 })),
  { t: T.four - 0.4, type: 'whoosh', dur: 1.3, gain: 0.5 },
  { t: T.breakup, type: 'thump', f: 50, gain: 1.2 },
  { t: T.breakup, type: 'crackle', dur: 1.4, gain: 0.7 },
  { t: T.breakup + 0.1, type: 'rumble', dur: 2.2, gain: 0.7 },
  { t: T.craters, type: 'blip', f: 700, slope: 900, dur: 0.12, gain: 0.4 },
  ...[0.3, 0.6, 0.9, 1.2].map((q) => ({ t: T.craters + 0.1 + q, type: 'blip', f: 800 + q * 300, slope: 600, dur: 0.06, gain: 0.3 })),
  { t: T.equator2, type: 'chime', f: 1047, gain: 0.55 },
  { t: T.falling - 0.2, type: 'whoosh', dur: 0.8, gain: 0.45 },
  { t: T.falling + 0.3, type: 'crackle', dur: 1.2, gain: 0.5 },
  { t: T.falling + 0.5, type: 'rumble', dur: 1.2, gain: 0.5 },
  { t: T.end - 0.25, type: 'whoosh', dur: 0.6, gain: 0.45 },
  { t: T.ringW - 0.1, type: 'chime', f: 1568, gain: 0.45 },
  { t: T.ringW, type: 'chime', f: 2093, gain: 0.3 },
  { t: T.outro - 0.2, type: 'whoosh', dur: 0.5, gain: 0.35 },
];
window.MUSIC = { style: 'beat', bpm: 96, roots: [41.2, 36.71, 32.7, 36.71], gain: 0.8 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
