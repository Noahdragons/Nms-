// "What if the Sun vanished?" — flagship blocky 3D. Every frame is a pure function of t.
// Three scenes: the city (Dave's rooftop, the street, the park), space (the Sun, the top-down
// "last sunlight" diagram, frozen Earth) and a cutaway of the frozen ocean.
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
let seed = 77;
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
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/sunout/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  vanish: wAt('hook', 'vanished') + 0.05,
  nothing: L.nothing.start - 0.08, nothingW: wAt('nothing', 'nothing'),
  light: L.light.start - 0.08, eight: wAt('light', 'eight'), left: wAt('light', 'left'),
  gravity: L.gravity.start - 0.08, earthW: wAt('gravity', 'earth'), empty: wAt('gravity', 'empty'), until: wAt('gravity', 'until'),
  dark: L.dark.start - 0.08, darkness: wAt('dark2', 'darkness') - 0.03,
  moon: L.moon.start - 0.08, moonDark: wAt('moon', 'dark'),
  fly: L.fly.start - 0.08, straight: wAt('fly', 'straight'), thirty: wAt('fly', 'thirty'),
  week: L.week.start - 0.08, zero: wAt('week', 'zero'),
  plants: L.plants.start - 0.08, die: wAt('plants', 'die'), big: wAt('plants', 'big') - 0.05, decades: wAt('plants', 'decades'),
  year: L.year.start - 0.08, minus: wAt('year', 'minus'), oceans: wAt('year', 'the') - 0.08,
  deep: L.deep.start, blanket: wAt('deep', 'blanket'), near: wAt('deep', 'near'), liquid: wAt('deep', 'liquid'),
  end: L.end.start - 0.08, eightOld: wAt('end', 'eight'), outro: L.outro.start - 0.08,
};
const ARRIVE = T.darkness; // the dark front reaches Earth
const clockMin = (t) => 500 * clamp01((t - T.vanish) / (ARRIVE - T.vanish)); // seconds of story-time (0 → 500 s)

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
const NOISE_GLSL = `
float h3(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i+vec3(0,0,0)),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fb(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n3(p); p *= 2.03; a *= .5; } return s; }`;

