// "What if a T. rex chased you?" — paper-cutout comedy with Big Tony.
// Flat SVG cutouts with hand-cut edges, drop shadows, paper grain and 12 fps stop-motion.
import { makeCaptions, show } from '/lib/captions.js';

const W = 1080, H = 1920, NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const smooth = (a, b, x) => ease((x - a) / (b - a));
const sub = (t, a, b) => clamp01((t - a) / (b - a));
const backOut = (x) => { x = clamp01(x); const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const rad = (d) => d * Math.PI / 180;
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const mixHex = (a, b, k) => { const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(',')})`; };

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/trex/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  rex: wAt('hook', 't') - 0.05, chased: wAt('hook', 'chased'),
  good: L.good.start - 0.08, sci: wAt('good', 'scientists') - 0.1, run: wAt('good', 'run'), legs: wAt('good', 'legs'),
  speed: L.speed.start - 0.08, fast: wAt('speed', 'fast'), eleven: wAt('speed', 'eleven'),
  jog: L.jog.start - 0.08, jogW: wAt('jog', 'jog'),
  bad: L.bad.start - 0.08, perfectly: wAt('bad', 'perfectly'),
  nope: L.nope.start - 0.05,
  eyes: L.eyes.start - 0.08, hawk: wAt('eyes', 'hawk'), thirteen: wAt('eyes', 'thirteen'), chart: wAt('eyes', 'and') - 0.05,
  bite: L.bite.start - 0.08, biteW: wAt('bite', 'bite'), fifty: wAt('bite', 'fifty'), newtons: wAt('bite', 'newtons'), ten: wAt('bite', 'ten'), chomping: wAt('bite', 'chomping'),
  best: L.best.start - 0.08, any: wAt('best', 'any'),
  end: L.end.start - 0.08, freeze: wAt('end', 'don'), jogE: wAt('end', 'jog'),
  end2: L.end2.start - 0.08, never: wAt('end2', 'never'),
  outro: L.outro.start - 0.08,
};

// ---------- svg helpers ----------
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
// hand-cut polygon: straight segments with tiny wobbles
function cutPath(pts, seed, j = 1.2) {
  return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + (hash(seed, i, 1) - 0.5) * j).toFixed(1)},${(y + (hash(seed, i, 2) - 0.5) * j).toFixed(1)}`).join('') + 'Z';
}
// sample a smooth closed blob through control points (Catmull-Rom) into a cut polygon
function blob(ctrl, seed, n = 6, j = 2) {
  const pts = [];
  for (let i = 0; i < ctrl.length; i++) {
    const p0 = ctrl[(i - 1 + ctrl.length) % ctrl.length], p1 = ctrl[i], p2 = ctrl[(i + 1) % ctrl.length], p3 = ctrl[(i + 2) % ctrl.length];
    for (let k = 0; k < n; k++) {
      const u = k / n, u2 = u * u, u3 = u2 * u;
      pts.push([0, 1].map((d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3)));
    }
  }
  return cutPath(pts, seed, j);
}
const circ = (r, n, seed, cx = 0, cy = 0, wob = 0.03) => cutPath(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, rr = r * (1 + (hash(seed, i, 7) - 0.5) * wob); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }), seed, r * 0.01);
const rectP = (x, y, w, h, seed) => cutPath([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], seed);
const P = (parent, d, fill, extra = {}) => el('path', { d, fill, ...extra }, parent);

const root = $('root');
// ---------- layers ----------
const skyG = el('g', {}, root);
const skyRect = el('rect', { x: 0, y: 0, width: W, height: H, fill: '#9fd3e8' }, skyG);
const skyBand = el('rect', { x: 0, y: 900, width: W, height: 1020, fill: '#c3e4ee' }, skyG);
const sunG = el('g', { filter: 'url(#sh)' }, skyG);
const sun = P(sunG, circ(110, 22, 9), '#ffd23f');
const layers = [];
function layer(f, shadow = true) { const outer = el('g', shadow ? { filter: 'url(#sh)' } : {}, root); const g = el('g', {}, outer); layers.push({ g, f }); return g; }
const cloudsL = layer(0.12), hillsL = layer(0.35), treesFar = layer(0.65), world = layer(1), fg = layer(1.25);
const board = el('g', {}, root); // screen-space explainer boards

const FLOOR = 1150;
const XMAX = 70000;
// clouds
for (let i = 0; i < 40; i++) {
  const x = i * 900 + hash(i, 1) * 400, y = 200 + hash(i, 2) * 500, s = 0.7 + hash(i, 3) * 0.8;
  const g = el('g', { transform: `translate(${x},${y}) scale(${s})` }, cloudsL);
  P(g, blob([[-200, 30], [-150, -50], [-40, -90], [80, -70], [190, -20], [210, 40]], 300 + i, 5, 3), '#fbf7ec');
}
// hills
for (let i = 0; i < 60; i++) {
  const x = i * 1300, h = 600 + hash(i, 4) * 500;
  P(hillsL, blob([[x - 1100, FLOOR + 200], [x - 500, FLOOR - h * 0.6], [x, FLOOR - h], [x + 600, FLOOR - h * 0.55], [x + 1100, FLOOR + 200]], 400 + i, 5, 4), i % 2 ? '#8cc07a' : '#7fb56c');
}
// far trees
function tree(parent, x, s, seed, col = '#4f9a48') {
  const g = el('g', { transform: `translate(${x},${FLOOR}) scale(${s})` }, parent);
  P(g, rectP(-28, -330, 56, 340, seed), '#8a5a3b');
  P(g, blob([[-190, -300], [-160, -520], [0, -640], [170, -520], [200, -300], [0, -230]], seed + 1, 5, 4), col);
  P(g, blob([[-120, -420], [-60, -560], [60, -560], [110, -420], [0, -380]], seed + 2, 4, 3), '#6db35e');
  return g;
}
for (let i = 0; i < 110; i++) tree(treesFar, i * 650 + hash(i, 5) * 300, 0.7 + hash(i, 6) * 0.4, 600 + i * 3, i % 3 ? '#4f9a48' : '#5aa552');
// ground
P(world, rectP(-3000, FLOOR - 10, XMAX + 6000, 5000, 7), '#c9a46a');
P(world, rectP(-3000, FLOOR - 30, XMAX + 6000, 60, 8), '#7fb05a');
for (let i = 0; i < 160; i++) { const x = i * 430 + hash(i, 9) * 200; P(world, cutPath([[x, FLOOR + 80], [x + 70, FLOOR + 70], [x + 90, FLOOR + 95], [x + 10, FLOOR + 100]], 800 + i), '#b8915a'); }
// buried rocks and fossils in the dirt
for (let i = 0; i < 260; i++) {
  const x = -2000 + i * 280 + hash(i, 21) * 200, y = FLOOR + 220 + hash(i, 22) * 1500, k = hash(i, 23);
  if (k < 0.55) P(world, blob([[-40, 0], [-20, -30], [30, -26], [46, 6], [10, 24]], 5000 + i, 3, 3), k < 0.3 ? '#b38a55' : '#a57d4a', { transform: `translate(${x},${y}) scale(${2.2 + hash(i, 24) * 2.5})` });
  else if (k < 0.8) { const g = el('g', { transform: `translate(${x},${y}) rotate(${hash(i, 25) * 180}) scale(2.6)` }, world); P(g, rectP(-60, -9, 120, 18, 5300 + i), '#efe4c8'); P(g, circ(16, 8, 5400 + i, -60, 0), '#efe4c8'); P(g, circ(16, 8, 5500 + i, 60, 0), '#efe4c8'); }
  else { const g = el('g', { transform: `translate(${x},${y}) scale(2.2)` }, world); P(g, circ(46, 14, 5600 + i), '#d8c9a0'); for (let k2 = 0; k2 < 3; k2++) el('path', { d: `M0 0 L${Math.cos(k2 * 2.1) * 40} ${Math.sin(k2 * 2.1) * 40}`, stroke: '#b8a77e', 'stroke-width': 6 }, g); }
}
// near props along the chase: bushes, fence posts, mile signs
function bush(parent, x, s, seed) { const g = el('g', { transform: `translate(${x},${FLOOR}) scale(${s})` }, parent); P(g, blob([[-260, 0], [-240, -200], [-90, -330], [80, -320], [250, -190], [270, 0]], seed, 5, 5), '#3f8a3e'); P(g, blob([[-150, -150], [-60, -260], [60, -250], [150, -140], [0, -110]], seed + 1, 4, 3), '#55a64e'); return g; }
for (let i = 0; i < 90; i++) { const x = 1800 + i * 760 + hash(i, 11) * 300; if (Math.abs(x - 22000) < 2500) continue; bush(world, x, 0.6 + hash(i, 12) * 0.5, 900 + i * 2); }
for (let i = 0; i < 60; i++) { const x = 1500 + i * 1100; if (Math.abs(x - 22000) < 2500) continue; const g = el('g', { transform: `translate(${x},${FLOOR})` }, fg); P(g, blob([[-90, 30], [-70, -60], [-20, -110], [30, -70], [80, -100], [100, 30]], 1300 + i, 3, 4), '#3f7f36'); }
const mileSign = el('g', {}, world);
P(mileSign, rectP(-14, -420, 28, 430, 1401), '#8a5a3b');
P(mileSign, rectP(-170, -560, 340, 170, 1402), '#2f6f3a');
const mileText = el('text', { x: 0, y: -450, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 76, fill: '#f6efdc' }, mileSign);
mileText.textContent = 'MILE 412';

