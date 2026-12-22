// "What if you ate too many bananas?" — paper-cutout comedy with Big Tony.
// Hand-cut SVG paper, drop shadows, grain and 12 fps stop-motion.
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


// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/banana/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  many: wAt('hook', 'too'),
  radio: L.radio.start - 0.08, radioW: wAt('radio', 'radioactive'),
  why: L.why.start - 0.08, potassium: wAt('why', 'potassium'), tiny: wAt('why', 'tiny'), k40: wAt('why', 'potassium-forty'),
  dose: L.dose.start - 0.08, zero: wAt('dose', 'zero'), basically: wAt('dose', 'basically'),
  ct: L.ct.start - 0.08, seventy: wAt('ct', 'seventy'),
  lethal: L.lethal.start - 0.08, deadly: wAt('lethal', 'deadly'), thirty: wAt('lethal', 'thirty-five'),
  twist: L.twist.start - 0.08, body: wAt('twist', 'body'), flushes: wAt('twist', 'flushes'), never: wAt('twist', 'never'),
  you: L.you.start - 0.08, tonyW: wAt('you', 'tony'), youre: wAt('you', "you're"),
  outro: L.outro.start - 0.08,
};
const FLOOR = 1150;
const root = $('root');
const layers = [];
function layer(f, shadow = true) { const outer = el('g', shadow ? { filter: 'url(#sh)' } : {}, root); const g = el('g', {}, outer); layers.push({ g, f }); return g; }
const wallL = layer(1, false), world = layer(1), front = layer(1);
const board = el('g', {}, root);

// ---------- kitchen ----------
P(wallL, rectP(-3000, -3000, 9000, 3000 + FLOOR, 10), '#f3d9a4');
for (let x = -3000; x < 6000; x += 90) P(wallL, rectP(x, -3000, 30, 3000 + FLOOR, 11 + x), '#ebcb8e');
P(wallL, rectP(-3000, FLOOR - 20, 9000, 2000, 12), '#a8703f');
for (let x = -3000; x < 6000; x += 240) P(wallL, rectP(x, FLOOR - 20, 8, 2000, 13 + x), '#8c5a30');
// window
P(world, rectP(700, 380, 300, 360, 20), '#fffaf0');
P(world, rectP(722, 402, 256, 316, 21), '#9fd3e8');
P(world, blob([[760, 560], [800, 520], [860, 530], [900, 570], [840, 590]], 22, 4, 2), '#fff');
P(world, rectP(845, 402, 12, 316, 23), '#fffaf0'); P(world, rectP(722, 554, 256, 12, 24), '#fffaf0');
// wall clock
P(world, circ(70, 16, 30, 200, 500), '#fff'); P(world, rectP(196, 450, 8, 52, 31), '#23201b'); P(world, rectP(200, 496, 40, 8, 32), '#23201b');
// potassium gauge on the wall (for the twist)
const gaugeG = el('g', { transform: 'translate(170,700)', opacity: 0 }, world);
P(gaugeG, rectP(-90, -150, 180, 300, 40), '#f6efdc');
P(gaugeG, rectP(-30, -120, 60, 220, 41), '#e6dcc2');
const gaugeFill = el('rect', { x: -30, y: -10, width: 60, height: 110, fill: '#2f8a3a' }, gaugeG);
P(gaugeG, rectP(-50, -12, 100, 6, 42), '#23201b');
el('text', { x: 0, y: 136, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 30, fill: '#23201b' }, gaugeG).textContent = 'BODY K';