// =====================================================================
// CITY (1 unit = 1 m; north = -z, south = +z, east = +x)
// =====================================================================
const city = new THREE.Scene();
city.fog = new THREE.Fog(0x8a9ab0, 300, 1600);
const cam = new THREE.PerspectiveCamera(60, W / H, 0.05, 7000);
city.add(cam);
const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunAmt: { value: 1 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 top, mid, hor, sunDir; uniform float sunAmt; varying vec3 p;
    void main(){ vec3 d = normalize(p); float h = d.y;
      vec3 c = mix(hor, mid, smoothstep(-0.02, 0.14, h)); c = mix(c, top, smoothstep(0.14, 0.65, h));
      float sd = max(dot(d, sunDir), 0.);
      c += sunAmt * (vec3(1., .95, .85) * smoothstep(0.99955, 0.9997, sd) * 7. + vec3(1., .85, .6) * pow(sd, 400.) * 1.4 + vec3(1., .8, .55) * pow(sd, 18.) * 0.35);
      gl_FragColor = vec4(c, 1.); }`,
}));
city.add(sky);
const starGeo = new THREE.BufferGeometry();
{ const pos = []; for (let i = 0; i < 2600; i++) { const th = rand() * Math.PI * 2, y = 0.03 + Math.pow(rand(), 0.8) * 0.97, r = Math.sqrt(1 - y * y); pos.push(Math.cos(th) * r * 4700, y * 4700, Math.sin(th) * r * 4700); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); }
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat); city.add(stars);
// the Moon (a daytime moon in the hook; it goes dark after the Sun)
const moonTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ecebe4'; g.fillRect(0, 0, 128, 128); for (const [x, y, r] of [[45, 40, 22], [75, 60, 18], [55, 80, 15], [90, 35, 10]]) { g.fillStyle = 'rgba(95,100,115,.4)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const skyMoon = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ map: moonTex, color: new THREE.Color(1.6, 1.6, 1.55), fog: false, transparent: true }));
city.add(skyMoon);
const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xbfd0ff, blending: THREE.AdditiveBlending, transparent: true, fog: false, depthWrite: false }));
city.add(moonGlow);

const hemi = new THREE.HemisphereLight(0x8090ff, 0x2a2430, 0.6);
const sunLight = new THREE.DirectionalLight(0xfff0dc, 2.4);
sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
Object.assign(sunLight.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 50, far: 1200 });
sunLight.shadow.bias = -0.0005;
const flashlight = new THREE.SpotLight(0xfff2d8, 0, 90, d2r(22), 0.5, 1.2);
city.add(hemi, sunLight, sunLight.target, flashlight, flashlight.target);

const snowable = [];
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
    if (rand() < 0.5) { ge.fillStyle = `hsl(${35 + rand() * 15},90%,${55 + rand() * 20}%)`; ge.fillRect(x, y, 8, 10); }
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
  const mat = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0.2 });
  bMats.push(mat);
  addBox(city, mat, w, h, d, x, h / 2, z);
  addBox(city, roofMats[roofIdx], w + 0.6, 0.8, d + 0.6, x, h + 0.4, z);
  if (rand() < 0.6) addBox(city, roofMats[roofIdx], w * 0.35, 3, d * 0.35, x + (rand() - 0.5) * w * 0.4, h + 2, z + (rand() - 0.5) * d * 0.4);
}
const ROOF = { x: 0, z: -40, w: 26, d: 22, h: 30 };
building(ROOF.x, ROOF.z, ROOF.w, ROOF.d, ROOF.h, 1);
const roofTop = ROOF.h + 0.8;
const parapet = snowMat(new THREE.MeshLambertMaterial({ color: 0x77767c }));
for (const [sx, sz, x, z] of [[ROOF.w, 0.4, 0, ROOF.d / 2], [0.4, ROOF.d, -ROOF.w / 2, 0], [0.4, ROOF.d, ROOF.w / 2, 0]]) addBox(city, parapet, sx, 1.1, sz, ROOF.x + x, roofTop + 0.55, ROOF.z + z);
addBox(city, new THREE.MeshLambertMaterial({ color: 0x9aa0a8 }), 3, 2.2, 2, ROOF.x - 8, roofTop + 1.1, ROOF.z - 6);
// rooftop pool deck: towel, umbrella, cooler
addBox(city, new THREE.MeshLambertMaterial({ color: 0x3fb6e8 }), 7, 0.3, 4, ROOF.x + 7, roofTop + 0.15, ROOF.z + 1);
const umbrella = new THREE.Group(); umbrella.position.set(ROOF.x + 3.4, roofTop, ROOF.z + 0.4); city.add(umbrella);
addBox(umbrella, new THREE.MeshLambertMaterial({ color: 0xdddddd }), 0.12, 2.6, 0.12, 0, 1.3, 0);
for (let i = 0; i < 8; i++) { const seg = addBox(umbrella, new THREE.MeshLambertMaterial({ color: i % 2 ? 0xffffff : 0xff4f5e }), 1.3, 0.12, 0.7, 0, 2.6, 0); seg.position.set(Math.cos(i * Math.PI / 4) * 0.62, 2.55, Math.sin(i * Math.PI / 4) * 0.62); seg.rotation.y = -i * Math.PI / 4; seg.rotation.z = 0; }
const chair = new THREE.Group(); chair.position.set(ROOF.x + 0.5, roofTop, ROOF.z + 3.5); city.add(chair);
const chairMat = new THREE.MeshLambertMaterial({ color: 0xffc53d });
addBox(chair, chairMat, 0.8, 0.12, 1.4, 0, 0.45, 0.35); addBox(chair, chairMat, 0.8, 0.12, 1.0, 0, 0.85, -0.65).rotation.x = 0.85;
for (const [x, z] of [[-0.35, 0.95], [0.35, 0.95], [-0.35, -0.4], [0.35, -0.4]]) addBox(chair, new THREE.MeshLambertMaterial({ color: 0xdddddd }), 0.06, 0.45, 0.06, x, 0.22, z);
const BL = 40, ROAD = 10;
for (let i = -6; i <= 6; i++) for (let j = -5; j <= 9; j++) {
  const cx = i * BL, cz = j * BL, inner = BL - ROAD;
  addBox(city, walkMat, inner + 3, 0.25, inner + 3, cx, 0.12, cz, false).receiveShadow = true;
  for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = cx + ox * inner / 4, z = cz + oz * inner / 4;
    if (Math.abs(x - ROOF.x) < 22 && Math.abs(z - ROOF.z) < 20) continue;
    if (rand() < 0.08) continue;
    let h = 12 + rand() * (24 + Math.abs(j) * 8);
    if (Math.abs(x) < 90 && z > ROOF.z + 8 && z < 220) h = 5 + rand() * 9;
    const w = inner / 2 - 2 - rand() * 3;
    building(x, z, w, w, h);
  }
}
for (const [x, z, h] of [[-150, -160, 170], [130, -200, 210], [210, 60, 120], [-220, 120, 150]]) building(x, z, 26, 26, h, 2);
const lampHead = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.0) });
const poleMat = new THREE.MeshLambertMaterial({ color: 0x30323c });
for (let z = -20; z <= 200; z += 22) for (const dx of [-5.4, 5.4]) { addBox(city, poleMat, 0.25, 6, 0.25, 20 + dx, 3, z + (dx > 0 ? 11 : 0)); addBox(city, lampHead, 0.9, 0.35, 0.9, 20 + dx, 6.1, z + (dx > 0 ? 11 : 0), false); }
const carMats = [];
for (let k = 0; k < 10; k++) {
  const g = new THREE.Group(); const col = [0xe8453c, 0x3b82f6, 0xf2f2f5, 0xffc21a, 0x22c55e][k % 5];
  const m = snowMat(new THREE.MeshLambertMaterial({ color: col })); carMats.push(m);
  addBox(g, m, 1.9, 0.9, 4.2, 0, 0.75, 0); addBox(g, new THREE.MeshLambertMaterial({ color: 0x223040 }), 1.7, 0.7, 2.2, 0, 1.5, -0.2);
  g.position.set(20 + (k % 2 ? 3.6 : -3.6), 0, 10 + k * 17 + hash(k, 3) * 6); city.add(g);
}
function person(shirtCol, skinCol, x, y, z, ry) {
  const g = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: shirtCol }), pants = new THREE.MeshLambertMaterial({ color: 0x23284a }), sk = new THREE.MeshLambertMaterial({ color: skinCol });
  const legL = new THREE.Group(); legL.position.set(-0.13, 0.85, 0); addBox(legL, pants, 0.24, 0.85, 0.28, 0, -0.42, 0); g.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.13, 0.85, 0); addBox(legR, pants, 0.24, 0.85, 0.28, 0, -0.42, 0); g.add(legR);
  const body = addBox(g, shirt, 0.6, 0.72, 0.34, 0, 1.2, 0);
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); g.add(head);
  addBox(head, sk, 0.42, 0.42, 0.42, 0, 0.22, 0);
  const eye = new THREE.MeshBasicMaterial({ color: 0x15151f });
  addBox(head, eye, 0.07, 0.09, 0.02, 0.1, 0.26, 0.215, false); addBox(head, eye, 0.07, 0.09, 0.02, -0.1, 0.26, 0.215, false);
  const mouth = addBox(head, eye, 0.14, 0.03, 0.02, 0, 0.11, 0.215, false);
  const armL = new THREE.Group(); armL.position.set(-0.38, 1.5, 0); addBox(armL, shirt, 0.17, 0.66, 0.2, 0, -0.3, 0); addBox(armL, sk, 0.15, 0.14, 0.18, 0, -0.68, 0); g.add(armL);
  const armR = new THREE.Group(); armR.position.set(0.38, 1.5, 0); addBox(armR, shirt, 0.17, 0.66, 0.2, 0, -0.3, 0); addBox(armR, sk, 0.15, 0.14, 0.18, 0, -0.68, 0); g.add(armR);
  g.position.set(x, y, z); g.rotation.y = ry; city.add(g);
  return { g, head, armL, armR, legL, legR, mouth, body };
}
const dave = person(0xe23b3b, 0xd79a6a, 0, 0, 0, 0);
addBox(dave.head, new THREE.MeshLambertMaterial({ color: 0x3a2416 }), 0.46, 0.12, 0.46, 0, 0.47, 0);
const shades = new THREE.Group(); dave.head.add(shades);
addBox(shades, new THREE.MeshBasicMaterial({ color: 0x0b0b12 }), 0.4, 0.1, 0.03, 0, 0.27, 0.225, false);
const drink = new THREE.Group(); dave.armR.add(drink); drink.position.set(0, -0.78, 0.1);
addBox(drink, new THREE.MeshLambertMaterial({ color: 0xff8a3d, emissive: 0x331100 }), 0.14, 0.2, 0.14, 0, 0, 0, false);
addBox(drink, new THREE.MeshLambertMaterial({ color: 0x5ee08a }), 0.03, 0.18, 0.03, 0.03, 0.16, 0, false);
const torch = new THREE.Group(); dave.armL.add(torch); torch.position.set(0, -0.78, 0.12);
addBox(torch, new THREE.MeshLambertMaterial({ color: 0x30323c }), 0.08, 0.08, 0.3, 0, 0, 0.1, false);
addBox(torch, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.4) }), 0.07, 0.07, 0.02, 0, 0, 0.26, false);
const blanketMat = new THREE.MeshLambertMaterial({ color: 0x5b6ee1 });
const blanketDave = addBox(dave.g, blanketMat, 0.85, 1.2, 0.55, 0, 1.0, -0.02);
const walkers = [];
for (let i = 0; i < 9; i++) {
  const p = person(new THREE.Color().setHSL(hash(i, 3), 0.6, 0.5), [0xc68a5a, 0x8d5a3b, 0xe8b58c, 0x5c3a28][i % 4], 0, 0.25, 0, 0);
  walkers.push({ p, x: 20 + (i % 2 ? 7.2 : -7.2) + (hash(i, 1) - 0.5), z: 2 + i * 9 + hash(i, 2) * 5, ry: Math.PI + (hash(i, 4) - 0.5) * 0.8 });
}
// frost particles
const SNOW_N = 1600;
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SNOW_N * 3), 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xdfefff, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false }));
city.add(snow);

// THE PARK (far from the city, at PX)
const PX = 6000;
const grassMat = new THREE.MeshLambertMaterial({ color: 0x2c5a2a });
addBox(city, grassMat, 400, 1, 400, PX, -0.5, 0, false).receiveShadow = true;
const plants = []; // small plants that die
const plantMat = (c) => new THREE.MeshLambertMaterial({ color: c });
for (let i = 0; i < 70; i++) {
  const g = new THREE.Group(); const x = PX + (hash(i, 1) - 0.5) * 60, z = 6 + hash(i, 2) * 50;
  if (Math.abs(x - PX - 9) < 6 && z > 20 && z < 34) continue;
  g.position.set(x, 0, z); city.add(g);
  const kind = i % 3;
  const mats = [];
  if (kind === 0) { const m = plantMat(0x4caf50); mats.push(m); addBox(g, m, 1.6, 1.2, 1.6, 0, 0.6, 0); addBox(g, m, 1.1, 0.8, 1.1, 0.2, 1.4, 0.1); } // bush
  else if (kind === 1) { const m = plantMat(0x5ec850); mats.push(m); addBox(g, m, 0.12, 0.9, 0.12, 0, 0.45, 0); const f = plantMat([0xff4f9a, 0xffc53d, 0xb18cff][i % 3]); mats.push(f); addBox(g, f, 0.4, 0.3, 0.4, 0, 1.0, 0); } // flower
  else { const m = plantMat(0x6dbb3a); mats.push(m); for (let k = 0; k < 4; k++) addBox(g, m, 0.12, 0.6 + k * 0.1, 0.12, (k - 1.5) * 0.16, 0.3, 0); } // grass tuft
  plants.push({ g, mats, c0: mats.map((m) => m.color.clone()), k: kind, ph: hash(i, 3) });
}
// small trees
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group(); g.position.set(PX - 26 + i * 9 + (i > 2 ? 12 : 0), 0, 44 + hash(i, 5) * 10); city.add(g);
  addBox(g, new THREE.MeshLambertMaterial({ color: 0x5a3f2c }), 0.5, 3, 0.5, 0, 1.5, 0);
  const m = plantMat(0x3f9a3a); addBox(g, m, 3, 2.6, 3, 0, 4, 0);
  plants.push({ g, mats: [m], c0: [m.color.clone()], k: 3, ph: hash(i, 6) });
}
// the big tree (survives)
const bigTree = new THREE.Group(); bigTree.position.set(PX + 9, 0, 27); city.add(bigTree);
addBox(bigTree, new THREE.MeshLambertMaterial({ color: 0x5a3f2c }), 2.2, 11, 2.2, 0, 5.5, 0);
for (const [x, y, z, s] of [[0, 13, 0, 9], [-4, 11, 1, 6], [4, 11.5, -1, 6.5], [0, 16, 0, 6], [2, 12, 4, 5], [-2, 12, -4, 5]]) addBox(bigTree, new THREE.MeshLambertMaterial({ color: 0x2f7d32 }), s, s * 0.8, s, x, y, z);
const parkLamps = [];
for (const [x, z] of [[-14, 18], [20, 12], [-4, 40]]) {
  addBox(city, poleMat, 0.25, 6, 0.25, PX + x, 3, z); addBox(city, lampHead, 0.9, 0.35, 0.9, PX + x, 6.1, z, false);
  const pl = new THREE.PointLight(0xffd9a0, 0, 60, 1.4); pl.position.set(PX + x, 5.6, z); city.add(pl); parkLamps.push(pl);
}
const leafGeo = new THREE.BufferGeometry(); leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(400 * 3), 3));
const leaves = new THREE.Points(leafGeo, new THREE.PointsMaterial({ color: 0x9a7a3a, size: 5, sizeAttenuation: false, transparent: true, depthWrite: false })); city.add(leaves);

const DAY = { top: [0.08, 0.22, 0.6], mid: [0.28, 0.48, 0.84], hor: [0.68, 0.78, 0.92] };
const NIGHT = { top: [0.0, 0.0, 0.0], mid: [0.002, 0.003, 0.008], hor: [0.01, 0.012, 0.022] };
const setSky = (A) => ['top', 'mid', 'hor'].forEach((s) => skyU[s].value.setRGB(...A[s]));
const dirAt = (az, el) => new THREE.Vector3(Math.sin(d2r(az)) * Math.cos(d2r(el)), Math.sin(d2r(el)), Math.cos(d2r(az)) * Math.cos(d2r(el))); // az 0 = south, 90 = east
const SUN_DIR = dirAt(46, 21);
const MOON_DIR = dirAt(-6, 40);

// =====================================================================
// SPACE (the Sun at the origin; Earth's orbit radius = 100 in the diagram)
// =====================================================================
const space = new THREE.Scene();
const scam = new THREE.PerspectiveCamera(45, W / H, 0.1, 30000);
{
  const pos = []; for (let i = 0; i < 7000; i++) { const v = new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(12000); pos.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  space.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false })));
}
const SUN_R = 12;
const sunU = { tm: { value: 0 }, gain: { value: 1 } };
const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_R, 96, 48), new THREE.ShaderMaterial({
  uniforms: sunU,
  vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: `uniform float tm, gain; varying vec3 vP; varying vec3 vN; varying vec3 vV; ${NOISE_GLSL}
    void main(){ vec3 p = normalize(vP);
      float g = fb(p * 9. + vec3(tm * 0.15, 0., tm * 0.1)); float cells = fb(p * 26. - tm * 0.2);
      float mu = max(dot(normalize(vN), normalize(vV)), 0.);
      vec3 c = mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.85, 0.45), smoothstep(0.35, 0.75, g * 0.7 + cells * 0.5));
      c *= (0.55 + 0.45 * pow(mu, 0.5)) * 1.25 * gain;
      gl_FragColor = vec4(c, 1.); }`,
}));
space.add(sun);
const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb060, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
corona.scale.set(SUN_R * 5.5, SUN_R * 5.5, 1); space.add(corona);
const corona2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff7a30, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
corona2.scale.set(SUN_R * 12, SUN_R * 12, 1); space.add(corona2);
const shock = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.2, 1.6), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
space.add(shock);
// the light field in the orbital plane: sunlight outside the expanding dark sphere
const fieldU = { rDark: { value: 0 }, amt: { value: 1 } };
const field = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: fieldU,
  vertexShader: 'varying vec2 vp; void main(){ vp = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float rDark, amt; varying vec2 vp;
    void main(){ float r = length(vp); float a = atan(vp.y, vp.x);
      float glow = 9. / (r + 9.) * 0.55 * smoothstep(rDark - 0.6, rDark + 0.6, r) * smoothstep(420., 250., r);
      float edge = exp(-pow((r - rDark) / 1.6, 2.)) * step(0.5, rDark);
      float dash = step(0.5, fract(a * 40. / 6.2832));
      vec3 c = vec3(1., .78, .4) * glow + vec3(1.6, 1.3, .7) * edge * 1.4 + vec3(.3, .9, 1.4) * exp(-pow((r - rDark - 3.) / 0.9, 2.)) * dash * step(0.5, rDark);
      gl_FragColor = vec4(c * amt, 1.); }`,
}));
field.position.y = -0.6; space.add(field);
const orbitLine = new THREE.Mesh(new THREE.RingGeometry(99.6, 100.4, 256).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8890b0, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
space.add(orbitLine);
const pathLine = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.7, 0.5), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
space.add(pathLine);
const ghostSun = new THREE.Mesh(new THREE.RingGeometry(SUN_R * 0.95, SUN_R * 1.05, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a4e, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
space.add(ghostSun);
// Earth
function earthTexture() {
  const w = 1024, h = 512; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = i / w * Math.PI * 2, lat = (0.5 - j / h) * Math.PI;
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const n = fbm(x * 1.8 + 5, y * 1.8 + 1, z * 1.8 + 3, 5);
    const cl = clamp01((fbm(x * 3 + 20, y * 6 + 7, z * 3 + 11) - 0.5) * 3.5);
    let r, gg, b;
    if (Math.abs(y) > 0.88 + (n - 0.5) * 0.1) { r = 235; gg = 240; b = 250; }
    else if (n > 0.53) { const m = clamp01((n - 0.53) * 5); r = 70 + m * 90; gg = 125 + m * 25; b = 60; }
    else { const d = clamp01((0.53 - n) * 5); r = 20 - d * 10; gg = 75 - d * 30; b = 155 - d * 35; }
    img.data.set([lerp(r, 245, cl), lerp(gg, 248, cl), lerp(b, 255, cl), 255], (j * w + i) * 4);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const earthU = { map: { value: earthTexture() }, sunPos: { value: new THREE.Vector3() }, lit: { value: 1 }, ice: { value: 0 }, amb: { value: 0.03 } };
const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.ShaderMaterial({
  uniforms: earthU,
  vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){ vUv = uv; vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xyz; gl_Position = projectionMatrix*viewMatrix*wp; }',
  fragmentShader: `uniform sampler2D map; uniform vec3 sunPos; uniform float lit, ice, amb; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vO; ${NOISE_GLSL}
    void main(){ vec3 c = texture2D(map, vUv).rgb;
      float fr = fb(vO * 6.); float iceK = smoothstep(0.0, 1.0, ice * 1.4 - (0.4 - abs(vO.y)) * 0.6 + (fr - 0.5) * 0.6);
      c = mix(c, mix(vec3(0.78, 0.88, 0.98), vec3(0.95, 0.98, 1.0), fr), clamp(iceK, 0., 1.));
      vec3 n = normalize(vN); float d = dot(n, normalize(sunPos - vW));
      float l = smoothstep(-0.1, 0.2, d) * (0.3 + 0.7 * max(d, 0.)) * lit;
      float rim = pow(1. - max(dot(n, normalize(cameraPosition - vW)), 0.), 3.);
      gl_FragColor = vec4(c * (amb + l) + vec3(0.2, 0.35, 0.6) * rim * amb * 3., 1.); }`,
}));
space.add(earth);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.08, 64, 32), new THREE.ShaderMaterial({
  transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, uniforms: { k: { value: 1 } },
  vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); v = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform float k; varying vec3 n; varying vec3 v; void main(){ float f = pow(1. - abs(dot(n, v)), 2.5); gl_FragColor = vec4(0.35,0.6,1.0,1.) * f * 1.5 * k; }',
}));
earth.add(atmo);
const earthGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x6aa8ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
space.add(earthGlow);