// the hook bush (Rex hides behind it)
const HOOK_X = 600;
const hookBushBack = el('g', {}, world);
// the parked car for the bite
const CARX = 22000;
const car = el('g', {}, world);
const carL = el('g', {}, car), carR = el('g', {}, car);
P(carL, cutPath([[-420, -60], [-420, -230], [-250, -240], [-160, -380], [0, -385], [0, -60]], 1501), '#e8453c');
P(carR, cutPath([[0, -60], [0, -385], [150, -380], [250, -250], [430, -230], [440, -60]], 1502), '#e8453c');
P(carL, cutPath([[-140, -260], [-80, -350], [-10, -350], [-10, -260]], 1503), '#bfe6ff');
P(carR, cutPath([[10, -260], [10, -350], [130, -350], [210, -260]], 1504), '#bfe6ff');
P(carL, circ(70, 14, 1505, -250, -60), '#23201b'); P(carL, circ(30, 10, 1506, -250, -60), '#c9cbd6');
P(carR, circ(70, 14, 1507, 270, -60), '#23201b'); P(carR, circ(30, 10, 1508, 270, -60), '#c9cbd6');
const carBits = Array.from({ length: 10 }, (_, i) => P(world, cutPath([[0, 0], [30 + hash(i, 1) * 30, 5], [20, 40], [-10, 30]], 1520 + i), i % 2 ? '#e8453c' : '#bfe6ff'));
// the podium (far away, its own set)
const PODX = 60000;
const podium = el('g', {}, world);
P(podium, rectP(PODX - 2600, -4200, 5200, FLOOR + 4200 + 20, 1601), '#7a2f4a');
for (let i = 0; i < 14; i++) P(podium, rectP(PODX - 2600 + i * 380, -4200, 60, FLOOR + 4220, 1610 + i), '#6a2640');
P(podium, rectP(PODX - 300, FLOOR - 520, 600, 520, 1602), '#f6efdc');
P(podium, rectP(PODX - 760, FLOOR - 340, 460, 340, 1603), '#e6dcc2');
P(podium, rectP(PODX + 300, FLOOR - 250, 460, 250, 1604), '#e6dcc2');
for (const [x, y, s] of [[PODX, FLOOR - 300, '1'], [PODX - 530, FLOOR - 140, '2'], [PODX + 530, FLOOR - 90, '3']]) el('text', { x, y, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 200, fill: '#d9452b' }, podium).textContent = s;
// a small alligator on podium 2 (paper)
function gator(parent, s, seed) {
  const g = el('g', { transform: `scale(${s})` }, parent);
  P(g, cutPath([[-260, -20], [-120, -70], [140, -60], [300, -40], [330, -10], [150, 0], [-120, 10]], seed), '#5c8f3a');
  P(g, cutPath([[150, 0], [330, -10], [320, 15], [150, 20]], seed + 1), '#4a7a2e');
  P(g, cutPath([[-260, -20], [-420, 0], [-260, 0]], seed + 2), '#5c8f3a');
  for (const x of [-120, 60]) P(g, rectP(x, 0, 30, 45, seed + x), '#4a7a2e');
  P(g, circ(13, 8, seed + 3, 120, -62), '#fff'); P(g, circ(6, 6, seed + 4, 124, -62), '#23201b');
  for (let i = 0; i < 5; i++) P(g, cutPath([[170 + i * 30, -10], [185 + i * 30, -10], [178 + i * 30, 8]], seed + 10 + i), '#fff');
  return g;
}
const podGator = el('g', { transform: `translate(${PODX - 530},${FLOOR - 340})` }, podium); gator(podGator, 0.9, 1700);
const confetti = Array.from({ length: 50 }, (_, i) => P(world, rectP(-12, -6, 24, 12, 1750 + i), ['#ffd23f', '#d9452b', '#3b82f6', '#22c55e', '#f6efdc'][i % 5]));
const medal = el('g', {}, world);
P(medal, cutPath([[-40, -170], [0, -20], [40, -170], [20, -170], [0, -70], [-20, -170]], 1801), '#3b82f6');
P(medal, circ(55, 18, 1802, 0, 20), '#ffd23f'); el('text', { x: 0, y: 42, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 60, fill: '#d9452b' }, medal).textContent = '1';

