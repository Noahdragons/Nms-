// "What if all of Earth's water were one ball?" — anime / cel-shaded style:
// banded toon lighting, ink outlines, rim glow, impact speed lines.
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

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/water/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T_POUR0 = wAt('hook', 'oceans') - 0.1, T_POUR1 = wAt('hook', 'ball') + 0.1;
const T_CLOUDS = wAt('hook', 'clouds');
const T_NOPE = wAt('reveal', 'nope');
const T_DROP = wAt('lakes', 'tiny');
const CUT = { pour: T_POUR0 - 0.05, q: L.q.start - 0.1, reveal: L.reveal.start - 0.1, dive: L.lakes.start - 0.1, twist: L.twist.start - 0.1, outro: L.outro.start - 0.1 };

// ---------- scale: Earth radius 10 = 6,371 km ----------
const RE = 10, KM = RE / 6371;
const RB = 1385 / 2 * KM, RM = 3474 / 2 * KM, RD = 56 / 2 * KM;
const BALL = new THREE.Vector3(0, 14.2, 0), MOON = new THREE.Vector3(4.3, 14.6, -1.5);
const DN = new THREE.Vector3(0.22, 0.95, 0.32).normalize();
const DROP = DN.clone().multiplyScalar(RE + RD * 1.6);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W / H, 0.005, 2000);
const LDIR = new THREE.Vector3(0.9, 0.8, 1.1).normalize();

