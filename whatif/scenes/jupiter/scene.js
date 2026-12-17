// "What if Jupiter replaced the Moon?" — every frame is a pure function of t.
// Shots and events are timed from the narration timeline (out/jupiter/timeline.json).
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
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let seed = 23;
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
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/jupiter/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  moonCut: wAt('hook', 'the') - 0.05, swap: wAt('hook', 'jupiter') - 0.08,
  size: L.size.start - 0.08, hand: wAt('size', 'hold') - 0.1, spread: wAt('size', 'spread'), that: wAt('size', 'that') - 0.03,
  night: L.night.start - 0.08, midnight: wAt('night', 'midnight') - 0.05,
  tides: L.tides.start - 0.08, until: wAt('tides', 'until') - 0.05, jup: wAt('tides', 'jupiter') - 0.05,
  flood: L.flood.start - 0.08, under: wAt('flood', 'underwater') - 0.04,
  io: L.io.start - 0.08, ioName: wAt('io', 'io') - 0.05, orbits: wAt('io', 'orbits') - 0.05, squeeze: wAt('io', 'that') - 0.05, volc: wAt('io', 'volcanic'),
  twist: L.twist.start - 0.08, us: wAt('twist', 'us'), we: wAt('twist', 'we') - 0.05,
  end: L.end.start - 0.08, earthNow: wAt('end', 'earth') - 0.05, outro: L.outro.start - 0.08,
};

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// =====================================================================
// shared: Jupiter texture + shader
// =====================================================================
const BANDS = [ // [lat from (deg), color]
  [90, '#8c8478'], [62, '#b7a891'], [50, '#d9ccb4'], [42, '#b2a08a'], [36, '#e3d7c1'], [30, '#b8a084'], [24, '#efe6d6'],
  [17, '#a8866a'], [9, '#ebe1d0'], [0, '#ddc9ad'], [-6, '#e8dcc8'], [-9, '#a07e66'], [-19, '#efe5d4'], [-27, '#bea48a'],
  [-34, '#e0d4bf'], [-45, '#bfa98d'], [-58, '#9b8f80'],
].map(([a, c]) => [a, new THREE.Color(c)]);
function bandColor(lat, out) {
  let i = 0; while (i < BANDS.length - 1 && lat < BANDS[i + 1][0]) i++;
  const [a, ca] = BANDS[i]; const nx = BANDS[i + 1];
  if (!nx) return out.copy(ca);
  const k = smooth(nx[0] + 1.8, nx[0] - 1.8, lat); // soft edge at the band boundary
  return out.copy(ca).lerp(nx[1], k);
}
function jupiterTexture() {
  const w = 1024, h = 512;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  const col = new THREE.Color();
  const GRS = { lon: 1.9, lat: -22, a: 0.2, b: 6.5 };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = i / w * Math.PI * 2, latD = 90 - j / h * 180, lat = latD * Math.PI / 180;
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    // turbulence: bend the bands, strongest near belt edges
    const n = fbm(x * 3 + 7, y * 9 + 2, z * 3 + 5, 4);
    let lat2 = latD + (n - 0.5) * 6 + (fbm(x * 6 + 3, y * 22, z * 6 + 1, 3) - 0.5) * 3.5 + Math.sin(lon * 9 + latD * 0.4) * 0.7;
    // swirl around the Great Red Spot
    let dl = lon - GRS.lon; dl = Math.atan2(Math.sin(dl), Math.cos(dl));
    const ex = dl / GRS.a, ey = (latD - GRS.lat) / GRS.b, er = Math.sqrt(ex * ex + ey * ey);
    if (er < 2.2) lat2 += Math.sin(Math.atan2(ey, ex) * 2 + er * 3) * 3 * Math.max(0, 2.2 - er) / 2.2;
    bandColor(lat2, col);
    const streak = 0.9 + 0.2 * fbm(x * 2 + 1, y * 40, z * 2 + 9, 3);
    col.multiplyScalar(streak);
    if (er < 1.25) { const k = smooth(1.25, 0.75, er); col.lerp(new THREE.Color(er < 0.45 ? '#c46a4c' : '#b45e44'), k * 0.8); if (Math.abs(er - 0.95) < 0.12) col.lerp(new THREE.Color('#f3e4cc'), 0.5); }
    // small white ovals
    const ov = (hash(Math.floor(lon * 7), Math.floor(latD / 6)) > 0.93 && Math.abs(latD + 40) < 6);
    if (ov) col.lerp(new THREE.Color('#f8f0e0'), 0.35);
    const k = (j * w + i) * 4;
    img.data[k] = Math.min(255, col.r * 255); img.data[k + 1] = Math.min(255, col.g * 255); img.data[k + 2] = Math.min(255, col.b * 255); img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const jupTex = jupiterTexture();
function jupiterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: jupTex }, sunDir: { value: new THREE.Vector3(0, 0, 1) }, rot: { value: 0 }, gain: { value: 1.0 }, amb: { value: 0.03 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position,1.);
        vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sunDir; uniform float rot, gain, amb; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 c = texture2D(map, vec2(vUv.x + rot, vUv.y)).rgb;
        float d = dot(normalize(vN), normalize(sunDir));
        float lit = smoothstep(-0.08, 0.25, d) * (0.55 + 0.45 * max(d, 0.));
        float mu = max(dot(normalize(vN), normalize(vV)), 0.);
        c *= (amb + lit) * (0.45 + 0.55 * pow(mu, 0.45)) * gain;
        gl_FragColor = vec4(c, 1.); }`,
  });
}
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,240,215,1)'); gr.addColorStop(0.5, 'rgba(255,225,190,.5)'); gr.addColorStop(0.75, 'rgba(255,210,170,.12)'); gr.addColorStop(1, 'rgba(255,200,160,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const glowTex = glowTexture();
function moonTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ecebe4'; g.fillRect(0, 0, 128, 128);
  for (const [x, y, r] of [[45, 40, 22], [75, 60, 18], [55, 80, 15], [90, 35, 10]]) { g.fillStyle = 'rgba(95,100,115,.4)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// =====================================================================
// CITY SCENE (1 unit = 1 m)
// =====================================================================
const city = new THREE.Scene();
city.fog = new THREE.Fog(0x8a7a90, 260, 1500);
const cam = new THREE.PerspectiveCamera(60, W / H, 0.05, 7000);
city.add(cam);

const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() } };
city.add(new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 top, mid, hor; varying vec3 p; void main(){
    float h = normalize(p).y; vec3 c = mix(hor, mid, smoothstep(-0.02, 0.14, h)); c = mix(c, top, smoothstep(0.14, 0.65, h));
    gl_FragColor = vec4(c, 1.); }`,
})));
const starGeo = new THREE.BufferGeometry();
{ const pos = []; for (let i = 0; i < 2200; i++) { const th = rand() * Math.PI * 2, y = 0.05 + Math.pow(rand(), 0.8) * 0.95, r = Math.sqrt(1 - y * y); pos.push(Math.cos(th) * r * 4800, y * 4800, Math.sin(th) * r * 4800); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); }
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
city.add(new THREE.Points(starGeo, starMat));