// =====================================================================
// SEA CUTAWAY (frozen ocean, a vent on the floor)
// =====================================================================
const sea = new THREE.Scene();
sea.background = new THREE.Color(0x03101f); sea.fog = new THREE.FogExp2(0x062040, 0.006);
const seaCam = new THREE.PerspectiveCamera(50, W / H, 0.1, 2000);
const seaHemi = new THREE.HemisphereLight(0x8aa8ff, 0x202030, 1.2); sea.add(seaHemi);
const seaKey = new THREE.DirectionalLight(0xbfd6ff, 1.4); seaKey.position.set(-30, 60, 40); sea.add(seaKey);
const ventLight = new THREE.PointLight(0xff7a30, 0, 80, 1.2); ventLight.position.set(6, -52, 4); sea.add(ventLight);
const SEA_W = 60, SEA_D = 24, ICE_MAX = 10;
const water = new THREE.Mesh(box, new THREE.MeshPhongMaterial({ color: 0x0b3a6e, transparent: true, opacity: 0.28, depthWrite: false, shininess: 60, emissive: 0x0a2a55 }));
water.scale.set(SEA_W, 60, SEA_D); water.position.set(0, -30, 0); sea.add(water);
const iceSlab = new THREE.Mesh(box, new THREE.MeshPhongMaterial({ color: 0xcfeaff, emissive: 0x4a7aa0, shininess: 90, transparent: true, opacity: 0.96 }));
sea.add(iceSlab);
const iceCrack = [];
for (let i = 0; i < 10; i++) { const m = addBox(sea, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }), 0.15, 1, 0.15, -SEA_W / 2 + 4 + i * 5.8, 0, SEA_D / 2 + 0.05, false); iceCrack.push(m); }
const floorMat = new THREE.MeshLambertMaterial({ color: 0x2a2a34, flatShading: true });
addBox(sea, floorMat, SEA_W, 6, SEA_D, 0, -63, 0);
for (let i = 0; i < 18; i++) addBox(sea, floorMat, 2 + hash(i, 1) * 4, 1 + hash(i, 2) * 3, 2 + hash(i, 3) * 4, -SEA_W / 2 + 3 + i * 3.2, -60 + hash(i, 4), (hash(i, 5) - 0.5) * 16);
// black smoker vent
const vent = new THREE.Group(); vent.position.set(6, -60, 2); sea.add(vent);
const ventMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1f, flatShading: true });
addBox(vent, ventMat, 4, 3, 4, 0, 1.5, 0); addBox(vent, ventMat, 2.8, 3, 2.8, 0.2, 4.5, 0); addBox(vent, ventMat, 1.8, 3, 1.8, -0.1, 7.5, 0.1);
const ventTop = addBox(vent, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.2, 0.3) }), 1.3, 0.3, 1.3, -0.1, 9.1, 0.1, false);
for (let i = 0; i < 9; i++) { // tube worms
  const a = i / 9 * Math.PI * 2, r = 3.4 + hash(i, 8);
  const w = addBox(vent, new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }), 0.3, 1.6 + hash(i, 9), 0.3, Math.cos(a) * r, 0.9, Math.sin(a) * r);
  addBox(vent, new THREE.MeshLambertMaterial({ color: 0xe8364f, emissive: 0x400808 }), 0.45, 0.45, 0.45, w.position.x, w.position.y + w.scale.y / 2 + 0.15, w.position.z);
}
const PLUME_N = 500;
const plumeGeo = new THREE.BufferGeometry(); plumeGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(PLUME_N * 3), 3));
const plume = new THREE.Points(plumeGeo, new THREE.PointsMaterial({ color: 0x3a3440, size: 9, sizeAttenuation: false, transparent: true, opacity: 0.6, depthWrite: false }));
sea.add(plume);
const shimmerGeo = new THREE.BufferGeometry(); shimmerGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(300 * 3), 3));
const shimmer = new THREE.Points(shimmerGeo, new THREE.PointsMaterial({ color: new THREE.Color(1.2, 0.6, 0.25), size: 3, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
sea.add(shimmer);
const fish = [];
for (let i = 0; i < 6; i++) { const g = new THREE.Group(); addBox(g, new THREE.MeshLambertMaterial({ color: 0x8aa0c8, emissive: 0x101830 }), 1.4, 0.6, 0.4, 0, 0, 0, false); addBox(g, new THREE.MeshLambertMaterial({ color: 0x6a80a8 }), 0.4, 0.7, 0.1, -0.9, 0, 0, false); sea.add(g); fish.push(g); }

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
  el.style.left = `${(v3.x * 0.5 + 0.5) * W + dx}px`; el.style.top = `${(-v3.y * 0.5 + 0.5) * H + dy}px`;
  el.style.opacity = v3.z < 1 ? vis : 0;
}
const shake = (t, amt, f = 23) => [amt * (Math.sin(t * f) + 0.5 * Math.sin(t * f * 2.3 + 1)), amt * (Math.cos(t * f * 1.1) + 0.5 * Math.sin(t * f * 1.9))];
const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF THE <span class="y">SUN VANISHED?</span>'],
  [T.nothing, '1 · <span class="y">THE 8-MINUTE DELAY</span>'],
  [T.dark, '2 · <span class="y">LIGHTS OUT</span>'],
  [T.week, '3 · <span class="blue">THE BIG FREEZE</span>'],
  [T.end, 'BACK TO <span class="y">REALITY</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;

// Earth's orbital angle in the diagram (visual speed)
const aE = (t) => -1.95 + t * 0.045;
const ePos = (a) => new THREE.Vector3(Math.cos(a) * 100, 0, Math.sin(a) * 100);
function earthDiagram(t) {
  // on the circle until the dark front arrives, then a straight line along the tangent
  if (t < ARRIVE) return ePos(aE(t));
  const a = aE(ARRIVE), p = ePos(a), tan = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
  return p.addScaledVector(tan, (t - ARRIVE) * 100 * 0.045);
}

window.renderAt = (t) => {
  for (const id of ['tagSun', 'tagFront', 'tagEarth', 'tagSpot', 'tagSpeed', 'tagTree', 'tagIce', 'tagWater', 'tagVent', 'tagSunNow']) $(id).style.opacity = 0;
  $('flash').style.opacity = 0; $('note').style.opacity = 0;
  bloom.strength = 0.5;
  const inSpace = (t < T.nothing) || (t >= T.light && t < T.dark) || (t >= T.fly && t < T.week) || (t >= T.year && t < T.oceans);
  const inSea = t >= T.oceans && t < T.end;

  if (inSea) {
    // ======================= SEA CUTAWAY =======================
    rp.scene = sea; rp.camera = seaCam; renderer.toneMappingExposure = 1.1; bloom.strength = 0.7;
    const iceK = ease(sub(t, T.oceans, T.blanket));
    iceSlab.scale.set(SEA_W + 0.4, Math.max(0.05, ICE_MAX * iceK), SEA_D + 0.4); iceSlab.position.set(0, -ICE_MAX * iceK / 2 + 0.2, 0);
    iceCrack.forEach((c, i) => { c.scale.y = ICE_MAX * iceK * (0.4 + 0.5 * hash(i, 3)); c.position.y = -c.scale.y / 2; c.material.opacity = 0.5 * iceK; });
    const k = ease(sub(t, T.oceans, T.near + 0.3)), k2 = ease(sub(t, T.near - 0.2, T.end));
    seaCam.position.set(lerp(-4, 10, k2), lerp(-22, -44, k2) + lerp(2, 0, k), lerp(84, 30, k2));
    seaCam.lookAt(lerp(0, 6, k2), lerp(-26, -50, k2), 0); seaCam.fov = 50; seaCam.updateProjectionMatrix();
    ventLight.intensity = 300 * smooth(T.near - 0.3, T.near + 0.4, t) + 60;
    const pa = plumeGeo.attributes.position;
    for (let i = 0; i < PLUME_N; i++) { const u = (t * 0.25 + hash(i, 1)) % 1; const a = hash(i, 2) * 6.28; const r = 0.4 + u * 5 * hash(i, 3); pa.setXYZ(i, 6 - 0.1 + Math.cos(a) * r + u * 3, -50.6 + u * 30, 2.1 + Math.sin(a) * r); }
    pa.needsUpdate = true;
    const sa = shimmerGeo.attributes.position;
    for (let i = 0; i < 300; i++) { const u = (t * 0.4 + hash(i, 11)) % 1; sa.setXYZ(i, 6 + (hash(i, 12) - 0.5) * 14, -58 + u * 22, 2 + (hash(i, 13) - 0.5) * 10); }
    sa.needsUpdate = true; shimmer.material.opacity = 0.7;
    fish.forEach((f, i) => { const u = (t * 0.06 + hash(i, 21)) % 1; f.position.set(-SEA_W / 2 + u * SEA_W, -40 + i * 3 + Math.sin(t + i) * 0.8, -4 + i * 1.5); });
    placeTag($('tagIce'), new THREE.Vector3(-10, -ICE_MAX * iceK / 2, SEA_D / 2), smooth(T.blanket - 0.6, T.blanket - 0.2, t) * (1 - smooth(T.near + 0.6, T.near + 1, t)), seaCam, 20, 0);
    placeTag($('tagWater'), new THREE.Vector3(-16, -30, SEA_D / 2), smooth(T.blanket, T.blanket + 0.3, t), seaCam, -60, 0);
    placeTag($('tagVent'), new THREE.Vector3(6, -48, 2), smooth(T.near + 0.6, T.near + 0.9, t), seaCam, -150, -120);
  } else if (inSpace) {
    // ======================= SPACE =======================
    rp.scene = space; rp.camera = scam; renderer.toneMappingExposure = 1.0; bloom.strength = 0.8;
    sunU.tm.value = t;
    const gone = smooth(T.vanish, T.vanish + 0.28, t);
    const sunVis = 1 - gone;
    sun.visible = corona.visible = corona2.visible = sunVis > 0.001;
    sun.scale.setScalar(Math.max(0.001, lerp(1, 0.02, gone) * (1 + 0.25 * Math.sin(clamp01((t - T.vanish) / 0.12) * Math.PI))));
    sunU.gain.value = 1 + 2.5 * Math.sin(clamp01((t - T.vanish) / 0.28) * Math.PI);
    corona.material.opacity = 0.7 * sunVis; corona2.material.opacity = 0.3 * sunVis;
    const sk = sub(t, T.vanish + 0.1, T.vanish + 1.2);
    shock.visible = sk > 0 && sk < 1; shock.scale.setScalar(lerp(SUN_R, SUN_R * 9, ease(sk))); shock.material.opacity = 1 - sk;
    const rDark = 100 * clamp01((t - T.vanish) / (ARRIVE - T.vanish));
    fieldU.rDark.value = rDark;
    const sc = scam; sc.up.set(0, 1, 0);
    const E = earthDiagram(t);
    earth.position.copy(E); earth.rotation.y = t * 0.3;
    earthU.sunPos.value.set(0, 0, 0);
    earthU.lit.value = t < ARRIVE ? 1 : 0; earthU.ice.value = 0; earthU.amb.value = 0.03; atmo.material.uniforms.k.value = t < ARRIVE ? 1 : 0.25;
    earthGlow.visible = false; field.visible = true; orbitLine.visible = true; pathLine.visible = false; ghostSun.visible = false;
    fieldU.amt.value = 1;
    let es = 4;
    if (t < T.nothing) {
      // HOOK: face to face with the Sun… gone.
      const k = ease(sub(t, 0, T.nothing));
      sc.position.set(lerp(-14, -8, k), lerp(22, 16, k), lerp(150, 120, k)); sc.lookAt(0, lerp(-6, -3, k), 0); sc.fov = 45;
      field.visible = false; orbitLine.visible = false; earth.visible = false;
      $('flash').style.opacity = 0.85 * (1 - sub(t, T.vanish + 0.05, T.vanish + 0.35)) * (t > T.vanish + 0.05 ? 1 : 0);
      if (t > T.vanish) { const [x, y] = shake(t, 0.8 * (1 - sub(t, T.vanish, T.vanish + 1))); sc.position.x += x; sc.position.y += y; }
    } else if (t < T.dark) {
      // LIGHT + GRAVITY: top-down diagram. The dark front races out; Earth is still sunny.
      earth.visible = true;
      const isGrav = t >= T.gravity;
      const k = isGrav ? ease(sub(t, T.gravity, T.dark)) : ease(sub(t, T.light, T.gravity));
      if (!isGrav) {
        sc.position.set(lerp(0, 15, k), lerp(470, 340, k), lerp(200, 120, k)); sc.lookAt(lerp(0, 15, k), 0, lerp(20, -10, k));
      } else {
        sc.position.set(lerp(15, 0, k), lerp(360, 460, k), lerp(130, 190, k)); sc.lookAt(lerp(15, 0, k), 0, lerp(-10, 20, k));
      }
      sc.fov = 50; es = 11;
      ghostSun.visible = true; ghostSun.material.opacity = 0.7 + 0.3 * Math.sin(t * 5);
      placeTag($('tagSun'), new THREE.Vector3(-SUN_R, 0, -SUN_R), smooth(T.light + 0.2, T.light + 0.5, t) * (isGrav ? 0 : 1), sc, -260, -60);
      const fa = Math.PI / 2;
      placeTag($('tagFront'), new THREE.Vector3(Math.cos(fa) * rDark, 0, Math.sin(fa) * rDark), smooth(T.eight, T.eight + 0.3, t) * (1 - smooth(T.gravity - 0.3, T.gravity, t)), sc, -370, 14);
      placeTag($('tagEarth'), E.clone().add(new THREE.Vector3(0, 0, 10)), smooth(T.left - 0.3, T.left, t) * (isGrav ? 0 : 1), sc, -150, 50);
      placeTag($('tagSpot'), new THREE.Vector3(0, 0, SUN_R + 4), smooth(T.empty - 0.1, T.empty + 0.2, t), sc, -110, 40);
      $('note').style.opacity = 1;
      // the "gravity" line: Earth's trail around the empty spot
      orbitLine.material.opacity = isGrav ? 0.5 + 0.4 * Math.sin(t * 4) : 0.5;
    } else if (t < T.week) {
      // FLY: straight line at 30 km/s
      earth.visible = true; ghostSun.visible = true; ghostSun.material.opacity = 0.5;
      field.visible = false;
      const k = ease(sub(t, T.fly, T.week));
      const tt = lerp(ARRIVE - 1.0, ARRIVE + 14, ease(sub(t, T.fly, T.week)));
      const Ef = earthDiagram(tt); earth.position.copy(Ef);
      earthU.lit.value = 0; earthU.amb.value = 0.14; atmo.material.uniforms.k.value = 0.3;
      const a = aE(ARRIVE), P = ePos(a), tan = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      if (tt > ARRIVE) {
        pathLine.visible = true; const len = (tt - ARRIVE) * 4.5;
        pathLine.scale.set(1.4, 1, len); pathLine.position.copy(P).addScaledVector(tan, len / 2); pathLine.rotation.y = Math.atan2(tan.x, tan.z);
        pathLine.material.opacity = 0.9;
      }
      sc.position.copy(Ef).add(new THREE.Vector3(lerp(60, 30, k), lerp(160, 120, k), lerp(140, 110, k))); sc.lookAt(Ef.clone().add(new THREE.Vector3(0, 0, 25))); sc.fov = 50; es = 6;
      placeTag($('tagSpeed'), Ef.clone().add(new THREE.Vector3(0, 0, 8)), smooth(T.thirty - 0.1, T.thirty + 0.2, t), sc, -120, 60);
      $('note').style.opacity = 1;
    } else {
      // YEAR: frozen Earth, lit only by starlight
      earth.visible = true; field.visible = false; orbitLine.visible = false;
      earth.position.set(5000, 0, 0); es = 10;
      earthU.lit.value = 0.35; earthU.sunPos.value.set(4700, 150, 250); earthU.amb.value = 0.14; earthU.ice.value = lerp(0.3, 0.72, ease(sub(t, T.year, T.minus + 0.5)));
      atmo.material.uniforms.k.value = 0.15;
      const k = ease(sub(t, T.year, T.oceans));
      sc.position.set(5000 + lerp(14, 6, k), lerp(16, 10, k), lerp(78, 64, k)); sc.lookAt(5000, lerp(-6, -4, k), 0); sc.fov = 45;
    }
    earth.scale.setScalar(es);
    sc.updateProjectionMatrix();
  } else {
    // ======================= CITY =======================
    rp.scene = city; rp.camera = cam; cam.up.set(0, 1, 0);
    snow.visible = false; leaves.visible = false; flashlight.intensity = 0; parkLamps.forEach((l) => { l.intensity = 0; });
    for (const w of walkers) w.p.g.visible = false;
    dave.g.visible = true; shades.visible = true; drink.visible = false; torch.visible = false; blanketDave.visible = false;
    dave.g.position.set(ROOF.x + 0.5, roofTop + 0.5, ROOF.z + 3.3); dave.g.rotation.set(-1.05, 0, 0);
    dave.head.rotation.set(0.6, 0, 0); dave.armL.rotation.set(0, 0, 0.2); dave.armR.rotation.set(0, 0, 0); dave.legL.rotation.set(-0.5, 0, 0); dave.legR.rotation.set(-0.5, 0, 0);
    dave.mouth.scale.set(0.14, 0.03, 0.02);
    let mode = 'day';
    const pos = new THREE.Vector3(), look = new THREE.Vector3(); let fov = 60;
    if (t < T.light || (t >= T.end)) {
      // sunbathing on the roof, the timer ticking (or, at the end, back to reality)
      const isEnd = t >= T.end;
      const k = isEnd ? ease(sub(t, T.end, DURATION)) : ease(sub(t, T.nothing, T.light));
      const up = isEnd ? ease(sub(t, T.outro - 0.3, DURATION)) : 0;
      const D = dave.g.position;
      pos.set(D.x - 5.6 + k * 0.8, D.y + 2.3 - k * 0.2, D.z - 4.6 + k * 0.7);
      look.copy(pos).add(dirAt(lerp(50, 47, k), lerp(0, 18, up)).multiplyScalar(100));
      fov = 70; drink.visible = true;
      dave.armR.rotation.set(-1.0 - 0.25 * Math.max(0, Math.sin(t * 1.6)), 0, 0);
    } else if (t < T.moon) {
      // "Then, all at once..." → DARKNESS (same rooftop, closer, facing the sun)
      const k = ease(sub(t, T.dark, T.darkness));
      const D = dave.g.position;
      pos.set(D.x - 4.4 + k * 0.6, D.y + 1.9, D.z - 3.6 + k * 0.5);
      look.copy(pos).add(dirAt(50, 1).multiplyScalar(100));
      fov = lerp(70, 64, k); drink.visible = true;
      if (t >= ARRIVE) {
        mode = 'night';
        const s = sub(t, ARRIVE, ARRIVE + 0.6);
        dave.g.rotation.x = lerp(-1.05, -0.35, ease(sub(t, ARRIVE + 0.25, ARRIVE + 0.6))); dave.legL.rotation.x = dave.legR.rotation.x = lerp(-0.5, -1.2, s);
        dave.head.rotation.x = lerp(0.6, 0.1, s); shades.visible = t < ARRIVE + 0.45;
        dave.mouth.scale.set(0.1, 0.12 * smooth(ARRIVE + 0.3, ARRIVE + 0.5, t) + 0.03, 0.02);
        const [x, y] = shake(t, 0.08 * (1 - sub(t, ARRIVE, ARRIVE + 0.8))); pos.x += x; pos.y += y;
      }
    } else if (t < T.fly) {
      // MOON: the street at night, looking up at the moon as it fades
      mode = 'night';
      const k = ease(sub(t, T.moon, T.fly));
      pos.set(20 + lerp(-1.5, 0.5, k), 1.6, lerp(-6, -3, k)); look.copy(pos).add(dirAt(lerp(-2, -6, k), lerp(26, 32, k)).multiplyScalar(100)); fov = 62;
      dave.g.position.set(20.5, 0.25, 1.4); dave.g.rotation.set(0, 0.6, 0); dave.legL.rotation.set(0, 0, 0); dave.legR.rotation.set(0, 0, 0); dave.head.rotation.set(-0.5, 0, 0); shades.visible = false;
      dave.armL.rotation.set(-1.2, 0, 0); torch.visible = true;
      for (const w of walkers) { w.p.g.visible = true; w.p.g.position.set(w.x, 0.25, w.z); w.p.g.rotation.y = w.ry; w.p.head.rotation.x = -0.5; }
    } else if (t < T.plants) {
      // WEEK: the frozen street
      mode = 'frozen';
      const k = ease(sub(t, T.week, T.plants));
      pos.set(20 + lerp(-2, 0, k), 1.5, lerp(-10, -5, k)); look.copy(pos).add(dirAt(lerp(8, -2, k), 6).multiplyScalar(100)); fov = 64;
      dave.g.position.set(20.9, 0.25, 0.4); dave.g.rotation.set(0, Math.PI + 0.3, 0); dave.legL.rotation.set(0, 0, 0); dave.legR.rotation.set(0, 0, 0); dave.head.rotation.set(0.1, 0, 0); shades.visible = false;
      blanketDave.visible = true; torch.visible = true; dave.armL.rotation.set(-1.3, 0, 0.1);
      const [jx] = shake(t, 0.02, 40); dave.g.position.x += jx;
      snow.visible = true;
    } else {
      // PLANTS: the park dies; the big tree hangs on
      mode = 'park';
      const k = ease(sub(t, T.plants, T.big)), k2 = ease(sub(t, T.big, T.year));
      pos.set(PX + lerp(-6, 0, k) + lerp(0, -2, k2), lerp(3, 2.2, k) + 2 * k2, lerp(-4, -2, k) - 4 * k2); look.set(PX + lerp(-2, 9, k2), lerp(1, 8, k2), lerp(30, 27, k2)); fov = lerp(66, 64, k2);
      dave.g.visible = false;
      leaves.visible = true;
      const la = leafGeo.attributes.position;
      for (let i = 0; i < 400; i++) { const u = (t * 0.2 + hash(i, 1)) % 1; la.setXYZ(i, PX - 30 + hash(i, 2) * 60 + Math.sin(t * 2 + i) * 0.6, 7 - u * 7, 8 + hash(i, 3) * 45); }
      la.needsUpdate = true; leaves.material.opacity = smooth(T.die - 0.3, T.die + 0.6, t);
      placeTag($('tagTree'), bigTree.position.clone().add(new THREE.Vector3(-4, 9, 0)), smooth(T.decades - 0.2, T.decades + 0.1, t), cam, -100, 0);
    }
    // lighting per mode
    const sunOn = mode === 'day';
    setSky(sunOn ? DAY : NIGHT);
    skyU.sunDir.value.copy(SUN_DIR); skyU.sunAmt.value = sunOn ? 1 : 0;
    sunLight.intensity = sunOn ? 2.6 : 0;
    sunLight.position.copy(cam.position).addScaledVector(SUN_DIR, 500); sunLight.target.position.copy(cam.position);
    hemi.intensity = sunOn ? 0.9 : mode === 'park' ? 0.25 : 0.12; hemi.color.setRGB(...(sunOn ? [0.65, 0.75, 1] : [0.35, 0.45, 1]));
    const winOn = sunOn ? 0.15 : mode === 'frozen' ? 0.5 + 0.5 * (hash(Math.floor(t * 3), 9) > 0.2 ? 1 : 0.6) : 1.0;
    for (const b of bMats) b.emissiveIntensity = winOn;
    lampHead.color.setRGB(...(sunOn ? [1.2, 1.1, 0.9] : [2.4, 1.8, 1.0]));
    const frost = mode === 'frozen' ? smooth(T.week - 0.1, T.zero, t) : 0;
    for (const [m, c0] of snowable) m.color.copy(c0).lerp(new THREE.Color(0xdde8f4), frost);
    city.fog.color.copy(skyU.hor.value).multiplyScalar(0.85); city.fog.near = mode === 'frozen' ? 40 : 300; city.fog.far = mode === 'frozen' ? 600 : 1600;
    if (mode === 'frozen') city.fog.color.setRGB(0.05, 0.07, 0.1);
    starMat.opacity = sunOn ? 0 : mode === 'night' && t < T.moon ? smooth(ARRIVE + 0.4, ARRIVE + 1.4, t) : 1;
    renderer.toneMappingExposure = sunOn ? 1.0 : 1.15;
    if (mode === 'park') { parkLamps.forEach((l) => { l.intensity = 45; }); }
    if (torch.visible) {
      torch.updateWorldMatrix(true, false);
      const tp = new THREE.Vector3().setFromMatrixPosition(torch.matrixWorld);
      const dir = new THREE.Vector3(0, 0, 1).transformDirection(torch.matrixWorld);
      flashlight.position.copy(tp); flashlight.target.position.copy(tp).addScaledVector(dir, 20); flashlight.intensity = 400;
    }
    // the Moon in the sky (faint by day; goes dark 1.3 s of story-time after the Sun)
    const moonVis = mode === 'day' ? 0.3 : (t < T.moon ? 1 : 1 - smooth(T.moonDark - 0.2, T.moonDark + 0.6, t));
    skyMoon.visible = moonGlow.visible = mode !== 'park' && mode !== 'frozen';
    skyMoon.position.copy(cam.position).addScaledVector(MOON_DIR, 2600); skyMoon.scale.setScalar(2600 * Math.tan(d2r(0.26)) * 5);
    skyMoon.material.opacity = moonVis; skyMoon.material.color.setRGB(1.6 * moonVis + 0.02, 1.6 * moonVis + 0.02, 1.55 * moonVis + 0.03);
    moonGlow.position.copy(skyMoon.position); moonGlow.scale.setScalar(skyMoon.scale.x * 4); moonGlow.material.opacity = (mode === 'day' ? 0.1 : 0.7) * moonVis;
    if (mode === 'frozen') {
      snow.visible = true;
      const sp = snowGeo.attributes.position;
      for (let i = 0; i < SNOW_N; i++) { const fall = (t * (0.8 + hash(i, 3)) + hash(i, 4) * 30) % 30; sp.setXYZ(i, pos.x + (hash(i, 1) - 0.5) * 50 + Math.sin(t + i) * 0.5, 26 - fall, pos.z + 1 + hash(i, 2) * 50); }
      sp.needsUpdate = true;
    }
    // park: small plants brown and wilt; the big tree stays green
    const dieK = mode === 'park' ? smooth(T.die - 0.2, T.die + 1.6, t) : 0;
    for (const p of plants) {
      const kk = clamp01(dieK * (0.8 + 0.4 * p.ph));
      p.mats.forEach((m, i) => m.color.copy(p.c0[i]).lerp(new THREE.Color(p.k === 3 ? 0x6a5a3a : 0x5a4528), kk));
      p.g.scale.y = p.k === 3 ? 1 - 0.15 * kk : 1 - 0.55 * kk;
      p.g.rotation.z = (p.ph - 0.5) * 0.6 * kk;
    }
    sky.position.copy(cam.position); stars.position.copy(cam.position);
    cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.updateProjectionMatrix();
    sky.position.copy(cam.position); stars.position.copy(cam.position);
    if (t >= ARRIVE && t < ARRIVE + 0.5) $('flash').style.opacity = 0;
    if (t >= T.end) placeTag($('tagSunNow'), cam.position.clone().addScaledVector(SUN_DIR, 1000), smooth(T.end + 0.6, T.end + 1.0, t) * (1 - smooth(T.outro, T.outro + 0.3, t)), cam, -200, 80);
  }

  // ---------- overlays ----------
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  // the 8:20 clock
  const tOn = show($('timer'), t, T.nothing + 0.1, ARRIVE + 0.9);
  if (tOn) {
    const s = Math.floor(clockMin(t));
    $('timerN').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('timerS').textContent = t < ARRIVE ? 'LIGHT STILL ON ITS WAY' : 'THE LIGHT RUNS OUT';
    $('timerN').style.color = t < ARRIVE ? '#ffd23f' : '#ff5a4e';
  }
  show($('dark'), t, ARRIVE + 0.05, T.moon - 0.1, { pop: true });
  // thermometer
  const thOn = show($('thermo'), t, T.week + 0.2, T.oceans - 0.1);
  if (thOn) {
    const k1 = ease(sub(t, T.week + 0.3, T.zero + 0.3)), k2 = ease(sub(t, T.year + 0.2, T.minus + 0.6));
    const f = Math.round(lerp(lerp(59, -1, k1), -100, k2));
    $('thermoN').textContent = `${f}°F`; $('thermoS').textContent = t < T.plants ? 'AFTER 1 WEEK' : t < T.year ? 'AFTER A FEW WEEKS' : 'AFTER 1 YEAR';
    $('thermoFill').style.height = `${lerp(70, 6, (59 - f) / 159)}%`;
  }
  show($('old'), t, T.eightOld - 0.05, T.outro - 0.1);
  show($('srcLight'), t, T.eight + 0.2, T.dark - 0.1, { pop: false });
  show($('srcFly'), t, T.thirty, T.week - 0.1, { pop: false });
  show($('srcCold'), t, T.zero, T.end - 0.1, { pop: false });

  composer.render();
};
window.DURATION = DURATION;
window.SFX = [
  { t: 0, type: 'rumble', dur: 1.0, gain: 0.6 },
  { t: T.vanish - 0.35, type: 'swell', dur: 0.4, gain: 0.8 },
  { t: T.vanish, type: 'thump', f: 34, gain: 1.6 },
  { t: T.vanish, type: 'whoosh', dur: 1.2, gain: 0.8 },
  { t: T.vanish + 0.05, type: 'crackle', dur: 0.9, gain: 0.5 },
  { t: T.nothing - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  ...Array.from({ length: 16 }, (_, i) => ({ t: T.nothing + 0.4 + i, type: 'blip', f: 1400, slope: 0, dur: 0.03, gain: 0.25 })), // clock ticks
  { t: T.light - 0.2, type: 'whoosh', dur: 0.5, gain: 0.4 },
  { t: T.eight, type: 'chime', f: 988, gain: 0.5 },
  { t: T.until, type: 'swell', dur: 1.4, gain: 0.5 },
  { t: T.dark - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: ARRIVE - 1.0, type: 'swell', dur: 1.0, gain: 0.9 },
  { t: ARRIVE, type: 'thump', f: 32, gain: 1.8 },
  { t: ARRIVE, type: 'rumble', dur: 2.5, gain: 1.0 },
  { t: T.moon - 0.2, type: 'whoosh', dur: 0.4, gain: 0.3 },
  { t: T.moonDark, type: 'blip', f: 300, slope: -200, dur: 0.6, gain: 0.4 },
  { t: T.fly - 0.2, type: 'whoosh', dur: 0.6, gain: 0.45 },
  { t: T.straight, type: 'whoosh', dur: 1.4, gain: 0.5 },
  { t: T.week - 0.2, type: 'whoosh', dur: 0.5, gain: 0.4 },
  { t: T.week, type: 'scrape', dur: 3.5, gain: 0.25 },
  { t: T.zero, type: 'thump', f: 55, gain: 0.9 },
  { t: T.plants - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.decades, type: 'chime', f: 784, gain: 0.6 },
  { t: T.year - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.minus, type: 'thump', f: 45, gain: 1.0 },
  { t: T.oceans - 0.2, type: 'whoosh', dur: 0.6, gain: 0.45 },
  { t: T.oceans + 0.2, type: 'scrape', dur: 1.8, gain: 0.35 },
  { t: T.near, type: 'rumble', dur: 3.0, gain: 0.6 },
  { t: T.end - 0.25, type: 'swell', dur: 0.6, gain: 0.6 },
  { t: T.end, type: 'chime', f: 1175, gain: 0.6 }, { t: T.end + 0.08, type: 'chime', f: 1568, gain: 0.45 },
  { t: T.eightOld, type: 'thump', f: 60, gain: 0.8 },
  { t: T.outro - 0.2, type: 'whoosh', dur: 0.5, gain: 0.35 },
];
window.MUSIC = { style: 'beat', bpm: 92, roots: [36.71, 32.7, 41.2, 29.14], gain: 0.8 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
