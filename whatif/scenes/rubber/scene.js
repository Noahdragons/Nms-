// "What if all rubber disappeared?" — a deterministic Three.js scene.
// Everything on screen is a pure function of time t (seconds), so any frame
// can be rendered in any order: window.renderAt(t).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeCaptions } from '/lib/captions.js';

const W = 1080, H = 1920;
// ---------- timeline (narration drives everything) ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/rubber/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T0 = L.gone.start;  // the moment rubber disappears
const CW = [L.count.words[0], L.count2.words[0], L.count1.words[0]];
const R1 = L.fact.start - 0.1, R2 = wAt('fact', 'without') - 0.05, R3 = L.brakes.start - 0.1;
const G = -9.8;
const R_TIRE = 0.36, R_RIM = 0.2;

// ---------- deterministic randomness ----------
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= (x * 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let seed = 7;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// ---------- renderer / scene ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x2a2f6b, 60, 190);
const camera = new THREE.PerspectiveCamera(58, W / H, 0.1, 400);

// sky gradient
{
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; void main(){
        float h = normalize(p).y;
        vec3 top = vec3(0.04,0.05,0.20), mid = vec3(0.20,0.18,0.48), hor = vec3(1.0,0.55,0.35);
        vec3 c = mix(hor, mid, smoothstep(-0.02, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.7, h));
        gl_FragColor = vec4(c,1.); }`,
    }));
  scene.add(sky);
}

scene.add(new THREE.HemisphereLight(0x8fa0ff, 0x2a2440, 1.3));
const sun = new THREE.DirectionalLight(0xffb27a, 2.4);
sun.position.set(-30, 40, -60);
sun.target.position.set(0, 0, -10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 60, bottom: -60, near: 1, far: 200 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

// ---------- static city ----------
const box = new THREE.BoxGeometry(1, 1, 1);
function addBox(mat, sx, sy, sz, x, y, z, { cast = true, receive = true, parent = scene } = {}) {
  const m = new THREE.Mesh(box, mat);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive;
  parent.add(m); return m;
}

const roadMat = new THREE.MeshLambertMaterial({ color: 0x2b2d3a });
const walkMat = new THREE.MeshLambertMaterial({ color: 0x6a6c80 });
const yellowMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
const whiteMat = new THREE.MeshBasicMaterial({ color: 0xdfe3f0 });
addBox(roadMat, 14, 0.1, 260, 0, -0.05, -90, { cast: false });
addBox(walkMat, 5, 0.3, 260, 9.5, 0.0, -90, { cast: false });
addBox(walkMat, 5, 0.3, 260, -9.5, 0.0, -90, { cast: false });
addBox(walkMat, 120, 0.1, 260, 0, -0.1, -90, { cast: false });
for (let z = 40; z > -220; z -= 1) {
  // double yellow center line
  addBox(yellowMat, 0.12, 0.02, 1.0, -0.15, 0.01, z, { cast: false, receive: false });
  addBox(yellowMat, 0.12, 0.02, 1.0, 0.15, 0.01, z, { cast: false, receive: false });
}
for (let z = 40; z > -220; z -= 6) {
  addBox(whiteMat, 0.15, 0.02, 2.5, 3.5, 0.01, z, { cast: false, receive: false });
  addBox(whiteMat, 0.15, 0.02, 2.5, -3.5, 0.01, z, { cast: false, receive: false });
}

function windowTexture(lit) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#141633'; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 16) for (let x = 4; x < 64; x += 15) {
    const r = rand();
    g.fillStyle = r < lit ? (r < lit * 0.3 ? '#9ad7ff' : '#ffd98a') : '#262a55';
    g.fillRect(x, y, 9, 10);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  return t;
}
const facadeTex = [windowTexture(0.45), windowTexture(0.3), windowTexture(0.6)];
for (const side of [-1, 1]) {
  for (let z = 30; z > -220;) {
    const len = 8 + rand() * 10, hgt = 14 + rand() * 46, depth = 14;
    const tex = facadeTex[Math.floor(rand() * 3)].clone();
    tex.repeat.set(len / 4, hgt / 8);
    tex.needsUpdate = true;
    const tint = new THREE.Color().setHSL(0.62 + rand() * 0.1, 0.35, 0.55 + rand() * 0.2);
    const mat = new THREE.MeshLambertMaterial({ map: tex, color: tint, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55 });
    addBox(mat, depth, hgt, len - 0.6, side * (12 + depth / 2), hgt / 2, z - len / 2);
    z -= len;
  }
  // street lamps
  const pole = new THREE.MeshLambertMaterial({ color: 0x1b1d2e });
  const lampHead = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
  for (let z = 15; z > -200; z -= 18) {
    addBox(pole, 0.15, 6, 0.15, side * 7.6, 3, z);
    addBox(pole, 1.4, 0.12, 0.12, side * 7.0, 6, z);
    addBox(lampHead, 0.6, 0.12, 0.35, side * 6.4, 5.92, z, { cast: false });
  }
}

// ---------- cars ----------
const tireMat = new THREE.MeshLambertMaterial({ color: 0x15151a });
const rimMat = new THREE.MeshPhongMaterial({ color: 0xc9ccd6, shininess: 90, specular: 0xffffff });
const hubMat = new THREE.MeshLambertMaterial({ color: 0x55586a });
const glassMat = new THREE.MeshPhongMaterial({ color: 0x1d2650, shininess: 100, specular: 0x8899ff });
const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
const tireGeo = new THREE.CylinderGeometry(R_TIRE, R_TIRE, 0.26, 12); tireGeo.rotateZ(Math.PI / 2);
const rimGeo = new THREE.CylinderGeometry(R_RIM, R_RIM, 0.3, 12); rimGeo.rotateZ(Math.PI / 2);
const palette = [0xffc21a, 0xffc21a, 0xe8453c, 0x3b82f6, 0xf2f2f5, 0x2c2f3a, 0x22c55e, 0xff8a1f, 0x8b5cf6];

function makeCar(color) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  addBox(bodyMat, 1.9, 0.62, 4.3, 0, 0.2, 0, { parent: g });
  addBox(bodyMat, 1.66, 0.56, 2.2, 0, 0.78, -0.25, { parent: g });
  addBox(glassMat, 1.68, 0.42, 2.0, 0, 0.8, -0.25, { parent: g, cast: false });
  addBox(headMat, 0.36, 0.14, 0.06, 0.6, 0.3, 2.16, { parent: g, cast: false });
  addBox(headMat, 0.36, 0.14, 0.06, -0.6, 0.3, 2.16, { parent: g, cast: false });
  addBox(tailMat, 0.36, 0.14, 0.06, 0.6, 0.32, -2.16, { parent: g, cast: false });
  addBox(tailMat, 0.36, 0.14, 0.06, -0.6, 0.32, -2.16, { parent: g, cast: false });
  if (color === 0xffc21a) addBox(new THREE.MeshBasicMaterial({ color: 0xfff7d1 }), 0.5, 0.18, 0.3, 0, 1.15, -0.25, { parent: g });
  const wheels = [];
  for (const [x, z] of [[0.92, 1.38], [-0.92, 1.38], [0.92, -1.38], [-0.92, -1.38]]) {
    const w = new THREE.Group(); w.position.set(x, 0, z);
    const tire = new THREE.Mesh(tireGeo, tireMat); tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat); rim.castShadow = true;
    const hub = addBox(hubMat, 0.32, 0.08, 0.3, 0, 0, 0, { parent: w });
    w.add(tire, rim); g.add(w);
    wheels.push({ w, tire, x, z });
  }
  scene.add(g);
  return { g, wheels };
}

// Lanes: x>0 drives toward the camera (+z), x<0 drives away (-z).
const cars = [];
const lanes = [
  { x: 5.25, dir: 1, v: 13, zT0: [-18, -33, -46, -59, -72, -85] },
  { x: 1.75, dir: 1, v: 14, zT0: [-27, -41, -55, -69, -83] },
  { x: -1.75, dir: -1, v: 12, zT0: [4, -9, -22, -35, -48, -61] },
  { x: -5.25, dir: -1, v: 11, zT0: [-2, -15, -28, -41, -54] },
];
let ci = 0;
for (const L of lanes) for (const z of L.zT0) {
  const color = palette[Math.floor(hash(ci, 1) * palette.length)];
  const car = makeCar(color);
  Object.assign(car, {
    id: ci, x: L.x, dir: L.dir, v: L.v + (hash(ci, 2) - 0.5) * 0.4, zT0: z + (hash(ci, 3) - 0.5) * 2,
    a: 4 + hash(ci, 4) * 1, yawDrift: (hash(ci, 5) - 0.5) * 0.9, roll: (hash(ci, 6) - 0.5) * 0.05,
  });
  car.tS = car.v / car.a;
  cars.push(car);
  ci++;
}

// Car pose at time t (pure).
function carPose(c, t) {
  const yaw0 = c.dir > 0 ? 0 : Math.PI;
  if (t < T0) {
    const d = c.v * (t - T0);
    return { x: c.x, z: c.zT0 + c.dir * d, y: R_TIRE, yaw: yaw0, pitch: 0, roll: 0, speed: c.v, roll_dist: c.v * t, tireScale: 1, radius: R_TIRE };
  }
  const dt = t - T0, ts = Math.min(dt, c.tS);
  const dd = c.v * ts - 0.5 * c.a * ts * ts;
  const k = ts / c.tS;
  const drift = c.yawDrift * k * k;
  const tf = Math.sqrt(2 * (R_TIRE - R_RIM) / -G);
  let y;
  if (dt < tf) y = R_TIRE + 0.5 * G * dt * dt;
  else { const tb = dt - tf; y = R_RIM + 0.05 * Math.abs(Math.sin(tb * 16)) * Math.exp(-tb * 5); }
  const brake = dt < c.tS ? 1 : Math.max(0, 1 - (dt - c.tS) * 3);
  const rock = dt > c.tS ? Math.sin((dt - c.tS) * 14) * Math.exp(-(dt - c.tS) * 4) * 0.04 : 0;
  return {
    x: c.x + drift * 1.0 * c.dir, z: c.zT0 + c.dir * dd, y,
    yaw: yaw0 + drift, pitch: 0.045 * brake + rock, roll: c.roll * Math.min(1, dt * 4),
    speed: Math.max(0, c.v - c.a * dt), roll_dist: c.v * T0 + dd * (R_TIRE / R_RIM),
    tireScale: Math.max(0, 1 - dt / 0.07), radius: R_RIM,
  };
}

// ---------- people ----------
const people = [];
const skin = [0xc68a5a, 0x8d5a3b, 0xe8b58c, 0x5c3a28];
for (let i = 0; i < 18; i++) {
  const side = i % 2 ? 1 : -1;
  const g = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL(hash(i, 9), 0.6, 0.5) });
  const pants = new THREE.MeshLambertMaterial({ color: 0x1f2340 });
  const sk = new THREE.MeshLambertMaterial({ color: skin[i % 4] });
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(0.13, 0.85, 0); legR.position.set(-0.13, 0.85, 0);
  addBox(pants, 0.22, 0.85, 0.24, 0, -0.42, 0, { parent: legL });
  addBox(pants, 0.22, 0.85, 0.24, 0, -0.42, 0, { parent: legR });
  addBox(shirt, 0.56, 0.7, 0.32, 0, 1.2, 0, { parent: g });
  addBox(sk, 0.4, 0.4, 0.4, 0, 1.78, 0, { parent: g });
  g.add(legL, legR);
  scene.add(g);
  people.push({ g, legL, legR, side, x: side * (9.8 + hash(i, 7) * 1.6), z0: 18 - i * 5.5 + hash(i, 8) * 3,
    walk: (hash(i, 10) > 0.5 ? 1 : -1) * (1.1 + hash(i, 11) * 0.5), react: T0 + 0.3 + hash(i, 12) * 0.6, ph: hash(i, 13) * 6 });
}
function posePeople(t) {
  for (const p of people) {
    const tw = Math.min(t, p.react);
    const z = p.z0 + p.walk * tw;
    const walking = t < p.react;
    const sw = walking ? Math.sin(t * 9 + p.ph) * 0.5 : 0;
    p.legL.rotation.x = sw; p.legR.rotation.x = -sw;
    const faceWalk = p.walk > 0 ? 0 : Math.PI;
    const faceRoad = p.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    p.g.rotation.y = lerp(faceWalk, faceRoad, ease((t - p.react) / 0.4));
    p.g.position.set(p.x, 0.15 + (walking ? Math.abs(Math.sin(t * 9 + p.ph)) * 0.05 : 0), z);
  }
}

// ---------- particles ----------
const MAXS = 6000, MAXD = 3000;
const sparks = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), MAXS);
sparks.frustumCulled = false; scene.add(sparks);
const dustMat = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.5, depthWrite: false, emissive: 0x3a3a48 });
const dust = new THREE.InstancedMesh(box, dustMat, MAXD);
dust.frustumCulled = false; scene.add(dust);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1);
const col = new THREE.Color();
const hotA = new THREE.Color(3.2, 2.7, 1.7), hotB = new THREE.Color(3.4, 1.4, 0.3), hotC = new THREE.Color(1.5, 0.25, 0.05);

function wheelContact(c, pose, wx, wz) {
  const cs = Math.cos(pose.yaw), sn = Math.sin(pose.yaw);
  return { x: pose.x + wx * cs + wz * sn, z: pose.z - wx * sn + wz * cs, fx: sn, fz: cs, sx: cs, sz: -sn };
}

function updateParticles(t) {
  let ns = 0, nd = 0;
  if (t >= T0) {
    for (const c of cars) {
      for (let wi = 0; wi < 4; wi++) {
        const W0 = c.wheels[wi];
        // sparks: emitted while the car is still sliding on its rims
        const RATE = 45, LIFE = 0.75;
        const kEnd = Math.floor((Math.min(t, T0 + c.tS) - T0) * RATE);
        const kStart = Math.max(0, Math.floor((t - LIFE - T0) * RATE));
        for (let k = kStart; k <= kEnd && ns < MAXS - 3; k++) {
          const te = T0 + 0.12 + k / RATE;
          if (te > t || te > T0 + c.tS) continue;
          const pe = carPose(c, te);
          const ct = wheelContact(c, pe, W0.x * 1.05, W0.z);
          const sp = pe.speed / c.v;
          for (let j = 0; j < 3; j++) {
            const h = (n) => hash(c.id, wi, k, j, n);
            if (h(0) > sp * 1.1) continue;
            const life = 0.3 + h(1) * 0.45, age = t - te;
            if (age > life) continue;
            const back = 3 + h(2) * 8, side = (h(3) - 0.5) * 9, up = 1.5 + h(4) * 5;
            const vx = ct.fx * (pe.speed * 0.25 - back) + ct.sx * side, vz = ct.fz * (pe.speed * 0.25 - back) + ct.sz * side;
            let px = ct.x + vx * age, pz = ct.z + vz * age, py = 0.03 + up * age + 0.5 * G * age * age;
            let vy = up + G * age;
            if (py < 0) { py = -py * 0.3; vy = -vy * 0.3; }
            v3.set(vx, vy, vz); const spd = v3.length(); v3.divideScalar(spd || 1);
            q.setFromUnitVectors(zAxis, v3);
            const fade = 1 - age / life;
            s3.set(0.06 * fade + 0.015, 0.06 * fade + 0.015, 0.05 + spd * 0.05);
            m4.compose(v3.set(px, py, pz), q, s3);
            sparks.setMatrixAt(ns, m4);
            const a = age / life;
            col.copy(a < 0.4 ? hotA : hotB).lerp(a < 0.4 ? hotB : hotC, a < 0.4 ? a / 0.4 : (a - 0.4) / 0.6);
            sparks.setColorAt(ns, col);
            ns++;
          }
        }
        // poof: tire bits burst outward at T0
        const p0 = carPose(c, T0);
        const ct0 = wheelContact(c, p0, W0.x, W0.z);
        for (let j = 0; j < 10 && nd < MAXD; j++) {
          const h = (n) => hash(c.id, wi, 900 + j, n);
          const age = t - T0, life = 0.25 + h(0) * 0.3;
          if (age > life) continue;
          const ang = h(1) * Math.PI * 2, sp = 2 + h(2) * 3;
          const e = 1 - Math.exp(-age * 6);
          const s = 0.12 * (1 - age / life);
          m4.compose(v3.set(ct0.x + Math.cos(ang) * sp * e / 6 * 3, R_TIRE + Math.sin(ang) * sp * e / 2, ct0.z + (h(3) - 0.5) * 0.6),
            q.identity(), s3.set(s, s, s));
          dust.setMatrixAt(nd, m4); dust.setColorAt(nd, col.setRGB(0.08, 0.08, 0.1)); nd++;
        }
        // smoke: while scraping and shortly after stopping
        const SR = 6, SL = 1.4;
        const sEnd = Math.floor((Math.min(t, T0 + c.tS + 0.8) - T0) * SR);
        const sStart = Math.max(0, Math.floor((t - SL - T0) * SR));
        for (let k = sStart; k <= sEnd && nd < MAXD; k++) {
          const te = T0 + 0.15 + k / SR;
          if (te > t) continue;
          if (te > T0 + c.tS && k % 2) continue;
          const h = (n) => hash(c.id, wi, 500 + k, n);
          const life = 1.1 + h(0) * 0.8, age = t - te;
          if (age > life) continue;
          const pe = carPose(c, te);
          const ct = wheelContact(c, pe, W0.x, W0.z);
          const a = age / life;
          const s = (0.2 + a * 0.6) * (1 - a * a);
          m4.compose(v3.set(ct.x + (h(1) - 0.5) * a * 1.5 - ct.fx * a * 1.2, 0.2 + age * 0.8 + s * 0.5, ct.z + (h(2) - 0.5) * a * 1.5 - ct.fz * a * 1.2),
            q.setFromEuler(new THREE.Euler(h(3) * 3 + age, h(5) * 3 + age * 0.7, 0)), s3.set(s, s, s));
          dust.setMatrixAt(nd, m4);
          const gl = 0.9 + h(4) * 0.1; dust.setColorAt(nd, col.setRGB(gl, gl, gl * 1.05)); nd++;
        }
      }
    }
  }
  sparks.count = ns; dust.count = nd;
  sparks.instanceMatrix.needsUpdate = true; dust.instanceMatrix.needsUpdate = true;
  if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
  if (dust.instanceColor) dust.instanceColor.needsUpdate = true;
}
// make sure instanceColor buffers exist
sparks.setColorAt(0, col.set(0xffffff)); dust.setColorAt(0, col.set(0xffffff));

// ---------- camera shots ----------
const shots = [
  { a: 0, b: T0, from: [9, 9, 30], to: [7.5, 7, 22], look0: [0, 1, -30], look1: [0, 1, -22], fov: 55, len: T0 },
  // low, at the curb, cars sliding toward camera
  { a: T0, b: R2, curb: true, len: R2 - T0, from: [8.9, 2.5, 10], to: [8.6, 2.1, 7], look0: [3.4, 1.6, -6], look1: [4.0, 1.3, -2], fov: 46 },
  // wide crane
  { a: R2, b: R3, from: [10, 4.5, 14], to: [11, 9, 18], look0: [1, 0, -10], look1: [0, 0, -16], fov: 50, len: R3 - R2 },
  // slow rise over the jammed road
  { a: R3, b: 999, from: [-9, 3, 12], to: [-6, 22, 30], look0: [2, 0, -12], look1: [1, 0, -24], fov: 52, len: DURATION - R3 },
];
function placeCamera(t) {
  const s = shots.find((s) => t >= s.a && t < s.b) || shots[shots.length - 1];
  const k = s.lin ? (t - s.a) / (s.b - s.a) : ease((t - s.a) / (s.len ?? Math.min(s.b - s.a, 4.5)));
  const shake = t > T0 && t < T0 + 1.6 && s.curb ? Math.exp(-(t - T0) * 2.2) * 0.05 : 0;
  camera.position.set(lerp(s.from[0], s.to[0], k) + Math.sin(t * 61) * shake, lerp(s.from[1], s.to[1], k) + Math.sin(t * 47) * shake, lerp(s.from[2], s.to[2], k));
  camera.fov = s.fov; camera.updateProjectionMatrix();
  camera.lookAt(lerp(s.look0[0], s.look1[0], k), lerp(s.look0[1], s.look1[1], k), lerp(s.look0[2], s.look1[2], k));
}

// ---------- text overlays ----------
const $ = (id) => document.getElementById(id);
function show(id, t, a, b, { fin = 0.18, fout = 0.18, pop = true } = {}) {
  const el = $(id);
  const o = t < a || t > b ? 0 : Math.min(clamp01((t - a) / fin), clamp01((b - t) / fout));
  el.style.opacity = o;
  const sc = pop ? 0.85 + 0.15 * ease((t - a) / 0.22) + 0.06 * Math.sin(clamp01((t - a) / 0.3) * Math.PI) : 1;
  el.style.transform = `scale(${sc})`;
  return o > 0;
}
const captions = makeCaptions($('cap'), TL);
function overlays(t) {
  show('title', t, 0.1, L.hook.end + 0.1);
  const counting = t >= CW[0].s - 0.05 && t < T0;
  show('countLabel', t, CW[0].s - 0.05, T0, { pop: false });
  $('count').style.opacity = counting ? 1 : 0;
  if (counting) {
    const idx = CW.reduce((acc, w, i) => (t >= w.s - 0.05 ? i : acc), 0);
    $('count').textContent = 3 - idx;
    const lk = clamp01((t - CW[idx].s + 0.05) / 0.2);
    $('count').style.transform = `scale(${1.3 - 0.3 * (1 - (1 - lk) ** 3)})`;
  }
  $('flash').style.opacity = t >= T0 ? Math.max(0, 0.85 - (t - T0) / 0.18) : 0;
  show('timer', t, T0 + 0.1, L.outro.start - 0.15, { pop: false });
  $('tsec').textContent = Math.max(0, t - T0).toFixed(1);
  show('fact', t, R1 + 0.1, L.brakes.start - 0.1);
  $('cap').style.opacity = counting || t < L.hook.end + 0.1 ? 0 : 1;
  captions(t);
  show('pill', t, L.outro.start - 0.1, DURATION + 1, { pop: false });
}

const composer = new EffectComposer(renderer);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.4, 0.35, 0.96));
composer.addPass(new OutputPass());

// ---------- frame ----------
window.renderAt = (t) => {
  for (const c of cars) {
    const p = carPose(c, t);
    c.g.position.set(p.x, p.y, p.z);
    c.g.rotation.set(0, 0, 0);
    c.g.rotateY(p.yaw); c.g.rotateX(p.pitch); c.g.rotateZ(p.roll);
    for (const w of c.wheels) {
      w.w.rotation.x = p.roll_dist / R_TIRE;
      w.tire.visible = p.tireScale > 0;
      w.tire.scale.setScalar(Math.max(0.001, p.tireScale));
    }
  }
  posePeople(t);
  updateParticles(t);
  placeCamera(t);
  overlays(t);
  composer.render();
};
window.DURATION = DURATION;
window.SFX = [
  { t: T0, type: 'thump' }, { t: T0, type: 'scrape', dur: 5 },
  ...[R2, R3].map((c) => ({ t: c - 0.22, type: 'whoosh', dur: 0.4, gain: 0.35 })),
  { t: L.outro.start - 0.1, type: 'chime' },
];
window.MUSIC = { style: 'beat', bpm: 116, roots: [55, 43.65, 49, 41.2], gain: 0.85 };
document.fonts.ready.then(() => { window.renderAt(0); window.sceneReady = true; });