// Jupiter in the sky: 20.6° across, exactly what it would look like at the Moon's distance
const JUP_DIST = 2600, JUP_R = JUP_DIST * Math.tan(THREE.MathUtils.degToRad(10.3));
const JUP_DIR = new THREE.Vector3(0, Math.sin(THREE.MathUtils.degToRad(21)), -Math.cos(THREE.MathUtils.degToRad(21))).normalize();
const JUP_POS = JUP_DIR.clone().multiplyScalar(JUP_DIST);
const skyAt = (az, el) => new THREE.Vector3(Math.sin(THREE.MathUtils.degToRad(az)) * Math.cos(THREE.MathUtils.degToRad(el)), Math.sin(THREE.MathUtils.degToRad(el)), -Math.cos(THREE.MathUtils.degToRad(az)) * Math.cos(THREE.MathUtils.degToRad(el))).multiplyScalar(2600);
const skyJup = new THREE.Mesh(new THREE.SphereGeometry(JUP_R, 128, 64), jupiterMaterial());
skyJup.material.fog = false; skyJup.position.copy(JUP_POS); skyJup.rotation.set(0.05, -1.3, 0.05);
city.add(skyJup);
const jupGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe2c0, blending: THREE.AdditiveBlending, transparent: true, fog: false, depthWrite: false, opacity: 0.35 }));
jupGlow.scale.set(JUP_R * 3.2, JUP_R * 3.2, 1); jupGlow.position.copy(JUP_DIR).multiplyScalar(JUP_DIST + JUP_R * 1.2); city.add(jupGlow);
// the real Moon, same distance: 40x smaller
const MOON_R = JUP_R * 1737 / 69911;
const skyMoon = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ map: moonTexture(), color: new THREE.Color(1.5, 1.5, 1.45), fog: false }));
skyMoon.position.copy(JUP_POS); city.add(skyMoon);
const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xbfd0ff, blending: THREE.AdditiveBlending, transparent: true, fog: false, depthWrite: false, opacity: 0.6 }));
city.add(moonGlow);
// comparison moon (beside Jupiter) for the size shot
const d2r = THREE.MathUtils.degToRad;
const MOON2_DIR = new THREE.Vector3(Math.sin(d2r(13)) * Math.cos(d2r(12)), Math.sin(d2r(12)), -Math.cos(d2r(13)) * Math.cos(d2r(12))).normalize();
const cmpMoon = new THREE.Mesh(new THREE.SphereGeometry(MOON_R, 32, 16), skyMoon.material);
cmpMoon.position.copy(MOON2_DIR).multiplyScalar(JUP_DIST); city.add(cmpMoon);
const cmpRing = new THREE.Mesh(new THREE.RingGeometry(MOON_R * 2.6, MOON_R * 3.2, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.7, 0.4), fog: false, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
cmpRing.position.copy(cmpMoon.position); cmpRing.lookAt(0, 0, 0); city.add(cmpRing);

// lights
const hemi = new THREE.HemisphereLight(0x8090ff, 0x2a2430, 0.6);
const jupLight = new THREE.DirectionalLight(0xffe6c8, 1.0);
jupLight.position.copy(JUP_DIR).multiplyScalar(400); jupLight.target.position.set(0, 0, 0);
jupLight.castShadow = true; jupLight.shadow.mapSize.set(2048, 2048);
Object.assign(jupLight.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 50, far: 900 });
jupLight.shadow.bias = -0.0005;
const sunLight = new THREE.DirectionalLight(0xff9a5a, 0);
sunLight.position.set(120, 40, 400);
city.add(hemi, jupLight, jupLight.target, sunLight);

const box = new THREE.BoxGeometry(1, 1, 1);
function addBox(parent, mat, sx, sy, sz, x, y, z, shadows = true) {
  const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = shadows; m.receiveShadow = shadows; parent.add(m); return m;
}

// ground, seawall, seabed
const SHORE = -80;
const landMat = new THREE.MeshLambertMaterial({ color: 0x4a4a52 });
addBox(city, landMat, 1400, 14, 520, 0, -7, SHORE + 260);
addBox(city, new THREE.MeshLambertMaterial({ color: 0x8a8478 }), 1400, 14.4, 2, 0, -6.8, SHORE + 1);
addBox(city, new THREE.MeshLambertMaterial({ color: 0xc8b48a }), 1400, 1, 1400, 0, -11, SHORE - 700, false).receiveShadow = true;
for (let i = 0; i < 60; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + rand() * 2.5), new THREE.MeshLambertMaterial({ color: 0x5c564e, flatShading: true })); r.position.set(-300 + rand() * 600, -10.5, SHORE - 15 - rand() * 120); city.add(r); }
// promenade
const prom = new THREE.MeshLambertMaterial({ color: 0xb9ad98 });
addBox(city, prom, 1400, 0.3, 14, 0, 0.15, SHORE + 7);
const rail = new THREE.MeshLambertMaterial({ color: 0x30323c });
for (let x = -300; x < 300; x += 3) addBox(city, rail, 0.12, 1.1, 0.12, x, 0.85, SHORE + 0.6, false);
addBox(city, rail, 600, 0.12, 0.12, 0, 1.4, SHORE + 0.6, false);
const lampHead = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.0) });
for (let x = -180; x <= 180; x += 24) { addBox(city, rail, 0.25, 6, 0.25, x, 3, SHORE + 3); addBox(city, lampHead, 0.8, 0.4, 0.8, x, 6.1, SHORE + 3, false); }
const leaf = new THREE.MeshLambertMaterial({ color: 0x3f7a3a }), trunk = new THREE.MeshLambertMaterial({ color: 0x5a3f2c });
for (let x = -170; x <= 170; x += 24) { addBox(city, trunk, 0.6, 4, 0.6, x + 12, 2, SHORE + 11); addBox(city, leaf, 4, 3.4, 4, x + 12, 5.4, SHORE + 11); }

// pier + boats
const wood = new THREE.MeshLambertMaterial({ color: 0x6b4a33 });
const PIER_X = 34;
addBox(city, wood, 5, 0.5, 70, PIER_X, 1.2, SHORE - 35);
for (let z = SHORE - 4; z > SHORE - 70; z -= 6) for (const dx of [-2.2, 2.2]) addBox(city, wood, 0.5, 14, 0.5, PIER_X + dx, -5.5, z, false);
const boats = [];
for (let i = 0; i < 7; i++) {
  const g = new THREE.Group();
  const hull = new THREE.MeshLambertMaterial({ color: [0xf2f2f5, 0xe8453c, 0x3b82f6, 0xffc21a, 0xf2f2f5, 0x22c55e, 0xf2f2f5][i] });
  addBox(g, hull, 3.2, 1.4, 9, 0, 0.3, 0); addBox(g, new THREE.MeshLambertMaterial({ color: 0xf5f3ea }), 2.2, 1.4, 3, 0, 1.6, 1);
  if (i % 2 === 0) { addBox(g, rail, 0.18, 9, 0.18, 0, 5, -1); }
  city.add(g);
  boats.push({ g, x: -120 + i * 38 + rand() * 10, z: SHORE - 40 - rand() * 90, r: rand() * 3, ph: rand() * 6 });
}