// ---------- bananas ----------
function banana(parent, s, seed, peeled = false) {
  const g = el('g', {}, parent);
  P(g, blob([[-90, -10], [-40, 30], [40, 30], [90, -10], [100, -30], [40, 0], [-40, 0], [-100, -30]], seed, 4, 2), '#f2c230');
  P(g, blob([[-80, 0], [-30, 22], [30, 22], [80, 0], [40, 10], [-40, 10]], seed + 1, 3, 1), '#ffde5a');
  P(g, rectP(-110, -40, 20, 16, seed + 2), '#6b4a22'); P(g, rectP(96, -36, 14, 12, seed + 3), '#3a2a1a');
  g.setAttribute('transform', `scale(${s})`);
  return g;
}
function peel(parent, x, y, s, rot, seed) {
  const g = el('g', { transform: `translate(${x},${y}) rotate(${rot}) scale(${s})` }, parent);
  for (let k = 0; k < 4; k++) P(g, blob([[0, 0], [-16, -40], [-6, -90], [10, -90], [16, -40]], seed + k, 3, 2), k % 2 ? '#f2c230' : '#e8b420', { transform: `rotate(${k * 90 - 45})` });
  return g;
}
// peel pile + bunch on the table (front layer)
const peels = el('g', {}, front);
for (let i = 0; i < 9; i++) peel(peels, 220 + (i % 5) * 34 + hash(i, 1) * 20, 960 - Math.floor(i / 5) * 30 - hash(i, 2) * 10, 0.7, hash(i, 3) * 360, 100 + i * 7);
const bunch = el('g', { transform: 'translate(780,930)' }, front);
for (let i = 0; i < 5; i++) { const b = banana(bunch, 0.85, 200 + i * 5); b.setAttribute('transform', `translate(${(i - 2) * 26},${-Math.abs(i - 2) * 8}) rotate(${(i - 2) * 16 - 70}) scale(0.85)`); }
// Tony goes between the wall and the table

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
const motion = [];
function poseTony(x, o) {
  const run = o.run || 0, p = o.p || 0;
  const legA = run * 38 * Math.sin(p), armA = run * 60 * Math.sin(p);
  const bob = -run * 18 * Math.abs(Math.sin(p));
  const shake = o.shake ? (hash(Math.floor((o.t || 0) * 24), 5) - 0.5) * o.shake : 0;
  tony.setAttribute('transform', `translate(${x + shake},${FLOOR + (o.y || 0) + bob}) rotate(${o.lean || 0}) scale(${o.flip ? -1 : 1},1)`);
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


// vision: top-down head with two vision cones
const vision = el('g', {}, board);
const vCones = el('g', { opacity: 0.9 }, vision);
const coneL = P(vCones, 'M0 0 L-620 -900 L180 -900 Z', '#ffd23f', { opacity: 0.35 });
const coneR = P(vCones, 'M0 0 L-180 -900 L620 -900 Z', '#ffd23f', { opacity: 0.35 });
const overlap = P(vCones, 'M0 -10 L-180 -900 L180 -900 Z', '#d9452b', { opacity: 0.45 });
const vHead = el('g', { filter: 'url(#sh)' }, vision);
P(vHead, blob([[-150, 160], [-170, -60], [-110, -260], [0, -330], [110, -260], [170, -60], [150, 160]], 4100, 4, 3), '#6ba84f');
// the table in front of Tony
P(front, rectP(120, 960, 840, 46, 300), '#8a5a34');
P(front, rectP(140, 1006, 800, 160, 301), '#a06a3e');
for (const x of [160, 880]) P(front, rectP(x, 1006, 40, 150, 302 + x), '#6b4428');
front.appendChild(peels); front.appendChild(bunch);
// banana in Tony's hand
const handBan = el('g', {}, world);
const hb = banana(handBan, 0.75, 400);
// Geiger counter on the table
const geiger = el('g', { transform: 'translate(820,900)', opacity: 0 }, front);
P(geiger, rectP(-110, -90, 220, 150, 500), '#f0b43a');
P(geiger, rectP(-80, -70, 160, 90, 501), '#f6efdc');
const needle = el('rect', { x: -3, y: -70, width: 6, height: 70, fill: '#d9452b', transform: 'translate(0,10)' }, geiger);
el('circle', { cx: 0, cy: 10, r: 10, fill: '#23201b' }, geiger);
P(geiger, rectP(70, -150, 18, 70, 502), '#23201b');
const wand = el('g', {}, front);
P(wand, rectP(-12, -14, 200, 28, 510), '#5a5a62'); P(wand, rectP(180, -22, 60, 44, 511), '#23201b');
const clicks = el('g', {}, front);
const clickTxt = Array.from({ length: 6 }, (_, i) => { const t = el('text', { 'font-family': 'Inter', 'font-weight': 900, 'font-size': 44, fill: '#d9452b', 'text-anchor': 'middle', opacity: 0 }, clicks); t.textContent = 'click!'; return t; });
const trefoil = el('g', { opacity: 0 }, front);
P(trefoil, circ(70, 18, 520), '#ffd23f'); el('circle', { cx: 0, cy: 0, r: 12, fill: '#23201b' }, trefoil);
for (let k = 0; k < 3; k++) P(trefoil, 'M0 0 L-24 -60 A64 64 0 0 1 24 -60Z', '#23201b', { transform: `rotate(${k * 120})` });
// flowing potassium atoms for the twist
const kIn = Array.from({ length: 8 }, (_, i) => { const g = el('g', { opacity: 0 }, front); P(g, circ(26, 12, 600 + i), '#f08a3a'); el('text', { x: 0, y: 11, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 30, fill: '#fff' }, g).textContent = 'K'; return g; });
const outArrow = el('g', { opacity: 0 }, front);
P(outArrow, cutPath([[0, -20], [150, -20], [150, -50], [230, 0], [150, 50], [150, 20], [0, 20]], 650), '#2f8a3a');

// CT scanner off to the right of the kitchen (world x ~ 2600)
const CTX = 2600;
const ct = el('g', {}, world);
P(ct, rectP(CTX - 120, 640, 240, 520, 700), '#e8e8f0');
P(ct, circ(300, 30, 701, CTX, 760), '#e8e8f0'); P(ct, circ(170, 26, 702, CTX, 760), '#2b3a6b');
P(ct, rectP(CTX - 600, 860, 1000, 40, 703), '#cfd4e8'); P(ct, rectP(CTX - 560, 900, 40, 250, 704), '#9aa0b8');
const ctPile = el('g', {}, world);
const PILE = Array.from({ length: 70 }, (_, i) => {
  const row = Math.floor(Math.sqrt(i * 2)); const g = el('g', { opacity: 0 }, ctPile);
  const b = banana(g, 0.6, 800 + i); return { g, x: CTX + 640 + (hash(i, 1) - 0.5) * (520 - row * 40), y: FLOOR - 20 - row * 40 - hash(i, 2) * 20, r: hash(i, 3) * 360, at: i / 70 };
});

// ---------- boards (screen space) ----------
const boardBg = P(board, rectP(-20, -20, W + 40, H + 40, 4000), '#2b3a6b');
const boardDots = el('g', { opacity: 0.22 }, board);
for (let i = 0; i < 14; i++) el('rect', { x: 0, y: 140 + i * 140, width: W, height: 3, fill: '#fff' }, boardDots);
for (let i = 0; i < 8; i++) el('rect', { x: 60 + i * 140, y: 0, width: 3, height: H, fill: '#fff' }, boardDots);
// atoms board: a giant cut-open banana full of potassium
const atoms = el('g', { filter: 'url(#sh)' }, board);
const bigB = el('g', { transform: 'translate(540,800) scale(4.4)' }, atoms);
banana(bigB, 1, 900);
P(bigB, blob([[-70, -6], [-30, 16], [30, 16], [70, -6], [30, 4], [-30, 4]], 905, 3, 1), '#fff6d0');
const kAtoms = Array.from({ length: 16 }, (_, i) => {
  const g = el('g', { opacity: 0 }, atoms);
  const u = 0.08 + 0.84 * (i + 0.5) / 16, x = 540 + (u - 0.5) * 760, y = 880 - 4 * (u - 0.5) ** 2 * 150 + (i % 2 ? -26 : 22);
  const special = i === 10;
  if (special) { el('circle', { cx: 0, cy: 0, r: 60, fill: '#7ee07a', filter: 'url(#glow)', opacity: 0.8 }, g); }
  P(g, circ(special ? 46 : 34, 14, 950 + i), special ? '#3fbf4a' : '#f08a3a');
  el('text', { x: 0, y: special ? 12 : 10, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': special ? 30 : 30, fill: '#fff' }, g).textContent = special ? '⁴⁰K' : 'K';
  return { g, x, y, special };
});
// mountain board: 35 million bananas (well, a few hundred)
const mount = el('g', {}, board);
P(mount, rectP(-20, -20, W + 40, H + 40, 4100), '#9fd3e8');
P(mount, rectP(-20, 1150, W + 40, 900, 4101), '#7cb35a');
const mtn = el('g', { filter: 'url(#sh)' }, mount);
const MB = [];
for (let i = 0; i < 260; i++) {
  const yy = 1150 - Math.sqrt(hash(i, 1)) * 0 - (i / 260) * 0; // placeholder
  const v = hash(i, 2), h = 1 - Math.sqrt(hash(i, 3));
  const y = 1150 - h * 900, half = (1150 - y) / 900 * 0 + (y - 250) / 900 * 480;
  const x = 540 + (v - 0.5) * 2 * Math.max(30, half);
  const g = el('g', { transform: `translate(${x},${y}) rotate(${hash(i, 4) * 360}) scale(0.55)` }, mtn);
  banana(g, 1, 1000 + i);
  MB.push({ g, y });
}
const mClouds = el('g', {}, mount);
for (const [x, y, s] of [[180, 520, 1], [880, 640, 0.8], [420, 380, 0.7]]) P(mClouds, blob([[x - 120 * s, y], [x - 60 * s, y - 60 * s], [x + 40 * s, y - 70 * s], [x + 120 * s, y], [x, y + 30 * s]], x, 4, 3), '#fff', { opacity: 0.92 });
const miniTony = el('g', { transform: 'translate(880,1150)', filter: 'url(#sh)' }, mount);
P(miniTony, rectP(-14, -60, 28, 60, 4200), '#1c1236'); P(miniTony, rectP(-20, -110, 40, 54, 4201), '#e8364f'); P(miniTony, circ(20, 12, 4202, 0, -130), '#c98a5e');
const miniEye = el('circle', { cx: -6, cy: -134, r: 4, fill: '#23201b' }, miniTony);

// ---------- camera ----------
let cS = 1, cX = 540, cY = 960;
function applyCamera() { for (const { g, f } of layers) g.setAttribute('transform', `translate(${W / 2},${H / 2}) scale(${cS}) translate(${-cX * f},${-cY})`); }
const toScreen = (x, y) => [W / 2 + (x - cX) * cS, H / 2 + (y - cY) * cS];
function lab(id, t, a, b, x, y, screen = false) {
  const e = $(id); const on = t >= a && t < b;
  const [sx, sy] = screen ? [x, y] : toScreen(x, y);
  e.style.left = `${sx}px`; e.style.top = `${sy}px`; e.style.opacity = on ? 1 : 0;
  e.style.transform = `translate(-50%,-50%) rotate(-3deg) scale(${on ? 0.6 + 0.4 * backOut((t - a) / 0.25) : 1})`;
}
function stamp(id, t, a, b) {
  const e = $(id); if (t < a || t > b) { e.style.opacity = 0; return; }
  e.style.opacity = 1; e.style.transform = `scale(${lerp(1.7, 1, backOut((t - a) / 0.25))})`;
}
const handAt = (i, ang) => { const s = i ? 1 : -1, a = rad(ang); return [s * 120 - 165 * Math.sin(a), -480 + 165 * Math.cos(a)]; };
const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF… <span class="y">TOO MANY BANANAS</span>'],
  [T.why, 'WHY <span class="y">BANANAS?</span>'],
  [T.dose, 'HOW <span class="y">MANY?</span>'],
  [T.twist, 'THE <span class="y">TWIST</span>'],
  [T.you, 'PLOT <span class="y">TWIST</span>'],
];

window.renderAt = (tReal) => {
  const t = Math.floor(tReal * 12) / 12;
  captions(tReal);
  for (const id of ['radio', 'nothing', 'flushed', 'youMore', 'follow']) $(id).style.opacity = 0;
  for (const id of ['labK', 'labK40', 'labCT', 'labAll', 'labMe', 'labBan']) $(id).style.opacity = 0;
  $('hud').style.opacity = 0;
  board.setAttribute('display', 'none'); atoms.setAttribute('display', 'none'); mount.setAttribute('display', 'none');
  geiger.setAttribute('opacity', 0); wand.setAttribute('opacity', 0); trefoil.setAttribute('opacity', 0); clickTxt.forEach((c) => c.setAttribute('opacity', 0));
  gaugeG.setAttribute('opacity', 0); outArrow.setAttribute('opacity', 0); kIn.forEach((k) => k.setAttribute('opacity', 0));
  handBan.setAttribute('opacity', 0); ctPile.setAttribute('display', 'none');
  cS = 1; cX = 540; cY = 960;
  const eatPhase = (t * 2.2) % 1, chomp = eatPhase > 0.5;
  const showHand = (i, ang, rot = 0) => { const [hx, hy] = handAt(i, ang); handBan.setAttribute('opacity', 1); handBan.setAttribute('transform', `translate(${540 + hx},${FLOOR + hy}) rotate(${rot})`); };
  const clickBurst = (n, x, y) => clickTxt.slice(0, n).forEach((c, i) => { const ph = ((t * 3 + i / n) % 1); c.setAttribute('opacity', 1 - ph); c.setAttribute('x', x + Math.cos(i * 2.1) * (60 + ph * 90)); c.setAttribute('y', y - 40 - ph * 120 + Math.sin(i * 2.1) * 30); });

  if (t < T.radio) {
    // ===== hook: Tony munching through a pile =====
    cS = 1.25; cY = 760 + 20 * Math.sin(t);
    poseTony(540, { eye: 'smug', mouth: chomp ? 30 : 10, mouthW: chomp ? 50 : 40, arms: [chomp ? -118 : -90, -10], t });
    showHand(0, chomp ? -118 : -90, chomp ? -20 : 10);
  } else if (t < T.why) {
    // ===== radioactive?! =====
    const k = t - T.radio;
    const shock = t >= T.radioW - 0.1;
    cS = shock ? 1.4 : 1.25; cY = shock ? 720 : 760; cX = 560;
    poseTony(540, { eye: shock ? 'wide' : 'smug', mouth: shock ? 50 : 10, mouthW: 40, arms: shock ? [150, -150] : [-118, -10], t, shake: shock ? 10 : 0, sweat: shock, red: shock ? 0.1 : 0 });
    if (!shock) showHand(0, -118, -20);
    else { handBan.setAttribute('opacity', 1); const f = sub(t, T.radioW - 0.1, T.radioW + 0.4); handBan.setAttribute('transform', `translate(${470 + f * 40},${FLOOR - 560 + f * 420}) rotate(${f * 300})`); }
    geiger.setAttribute('opacity', 1); needle.setAttribute('transform', `translate(0,10) rotate(${-40 + 60 * Math.abs(Math.sin(t * 13))})`);
    clickBurst(shock ? 4 : 2, 820, 800);
    trefoil.setAttribute('opacity', shock ? 1 : 0); trefoil.setAttribute('transform', `translate(780,780) rotate(${t * 40}) scale(${shock ? backOut(sub(t, T.radioW - 0.1, T.radioW + 0.2)) : 0})`);
    stamp('radio', t, T.radioW, T.why - 0.05);
  } else if (t < T.dose) {
    // ===== atoms board =====
    board.setAttribute('display', 'inline'); atoms.setAttribute('display', 'inline');
    kAtoms.forEach((a, i) => {
      const on = a.special ? t >= T.k40 - 0.1 : t >= T.potassium + i * 0.03;
      a.g.setAttribute('opacity', on ? 1 : 0);
      const pop = a.special ? backOut(sub(t, T.k40 - 0.1, T.k40 + 0.2)) * 1.3 : backOut(sub(t, T.potassium + i * 0.03, T.potassium + i * 0.03 + 0.25));
      a.g.setAttribute('transform', `translate(${a.x},${a.y + 4 * Math.sin(t * 6 + i)}) scale(${pop})`);
    });
    lab('labK', t, T.potassium + 0.3, T.dose, 300, 600, true);
    lab('labK40', t, T.k40, T.dose, 600, 1060, true);
  } else if (t < T.ct) {
    // ===== one banana =====
    cS = 1.35; cY = 740; cX = 540;
    const nothing = t >= T.basically - 0.05;
    poseTony(540, { eye: nothing ? 'smug' : 'neutral', mouth: 10, arms: nothing ? [130, -130] : [180, -10], t });
    if (!nothing) showHand(0, 180, -10);
    $('hud').style.opacity = 1; $('hudK').textContent = 'ONE BANANA'; $('hudN').textContent = '0.1 µSv'; $('hudS').textContent = 'of radiation';
    geiger.setAttribute('opacity', 1); needle.setAttribute('transform', `translate(0,10) rotate(${-40 + 6 * Math.sin(t * 9)})`);
    stamp('nothing', t, T.basically, T.ct - 0.05);
  } else if (t < T.lethal) {
    // ===== chest CT = 70,000 bananas =====
    const k = ease(sub(t, T.ct, T.ct + 0.7));
    cS = lerp(1.0, 0.62, k); cX = lerp(540, CTX + 20, k); cY = lerp(960, 780, k);
    ctPile.setAttribute('display', 'inline');
    const tx = CTX - 800 + 220 * ease(sub(t, T.ct + 0.6, T.ct + 1.3));
    poseTony(tx, { lean: 90, y: -390, eye: 'shut', mouth: 10, arms: [180, -180], t });
    const fill = sub(t, T.seventy - 0.4, T.seventy + 0.8);
    PILE.forEach((p) => { const on = p.at <= fill; p.g.setAttribute('opacity', on ? 1 : 0); p.g.setAttribute('transform', `translate(${p.x},${p.y - (on ? 0 : 0)}) rotate(${p.r})`); });
    $('hud').style.opacity = t > T.seventy - 0.3 ? 1 : 0; $('hudK').textContent = 'CHEST CT SCAN ≈'; $('hudN').textContent = Math.round(70000 * ease(fill)).toLocaleString('en-US') + ' 🍌'; $('hudS').textContent = '≈ 7 mSv';
  } else if (t < T.twist) {
    // ===== banana mountain =====
    board.setAttribute('display', 'inline'); mount.setAttribute('display', 'inline');
    const g = sub(t, T.lethal + 0.1, T.thirty + 0.6);
    MB.forEach((b) => b.g.setAttribute('opacity', (1150 - b.y) / 900 <= g * 1.05 ? 1 : 0));
    miniEye.setAttribute('cy', -134 - 2 * g);
    $('hud').style.opacity = t > T.deadly ? 1 : 0; $('hudK').textContent = 'DEADLY DOSE ≈'; $('hudN').textContent = Math.round(35e6 * ease(sub(t, T.deadly, T.thirty + 0.6))).toLocaleString('en-US') + ' 🍌'; $('hudS').textContent = '≈ 3.5 Sv';
    lab('labAll', t, T.thirty + 0.6, T.twist, 760, 1080, true);
  } else if (t < T.you) {
    // ===== flushed out =====
    cS = 1.2; cY = 760; cX = 520;
    poseTony(540, { eye: 'smug', mouth: chomp ? 30 : 10, mouthW: 46, arms: [chomp ? -118 : -90, -10], t });
    showHand(0, chomp ? -118 : -90, chomp ? -20 : 10);
    gaugeG.setAttribute('opacity', 1);
    gaugeFill.setAttribute('height', 110 + 4 * Math.sin(t * 7)); gaugeFill.setAttribute('y', -10 - 4 * Math.sin(t * 7));
    if (t > T.flushes - 0.2) {
      outArrow.setAttribute('opacity', 1); outArrow.setAttribute('transform', `translate(${680 + 10 * Math.sin(t * 8)},780)`);
      kIn.forEach((k, i) => { const ph = (t * 0.8 + i / kIn.length) % 1; const x = ph < 0.4 ? lerp(800, 545, ph / 0.4) : lerp(545, 1000, (ph - 0.4) / 0.6), y = ph < 0.4 ? lerp(760, 590, ph / 0.4) : lerp(700, 780, (ph - 0.4) / 0.6); k.setAttribute('opacity', 1); k.setAttribute('transform', `translate(${x},${y})`); });
    }
    stamp('flushed', t, T.flushes, T.you - 0.05);
  } else {
    // ===== you're more radioactive + outro =====
    const outro = t >= T.outro;
    cS = 1.2; cY = 760; cX = 560;
    const atTony = t >= T.youre - 0.1;
    poseTony(540, { eye: atTony && !outro ? 'wide' : outro ? 'smug' : 'neutral', mouth: atTony && !outro ? 46 : 12, mouthW: 40, arms: outro ? [-118, 150 + 20 * Math.sin(t * 12)] : [180, -10], t, sweat: atTony && !outro, shake: atTony && !outro ? 5 : 0 });
    if (outro) showHand(0, -118, -20); else showHand(0, 180, -10);
    geiger.setAttribute('opacity', 1); wand.setAttribute('opacity', 1);
    const wa = atTony ? -150 : -100;
    wand.setAttribute('transform', `translate(800,820) rotate(${wa})`);
    needle.setAttribute('transform', `translate(0,10) rotate(${atTony ? 20 + 18 * Math.abs(Math.sin(t * 17)) : -40 + 10 * Math.abs(Math.sin(t * 11))})`);
    clickBurst(atTony && !outro ? 6 : 1, atTony ? 760 : 760, atTony ? 560 : 860);
    lab('labMe', t, T.youre + 0.3, T.outro, 300, 560, true);
    lab('labBan', t, T.tonyW, T.outro, 830, 1110, true);
    stamp('youMore', t, T.youre, T.outro - 0.05);
    stamp('follow', t, T.outro + 0.1, DURATION);
  }
  applyCamera();
  const pill = [...pills].reverse().find((p) => tReal >= p[0]);
  $('pillText').innerHTML = pill[1];
  show($('pill'), tReal, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  show($('srcDose'), tReal, T.zero, T.twist - 0.1);
  show($('srcFlush'), tReal, T.flushes, T.you - 0.1);
};

window.DURATION = DURATION;
const crunch = Array.from({ length: Math.floor(T.radio * 2.2) }, (_, i) => ({ t: (i + 0.5) / 2.2, type: 'scrape', dur: 0.08, gain: 0.3 }));
const tick = (a, b, rate, g = 0.25) => Array.from({ length: Math.floor((b - a) * rate) }, (_, i) => ({ t: a + (i + hash(i, 9) * 0.6) / rate, type: 'blip', f: 2400, dur: 0.02, gain: g }));
window.SFX = [
  ...crunch,
  ...tick(T.radio, T.radioW - 0.1, 3), ...tick(T.radioW - 0.1, T.why - 0.1, 12, 0.3),
  { t: T.radioW, type: 'thump', f: 70, gain: 1.0 },
  { t: T.radioW + 0.1, type: 'whoosh', dur: 0.4, gain: 0.5 },
  { t: T.potassium, type: 'swell', dur: 0.8, gain: 0.35 },
  ...Array.from({ length: 8 }, (_, i) => ({ t: T.potassium + i * 0.08, type: 'blip', f: 700 + i * 60, dur: 0.05, gain: 0.2 })),
  { t: T.k40 - 0.1, type: 'chime', f: 990, gain: 0.45 },
  ...tick(T.dose, T.ct - 0.1, 1.5),
  { t: T.basically, type: 'thump', f: 120, gain: 0.6 },
  { t: T.ct, type: 'whoosh', dur: 0.7, gain: 0.5 },
  ...Array.from({ length: 10 }, (_, i) => ({ t: T.seventy - 0.4 + i * 0.12, type: 'thump', f: 160 + (i % 3) * 30, gain: 0.3 })),
  { t: T.lethal + 0.1, type: 'rumble', dur: 1.8, gain: 0.6 },
  { t: T.thirty, type: 'thump', f: 55, gain: 0.9 },
  { t: T.twist, type: 'whoosh', dur: 0.5, gain: 0.4 },
  ...Array.from({ length: Math.floor((T.you - T.twist) * 2.2) }, (_, i) => ({ t: T.twist + (i + 0.5) / 2.2, type: 'scrape', dur: 0.08, gain: 0.25 })),
  { t: T.flushes, type: 'swell', dur: 0.6, gain: 0.4 },
  { t: T.flushes + 0.4, type: 'chime', f: 784, gain: 0.35 },
  ...tick(T.you, T.youre - 0.1, 2), ...tick(T.youre - 0.1, T.outro, 16, 0.3),
  { t: T.youre, type: 'thump', f: 80, gain: 0.9 },
  { t: T.outro + 0.1, type: 'chime', f: 1046, gain: 0.45 },
];
window.MUSIC = { style: 'beat', bpm: 116, roots: [43.65, 49.0, 41.2, 36.71], gain: 0.72 };
window.renderAt(0);
window.sceneReady = true;

// paper grain
{
  const g = $('grain').getContext('2d'), img = g.createImageData(540, 960);
  for (let i = 0; i < img.data.length; i += 4) { const n = 200 + hash(i, 3) * 55 - (hash(i >> 9, 4) < 0.02 ? 30 : 0); img.data[i] = n; img.data[i + 1] = n * 0.985; img.data[i + 2] = n * 0.95; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.08; g.strokeStyle = '#6b5a40';
  for (let i = 0; i < 900; i++) { const x = hash(i, 1) * 540, y = hash(i, 2) * 960, a = hash(i, 3) * 6.3, l = 4 + hash(i, 4) * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(40,40,40,1)'; g.fillRect(0, 0, 540, 960);
}