// ---------- the T. rex rig (origin on the ground below the hips; faces +x) ----------
const REX = { hip: 980 };
function makeRex(parent, bone = false) {
  const g = el('g', {}, parent);
  const body = el('g', {}, g);
  const C = bone ? { skin: 'none', dark: 'none', belly: 'none' } : { skin: '#6ba84f', dark: '#4e8a3c', belly: '#b6d88a' };
  const BONE = '#eef3ff';
  const legs = [];
  const mkLeg = (side) => {
    const hipG = el('g', {}, body);
    const knee = el('g', {}, hipG), ankle = el('g', {}, knee);
    const shade = side ? C.dark : C.skin;
    if (!bone) {
      P(hipG, blob([[-150, -60], [130, -90], [150, 120], [70, 380], [-40, 440], [-120, 200]], 2001 + side, 5, 3), shade);
      P(knee, cutPath([[-50, 0], [50, 0], [40, 400], [-30, 400]], 2010 + side), shade);
      P(ankle, cutPath([[-35, 0], [35, 0], [30, 200], [-28, 200]], 2020 + side), shade);
      P(ankle, cutPath([[-40, 180], [190, 185], [230, 215], [-40, 225]], 2030 + side), shade);
      for (let i = 0; i < 3; i++) P(ankle, cutPath([[150 + i * 30, 205], [195 + i * 30, 215], [160 + i * 30, 228]], 2040 + side * 5 + i), '#f6efdc');
    } else {
      P(hipG, cutPath([[-30, -20], [30, -20], [24, 420], [-24, 420]], 2101 + side), BONE); P(hipG, circ(42, 10, 2102 + side, 0, 420), BONE);
      P(knee, cutPath([[-22, 0], [22, 0], [18, 400], [-18, 400]], 2111 + side), BONE); P(knee, circ(30, 10, 2112 + side, 0, 400), BONE);
      P(ankle, cutPath([[-16, 0], [16, 0], [14, 190], [-14, 190]], 2121 + side), BONE);
      for (let i = 0; i < 3; i++) P(ankle, cutPath([[0, 190], [90 + i * 30, 200 + i * 8], [95 + i * 30, 214 + i * 8], [0, 206]], 2130 + side * 5 + i), BONE);
    }
    const crack = el('polyline', { points: '-30,120 10,150 -20,190 25,220 -10,260', fill: 'none', stroke: '#d9452b', 'stroke-width': 20, 'stroke-linejoin': 'round', opacity: 0 }, knee);
    legs.push({ hipG, knee, ankle, crack, side });
  };
  mkLeg(1); // far leg first (darker, behind)
  const tail = el('g', {}, body);
  const torso = el('g', {}, body);
  if (!bone) {
    P(tail, cutPath([[-340, -170], [-900, -140], [-1550, -40], [-1560, -20], [-900, 20], [-330, 90]], 2201), C.skin);
    for (let i = 0; i < 6; i++) P(tail, cutPath([[-500 - i * 150, -140 + i * 16], [-440 - i * 150, -144 + i * 16], [-460 - i * 150, -100 + i * 18]], 2210 + i), C.dark);
    P(torso, blob([[-380, -60], [-300, -270], [60, -330], [380, -260], [520, -120], [420, 100], [150, 150], [-150, 150], [-380, 90]], 2230, 5, 4), C.skin);
    P(torso, blob([[-200, 110], [100, 60], [420, 60], [400, 120], [150, 160], [-150, 150]], 2231, 4, 3), C.belly);
    for (let i = 0; i < 5; i++) P(torso, cutPath([[-200 + i * 110, -300 + Math.abs(i - 2) * 8], [-150 + i * 110, -305], [-170 + i * 110, -230]], 2240 + i), C.dark);
    P(torso, cutPath([[330, -230], [520, -190], [680, -420], [560, -470]], 2250), C.skin); // neck
  } else {
    for (let i = 0; i < 22; i++) { const x = -340 - i * 55, y = -80 + i * 2.4; P(tail, circ(26 - i * 0.9, 8, 2260 + i, x, y), BONE); }
    for (let i = 0; i < 12; i++) { const x = -300 + i * 70, y = -170 - Math.sin(i / 11 * Math.PI) * 90; P(torso, circ(26, 8, 2290 + i, x, y), BONE); }
    for (let i = 0; i < 9; i++) { const x = -180 + i * 64, y0 = -190 - Math.sin((i + 2) / 11 * Math.PI) * 80; el('path', { d: `M${x},${y0} Q${x + 60},${y0 + 140} ${x + 10},${y0 + 270}`, fill: 'none', stroke: BONE, 'stroke-width': 18, 'stroke-linecap': 'round' }, torso); }
    for (let i = 0; i < 6; i++) P(torso, circ(24, 8, 2320 + i, 460 + i * 40, -220 - i * 40), BONE);
    P(torso, blob([[-160, -140], [80, -160], [150, -60], [20, 30], [-170, -20]], 2330, 4, 2), BONE); // pelvis
  }
  const arm = el('g', {}, body), fore = el('g', {}, arm);
  if (!bone) { P(arm, cutPath([[-16, 0], [16, 0], [14, 95], [-14, 95]], 2401), C.dark); P(fore, cutPath([[-12, 0], [12, 0], [40, 60], [20, 70]], 2402), C.dark); for (let i = 0; i < 2; i++) P(fore, cutPath([[30, 60], [55 + i * 10, 80 + i * 12], [32, 75]], 2403 + i), '#f6efdc'); }
  else { P(arm, cutPath([[-8, 0], [8, 0], [7, 95], [-7, 95]], 2411), BONE); P(fore, cutPath([[-6, 0], [6, 0], [36, 60], [26, 66]], 2412), BONE); }
  mkLeg(0); // near leg in front of the body
  const head = el('g', {}, body);
  const jaw = el('g', {}, head);
  if (!bone) {
    P(jaw, cutPath([[0, 0], [380, -10], [400, 20], [350, 70], [30, 80], [-30, 50]], 2501), C.skin);
    for (let i = 0; i < 9; i++) P(jaw, cutPath([[50 + i * 36, -2], [72 + i * 36, -2], [61 + i * 36, -34]], 2510 + i), '#fbf7ec');
    P(jaw, cutPath([[30, 60], [340, 55], [330, 70], [40, 75]], 2520), C.belly);
    P(head, blob([[-90, -60], [-20, -140], [180, -150], [360, -110], [440, -50], [430, 30], [-60, 50]], 2530, 4, 3), C.skin);
    for (let i = 0; i < 10; i++) P(head, cutPath([[40 + i * 38, 34], [64 + i * 38, 34], [52 + i * 38, 72]], 2540 + i), '#fbf7ec');
    P(head, cutPath([[-60, -115], [140, -150], [150, -120], [-40, -95]], 2550), C.dark); // brow ridge
  } else {
    el('path', { d: 'M-90,-60 L-20,-140 L180,-150 L360,-110 L440,-50 L430,30 L-60,50 Z', fill: 'none', stroke: BONE, 'stroke-width': 18, 'stroke-linejoin': 'round' }, head);
    el('path', { d: 'M0,0 L380,-10 L400,20 L350,70 L30,80 L-30,50 Z', fill: 'none', stroke: BONE, 'stroke-width': 16, 'stroke-linejoin': 'round' }, jaw);
    for (let i = 0; i < 9; i++) P(jaw, cutPath([[50 + i * 36, -2], [72 + i * 36, -2], [61 + i * 36, -34]], 2610 + i), BONE);
    for (let i = 0; i < 10; i++) P(head, cutPath([[40 + i * 38, 34], [64 + i * 38, 34], [52 + i * 38, 72]], 2620 + i), BONE);
    P(head, circ(44, 10, 2630, 60, -60), 'none'); el('circle', { cx: 60, cy: -60, r: 40, fill: 'none', stroke: BONE, 'stroke-width': 12 }, head);
    el('circle', { cx: 210, cy: -50, r: 36, fill: 'none', stroke: BONE, 'stroke-width': 10 }, head);
  }
  const eyeW = bone ? null : P(head, circ(34, 14, 2560, 60, -62), '#fff');
  const pupil = bone ? null : el('circle', { cx: 66, cy: -62, r: 14, fill: '#23201b' }, head);
  const lid = bone ? null : el('rect', { x: 20, y: -100, width: 80, height: 0, fill: C.skin }, head);
  if (!bone) P(head, circ(12, 8, 2570, 380, -70), '#2c5a24');
  const sweat = el('g', {}, head);
  if (!bone) for (let i = 0; i < 3; i++) P(sweat, 'M0 -20 Q13 0 0 12 Q-13 0 0 -20Z', '#bfefff');
  const sweatband = bone ? null : P(head, cutPath([[-40, -150], [170, -162], [175, -128], [-35, -112]], 2580), '#d9452b');
  const nPuff = Array.from({ length: 3 }, () => el('ellipse', { rx: 26, ry: 16, fill: '#fff', opacity: 0 }, head));
  return { g, body, legs, tail, torso, arm, fore, head, jaw, eyeW, pupil, lid, sweat, sweatband, nPuff };
}
const rex = makeRex(world);
// the hook bush in front of Rex
const hookBush = bush(world, HOOK_X - 420, 1.6, 2700);
const peekEye = el('g', {}, world);
P(peekEye, circ(40, 14, 2710), '#fff'); el('circle', { cx: 10, cy: 0, r: 17, fill: '#23201b' }, peekEye);
P(peekEye, cutPath([[-55, -60], [60, -75], [60, -50], [-50, -38]], 2711), '#4e8a3c');