// buildings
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
function building(x, z, w, d, h, roofCol = 0x55565f) {
  const [m0, e0] = facades[Math.floor(rand() * facades.length)];
  const map = m0.clone(), em = e0.clone(); map.repeat.set(w / 6, h / 8); em.repeat.copy(map.repeat); map.needsUpdate = em.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0.5 });
  bMats.push(mat);
  const b = addBox(city, mat, w, h, d, x, h / 2, z);
  const roofMat = new THREE.MeshLambertMaterial({ color: roofCol });
  addBox(city, roofMat, w + 0.6, 0.8, d + 0.6, x, h + 0.4, z);
  if (rand() < 0.6) addBox(city, roofMat, w * 0.35, 3, d * 0.35, x + (rand() - 0.5) * w * 0.4, h + 2, z + (rand() - 0.5) * d * 0.4);
  return b;
}
// Dave's rooftop (the hook shot) and the city around it
const ROOF = { x: 0, z: 40, w: 26, d: 22, h: 30 };
building(ROOF.x, ROOF.z, ROOF.w, ROOF.d, ROOF.h, 0x6b6a70);
const roofTop = ROOF.h + 0.8;
for (const [sx, sz, x, z] of [[ROOF.w, 0.4, 0, -ROOF.d / 2], [0.4, ROOF.d, -ROOF.w / 2, 0], [0.4, ROOF.d, ROOF.w / 2, 0]]) addBox(city, new THREE.MeshLambertMaterial({ color: 0x77767c }), sx, 1.1, sz, ROOF.x + x, roofTop + 0.55, ROOF.z + z);
addBox(city, new THREE.MeshLambertMaterial({ color: 0x9aa0a8 }), 3, 2.2, 2, ROOF.x + 8, roofTop + 1.1, ROOF.z + 6); // AC unit
const BL = 40, ROAD = 10;
for (let i = -7; i <= 7; i++) for (let j = 0; j <= 9; j++) {
  const cx = i * BL, cz = SHORE + 26 + j * BL;
  const inner = BL - ROAD;
  for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = cx + ox * inner / 4, z = cz + oz * inner / 4;
    if (Math.abs(x - ROOF.x) < 22 && Math.abs(z - ROOF.z) < 20) continue;
    if (rand() < 0.08) continue;
    const near = j === 0;
    let h = near ? 8 + rand() * 18 : 14 + rand() * (30 + j * 12);
    if (Math.abs(x) < 75 && z < ROOF.z - 8) h = 5 + rand() * 7; // low old town in front of Dave's roof
    const w = inner / 2 - 2 - rand() * 3;
    building(x, z, w, w, h);
  }
}
// a few landmark towers further back
for (const [x, z, h] of [[-90, 260, 170], [70, 300, 210], [150, 230, 140], [-170, 330, 190]]) building(x, z, 26, 26, h, 0x3c3e48);

// blocky people (Dave is the red hoodie)
const people = [];
function person(shirtCol, skinCol, x, y, z, ry) {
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
  g.position.set(x, y, z); g.rotation.y = ry; city.add(g);
  const p = { g, head, armL, armR, legL, legR, mouth, sk };
  people.push(p); return p;
}
const dave = person(0xe23b3b, 0xd79a6a, ROOF.x + 0.2, roofTop, ROOF.z - 6.5, Math.PI);
addBox(dave.head, new THREE.MeshLambertMaterial({ color: 0x3a2416 }), 0.46, 0.12, 0.46, 0, 0.47, 0); // hair
const davePhone = addBox(dave.armR, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.6, 3) }), 0.1, 0.18, 0.03, 0, -0.8, 0.12, false);
const crowd = [];
for (let i = 0; i < 16; i++) {
  const p = person(new THREE.Color().setHSL(hash(i, 3), 0.65, 0.5), [0xc68a5a, 0x8d5a3b, 0xe8b58c, 0x5c3a28][i % 4], -30 + i * 4.2 + hash(i, 9) * 2, 0.3, SHORE + 3.5 + hash(i, 8) * 6, Math.PI + (hash(i, 7) - 0.5) * 0.6);
  crowd.push(p);
}

// first-person hand (child of the camera). Spread from thumb to pinky = 20.6°, like Jupiter.
const hand = new THREE.Group(); cam.add(hand);
const handSkin = new THREE.MeshLambertMaterial({ color: 0xd79a6a, emissive: 0x140a05 });
const sleeve = new THREE.MeshLambertMaterial({ color: 0xe23b3b, emissive: 0x120202 });
const HAND_D = 3.0, SPAN = 2 * HAND_D * Math.tan(THREE.MathUtils.degToRad(10.3));
const palm = new THREE.Group(); hand.add(palm);
addBox(palm, handSkin, SPAN * 0.42, SPAN * 0.42, 0.12, 0, 0, 0, false);
addBox(palm, sleeve, SPAN * 0.5, SPAN * 0.9, 0.2, 0, -SPAN * 0.62, 0.04, false);
addBox(palm, new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }), SPAN * 0.52, SPAN * 0.08, 0.22, 0, -SPAN * 0.2, 0.04, false);
const fingers = [];
for (let i = 0; i < 5; i++) {
  const f = new THREE.Group(); palm.add(f);
  const thumb = i === 0, len = SPAN * (thumb ? 0.3 : [0, 0.38, 0.42, 0.4, 0.31][i]);
  addBox(f, handSkin, SPAN * 0.085, len, 0.1, 0, len / 2, 0, false);
  addBox(f, new THREE.MeshLambertMaterial({ color: 0xe9b89a }), SPAN * 0.06, SPAN * 0.04, 0.02, 0, len - SPAN * 0.03, -0.055, false);
  f.position.set(thumb ? -SPAN * 0.2 : -SPAN * 0.16 + (i - 1) * SPAN * 0.105, thumb ? -SPAN * 0.06 : SPAN * 0.2, 0);
  fingers.push({ f, i });
}
hand.position.set(0, -1.5, -HAND_D);
hand.visible = false;

// ---------- the ocean ----------
const OW = 900, OD = 760, OZ0 = 260; // spans z from OZ0 to OZ0 - OD
const oceanGeo = new THREE.PlaneGeometry(OW, OD, 180, 160); oceanGeo.rotateX(-Math.PI / 2); oceanGeo.translate(0, 0, OZ0 - OD / 2);
const oceanMat = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, specular: 0x9a8a70, shininess: 60, flatShading: true, transparent: true, opacity: 0.97, side: THREE.DoubleSide });
oceanGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(oceanGeo.attributes.position.count * 3), 3));
const farOceanMat = new THREE.MeshPhongMaterial({ color: 0x14325e, specular: 0x9a8a70, shininess: 60 });
const ocean = new THREE.Mesh(oceanGeo, oceanMat); city.add(ocean);
const oceanBase = Float32Array.from(oceanGeo.attributes.position.array);
const farOcean = new THREE.Mesh(new THREE.PlaneGeometry(9000, 5000).rotateX(-Math.PI / 2).translate(0, 0, OZ0 - OD - 2490), farOceanMat);
city.add(farOcean);
// glitter path toward Jupiter
function pathTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  for (let i = 0; i < 420; i++) { const y = rand() * 512, w = 6 + rand() * 40 * (y / 512 + .3), x = 64 + (rand() - .5) * (40 + y * 0.16); g.fillStyle = `rgba(255,236,205,${0.3 + rand() * 0.6})`; g.fillRect(x - w / 2, y, w, 2 + rand() * 3); }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; return t;
}
const pathMat = new THREE.MeshBasicMaterial({ map: pathTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffe2b8 });
const glitter = new THREE.Mesh(new THREE.PlaneGeometry(260, 1600).rotateX(-Math.PI / 2), pathMat);
glitter.position.set(0, 0.4, SHORE - 850); city.add(glitter);
// spray along the wave crest
const SPRAY_N = 2600;
const sprayGeo = new THREE.BufferGeometry(); sprayGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SPRAY_N * 3), 3));
const sprayMat = new THREE.PointsMaterial({ color: 0xeaf4ff, size: 5, sizeAttenuation: false, transparent: true, depthWrite: false });
const spray = new THREE.Points(sprayGeo, sprayMat); city.add(spray);