// anime night sky: deep blue gradient, stylized stars
scene.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 p; void main(){ vec3 d = normalize(p);
    vec3 c = mix(vec3(0.05,0.07,0.22), vec3(0.16,0.12,0.42), smoothstep(-0.6, 0.8, d.y + d.x*0.3));
    gl_FragColor = vec4(c,1.); }`,
})));
{
  const n = 900, pos = new Float32Array(n * 3), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = hash(i, 1) * 2 - 1, a = hash(i, 2) * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.set([Math.cos(a) * s * 600, u * 600, Math.sin(a) * s * 600], i * 3); size[i] = hash(i, 3) < 0.06 ? 7 : 2 + hash(i, 4) * 2.5;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  scene.add(new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'attribute float size; void main(){ gl_PointSize = size * 2.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'void main(){ vec2 q = abs(gl_PointCoord-0.5)*2.0; float a = 1.0 - smoothstep(0.0, 0.25, min(q.x,q.y)) ; a = max(a*step(length(q),1.0), 1.0-smoothstep(0.2,0.45,length(q))); gl_FragColor = vec4(1.0,0.97,0.85,a); }',
  })));
}

// ---------- procedural Earth textures (wet + dry) ----------
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf);
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
  const l = (a, b, k) => a + (b - a) * k;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { s += a * vnoise(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
const TW = 1024, TH = 512;
function earthTextures() {
  const wet = document.createElement('canvas'), dry = document.createElement('canvas'), cl = document.createElement('canvas');
  for (const c of [wet, dry, cl]) { c.width = TW; c.height = TH; }
  const iw = wet.getContext('2d').createImageData(TW, TH), id = dry.getContext('2d').createImageData(TW, TH), ic = cl.getContext('2d').createImageData(TW, TH);
  for (let y = 0; y < TH; y++) {
    const lat = (0.5 - y / TH) * Math.PI;
    for (let x = 0; x < TW; x++) {
      const lon = (x / TW) * Math.PI * 2;
      const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
      const e = fbm(px * 1.6 + 7, py * 1.6 + 3, pz * 1.6 + 1);           // elevation
      const m = fbm(px * 3 + 11, py * 3, pz * 3 + 5);                     // moisture
      const land = e > 0.565, ice = Math.abs(lat) > 1.22 + (m - 0.5) * 0.2;
      let r, g, b, dr, dg, db;
      if (ice) { r = g = b = 245; dr = 235; dg = 235; db = 240; }
      else if (land) {
        if (m < 0.36) { r = 232; g = 196; b = 120; } else if (e > 0.62) { r = 92; g = 150; b = 70; } else { r = 120; g = 196; b = 90; }
        dr = r; dg = g; db = b;
      } else {
        const depth = clamp01((0.565 - e) / 0.18);
        const shallow = depth < 0.12;
        r = shallow ? 90 : 40; g = shallow ? 190 : 130; b = shallow ? 240 : 225;
        // dry seabed: sandy near coasts, deep basins darker and redder
        const band = depth < 0.35 ? 0 : depth < 0.7 ? 1 : 2;
        [dr, dg, db] = [[214, 176, 122], [180, 136, 92], [140, 98, 72]][band];
      }
      const i = (y * TW + x) * 4;
      iw.data.set([r, g, b, 255], i); id.data.set([dr, dg, db, 255], i);
      const c = fbm(px * 4 + 21, py * 4 + 9, pz * 4 + 2);
      ic.data.set([255, 255, 255, c > 0.6 ? 220 : 0], i);
    }
  }
  wet.getContext('2d').putImageData(iw, 0, 0); dry.getContext('2d').putImageData(id, 0, 0); cl.getContext('2d').putImageData(ic, 0, 0);
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return [tex(wet), tex(dry), tex(cl)];
}
const [wetTex, dryTex, cloudTex] = earthTextures();

// toon shader: 3 hard light bands + rim glow
const toonVS = `varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW;
  void main(){ vUv = uv; vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xyz; vN = normalize(mat3(modelMatrix)*normal);
  vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; }`;
const toonFS = (body) => `uniform vec3 uL; uniform float uDrain; uniform sampler2D uWet; uniform sampler2D uDry; uniform vec3 uColor; uniform vec3 uRim; uniform float uRimK; uniform float uFlash;
  varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW;
  vec3 srgb(vec3 c){ return pow(c, vec3(2.2)); }
  void main(){ vec3 n = normalize(vN); float d = dot(n, normalize(uL));
    float band = d > 0.45 ? 1.0 : d > 0.0 ? 0.78 : 0.5;
    ${body}
    float rim = pow(1.0 - max(dot(n, normalize(vV)), 0.0), 3.0);
    col += uRim * smoothstep(0.45, 0.55, rim) * uRimK * 0.7;
    col = mix(col, vec3(1.0), uFlash);
    gl_FragColor = vec4(col, 1.0); }`;
const earthMat = new THREE.ShaderMaterial({
  uniforms: { uL: { value: LDIR }, uDrain: { value: 0 }, uWet: { value: wetTex }, uDry: { value: dryTex }, uColor: { value: new THREE.Color() }, uRim: { value: new THREE.Color(0x8fd8ff) }, uRimK: { value: 0.9 }, uFlash: { value: 0 } },
  vertexShader: toonVS,
  fragmentShader: toonFS('vec3 base = mix(texture2D(uWet, vUv).rgb, texture2D(uDry, vUv).rgb, uDrain); vec3 col = base * band;'),
});
const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, 128, 64), earthMat); scene.add(earth);
const outline = (geo, s) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x10204a, side: THREE.BackSide })); m.scale.setScalar(s); return m; };
earth.add(outline(earth.geometry, 1.012));
const clouds = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.018, 96, 48), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false }));
scene.add(clouds);

// water ball: toon blue, hard specular dot, white rim, wobble
const ballMat = new THREE.ShaderMaterial({
  uniforms: { uL: { value: LDIR }, uDrain: { value: 0 }, uWet: { value: null }, uDry: { value: null }, uColor: { value: new THREE.Color(0x2e8ff0) }, uRim: { value: new THREE.Color(0xd8f4ff) }, uRimK: { value: 1.0 }, uFlash: { value: 0 } },
  vertexShader: toonVS,
  fragmentShader: toonFS(`vec3 col = uColor * (band > 0.9 ? 1.0 : band > 0.7 ? 0.8 : 0.58);
    vec3 h = normalize(normalize(uL) + normalize(vV)); float sp = pow(max(dot(n, h), 0.0), 60.0); col = mix(col, vec3(1.0), step(0.6, sp));
    float wave = sin(vW.y * 18.0 + vW.x * 9.0) * 0.5 + 0.5; col += vec3(0.08,0.12,0.15) * step(0.93, wave) * step(0.0, d);`),
});
const ballGeo = new THREE.SphereGeometry(1, 64, 32);
const ball = new THREE.Mesh(ballGeo, ballMat); ball.add(outline(ballGeo, 1.05)); scene.add(ball);
const drop = new THREE.Mesh(ballGeo, ballMat); drop.add(outline(ballGeo, 1.06)); scene.add(drop);
drop.position.copy(DROP);

// Moon: grey toon with crater blotches
const moonTex = (() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#c9cbd6'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 70; i++) { g.fillStyle = hash(i, 1) < 0.5 ? '#a9abba' : '#b6b8c6'; g.beginPath(); g.arc(hash(i, 2) * 512, hash(i, 3) * 256, 6 + hash(i, 4) * 26, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const moonMat = new THREE.ShaderMaterial({
  uniforms: { uL: { value: LDIR }, uDrain: { value: 0 }, uWet: { value: moonTex }, uDry: { value: moonTex }, uColor: { value: new THREE.Color() }, uRim: { value: new THREE.Color(0xffffff) }, uRimK: { value: 0.5 }, uFlash: { value: 0 } },
  vertexShader: toonVS, fragmentShader: toonFS('vec3 col = texture2D(uWet, vUv).rgb * band;'),
});
const moon = new THREE.Mesh(new THREE.SphereGeometry(RM, 64, 32), moonMat); moon.add(outline(moon.geometry, 1.04)); scene.add(moon);

// water streams: blobs flying from the oceans into the ball
const NP = 1400;
const blobs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7fd0ff }), NP);
scene.add(blobs);
const paths = [];
for (let i = 0; i < NP; i++) {
  // pick a start point on the visible hemisphere, biased toward the top
  const u = hash(i, 1), a = hash(i, 2) * Math.PI * 2;
  const s = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - u * u) , 0.2 + u * 0.8, Math.sin(a) * Math.sqrt(1 - u * u) * 0.8 + 0.5).normalize().multiplyScalar(RE * 1.01);
  const c = s.clone().multiplyScalar(1.45).add(new THREE.Vector3((hash(i, 3) - 0.5) * 6, 3, (hash(i, 4) - 0.5) * 6));
  paths.push({ s, c, t0: lerp(T_POUR0, T_POUR1 - 0.9, Math.pow(i / NP, 0.9)), dur: 0.75 + hash(i, 5) * 0.4, sz: 0.08 + hash(i, 6) * 0.1 });
}
const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
function poseBlobs(t) {
  let arrived = 0;
  paths.forEach((p, i) => {
    const k = (t - p.t0) / p.dur;
    if (k >= 1) arrived++;
    if (k <= 0 || k >= 1) { m4.makeScale(0, 0, 0); blobs.setMatrixAt(i, m4); return; }
    const e = k * k * (3 - 2 * k), a = 1 - e;
    v3.set(a * a * p.s.x + 2 * a * e * p.c.x + e * e * BALL.x, a * a * p.s.y + 2 * a * e * p.c.y + e * e * BALL.y, a * a * p.s.z + 2 * a * e * p.c.z + e * e * BALL.z);
    m4.compose(v3, q0, s3.setScalar(p.sz * (1 - 0.6 * e)));
    blobs.setMatrixAt(i, m4);
  });
  blobs.instanceMatrix.needsUpdate = true;
  return arrived / NP;
}

// ---------- post ----------
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.45, 0.92));
composer.addPass(new OutputPass());

function camLook(from, to, look0, look1, k) {
  cam.position.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k));
  cam.lookAt(lerp(look0[0], look1[0], k), lerp(look0[1], look1[1], k), lerp(look0[2], look1[2], k));
}
function project(p) { cam.updateMatrixWorld(); v3.copy(p).project(cam); return [(v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H, v3.z]; }
function placeTag(el, p, o) { const [x, y, z] = project(p); el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.opacity = z < 1 ? o : 0; }

// anime impact speed lines
const speedSvg = $('speed');
for (let i = 0; i < 70; i++) {
  const a = hash(i, 1) * Math.PI * 2, r0 = 380 + hash(i, 2) * 240, r1 = 1500, w = 6 + hash(i, 3) * 18;
  const cx = 540, cy = 860, ax = Math.cos(a), ay = Math.sin(a), px = -ay, py = ax;
  const pts = [[cx + ax * r0, cy + ay * r0], [cx + ax * r1 + px * w, cy + ay * r1 + py * w], [cx + ax * r1 - px * w, cy + ay * r1 - py * w]];
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  e.setAttribute('points', pts.map((p) => p.join(',')).join(' ')); e.setAttribute('fill', '#fff');
  speedSvg.appendChild(e);
}

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF ALL <span class="y">EARTH\'S WATER</span> WERE ONE BALL?'],
  [CUT.q, 'HOW BIG? <span class="y">GUESS!</span>'],
  [CUT.reveal, 'ALL THE WATER · <span class="y">1,385 km</span>'],
  [CUT.dive, 'LAKES + RIVERS · <span class="y">56 km</span>'],
  [CUT.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
const BALLVIEW = { pos: [2.2, 12.6, 21], look: [2.2, 15.2, 0] };

window.renderAt = (t) => {
  const sub = (a, b) => clamp01((t - a) / (b - a));
  const frac = poseBlobs(t);
  const drain = smooth(T_POUR0 + 0.3, T_POUR1, t);
  earthMat.uniforms.uDrain.value = drain;
  clouds.material.opacity = 1 - smooth(T_CLOUDS - 0.1, T_CLOUDS + 0.6, t);
  clouds.visible = clouds.material.opacity > 0.01;
  earth.rotation.y = clouds.rotation.y = 0.6 + t * 0.012;
  // ball grows with the water that has arrived, wobbles, then settles
  const r = RB * Math.cbrt(frac) * (1 + 0.06 * Math.sin(t * 14) * Math.exp(-Math.max(0, t - T_POUR1) * 2));
  ball.visible = frac > 0.002; ball.scale.setScalar(Math.max(r, 0.001)); ball.position.copy(BALL);
  ballMat.uniforms.uFlash.value = 0.8 * Math.max(0, 1 - Math.abs(t - T_POUR1 - 0.1) / 0.25);
  // moon slides in on the question
  const mk = ease(sub(L.q.start + 0.6, wAt('q', 'moon') + 0.2));
  moon.position.set(lerp(MOON.x + 14, MOON.x, mk), MOON.y, MOON.z); moon.visible = mk > 0;
  moon.rotation.y = t * 0.05;
  // the lakes-and-rivers droplet pops in
  const dk = clamp01((t - T_DROP + 0.05) / 0.25);
  drop.visible = dk > 0; drop.scale.setScalar(RD * (dk < 1 ? 1.25 * Math.sin(dk * Math.PI * 0.62) / Math.sin(Math.PI * 0.62) : 1));

  // shots
  if (t < CUT.pour) { camLook([7, 3, 25], [5.5, 4.5, 23], [0, 2, 0], [0, 3, 0], ease(sub(0, CUT.pour))); cam.fov = 50; }
  else if (t < CUT.q) { camLook([0, 7, 33], [0, 8.5, 30], [0, 8.5, 0], [0, 10, 0], ease(sub(CUT.pour, CUT.q))); cam.fov = 52; }
  else if (t < CUT.dive) { const k = ease(sub(CUT.q, CUT.q + 0.8)); camLook([0, 8.5, 30], BALLVIEW.pos, [0, 10, 0], BALLVIEW.look, k); cam.fov = lerp(52, 48, k); if (t > T_NOPE) cam.fov = 48 - 3 * Math.exp(-(t - T_NOPE) * 4); }
  else if (t < CUT.outro) {
    // dive from the ball view down to the droplet, distance shrinking exponentially
    const k = ease(sub(CUT.dive, T_DROP - 0.2));
    const look = new THREE.Vector3().lerpVectors(new THREE.Vector3(...BALLVIEW.look), DROP, k);
    const off0 = new THREE.Vector3(...BALLVIEW.pos).sub(new THREE.Vector3(...BALLVIEW.look));
    const off1 = DN.clone().multiplyScalar(0.3).add(new THREE.Vector3(0.1, 0.02, 0.55)).normalize().multiplyScalar(0.36);
    const dist = Math.exp(lerp(Math.log(off0.length()), Math.log(off1.length()), k));
    const dir = off0.clone().normalize().lerp(off1.clone().normalize(), k).normalize();
    const drift = t > T_DROP ? (t - T_DROP) * 0.01 : 0;
    cam.position.copy(look).addScaledVector(dir, dist * (1 + drift)); cam.lookAt(look); cam.fov = 48;
  }
  else { const k = ease(sub(CUT.outro, DURATION)); camLook([1, 9, 30], [0, 9, 44], [1, 9, 0], [0, 7, 0], k); cam.fov = 52; }
  cam.near = cam.position.distanceTo(DROP) < 2 ? 0.002 : 0.05;
  earthMat.uniforms.uRimK.value = 0.9 * smooth(1.5, 8, cam.position.length() - RE);
  cam.updateProjectionMatrix();

  // overlays
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05);
  show($('bigQ'), t, wAt('q', 'bigger') - 0.05, CUT.reveal);
  const sl = Math.max(0, 1 - Math.abs(t - T_NOPE - 0.15) / 0.35) + Math.max(0, 1 - Math.abs(t - T_POUR1 - 0.1) / 0.3) * 0.7;
  speedSvg.style.opacity = Math.min(0.85, sl); speedSvg.style.transform = `scale(${1 + 0.05 * Math.sin(t * 40)})`;
  const tagsOn = t >= T_NOPE + 0.3 && t < CUT.dive;
  placeTag($('tagBall'), BALL.clone().add(new THREE.Vector3(0, RB + 0.8, 0)), tagsOn ? 1 : 0);
  placeTag($('tagMoon'), moon.position.clone().add(new THREE.Vector3(-0.3, -RM - 0.8, 0)), tagsOn ? 1 : 0);
  placeTag($('tagDrop'), DROP.clone().addScaledVector(DN, RD * 1.5), t >= wAt('lakes', 'fifty') && t < CUT.twist ? 1 : 0);
  show($('cardBall'), t, wAt('reveal', 'fourteen'), CUT.dive - 0.1);
  show($('cardDrop'), t, wAt('lakes', 'fifty') + 0.2, CUT.twist - 0.1);
  // road + car across the droplet
  const roadOn = t >= CUT.twist && t < CUT.outro;
  const [ax, ay] = project(DROP.clone().add(new THREE.Vector3(-RD, -RD * 1.05, 0)));
  const [bx, by] = project(DROP.clone().add(new THREE.Vector3(RD, -RD * 1.05, 0)));
  const len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
  const rk = ease(sub(CUT.twist, CUT.twist + 0.3));
  Object.assign($('road').style, { left: `${ax}px`, top: `${ay}px`, width: `${len * rk}px`, transform: `rotate(${ang}deg)`, opacity: roadOn ? 1 : 0 });
  const ck = ease(sub(wAt('twist', 'drive'), L.twist.end + 0.2));
  Object.assign($('car').style, { left: `${lerp(ax, bx, ck)}px`, top: `${lerp(ay, by, ck) - 4}px`, opacity: roadOn && t > wAt('twist', 'drive') - 0.1 ? 1 : 0 });
  const [, topY] = project(DROP.clone().addScaledVector(DN, RD * 1.7));
  Object.assign($('roadLab').style, { left: `${(ax + bx) / 2}px`, top: `${topY - 120}px`, opacity: roadOn && t > wAt('twist', 'under') ? 1 : 0 });

  composer.render();
};
window.DURATION = DURATION;
window.SFX = [
  { t: T_POUR0, type: 'rumble', dur: T_POUR1 - T_POUR0, gain: 0.7 },
  { t: T_POUR1 - 0.4, type: 'swell', dur: 0.5, gain: 0.8 },
  { t: T_POUR1 + 0.1, type: 'thump', f: 55, gain: 1.3 }, { t: T_POUR1 + 0.1, type: 'chime', f: 1760, gain: 0.6 },
  { t: T_NOPE, type: 'thump', f: 70, gain: 1.2 }, { t: T_NOPE, type: 'whoosh', dur: 0.5, gain: 0.5 },
  { t: T_DROP, type: 'chime', f: 2093, gain: 0.7 },
  ...[CUT.pour, CUT.q, CUT.dive, CUT.twist, CUT.outro].map((c) => ({ t: c - 0.22, type: 'whoosh', dur: 0.4, gain: 0.35 })),
];
window.MUSIC = { style: 'beat', bpm: 120, roots: [65.41, 49, 55, 43.65], gain: 0.85 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