// pose: legs [[thigh, knee, ankle] near, far], body pitch, head rot, jaw open, arm, tail sway. Feet planted on the ground.
function poseRex(R, x, o) {
  const legPts = [];
  R.legs.forEach((lg) => {
    const [a, b, c] = lg.side === 0 ? o.near : o.far;
    lg.hipG.setAttribute('transform', `translate(${lg.side ? -30 : 20},0) rotate(${a})`);
    lg.knee.setAttribute('transform', `translate(0,430) rotate(${b})`);
    lg.ankle.setAttribute('transform', `translate(0,400) rotate(${c})`);
    // ankle height (from the hip, in body space, ignoring pitch)
    const a1 = rad(a), a2 = rad(a + b), a3 = rad(a + b + c);
    legPts.push(430 * Math.cos(a1) + 400 * Math.cos(a2) + 200 * Math.cos(a3) + 25);
    lg.crack.setAttribute('opacity', o.crack || 0);
  });
  const hip = Math.max(...legPts) + (o.lift || 0);
  R.tail.setAttribute('transform', `rotate(${o.tail || 0} -340 -40)`);
  R.arm.setAttribute('transform', `translate(400,40) rotate(${o.arm || 0})`);
  R.fore.setAttribute('transform', `translate(0,95) rotate(${o.fore ?? -40})`);
  R.head.setAttribute('transform', `translate(${560 + (o.headX || 0)},${-450 + (o.headY || 0)}) rotate(${o.head || 0})`);
  R.jaw.setAttribute('transform', `translate(-30,50) rotate(${o.jaw || 0})`);
  R.g.setAttribute('transform', `translate(${x},${FLOOR - hip + (o.dy || 0)}) rotate(${o.pitch || 0}) scale(${o.s || 1})`);
  if (R.eyeW) {
    const big = o.eye || 1;
    R.eyeW.setAttribute('transform', `translate(60,-62) scale(${big}) translate(-60,62)`);
    R.pupil.setAttribute('r', 14 / Math.sqrt(big)); R.pupil.setAttribute('cx', 66 + (o.look || 0) * 12);
    R.lid.setAttribute('height', o.lid || 0);
    R.sweatband.setAttribute('opacity', o.band ? 1 : 0);
    R.sweat.setAttribute('opacity', o.sweat ? 1 : 0);
    [...R.sweat.children].forEach((d, i) => { const ph = ((o.t || 0) * 1.5 + i / 3) % 1; d.setAttribute('transform', `translate(${-40 - ph * 60},${-120 + ph * 120})`); d.setAttribute('opacity', 1 - ph); });
    R.nPuff.forEach((p, i) => { const ph = ((o.t || 0) * 2.5 + i / 3) % 1; p.setAttribute('cx', 430 + ph * 90); p.setAttribute('cy', -70 - ph * 40); p.setAttribute('opacity', o.sniff ? 0.8 * (1 - ph) : 0); });
  }
}
// walk cycle (power walk)
function rexWalk(p, amp = 1) {
  const L = (ph) => [-12 + 30 * amp * Math.sin(ph), 38 + 34 * amp * Math.max(0, Math.cos(ph)), -26 - 18 * amp * Math.sin(ph)];
  return { near: L(p), far: L(p + Math.PI), head: 3 * Math.sin(p * 2), tail: 4 * Math.sin(p), arm: 25 * Math.sin(p * 2), fore: -50 + 30 * Math.sin(p * 2), pitch: 1.5 * Math.sin(p * 2), lift: 10 * Math.abs(Math.sin(p)) };
}
const STAND = { near: [-14, 40, -26], far: [-8, 40, -30] };