let wave = { base: 0, P: 0, A: 0, zc: -2000, amp: 1 };
function waterY(x, z, t) {
  const w = wave;
  const chop = w.amp * (0.45 * Math.sin(x * 0.09 + t * 1.2 + z * 0.03) + 0.3 * Math.sin(z * 0.14 - t * 1.6) + 0.2 * Math.sin((x + z) * 0.31 + t * 2.4));
  const dz = z - w.zc;
  const behind = 1 / (1 + Math.exp(dz / 9));
  return w.base + chop + w.P * behind + w.A * Math.exp(-(dz * dz) / (2 * 16 * 16)) * (1 + 0.25 * Math.sin(x * 0.05 + t * 3));
}
function updateOcean(t) {
  const p = oceanGeo.attributes.position, col = oceanGeo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const z = oceanBase[i * 3 + 2]; let y = waterY(oceanBase[i * 3], z, t);
    if (z > SHORE + 1 && y < 0.25) y = -3; // dry land: keep the sea below the streets
    p.setY(i, y);
    const dz = z - wave.zc, foam = clamp01(Math.exp(-((dz + 3) * (dz + 3)) / 70) * wave.A / 22 * (0.7 + 0.3 * hash(i, 9)) + (wave.P > 1 && dz < 0 && dz > -60 ? 0.25 * (1 + dz / 60) * hash(i, 5) : 0));
    col.setXYZ(i, lerp(0.075, 1.7, foam), lerp(0.19, 1.8, foam), lerp(0.36, 1.9, foam));
  }
  p.needsUpdate = true; col.needsUpdate = true; oceanGeo.computeVertexNormals();
  glitter.position.y = wave.base + 0.4;
  farOcean.position.y = wave.base + wave.P * (wave.zc > OZ0 - OD ? 1 : 0);
  const sp = sprayGeo.attributes.position;
  for (let i = 0; i < SPRAY_N; i++) {
    const x = (hash(i, 1) - 0.5) * OW, ph = (t * 0.9 + hash(i, 2)) % 1;
    const z = wave.zc + 4 + (hash(i, 3) - 0.3) * 18 + ph * 10;
    const y = waterY(x, wave.zc, t) + wave.A * (0.1 + ph * 0.5 + hash(i, 4) * 0.5) - ph * ph * 10;
    sp.setXYZ(i, x, y, z);
  }
  sp.needsUpdate = true;
  sprayMat.opacity = clamp01(wave.A / 15) * 0.9;
}

// sky moods
const DUSK = { top: [0.06, 0.07, 0.22], mid: [0.42, 0.26, 0.42], hor: [1.0, 0.5, 0.28] };
const DARK = { top: [0.004, 0.006, 0.02], mid: [0.01, 0.014, 0.04], hor: [0.03, 0.035, 0.08] };
const BRIGHT = { top: [0.07, 0.11, 0.26], mid: [0.22, 0.27, 0.42], hor: [0.55, 0.5, 0.52] };
const setSky = (A, B, k) => ['top', 'mid', 'hor'].forEach((s) => skyU[s].value.setRGB(...A[s].map((v, i) => lerp(v, B[s][i], k))));

// =====================================================================
// SPACE SCENE (1 unit = 1747.8 km: Jupiter radius = 40)
// =====================================================================
const space = new THREE.Scene();
const scam = new THREE.PerspectiveCamera(45, W / H, 0.1, 20000);
{
  const pos = []; for (let i = 0; i < 6000; i++) { const v = new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(9000); pos.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  space.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false })));
}
const SUN_DIR = new THREE.Vector3(-1, 0.25, 0.55).normalize();
const sJup = new THREE.Mesh(new THREE.SphereGeometry(40, 128, 64), jupiterMaterial());
sJup.material.uniforms.sunDir.value.copy(SUN_DIR); sJup.material.uniforms.amb.value = 0.015; sJup.rotation.z = 0.05;
space.add(sJup);
const sunL = new THREE.DirectionalLight(0xfff4e6, 3.0); sunL.position.copy(SUN_DIR).multiplyScalar(500); space.add(sunL);
space.add(new THREE.AmbientLight(0x223355, 0.25));
function earthTextures() {
  const w = 512, h = 256;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = i / w * Math.PI * 2, lat = (0.5 - j / h) * Math.PI;
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const n = fbm(x * 1.8 + 5, y * 1.8 + 1, z * 1.8 + 3);
    const cl = clamp01((fbm(x * 3 + 20, y * 3 + 7, z * 3 + 11) - 0.52) * 4);
    let r, gg, b;
    if (Math.abs(y) > 0.86 + (n - 0.5) * 0.1) { r = 235; gg = 240; b = 250; }
    else if (n > 0.53) { const m = (n - 0.53) * 4; r = 70 + m * 80; gg = 125 + m * 30; b = 60; }
    else { const d = clamp01((0.53 - n) * 5); r = 20 - d * 10; gg = 70 - d * 25; b = 150 - d * 30; }
    const k = (j * w + i) * 4; img.data.set([lerp(r, 245, cl), lerp(gg, 248, cl), lerp(b, 255, cl), 255], k);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sEarth = new THREE.Mesh(new THREE.SphereGeometry(3.65, 64, 32), new THREE.MeshPhongMaterial({ map: earthTextures(), specular: 0x333344, shininess: 18 }));
const earthAtmo = new THREE.Mesh(new THREE.SphereGeometry(4.0, 48, 24), new THREE.ShaderMaterial({
  transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); v = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float f = pow(1. - abs(dot(n, v)), 2.5); gl_FragColor = vec4(0.35,0.6,1.0,1.) * f * 1.6; }',
}));
sEarth.add(earthAtmo); space.add(sEarth);
function ioTexture() {
  const w = 256, h = 128; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = i / w * Math.PI * 2, lat = (0.5 - j / h) * Math.PI;
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const n = fbm(x * 3 + 2, y * 3 + 4, z * 3 + 6), s = fbm(x * 9, y * 9, z * 9, 3);
    let r = 230 - n * 60, gg = 205 - n * 70, b = 90 - n * 50;
    if (s > 0.66) { r = 60; gg = 30; b = 20; } else if (s > 0.6) { r = 200; gg = 90; b = 40; }
    if (Math.abs(y) > 0.75) { r *= 0.75; gg *= 0.72; b *= 0.8; }
    img.data.set([r, gg, b, 255], (j * w + i) * 4);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const IO_R = 2.1; // enlarged 2x
const sIo = new THREE.Mesh(new THREE.SphereGeometry(IO_R, 64, 32), new THREE.MeshLambertMaterial({ map: ioTexture() }));
space.add(sIo);
// volcanic plumes on Io: umbrella-shaped fountains, placed on the limb as seen by the camera
const plumes = [];
const plumeGroup = new THREE.Group(); space.add(plumeGroup);
for (let i = 0; i < 8; i++) {
  const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(260 * 3), 3)),
    new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.4, 1.1), size: 3.2, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff7a30, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  plumeGroup.add(pts, glow);
  plumes.push({ pts, glow, a: -1.25 + i * 0.36 + (hash(i, 55) - 0.5) * 0.2, ph: hash(i, 54), on: i < 3 ? 0 : (i - 2) / 6 });
}
const moonsMeta = [
  { name: 'Europa', r: 0.9, d: 330, col: 0xd9cfc0, P: 3.55 },
  { name: 'Ganymede', r: 1.5, d: 430, col: 0x9c9284, P: 7.15 },
  { name: 'Callisto', r: 1.4, d: 540, col: 0x5e5650, P: 16.7 },
];
const extraMoons = moonsMeta.map((m) => { const s = new THREE.Mesh(new THREE.SphereGeometry(m.r * 2, 32, 16), new THREE.MeshLambertMaterial({ color: m.col })); space.add(s); return { ...m, s }; });
function orbitRing(r, col, w) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - w / 2, r + w / 2, 256), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; space.add(m); return m;
}
const R_EARTH = 384400 / 1747.8, R_IO = 421700 / 1747.8; // 220, 241
const ringEarth = orbitRing(R_EARTH, new THREE.Color(2.0, 1.7, 0.4), 1.2);
const ringIo = orbitRing(R_IO, new THREE.Color(1.8, 0.8, 0.3), 1.2);
const ringsMoons = moonsMeta.map((m) => orbitRing(m.d, 0x8890b0, 0.9));
const ringGeo = orbitRing(R_EARTH, new THREE.Color(1.0, 0.35, 0.3), 1.0); // the "wrong" picture: Jupiter circling Earth
const trail = orbitRing(R_EARTH, new THREE.Color(2.2, 1.9, 0.5), 2.2);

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

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF <span class="y">JUPITER</span> REPLACED THE MOON?'],
  [T.size, '1 · <span class="y">THE VIEW</span>'],
  [T.night, '2 · <span class="y">NIGHT IS CANCELLED</span>'],
  [T.tides, '3 · <span class="y">MONSTER TIDES</span>'],
  [T.io, '4 · <span class="y">THE SQUEEZE</span>'],
  [T.twist, '5 · <span class="y">THE TWIST</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
// confetti for "Congratulations"
const CONF = [];
for (let i = 0; i < 70; i++) { const d = document.createElement('div'); d.className = 'conf'; d.style.background = ['#ffd23f', '#ff5a4e', '#7cc4ff', '#22c55e', '#ffffff', '#c084fc'][i % 6]; $('confetti').appendChild(d); CONF.push({ d, x: hash(i, 61), vx: (hash(i, 62) - 0.5) * 900, vy: -900 - hash(i, 63) * 900, r: hash(i, 64) * 720 }); }

function poseCity(t, mode) {
  // mode: {sky, skyB, k, jup (0..1 visible), moon (0/1), jupLight, sun, hemi, win, exposure, stars}
  setSky(mode.sky, mode.skyB ?? mode.sky, mode.k ?? 0);
  city.fog.color.copy(skyU.hor.value).multiplyScalar(0.85);
  jupLight.intensity = mode.jupLight; sunLight.intensity = mode.sun ?? 0; hemi.intensity = mode.hemi;
  hemi.color.setRGB(...(mode.hemiCol ?? [0.55, 0.6, 1]));
  for (const m of bMats) m.emissiveIntensity = mode.win;
  renderer.toneMappingExposure = mode.exposure;
  starMat.opacity = mode.stars;
  skyJup.visible = jupGlow.visible = mode.jup > 0;
  const js = mode.jupScale ?? 1;
  skyJup.scale.setScalar(js); jupGlow.scale.set(JUP_R * 3.2 * js, JUP_R * 3.2 * js, 1);
  skyJup.material.uniforms.gain.value = mode.jupGain ?? 1.15;
  skyJup.material.uniforms.sunDir.value.copy(mode.jupSun ?? new THREE.Vector3(0.25, -0.1, 1).normalize());
  skyJup.material.uniforms.rot.value = t * 0.004;
  jupGlow.material.opacity = 0.3 * mode.jup;
  skyMoon.visible = moonGlow.visible = !!mode.moon;
  skyMoon.scale.setScalar(MOON_R); moonGlow.scale.set(MOON_R * 16, MOON_R * 16, 1); moonGlow.position.copy(JUP_POS);
  cmpMoon.visible = cmpRing.visible = !!mode.cmp;
  pathMat.opacity = mode.glitter ?? 0.5; pathMat.map.offset.y = (t * 0.03) % 1;
  for (const b of boats) { const y = waterY(b.x, b.z, t); b.g.position.set(b.x, y, b.z); b.g.rotation.set(0.05 * Math.sin(t * 1.3 + b.ph), b.r, 0.06 * Math.sin(t * 1.1 + b.ph)); }
  updateOcean(t);
}

window.renderAt = (t) => {
  // reset per-frame visibility
  for (const id of ['tagMoon', 'tagJup', 'tagIo', 'tagEarthOrb', 'tagIoOrb', 'tagEarth']) $(id).style.opacity = 0;
  hand.visible = false;
  $('flash').style.opacity = 0; $('uw').style.opacity = 0;
  let fov = 60;

  if (t < T.io) {
    // ======================= CITY =======================
    rp.scene = city; rp.camera = cam;
    wave = { base: 0, P: 0, A: 0, zc: -2000, amp: 1 };
    const daveEye = new THREE.Vector3(ROOF.x + 0.2, roofTop + 1.84, ROOF.z - 6.5);
    let look = JUP_POS.clone(), pos = new THREE.Vector3();
    const duskMode = { sky: DUSK, jup: 1, jupLight: 0.9, sun: 1.6, hemi: 0.75, hemiCol: [0.75, 0.6, 0.9], win: 0.55, exposure: 1.0, stars: 0.1, glitter: 0.45, jupSun: new THREE.Vector3(0.35, -0.15, 1).normalize() };
    const brightMode = { sky: BRIGHT, jup: 1, jupLight: 2.6, sun: 0, hemi: 0.9, hemiCol: [0.75, 0.78, 1], win: 0.35, exposure: 1.05, stars: 0.12, glitter: 0.75, jupSun: new THREE.Vector3(0, -0.05, 1).normalize(), jupGain: 1.25 };
    const darkMode = { sky: DARK, jup: 0, moon: 1, jupLight: 0.0, sun: 0, hemi: 0.12, hemiCol: [0.4, 0.45, 0.9], win: 1.0, exposure: 1.1, stars: 1.0, glitter: 0.06 };
    let mode = duskMode;
    dave.g.visible = true; davePhone.visible = false;
    dave.g.position.set(ROOF.x + 0.2, roofTop, ROOF.z - 6.5); dave.g.rotation.y = Math.PI;
    dave.head.rotation.set(-0.35, 0, 0); dave.armR.rotation.set(0, 0, 0); dave.armL.rotation.set(0, 0, 0); dave.mouth.scale.set(0.14, 0.03, 0.02);

    if (t < T.size) {
      // HOOK: over Dave's shoulder. Jupiter → (cut) normal Moon → swap!
      const k = sub(t, 0, T.size);
      pos.set(ROOF.x + 1.5, roofTop + 2.1, ROOF.z - 0.6 + k * 0.4);
      look.copy(JUP_POS).add(new THREE.Vector3(-140, -250, 0));
      fov = lerp(62, 58, k);
      if (t >= T.moonCut && t < T.swap) { mode = { ...duskMode, jup: 0, moon: 1, jupLight: 0.2 }; look.copy(JUP_POS).add(new THREE.Vector3(-140, -250, 0)); }
      if (t >= T.swap) {
        const g = sub(t, T.swap, T.swap + 0.45);
        mode = { ...duskMode, jupScale: lerp(MOON_R / JUP_R, 1, backOut(g)) };
        $('flash').style.opacity = 0.75 * (1 - sub(t, T.swap, T.swap + 0.3));
        const [sx, sy] = shake(t, 0.12 * (1 - sub(t, T.swap + 0.1, T.swap + 0.9)));
        pos.x += sx; pos.y += sy;
        dave.mouth.scale.set(0.1, 0.12 * smooth(T.swap + 0.15, T.swap + 0.4, t) + 0.03, 0.02);
        dave.head.rotation.x = -0.35 - 0.15 * smooth(T.swap, T.swap + 0.3, t);
        dave.g.position.z += 0.3 * smooth(T.swap + 0.1, T.swap + 0.4, t); // steps back
      }
    } else if (t < T.hand) {
      // SIZE: low street-level wide, comparison moon beside Jupiter
      const k = ease(sub(t, T.size, T.hand));
      pos.set(lerp(-6, -4, k), lerp(3.4, 3.8, k), SHORE + 13);
      look.copy(skyAt(3, 15));
      fov = lerp(62, 60, k);
      mode = { ...duskMode, cmp: 1 };
      cmpRing.material.opacity = 0.9;
      const ring = 1 + 0.08 * Math.sin(t * 6); cmpRing.scale.setScalar(ring); cmpRing.lookAt(pos);
    } else if (t < T.night) {
      // HAND: first person, from Dave's eyes
      pos.copy(daveEye); look.copy(JUP_POS);
      fov = t >= T.that ? lerp(52, 49, ease(sub(t, T.that, T.that + 0.25))) : 60;
      dave.g.visible = false;
      hand.visible = true;
      const up = backOut(sub(t, T.hand, T.hand + 0.5)), spread = ease(sub(t, T.spread - 0.1, T.spread + 0.35));
      // the spread hand is calibrated at fov 60; zooming in scales Jupiter and hand together
      hand.position.set(0, lerp(-2.6, 0, up), -HAND_D);
      palm.rotation.z = 0.08;
      for (const { f, i } of fingers) f.rotation.z = i === 0 ? lerp(0.15, 1.05, spread) : lerp(0, [0, 0.36, 0.1, -0.16, -0.42][i], spread);
      palm.position.set(SPAN * 0.04, -SPAN * 0.2, 0);
      const [sx, sy] = t >= T.that ? shake(t, 0.004 * (1 - sub(t, T.that, T.that + 0.5)), 30) : [0, 0];
      pos.x += sx; pos.y += sy;
    }
    if (t >= T.night && t < T.tides) {
      // NIGHT: dark Moon night → Jupiter night, same street
      const k = ease(sub(t, T.night, T.tides));
      pos.set(lerp(-1, 2, k), lerp(2.2, 2.6, k), SHORE + 13 - k * 2);
      look.copy(skyAt(-4, 12));
      fov = 64;
      if (t < T.midnight) mode = darkMode;
      else {
        const s = sub(t, T.midnight, T.midnight + 0.5);
        mode = { ...brightMode, jupScale: lerp(MOON_R / JUP_R, 1, backOut(s)), exposure: lerp(1.6, 1.05, s) };
        $('flash').style.opacity = 0.8 * (1 - sub(t, T.midnight, T.midnight + 0.35));
      }
    } else if (t >= T.tides && t < T.io) {
      mode = brightMode;
      // tides: calm → drawdown → wall of water → city goes under
      const draw = smooth(T.until, T.jup + 0.6, t);
      const form = smooth(T.jup, T.flood, t);
      const hit = sub(t, T.flood - 0.2, T.under + 0.5);
      wave.base = -6.5 * draw * (1 - smooth(T.flood, T.under, t));
      wave.amp = 1 + 1.5 * form;
      wave.A = 38 * form;
      const rush = sub(t, T.flood - 0.2, T.under);
      wave.zc = t < T.flood - 0.2 ? lerp(-480, -360, form) : t < T.under ? lerp(-360, 36, rush * rush * 0.4 + rush * 0.6) : lerp(36, 330, sub(t, T.under, T.io));
      wave.P = (t < T.flood - 0.2 ? 0 : 34 * ease(rush)) + 6.5 * draw;
      if (t < T.until) {
        // pretty: low on the promenade among the crowd
        const k = ease(sub(t, T.tides, T.until));
        pos.set(lerp(-8, -5, k), 1.75, SHORE + 15); look.copy(skyAt(6, 9)); fov = 64;
      } else if (t < T.jup) {
        const k = ease(sub(t, T.until, T.jup));
        pos.set(lerp(-5, 0, k), lerp(3, 24, k), lerp(SHORE + 16, SHORE + 34, k)); look.set(0, -9, SHORE - 110); fov = 62;
      } else if (t < T.flood) {
        const k = ease(sub(t, T.jup, T.flood));
        pos.set(0, lerp(60, 66, k), lerp(26, 32, k)); look.set(0, 0, lerp(-300, -260, k)); fov = 60;
      } else {
        // the wall: low over the old town, the wave comes straight at us
        const k = ease(sub(t, T.flood, T.under));
        pos.set(lerp(-6, -3, k), lerp(22, 20, k), 28); look.set(0, lerp(16, 30, k), -200); fov = 62;
        const [sx, sy] = shake(t, 0.9 * smooth(T.flood, T.under, t) + 0.4);
        pos.x += sx; pos.y += sy;
        if (t >= T.under) { pos.y = 20 - 3 * sub(t, T.under, T.io); look.set(0, 20 + 6 * Math.sin(t * 2), -200); }
      }
      // crowd panic
      for (const p of crowd) {
        const run = smooth(T.jup, T.jup + 0.6, t);
        p.g.position.z = SHORE + 3.5 + hash(people.indexOf(p), 8) * 6 + run * 9 * (t - T.jup);
        p.g.rotation.y = lerp(Math.PI, 0, run);
        const sw = Math.sin(t * 14 + people.indexOf(p)) * 0.8 * run;
        p.legL.rotation.x = sw; p.legR.rotation.x = -sw; p.armL.rotation.x = -sw; p.armR.rotation.x = sw;
        p.g.visible = p.g.position.z < 120;
      }
    }
    if (!(t >= T.tides)) for (const p of crowd) { p.g.position.z = SHORE + 3.5 + hash(people.indexOf(p), 8) * 6; p.g.rotation.y = Math.PI; p.legL.rotation.x = p.legR.rotation.x = p.armL.rotation.x = p.armR.rotation.x = 0; p.head.rotation.x = -0.4; p.g.visible = true; }
    poseCity(t, mode);
    // underwater: camera below the local water surface
    const uw = t >= T.flood && waterY(pos.x, pos.z, t) > pos.y + 0.3;
    if (uw) { city.fog.color.setRGB(0.03, 0.12, 0.2); city.fog.near = 2; city.fog.far = 70; renderer.toneMappingExposure = 1.4; oceanMat.opacity = 0.8; }
    else { city.fog.near = 260; city.fog.far = 1500; oceanMat.opacity = 0.97; }
    $('uw').style.opacity = uw ? 1 : 0;
    cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.updateProjectionMatrix();
    bloom.strength = 0.5;

    // tags
    if (t >= T.size && t < T.hand) {
      const vis = smooth(T.size + 0.15, T.size + 0.45, t);
      placeTag($('tagMoon'), cmpMoon.position, vis, cam, -190, 0);
      placeTag($('tagJup'), JUP_POS.clone().add(new THREE.Vector3(-JUP_R * 0.95, -JUP_R * 0.85, 0)), vis, cam, -150, 0);
    }
  } else {
    // ======================= SPACE =======================
    rp.scene = space; rp.camera = scam;
    renderer.toneMappingExposure = 1.0; bloom.strength = 0.6;
    sJup.rotation.y = t * 0.08; sJup.material.uniforms.rot.value = 0;
    // orbital phases (visual speeds)
    let aE = 2.2 + t * 0.05, aIo = 1.55 + t * 0.045;
    if (t >= T.twist) aE = 2.2 + T.twist * 0.05 + (t >= T.we ? 2 * Math.PI * ease(sub(t, T.we + 0.25, T.end - 0.2)) : 0);
    const E = new THREE.Vector3(Math.cos(aE) * R_EARTH, 0, Math.sin(aE) * R_EARTH);
    const IO = new THREE.Vector3(Math.cos(aIo) * R_IO, 0, Math.sin(aIo) * R_IO);
    sEarth.position.copy(E); sEarth.rotation.y = t * 0.6;
    sIo.position.copy(IO); sIo.rotation.y = t * 0.1;
    sIo.scale.set(1, 1, 1); sEarth.scale.setScalar(1); sJup.position.set(0, 0, 0); sIo.visible = true;
    extraMoons.forEach((m) => m.s.scale.setScalar(1));
    extraMoons.forEach((m, i) => { const a = 1.0 + i * 2.1 + t * (0.4 / m.P); m.s.position.set(Math.cos(a) * m.d, 0, Math.sin(a) * m.d); m.s.visible = t >= T.end; });
    ringsMoons.forEach((r) => { r.visible = t >= T.end; r.material.opacity = 0.55; });
    ringEarth.visible = (t >= T.orbits && t < T.squeeze) || t >= T.end;
    ringIo.visible = (t >= T.orbits && t < T.squeeze) || t >= T.end;
    ringEarth.material.opacity = ringIo.material.opacity = 0.9;
    ringGeo.visible = false; trail.visible = false;
    let erupt = 0.3;
    const sc = scam;
    sc.up.set(0, 1, 0);
    if (t < T.ioName) {
      // "it gets worse": Earth in the foreground, Jupiter looming
      const k = ease(sub(t, T.io, T.ioName));
      const dir = E.clone().normalize();
      const side = new THREE.Vector3(-dir.z, 0, dir.x);
      sc.position.copy(E).addScaledVector(dir, lerp(16, 22, k)).addScaledVector(side, 5).add(new THREE.Vector3(0, lerp(3, 5, k), 0));
      sc.lookAt(lerp(E.x * 0.55, E.x * 0.45, k), -6, lerp(E.z * 0.55, E.z * 0.45, k)); sc.fov = 50;
    } else if (t < T.orbits) {
      // Io close-up, Jupiter behind
      const k = ease(sub(t, T.ioName, T.orbits));
      const dir = IO.clone().normalize(); const side = new THREE.Vector3(-dir.z, 0, dir.x);
      sc.position.copy(IO).addScaledVector(dir, lerp(12, 10, k)).addScaledVector(side, lerp(-3, -1, k)).add(new THREE.Vector3(0, 1.5, 0));
      sc.lookAt(IO.clone().lerp(new THREE.Vector3(0, 0, 0), 0.25).add(new THREE.Vector3(0, -12, 0))); sc.fov = 50;
      placeTag($('tagIo'), IO.clone().add(new THREE.Vector3(0, -IO_R * 1.3, 0)), smooth(T.ioName, T.ioName + 0.3, t), sc, -130, 40);
    } else if (t < T.squeeze) {
      // the diagram: our orbit vs Io's
      const k = ease(sub(t, T.orbits, T.squeeze));
      const mid = new THREE.Vector3(Math.cos(2.4) * 230, 0, Math.sin(2.4) * 230);
      sc.position.set(mid.x * 0.62, lerp(380, 340, k), mid.z * 0.62 + 40); sc.lookAt(mid.x * 0.55, 0, mid.z * 0.55);
      sc.fov = 50;
      sEarth.position.set(Math.cos(2.4 - 0.25) * R_EARTH, 0, Math.sin(2.4 - 0.25) * R_EARTH);
      sIo.position.set(Math.cos(2.4 + 0.3) * R_IO, 0, Math.sin(2.4 + 0.3) * R_IO);
      sEarth.scale.setScalar(2.2); sIo.scale.setScalar(2.2);
      placeTag($('tagEarthOrb'), new THREE.Vector3(Math.cos(2.4 - 0.25) * R_EARTH, 0, Math.sin(2.4 - 0.25) * R_EARTH), smooth(T.orbits + 0.2, T.orbits + 0.5, t), sc, 40, 40);
      placeTag($('tagIoOrb'), new THREE.Vector3(Math.cos(2.4 + 0.12) * R_IO, 0, Math.sin(2.4 + 0.12) * R_IO), smooth(T.orbits + 0.6, T.orbits + 0.9, t), sc, -40, 60);
    } else if (t < T.twist) {
      // the squeeze: Io flexes and erupts
      const k = ease(sub(t, T.squeeze, T.twist));
      const dir = IO.clone().normalize(); const side = new THREE.Vector3(-dir.z, 0, dir.x);
      sc.position.copy(IO).addScaledVector(dir, lerp(13, 11, k)).addScaledVector(side, 4).add(new THREE.Vector3(0, 1.2, 0));
      sc.lookAt(IO.clone().add(new THREE.Vector3(0, -2.2, 0)).addScaledVector(dir, -4)); sc.fov = 48;
      const flex = 0.12 * Math.sin((t - T.squeeze) * 9);
      const along = dir; // stretch toward Jupiter
      sIo.scale.set(1 + flex * Math.abs(along.x), 1 - flex * 0.6, 1 + flex * Math.abs(along.z));
      erupt = 0.5 + 1.6 * smooth(T.volc - 0.4, T.volc + 0.2, t);
      if (t > T.volc) { const [sx, sy] = shake(t, 0.12 * (1 - sub(t, T.volc, T.volc + 1.2))); sc.position.x += sx; sc.position.y += sy; }
      $('flash').style.opacity = 0.35 * (t > T.volc ? 1 - sub(t, T.volc, T.volc + 0.4) : 0);
    } else if (t < T.end) {
      // the twist: first the "wrong" picture (Jupiter circling Earth), then the truth
      if (t < T.we) {
        const k = sub(t, T.twist, T.we);
        const aJ = 1.0 + k * 2.4;
        // render Earth at center of view by moving Jupiter instead
        sEarth.position.set(0, 0, 0);
        sJup.position.set(Math.cos(aJ) * R_EARTH, 0, Math.sin(aJ) * R_EARTH);
        ringGeo.position.set(0, 0, 0); ringGeo.visible = true; ringGeo.material.opacity = 0.7;
        sc.position.set(0, 1000, 400); sc.lookAt(0, 0, 30); sc.fov = 50;
        sEarth.scale.setScalar(5);
        sIo.visible = false;
      } else {
        const k = sub(t, T.we, T.end);
        sJup.position.set(0, 0, 0);
        sc.position.set(0, lerp(1000, 1040, k), lerp(400, 415, k)); sc.lookAt(0, 0, 30); sc.fov = 50;
        sEarth.scale.setScalar(5);
        trail.visible = true; trail.material.opacity = 0.35 + 0.4 * smooth(T.we, T.we + 0.4, t);
        const [sx, sy] = shake(t, 6 * (1 - sub(t, T.we, T.we + 0.5)) * (t > T.we ? 1 : 0));
        sc.position.x += sx; sc.position.y += sy;
      }
    } else {
      // END + OUTRO: Jupiter's family photo, Earth tagged NEW
      const k = ease(sub(t, T.end, DURATION));
      sJup.position.set(0, 0, 0); sEarth.scale.setScalar(3); sIo.scale.setScalar(1.6);
      extraMoons.forEach((m) => m.s.scale.setScalar(1.6));
      sc.position.set(lerp(-160, -60, k), lerp(260, 640, k), lerp(330, 980, k)); sc.lookAt(lerp(E.x * 0.6, 0, k), 0, lerp(E.z * 0.6, 0, k)); sc.fov = 52;
      placeTag($('tagEarth'), E.clone().add(new THREE.Vector3(0, 10, 0)), smooth(T.earthNow, T.earthNow + 0.3, t) * (1 - smooth(T.outro + 0.6, T.outro + 1, t)), sc, -110, -70);
    }
    sc.updateProjectionMatrix();
    // plumes
    plumeGroup.visible = t >= T.ioName && t < T.twist;
    if (plumeGroup.visible) {
      plumeGroup.position.copy(sIo.position);
      const R = IO_R * sIo.scale.y;
      const vdir = sc.position.clone().sub(sIo.position).normalize();
      const u1 = new THREE.Vector3(0, 1, 0).addScaledVector(vdir, -vdir.y).normalize(), u2 = vdir.clone().cross(u1);
      for (const p of plumes) {
        const act = clamp01((erupt - p.on * 1.6) * 2);
        p.pts.visible = p.glow.visible = act > 0;
        if (!act) continue;
        const n = u1.clone().multiplyScalar(Math.cos(p.a)).addScaledVector(u2, Math.sin(p.a)).addScaledVector(vdir, 0.15).normalize();
        const tg = new THREE.Vector3().crossVectors(n, vdir).normalize(), bt = new THREE.Vector3().crossVectors(n, tg);
        const hgt = R * (0.35 + 0.35 * act) * (0.85 + 0.3 * Math.sin(t * 2.5 + p.ph * 6));
        const pa = p.pts.geometry.attributes.position;
        for (let i = 0; i < 260; i++) {
          const u = (t * 0.55 + hash(i, 71)) % 1, th = hash(i, 72) * Math.PI * 2, spd = 0.6 + 0.4 * hash(i, 73);
          const r = u * hgt * 1.1 * spd, up = R * 0.98 + hgt * 4 * u * (1 - u) * spd;
          const x = n.x * up + (tg.x * Math.cos(th) + bt.x * Math.sin(th)) * r, y = n.y * up + (tg.y * Math.cos(th) + bt.y * Math.sin(th)) * r, z = n.z * up + (tg.z * Math.cos(th) + bt.z * Math.sin(th)) * r;
          pa.setXYZ(i, x, y, z);
        }
        pa.needsUpdate = true; p.pts.material.opacity = 0.75 * act;
        p.glow.position.copy(n).multiplyScalar(R * 1.01); p.glow.scale.setScalar(R * 0.5 * act); p.glow.material.opacity = 0.8 * act;
      }
    }
  }

  // ---------- overlays ----------
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  show($('big40'), t, wAt('size', 'forty') - 0.05, T.hand - 0.1);
  show($('under'), t, T.under, T.io - 0.1);
  show($('xmark'), t, T.us, T.we - 0.05);
  // lux card
  const luxOn = show($('lux'), t, T.night + 0.4, T.tides - 0.1, { pop: false });
  if (luxOn) {
    const k = ease(sub(t, T.midnight + 0.1, T.midnight + 1.2));
    const lux = Math.round(lerp(0, 1500, k));
    $('luxJup').textContent = `${lux.toLocaleString('en-US')} lux`;
    $('barJup').style.width = `${lerp(0, 100, k)}%`;
    $('barMoon').style.width = `${Math.max(1, 0.2 / 15)}%`;
  }
  show($('cardTide'), t, wAt('tides', 'twenty') - 0.1, T.flood - 0.1);
  show($('cardIo'), t, T.orbits + 0.1, T.squeeze + 1.8);
  const daysOn = show($('days'), t, T.we + 0.2, T.end - 0.05, { pop: false });
  if (daysOn) $('daysN').textContent = (1.54 * ease(sub(t, T.we + 0.25, T.end - 0.2))).toFixed(1);
  $('note').style.opacity = t >= T.orbits && t < T.squeeze ? 1 : t >= T.end ? 1 : 0;
  // confetti
  const cs = L.end.start;
  CONF.forEach((c) => {
    const u = t - cs;
    if (u < 0 || u > 3.0) { c.d.style.opacity = 0; return; }
    const x = c.x * W + c.vx * u * 0.4, y = 1500 + c.vy * u + 900 * u * u;
    c.d.style.opacity = 1 - clamp01((u - 2.4) / 0.6);
    c.d.style.transform = `translate(${x}px, ${y}px) rotate(${c.r + u * 500}deg)`;
  });

  composer.render();
};
window.DURATION = DURATION;
window.SFX = [
  { t: 0, type: 'thump', f: 48, gain: 1.0 },
  { t: 0.0, type: 'rumble', dur: 1.2, gain: 0.5 },
  { t: T.moonCut - 0.15, type: 'whoosh', dur: 0.3, gain: 0.3 },
  { t: T.swap, type: 'swell', dur: 0.8, gain: 0.7 },
  { t: T.swap, type: 'thump', f: 36, gain: 1.4 },
  { t: T.swap, type: 'rumble', dur: 2.0, gain: 1.0 },
  { t: T.swap + 0.05, type: 'chime', f: 784, gain: 0.6 },
  { t: T.size - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: wAt('size', 'forty') - 0.05, type: 'thump', f: 70, gain: 0.7 },
  { t: T.hand - 0.1, type: 'whoosh', dur: 0.5, gain: 0.45 },
  { t: T.spread, type: 'blip', f: 520, slope: 1400, dur: 0.18, gain: 0.5 },
  { t: T.that, type: 'thump', f: 60, gain: 0.9 },
  { t: T.night - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.midnight, type: 'swell', dur: 1.0, gain: 0.7 },
  { t: T.midnight, type: 'chime', f: 1175, gain: 0.8 },
  { t: T.midnight + 0.05, type: 'chime', f: 1568, gain: 0.5 },
  { t: T.tides - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.until, type: 'rumble', dur: 4.5, gain: 0.7 },
  { t: T.jup - 0.2, type: 'whoosh', dur: 0.5, gain: 0.4 },
  { t: T.jup + 0.5, type: 'rumble', dur: 5.0, gain: 1.0 },
  { t: T.flood - 0.1, type: 'whoosh', dur: 1.4, gain: 0.8 },
  { t: T.flood + 0.5, type: 'scrape', dur: 1.5, gain: 0.6 },
  { t: T.under, type: 'thump', f: 42, gain: 1.4 },
  { t: T.under, type: 'rumble', dur: 2.0, gain: 1.0 },
  { t: T.io - 0.25, type: 'whoosh', dur: 0.6, gain: 0.5 },
  { t: T.ioName - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.orbits - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.orbits + 0.15, type: 'blip', f: 660, slope: 900, dur: 0.12, gain: 0.4 },
  { t: T.orbits + 0.65, type: 'blip', f: 880, slope: 900, dur: 0.12, gain: 0.4 },
  { t: T.squeeze - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.squeeze, type: 'rumble', dur: 3.5, gain: 0.6 },
  { t: T.volc, type: 'thump', f: 40, gain: 1.3 },
  { t: T.volc, type: 'crackle', dur: 1.4, gain: 0.7 },
  { t: T.twist - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.us, type: 'blip', f: 180, slope: -150, dur: 0.4, gain: 0.7 },
  { t: T.we - 0.15, type: 'whoosh', dur: 0.4, gain: 0.5 },
  { t: T.we, type: 'thump', f: 55, gain: 1.0 },
  ...[0.25, 0.5, 0.75, 1.0].map((q) => ({ t: lerp(T.we + 0.25, T.end - 0.2, q), type: 'blip', f: 700 + q * 500, slope: 600, dur: 0.08, gain: 0.35 })),
  { t: L.end.start, type: 'chime', f: 1568, gain: 0.8 },
  { t: L.end.start + 0.08, type: 'chime', f: 2093, gain: 0.6 },
  { t: L.end.start, type: 'crackle', dur: 0.8, gain: 0.5 },
  { t: T.outro - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
];
window.MUSIC = { style: 'beat', bpm: 100, roots: [36.71, 43.65, 32.7, 29.14], gain: 0.85 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