// ---------- Big Tony (paper; origin between his feet) ----------
const tony = el('g', {}, world);
const skin = '#c98a5e', shirt = '#e8364f';
const tLegs = [];
for (const s of [1, -1]) { const g = el('g', {}, tony); P(g, rectP(-28, 0, 56, 200, 3000 + s), skin); P(g, rectP(-42, 184, 90, 32, 3010 + s), '#1c1236'); tLegs.push({ g, s }); }
P(tony, rectP(-95, -300, 190, 120, 3020), '#1c1236');
P(tony, blob([[-110, -520], [110, -520], [120, -300], [-120, -300]], 3021, 4, 2), skin);
P(tony, cutPath([[-86, -470], [-50, -522], [50, -522], [86, -470], [98, -300], [-98, -300]], 3022), shirt);
el('text', { x: 0, y: -330, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 64, fill: '#fff' }, tony).textContent = 'T';
const tHead = el('g', {}, tony);
P(tHead, rectP(-26, 40, 52, 40, 3030), skin);
P(tHead, circ(82, 20, 3031), skin);
const tRed = P(tHead, circ(82, 20, 3031), '#ff5a3b', { opacity: 0 });
P(tHead, 'M-80 -18 Q-78 -90 0 -86 Q78 -90 80 -18 Q50 -54 0 -52 Q-50 -54 -80 -18Z', '#2a1a10');
const tWhites = [], tPupils = [];
for (const s of [-1, 1]) { tWhites.push(el('ellipse', { cx: s * 30, cy: 0, rx: 22, ry: 22, fill: '#fff' }, tHead)); tPupils.push(el('circle', { cx: s * 30 + 6, cy: 2, r: 10, fill: '#1c1236' }, tHead)); }
const tLids = [-1, 1].map((s) => el('rect', { x: s * 30 - 24, y: -24, width: 48, height: 0, fill: skin }, tHead));
const tBrows = [-1, 1].map((s) => el('rect', { x: s * 35 - 23, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10' }, tHead));
const tMouth = el('rect', { x: -22, y: 40, width: 44, height: 10, rx: 5, fill: '#5a2a1a' }, tHead);
const tBand = P(tHead, cutPath([[-84, -40], [84, -40], [84, -14], [-84, -14]], 3040), '#ffd23f');
const tShades = el('g', {}, tHead); P(tShades, rectP(-62, -14, 54, 26, 3041), '#1c1236'); P(tShades, rectP(8, -14, 54, 26, 3042), '#1c1236'); P(tShades, rectP(-10, -8, 20, 8, 3043), '#1c1236');
const tSweat = el('g', {}, tHead); for (let i = 0; i < 4; i++) P(tSweat, 'M0 -14 Q9 0 0 8 Q-9 0 0 -14Z', '#bfefff');
const tArms = [];
for (const s of [-1, 1]) { const a = el('g', {}, tony); P(a, rectP(-22, 0, 44, 150, 3050 + s), skin); P(a, circ(34, 12, 3060 + s, 0, 165), skin); tArms.push({ g: a, s }); }
const cone = el('g', {}, tony);
P(cone, cutPath([[-30, 0], [30, 0], [0, 90]], 3070), '#d99a4e'); P(cone, circ(38, 12, 3071, 0, -20), '#ffb3c7');
const motion = Array.from({ length: 4 }, (_, i) => P(world, rectP(0, 0, 160 + i * 30, 14, 3080 + i), '#f6efdc'));
function poseTony(x, o) {
  const run = o.run || 0, p = o.p || 0;
  const legA = run * 38 * Math.sin(p), armA = run * 60 * Math.sin(p);
  const bob = -run * 18 * Math.abs(Math.sin(p));
  const shake = o.shake ? (hash(Math.floor((o.t || 0) * 24), 5) - 0.5) * o.shake : 0;
  tony.setAttribute('transform', `translate(${x + shake},${FLOOR + bob - 216 * 0 - 216 + 216}) rotate(${o.lean || 0}) scale(${o.flip ? -1 : 1},1)`);
  tLegs.forEach(({ g, s }) => g.setAttribute('transform', `translate(${s * 46},-210) rotate(${s * legA})`));
  tArms.forEach(({ g, s }, i) => g.setAttribute('transform', `translate(${s * 120},-480) rotate(${o.arms ? o.arms[i] : -s * armA})`));
  tHead.setAttribute('transform', `translate(0,-585) rotate(${o.headR || 0})`);
  const wide = o.eye === 'wide', shut = o.eye === 'shut';
  tWhites.forEach((w) => { w.setAttribute('ry', wide ? 30 : 22); w.setAttribute('rx', wide ? 27 : 22); });
  tPupils.forEach((e, i) => { e.setAttribute('cx', (i ? 30 : -30) + (o.lookBack ? -8 : 6)); e.setAttribute('r', wide ? 7 : 10); });
  tLids.forEach((l, i) => l.setAttribute('height', shut ? 46 : o.eye === 'smug' ? 18 : (o.eye === 'peek' && i === 0) ? 46 : 0));
  tBrows.forEach((b, i) => b.setAttribute('transform', wide ? `translate(0,-12) rotate(${i ? 12 : -12} ${i ? 35 : -35} -30)` : o.eye === 'smug' ? `rotate(${i ? -8 : 8} ${i ? 35 : -35} -30)` : ''));
  const mh = o.mouth ?? 10, mw = o.mouthW ?? 44;
  tMouth.setAttribute('height', mh); tMouth.setAttribute('width', mw); tMouth.setAttribute('x', -mw / 2); tMouth.setAttribute('y', 40 - Math.max(0, mh - 10) / 2);
  tRed.setAttribute('opacity', o.red || 0);
  tBand.setAttribute('opacity', o.band ? 1 : 0); tShades.setAttribute('opacity', o.shades ? 1 : 0);
  tSweat.setAttribute('opacity', o.sweat ? 1 : 0);
  [...tSweat.children].forEach((d, i) => { const ph = ((o.t || 0) * 1.6 + i * 0.25) % 1; d.setAttribute('transform', `translate(${(i % 2 ? 1 : -1) * (70 + ph * 40)},${-40 + ph * 90})`); d.setAttribute('opacity', 1 - ph); });
  cone.setAttribute('opacity', o.cone ? 1 : 0);
  if (o.cone) cone.setAttribute('transform', o.coneFly ? `translate(${o.coneFly[0]},${o.coneFly[1]}) rotate(${o.coneFly[2]})` : 'translate(150,-300)');
  motion.forEach((m, i) => { m.setAttribute('opacity', run > 0.5 && o.lines !== false ? 0.9 : 0); m.setAttribute('transform', `translate(${x - 380 - i * 40 - ((o.t || 0) * 900 + i * 90) % 200},${FLOOR - 600 + i * 110})`); });
}

// ---------- explainer boards (screen space) ----------
const boardBg = P(board, rectP(-20, -20, W + 40, H + 40, 4000), '#2b3a6b');
const boardDots = el('g', { opacity: 0.25 }, board);
for (let i = 0; i < 13; i++) el('rect', { x: 0, y: 140 + i * 140, width: W, height: 3, fill: '#fff' }, boardDots);
for (let i = 0; i < 8; i++) el('rect', { x: 60 + i * 140, y: 0, width: 3, height: H, fill: '#fff' }, boardDots);
// x-ray: skeleton rig
const xray = el('g', { filter: 'url(#sh)' }, board);
const skel = makeRex(xray, true);
// vision: top-down head with two vision cones
const vision = el('g', {}, board);
const vCones = el('g', { opacity: 0.9 }, vision);
const coneL = P(vCones, 'M0 0 L-620 -900 L180 -900 Z', '#ffd23f', { opacity: 0.35 });
const coneR = P(vCones, 'M0 0 L-180 -900 L620 -900 Z', '#ffd23f', { opacity: 0.35 });
const overlap = P(vCones, 'M0 -10 L-180 -900 L180 -900 Z', '#d9452b', { opacity: 0.45 });
const vHead = el('g', { filter: 'url(#sh)' }, vision);
P(vHead, blob([[-150, 160], [-170, -60], [-110, -260], [0, -330], [110, -260], [170, -60], [150, 160]], 4100, 4, 3), '#6ba84f');
for (const s of [-1, 1]) { P(vHead, circ(34, 12, 4110 + s, s * 92, -110), '#fff'); el('circle', { cx: s * 92, cy: -126, r: 14, fill: '#23201b' }, vHead); }
P(vHead, blob([[-60, 40], [0, 20], [60, 40], [0, 70]], 4120, 3, 2), '#4e8a3c');
const vTony = el('g', { filter: 'url(#sh)' }, vision); // a tiny Tony seen from above
P(vTony, circ(46, 12, 4130), '#c98a5e'); P(vTony, 'M-46 -6 Q-44 -48 0 -46 Q44 -48 46 -6 Q20 -26 0 -24 Q-20 -26 -46 -6Z', '#2a1a10');
const hawk = el('g', { filter: 'url(#sh)' }, vision);
P(hawk, cutPath([[0, -70], [30, -20], [180, 10], [40, 20], [20, 80], [-20, 80], [-40, 20], [-180, 10], [-30, -20]], 4140), '#8a5a3b');
P(hawk, cutPath([[-12, -70], [0, -100], [12, -70]], 4141), '#ffc53d');
for (const s of [-1, 1]) { P(hawk, circ(10, 8, 4142 + s, s * 14, -56), '#fff'); el('circle', { cx: s * 14, cy: -60, r: 5, fill: '#23201b' }, hawk); }
const hawkCones = P(hawk, 'M0 -70 L-120 -330 L120 -330 Z', '#d9452b', { opacity: 0.35 });
// eye chart: blurred copy (yours) and sharp copy (T. rex)
const chartG = el('g', {}, board);
function eyeChart(parent, blurred) {
  const g = el('g', { filter: 'url(#sh)' }, parent);
  P(g, rectP(-210, -560, 420, 1000, 4200 + (blurred ? 1 : 0)), '#f6efdc');
  const txt = el('g', blurred ? { filter: 'url(#blur)' } : {}, g);
  const rows = ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D', 'E D F C Z P', 'F E L O P Z D', 'D E F P O T E C', 'L E F O D P C T'];
  rows.forEach((r, i) => { const fs = 170 / Math.pow(1.42, i); el('text', { x: 0, y: -400 + 40 + rows.slice(0, i).reduce((a, _, k) => a + 170 / Math.pow(1.42, k) * 1.2 + 14, 0), 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': fs, fill: '#23201b', 'letter-spacing': fs * 0.1 }, txt).textContent = r; });
  return g;
}
const chartYou = eyeChart(chartG, true), chartRex = eyeChart(chartG, false);
// ten alligators
const gators = el('g', {}, root);
const gCard = el('g', { filter: 'url(#sh)' }, gators); P(gCard, rectP(150, 470, 780, 700, 4290), '#f6efdc');
const gTitle = el('text', { x: 540, y: 1130, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 56, fill: '#d9452b' }, gCard); gTitle.textContent = '≈ 10 ALLIGATOR BITES';
const gList = Array.from({ length: 10 }, (_, i) => { const g = el('g', { filter: 'url(#sh)' }, gators); gator(g, 0.42, 4300 + i * 20); return g; });

// paper grain
{
  const g = $('grain').getContext('2d'), img = g.createImageData(540, 960);
  for (let i = 0; i < img.data.length; i += 4) { const n = 200 + hash(i, 3) * 55 - (hash(i >> 9, 4) < 0.02 ? 30 : 0); img.data[i] = n; img.data[i + 1] = n * 0.985; img.data[i + 2] = n * 0.95; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.08; g.strokeStyle = '#6b5a40';
  for (let i = 0; i < 900; i++) { const x = hash(i, 1) * 540, y = hash(i, 2) * 960, a = hash(i, 3) * 6.3, l = 4 + hash(i, 4) * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(40,40,40,1)'; g.fillRect(0, 0, 540, 960);
}

// ---------- camera ----------
let cS = 1, cX = 0, cY = 0, cR = 0;
function applyCamera() {
  for (const { g, f } of layers) g.setAttribute('transform', `translate(${W / 2},${H / 2}) rotate(${cR}) scale(${cS}) translate(${-cX * f},${-cY})`);
}
const toScreen = (x, y) => [W / 2 + (x - cX) * cS, H / 2 + (y - cY) * cS];
function placeLab(id, x, y, o, screen = false) { const [sx, sy] = screen ? [x, y] : toScreen(x, y); const e = $(id); e.style.left = `${sx}px`; e.style.top = `${sy}px`; e.style.opacity = o; }

// Tony's position: integrate his speed (run/jog 1400 u/s, frozen 0)
const RUNV = 1400;
const tonySpeed = (t) => (t < T.chased ? 0 : (t >= T.bad + 0.3 && t < T.eyes) ? 0 : RUNV);
const XT = [];
{ let x = HOOK_X; for (let i = 0; i <= Math.ceil(DURATION * 100) + 10; i++) { XT.push(x); x += tonySpeed(i / 100) / 100; } }
const tonyX = (t) => XT[Math.max(0, Math.min(XT.length - 1, Math.round(t * 100)))];

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF A <span class="y">T. REX</span> CHASED YOU?'],
  [T.good, 'THE <span class="y">GOOD</span> NEWS'],
  [T.bad, 'THE <span class="y">BAD</span> NEWS'],
  [T.end, 'SURVIVAL <span class="y">TIP</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
const LABS = ['labModel', 'labBoth', 'labHawk', 'labYou', 'labRex', 'labGator'];

window.renderAt = (tReal) => {
  const t = Math.floor(tReal * 12 + 1e-6) / 12; // stop-motion clock
  const frame = Math.round(t * 12);
  for (const id of LABS) $(id).style.opacity = 0;
  $('sticker').style.opacity = 0;
  board.setAttribute('opacity', 0); xray.setAttribute('opacity', 0); vision.setAttribute('opacity', 0); chartG.setAttribute('opacity', 0); gators.setAttribute('opacity', 0);
  hookBush.setAttribute('opacity', 1); peekEye.setAttribute('opacity', 0);
  car.setAttribute('opacity', 0); carBits.forEach((b) => b.setAttribute('opacity', 0));
  medal.setAttribute('opacity', 0); confetti.forEach((c) => c.setAttribute('opacity', 0)); mileSign.setAttribute('opacity', 0);
  rex.g.setAttribute('opacity', 1); tony.setAttribute('opacity', 1);
  cR = 0;
  // sunset at the end
  const dusk = smooth(T.end - 0.2, T.end2, t);
  skyRect.setAttribute('fill', mixHex('#9fd3e8', '#f2a36b', dusk)); skyBand.setAttribute('fill', mixHex('#c3e4ee', '#f7c98a', dusk));
  sunG.setAttribute('transform', `translate(${lerp(820, 540, dusk)},${lerp(330, 900, dusk)}) scale(${lerp(1, 1.8, dusk)})`);
  sun.setAttribute('fill', mixHex('#ffd23f', '#ff7a3d', dusk));

  const tx = tonyX(t), rp = t * 2 * Math.PI * 1.7;
  const chaseRex = (gap = 700, extra = {}) => poseRex(rex, tx - gap - 900, { ...rexWalk(rp), t, ...extra });
  const runTony = (extra = {}) => poseTony(tx, { run: 1, p: t * 2 * Math.PI * 2.6, lean: 8, eye: 'wide', mouth: 40, mouthW: 50, t, lookBack: true, ...extra });
  const boardOn = (t >= T.sci && t < T.speed) || (t >= T.eyes && t < T.bite);

  if (t < T.good) {
    // ===== HOOK: ice cream… an eye in the bush… ROAR
    const lunge = smooth(T.rex, T.rex + 0.15, t);
    const ran = t >= T.chased;
    if (!ran) {
      poseTony(tx, { cone: !lunge || t < T.rex + 0.1, eye: lunge ? 'wide' : 'smug', mouth: lunge ? 50 : 10, arms: lunge ? [150, -150] : [-118, -20], t, shake: lunge ? 14 : 0, sweat: lunge > 0, headR: lunge ? -6 : 0,
        coneFly: lunge ? [150 + 300 * sub(t, T.rex, T.chased), -300 - 600 * Math.sin(sub(t, T.rex, T.chased) * Math.PI), 400 * sub(t, T.rex, T.chased)] : null });
      if (!lunge) { const lick = (t * 2) % 1 > 0.5; poseTony(tx, { cone: true, eye: 'smug', mouth: lick ? 18 : 10, mouthW: lick ? 30 : 44, arms: [-118, -20], t }); tony.querySelector('g:last-of-type'); }
    } else runTony({ t });
    // Rex: hidden behind the bush, then bursts out
    const out = smooth(T.rex, T.rex + 0.25, t);
    poseRex(rex, HOOK_X - 1500 + 500 * out + (ran ? Math.min(tx - HOOK_X, (tx - 700 - 900) - (HOOK_X - 1000)) : 0), { ...(ran ? rexWalk(rp) : STAND), jaw: out ? 30 * (1 - sub(t, T.chased + 0.2, T.good)) + 8 : 0, head: -10 * out, headX: 120 * out, t, eye: 1 + 0.3 * out });
    peekEye.setAttribute('opacity', out ? 0 : 1); peekEye.setAttribute('transform', `translate(${HOOK_X - 330},${FLOOR - 420}) scale(${1 + 0.06 * Math.sin(t * 8)})`);
    hookBush.setAttribute('opacity', out > 0.5 ? 0 : 1);
    if (!lunge) { cS = lerp(1.05, 0.95, sub(t, 0, T.rex)); cX = tx - 220; cY = FLOOR - 430; }
    else if (!ran) { cS = 0.5; cX = tx - 450; cY = FLOOR - 620; const j = (hash(frame, 7) - 0.5) * 30 * (1 - sub(t, T.rex, T.chased)); cX += j; cY += j * 0.6; }
    else { cS = lerp(0.5, 0.42, sub(t, T.chased, T.good)); cX = tx - lerp(450, 480, sub(t, T.chased, T.good)); cY = FLOOR - lerp(620, 520, sub(t, T.chased, T.good)); }
  } else if (t < T.sci || (t >= T.speed && t < T.bad)) {
    // ===== THE CHASE (good news / power walk / jog)
    const jog = t >= T.jog;
    if (jog) poseTony(tx, { run: 0.55, p: t * 2 * Math.PI * 2.4, lean: 3, eye: 'smug', mouth: 12, t, band: true, shades: true, lines: false });
    else runTony();
    chaseRex(jog ? 750 : 700, { band: t >= T.fast, sweat: jog, arm: 40 * Math.sin(rp * 2), fore: -70 + 50 * Math.sin(rp * 2), head: 6 * Math.sin(rp * 2), eye: jog ? 1.15 : 1, look: 1 });
    cS = 0.42; cX = tx - 480; cY = FLOOR - 520;
    if (t < T.sci) { $('sticker').textContent = 'GOOD NEWS ✓'; show($('sticker'), t, T.good + 0.2, T.sci - 0.05, { pop: true }); }
    else if (!jog) { $('sticker').textContent = 'FAST WALK'; show($('sticker'), t, T.fast, T.jog - 0.05, { pop: true }); }
    else { $('sticker').textContent = 'SAME SPEED 😎'; show($('sticker'), t, T.jogW, T.bad - 0.05, { pop: true }); }
  } else if (t >= T.sci && t < T.speed) {
    // ===== X-RAY BOARD: the computer model
    board.setAttribute('opacity', 1); xray.setAttribute('opacity', 1); boardBg.setAttribute('fill', '#2b3a6b'); boardDots.setAttribute('opacity', 0.25);
    world.parentNode.setAttribute('opacity', 0);
    const tryRun = smooth(T.run - 0.3, T.run + 0.1, t), broke = t >= T.legs;
    const p = t * 2 * Math.PI * (tryRun ? 2.6 : 1.4);
    let o = rexWalk(p, 1 + tryRun * 0.6);
    if (broke) { const k = smooth(T.legs, T.legs + 0.35, t); o = { near: [-20, lerp(40, 95, k), -40], far: [10, lerp(40, 100, k), -50], head: lerp(0, 18, k), tail: lerp(0, -8, k), arm: 50, fore: -10, pitch: lerp(0, 8, k), lift: -lerp(0, 260, k), crack: 1 }; }
    const sk = 0.5, [ox, oy] = [W / 2 - 160, 1250];
    skel.g.parentNode === xray;
    poseRex(skel, 0, o);
    xray.setAttribute('transform', `translate(${ox},${oy}) scale(${sk}) translate(0,${-FLOOR})`);
    placeLab('labModel', W / 2, 330, smooth(T.sci + 0.2, T.sci + 0.5, t) * (1 - smooth(T.legs - 0.2, T.legs, t)), true);
  } else if (t >= T.bad && t < T.eyes) {
    // ===== FREEZE: stand perfectly still… nope
    const fz = smooth(T.bad + 0.2, T.bad + 0.5, t);
    const isNope = t >= T.nope;
    poseTony(tx, { run: 1 - fz, p: t * 2 * Math.PI * 2.6, eye: isNope ? 'peek' : 'shut', arms: [6, -6], mouth: 8, mouthW: 30, t, shake: 6, sweat: true, red: 0.15, lines: false });
    const near = smooth(T.bad + 0.3, T.perfectly + 0.3, t);
    poseRex(rex, tx - lerp(700, 470, near) - 900, { ...(near < 1 ? rexWalk(rp, 1 - near) : STAND), head: lerp(0, 32, near), headX: lerp(0, 60, near), headY: lerp(0, 240, near), pitch: lerp(0, 8, near), sniff: t > T.perfectly && !isNope, eye: isNope ? 2.1 : 1, look: 1, t });
    if (!isNope) { cS = lerp(0.42, 0.6, near); cX = tx - lerp(480, 330, near); cY = FLOOR - lerp(520, 560, near); }
    else { cS = 0.95; cX = tx - 400; cY = FLOOR - 700; }
  } else if (t >= T.eyes && t < T.bite) {
    // ===== VISION BOARD, then the EYE CHART
    board.setAttribute('opacity', 1); boardBg.setAttribute('fill', '#f1e3c4'); boardDots.setAttribute('opacity', 0.05);
    world.parentNode.setAttribute('opacity', 0);
    if (t < T.chart) {
      vision.setAttribute('opacity', 1);
      const k = backOut(sub(t, T.eyes, T.eyes + 0.4));
      vHead.setAttribute('transform', `translate(${W / 2},${1250}) scale(${0.9 * k})`);
      const ck = smooth(T.eyes + 0.4, T.eyes + 1.0, t);
      vCones.setAttribute('transform', `translate(${W / 2},${1150}) scale(${0.85 * ck})`);
      vTony.setAttribute('transform', `translate(${W / 2},${560 + 4 * Math.sin(t * 9)})`);
      const hk = backOut(sub(t, T.hawk - 0.2, T.hawk + 0.15));
      hawk.setAttribute('transform', `translate(${880},${980}) scale(${1.0 * hk}) rotate(-8)`); hawk.setAttribute('opacity', hk > 0 ? 1 : 0);
      placeLab('labBoth', W / 2, 820, smooth(T.eyes + 0.8, T.eyes + 1.1, t), true);
      placeLab('labHawk', 880, 1110, smooth(T.hawk, T.hawk + 0.2, t), true);
    } else {
      chartG.setAttribute('opacity', 1);
      const k = backOut(sub(t, T.chart, T.chart + 0.35));
      chartYou.setAttribute('transform', `translate(${290},${1070}) scale(${0.85 * k}) rotate(-2)`);
      chartRex.setAttribute('transform', `translate(${790},${1070}) scale(${0.85 * k}) rotate(2)`);
      placeLab('labYou', 290, 560, smooth(T.chart + 0.3, T.chart + 0.5, t), true);
      placeLab('labRex', 790, 560, smooth(T.chart + 0.3, T.chart + 0.5, t), true);
    }
  } else if (t >= T.bite && t < T.best) {
    // ===== THE BITE: chomp a car, then ten alligators
    car.setAttribute('opacity', 1); tony.setAttribute('opacity', 0);
    const chomp = t >= T.biteW;
    const ck = sub(t, T.biteW, T.biteW + 0.9);
    const chew = chomp ? (Math.floor(t * 6) % 2 ? 6 : 16) : 0;
    poseRex(rex, CARX - 1250, { ...STAND, head: chomp ? lerp(30, 0, sub(t, T.biteW + 0.1, T.biteW + 0.6)) : lerp(0, 22, sub(t, T.bite, T.biteW)), headY: chomp ? lerp(300, 0, sub(t, T.biteW + 0.1, T.biteW + 0.6)) : lerp(0, 200, sub(t, T.bite, T.biteW)), jaw: chomp ? chew : lerp(5, 48, sub(t, T.bite, T.biteW - 0.05)), eye: 1.2, look: 1, t, pitch: chomp ? 0 : 6 });
    carL.setAttribute('transform', chomp ? `translate(${-500 * ck},${-500 * Math.sin(ck * Math.PI) + 200 * ck * ck}) rotate(${-120 * ck})` : '');
    carR.setAttribute('transform', chomp ? `translate(${600 * ck},${-560 * Math.sin(ck * Math.PI) + 220 * ck * ck}) rotate(${140 * ck})` : '');
    car.setAttribute('transform', `translate(${CARX},${FLOOR})`);
    carBits.forEach((b, i) => { if (!chomp || ck >= 1) return; const a = hash(i, 3) * Math.PI - Math.PI, v = 500 + hash(i, 4) * 600; b.setAttribute('opacity', 1); b.setAttribute('transform', `translate(${CARX + Math.cos(a) * v * ck},${FLOOR - 300 + Math.sin(a) * v * ck + 900 * ck * ck}) rotate(${ck * 400 * (hash(i, 5) - 0.5)})`); });
    cS = 0.5; cX = CARX - 250; cY = FLOOR - 750;
    if (chomp && t < T.biteW + 0.4) { const j = (hash(frame, 9) - 0.5) * 40; cX += j; cY += j; }
    // ten alligators pop in
    if (t >= T.ten - 0.2) {
      gators.setAttribute('opacity', 1);
      gList.forEach((g, i) => { const k = backOut(sub(t, T.ten - 0.1 + i * 0.09, T.ten + 0.1 + i * 0.09)); const col = i % 2, row = Math.floor(i / 2); g.setAttribute('transform', `translate(${col ? 740 : 340},${570 + row * 105 + (col ? 30 : 0)}) scale(${k * 0.9})`); g.setAttribute('opacity', k > 0.01 ? 1 : 0); });
      placeLab('labGator', 340, 480, smooth(T.ten, T.ten + 0.2, t) * (1 - smooth(T.chomping, T.chomping + 0.2, t)), true);
    }
  } else if (t >= T.best && t < T.end) {
    // ===== THE PODIUM
    medal.setAttribute('opacity', 1); tony.setAttribute('opacity', 0);
    poseRex(rex, PODX - 250, { ...STAND, dy: -520, jaw: 18 + 6 * Math.sin(t * 4), head: -12, arm: -60 + 20 * Math.sin(t * 10), fore: -90, eye: 1.1, t, lid: 14 });
    medal.setAttribute('transform', `translate(${PODX + 380},${FLOOR - 520 - 980 + 260}) rotate(${6 * Math.sin(t * 3)})`);
    confetti.forEach((c, i) => { const u = (t * 0.6 + hash(i, 1)) % 1; c.setAttribute('opacity', 1); c.setAttribute('transform', `translate(${PODX - 1400 + hash(i, 2) * 2800 + Math.sin(t * 3 + i) * 60},${-1400 + u * 2600}) rotate(${t * 200 * (hash(i, 3) - 0.5) + i * 40})`); });
    cS = 0.36; cX = PODX; cY = FLOOR - 1050;
    $('sticker').innerHTML = 'STRONGEST BITE · ANY LAND ANIMAL<br><small style="font-size:30px">(probably)</small>';
    show($('sticker'), t, T.any - 0.4, T.end - 0.05, { pop: true });
  } else {
    // ===== SURVIVAL TIP: don't freeze — jog, forever
    const freeze = t >= T.freeze && t < T.jogE;
    const wide = smooth(T.end2, T.end2 + 0.6, t);
    if (freeze) poseTony(tx, { eye: 'shut', arms: [6, -6], mouth: 8, t, shake: 6, lines: false });
    else poseTony(tx, { run: 0.55, p: t * 2 * Math.PI * 2.4, lean: 3, eye: 'smug', mouth: 12, t, band: true, shades: true, lines: false, arms: t >= T.outro ? [0, 150 + 20 * Math.sin(t * 12)] : undefined });
    chaseRex(750, { band: true, sweat: true, arm: 40 * Math.sin(rp * 2), fore: -70 + 50 * Math.sin(rp * 2), jaw: 18 + 10 * Math.sin(t * 7), eye: 0.9, lid: 12 });
    if (freeze) { $('sticker').textContent = '✗ DON\'T FREEZE'; show($('sticker'), t, T.freeze, T.jogE - 0.05, { pop: true }); }
    mileSign.setAttribute('opacity', 1); mileSign.setAttribute('transform', `translate(${tonyX(T.end2) + 1700},${FLOOR})`);
    cS = lerp(0.42, 0.3, wide); cX = tx - lerp(480, 700, wide); cY = FLOOR - lerp(520, 800, wide);
  }
  if (!boardOn) world.parentNode.setAttribute('opacity', 1);
  for (const { g } of layers) g.parentNode.setAttribute('opacity', boardOn ? 0 : 1);
  applyCamera();

  // ---------- overlays ----------
  captions(tReal);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  show($('roar'), t, T.rex + 0.05, T.good - 0.1, { pop: true });
  show($('crack'), t, T.legs, T.speed - 0.1, { pop: true });
  show($('still'), t, T.perfectly - 0.1, T.nope - 0.05, { pop: true });
  show($('nope'), t, T.nope, T.eyes - 0.05, { pop: true });
  show($('sharp'), t, T.thirteen - 0.05, T.bite - 0.05, { pop: true });
  show($('never'), t, T.never - 0.05, T.outro - 0.05, { pop: true });
  // speedometer
  if (show($('speedo'), t, T.speed + 0.2, T.bad - 0.05)) {
    const v = 11 * smooth(T.speed + 0.3, T.eleven + 0.2, t) + (t > T.eleven ? 0.3 * Math.sin(t * 20) : 0);
    $('needle').setAttribute('transform', `rotate(${-90 + v / 20 * 180})`);
    $('speedArc').setAttribute('stroke-dasharray', `${(v / 20) * 345.6} 400`);
    $('speedN').textContent = `${Math.round(v)} mph`;
  }
  if (show($('bite'), t, T.fifty - 0.4, T.best - 0.05)) {
    const f = 57000 * smooth(T.fifty - 0.2, T.newtons + 0.2, t);
    $('biteN').textContent = `${Math.round(f / 100) * 100 > 0 ? Math.round(f / 100) * 100 : 0}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' N';
    $('biteFill').style.width = `${f / 57000 * 100}%`;
  }
  show($('srcRun'), t, T.sci + 0.6, T.jog - 0.1, { pop: false });
  show($('srcEyes'), t, T.hawk, T.bite - 0.1, { pop: false });
  show($('srcBite'), t, T.newtons, T.end - 0.1, { pop: false });
};
window.DURATION = DURATION;
window.SFX = [
  { t: T.rex, type: 'thump', f: 45, gain: 1.6 }, { t: T.rex, type: 'rumble', dur: 1.2, gain: 1.0 }, { t: T.rex + 0.02, type: 'scrape', dur: 0.8, gain: 0.7 },
  { t: T.chased, type: 'whoosh', dur: 0.5, gain: 0.6 },
  ...Array.from({ length: 6 }, (_, i) => ({ t: T.chased + 0.2 + i * 0.29, type: 'thump', f: 60, gain: 0.55 })),
  { t: T.sci - 0.1, type: 'whoosh', dur: 0.4, gain: 0.4 },
  { t: T.run, type: 'swell', dur: 0.7, gain: 0.5 },
  { t: T.legs, type: 'crackle', dur: 0.4, gain: 1.0 }, { t: T.legs, type: 'thump', f: 50, gain: 1.2 },
  { t: T.speed - 0.1, type: 'whoosh', dur: 0.4, gain: 0.4 },
  ...Array.from({ length: 11 }, (_, i) => ({ t: T.speed + 0.35 + i * 0.27, type: 'thump', f: 55, gain: 0.5 })),
  { t: T.eleven, type: 'chime', f: 988, gain: 0.45 },
  { t: T.jogW, type: 'blip', f: 600, slope: 400, dur: 0.15, gain: 0.35 },
  { t: T.bad + 0.25, type: 'scrape', dur: 0.35, gain: 0.6 },
  { t: T.perfectly, type: 'swell', dur: 1.0, gain: 0.5 },
  { t: T.nope, type: 'thump', f: 70, gain: 1.0 }, { t: T.nope, type: 'blip', f: 300, slope: -200, dur: 0.4, gain: 0.5 },
  { t: T.eyes - 0.1, type: 'whoosh', dur: 0.4, gain: 0.4 },
  { t: T.hawk, type: 'blip', f: 1400, slope: 800, dur: 0.2, gain: 0.3 },
  { t: T.chart - 0.1, type: 'whoosh', dur: 0.3, gain: 0.3 },
  { t: T.thirteen, type: 'chime', f: 1175, gain: 0.5 },
  { t: T.bite - 0.1, type: 'whoosh', dur: 0.4, gain: 0.4 },
  { t: T.biteW, type: 'thump', f: 40, gain: 1.6 }, { t: T.biteW, type: 'crackle', dur: 0.6, gain: 0.9 },
  { t: T.fifty, type: 'swell', dur: 1.0, gain: 0.5 },
  ...Array.from({ length: 10 }, (_, i) => ({ t: T.ten - 0.1 + i * 0.09, type: 'blip', f: 500 + i * 60, slope: 300, dur: 0.06, gain: 0.3 })),
  { t: T.best - 0.1, type: 'chime', f: 1047, gain: 0.5 }, { t: T.best, type: 'chime', f: 1319, gain: 0.45 }, { t: T.best + 0.12, type: 'chime', f: 1568, gain: 0.4 },
  { t: T.end - 0.1, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T.freeze, type: 'scrape', dur: 0.3, gain: 0.5 },
  { t: T.jogE, type: 'blip', f: 600, slope: 400, dur: 0.15, gain: 0.35 },
  { t: T.never, type: 'thump', f: 60, gain: 0.9 },
];
window.MUSIC = { style: 'beat', bpm: 118, roots: [41.2, 46.25, 36.71, 38.89], gain: 0.75 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
