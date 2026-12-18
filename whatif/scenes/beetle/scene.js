// "What if Big Tony played tug of war against a dung beetle?" — flat motion comedy:
// flat shapes, no outlines, springy follow-through, deadpan sticker gags.
import { makeCaptions, show } from '/lib/captions.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const spring = (dt, f = 14, d = 7) => (dt <= 0 ? 0 : 1 - Math.exp(-d * dt) * Math.cos(f * dt)); // 0 → 1 with overshoot
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/beetle/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T = {
  red: L.red.start - 0.1, blue: L.blue.start - 0.1, r1: L.r1.start - 0.1, pull: wAt('r1', 'pull') - 0.03,
  tonyPull: L.r1b.start - 0.1, beetleShot: wAt('r1b', 'the') - 0.1, r1c: L.r1c.start - 0.1, yank: wAt('r1c', 'back') - 0.02,
  lot: L.down.start - 0.15, real: L.real.start - 0.1, eleven: wAt('real', 'eleven') - 0.05, whale: wAt('real', 'for') - 0.1,
  diet: L.diet.start - 0.1, asks: wAt('diet', 'asks') - 0.1, poop: L.diet.end + 0.08, diet2: L.diet2.start - 0.1,
  final: L.final.start - 0.1, outro: L.outro.start - 0.1,
};

// ---------- the stadium ----------
const world = $('world'), fx = $('fx');
const FLOOR = 1150, LOT = 4000, WX = 8000;
el('rect', { x: -2000, y: -2000, width: 14000, height: 6000, fill: '#1c1236' }, world);
const spots = [];
const spotCols = ['#ff4f9a', '#3fd0ff', '#ffc53d', '#7cff9a', '#b18cff'];
for (let i = 0; i < 6; i++) spots.push(el('polygon', { fill: spotCols[i % 5], opacity: 0.14 }, world));
const crowd = [];
for (let r = 0; r < 3; r++) for (let i = 0; i < 30; i++) {
  const x = -600 + i * 78 + (r % 2) * 39, y = 660 + r * 70;
  const g = el('g', {}, world);
  el('rect', { x: x - 30, y: y + 18, width: 60, height: 90, rx: 24, fill: ['#2b1f52', '#33265f', '#241a47'][r] }, g);
  el('circle', { cx: x, cy: y, r: 24, fill: ['#3a2c6b', '#43347a', '#2f235a'][r] }, g);
  crowd.push({ g, ph: hash(r, i) * 6.3 });
}
el('rect', { x: -700, y: 880, width: 2500, height: 40, fill: '#ff4f9a' }, world); // ad board
for (let i = 0; i < 12; i++) el('rect', { x: -680 + i * 210, y: 890, width: 120, height: 20, rx: 6, fill: '#ffffff', opacity: 0.35 }, world);
function field(x0) {
  el('polygon', { points: `${x0 - 700},${FLOOR - 230} ${x0 + 1800},${FLOOR - 230} ${x0 + 1900},${FLOOR + 400} ${x0 - 800},${FLOOR + 400}`, fill: '#2f9e5a' }, world);
  for (let i = 0; i < 10; i++) el('polygon', { points: `${x0 - 700 + i * 260},${FLOOR - 230} ${x0 - 570 + i * 260},${FLOOR - 230} ${x0 - 520 + i * 280},${FLOOR + 400} ${x0 - 660 + i * 280},${FLOOR + 400}`, fill: '#37ad64' }, world);
  el('rect', { x: x0 - 900, y: FLOOR + 400, width: 2900, height: 900, fill: '#3b2a75' }, world);
}
field(0); field(WX);
// mud pit in the middle
el('ellipse', { cx: 520, cy: FLOOR - 10, rx: 120, ry: 34, fill: '#6b4426' }, world);
el('ellipse', { cx: 505, cy: FLOOR - 16, rx: 60, ry: 12, fill: '#83552f' }, world);
el('rect', { x: 516, y: FLOOR - 330, width: 8, height: 320, fill: '#ffffff', opacity: 0.0 }, world);

// ---------- parking lot set ----------
el('rect', { x: LOT - 900, y: -1000, width: 2900, height: 3000, fill: '#141a33' }, world);
for (let i = 0; i < 40; i++) el('circle', { cx: LOT - 600 + hash(i, 1) * 2200, cy: 200 + hash(i, 2) * 500, r: 2 + hash(i, 3) * 3, fill: '#fff', opacity: 0.7 }, world);
el('rect', { x: LOT - 900, y: 820, width: 2900, height: 150, fill: '#232a4a' }, world); // distant stadium wall
el('circle', { cx: LOT - 260, cy: 520, r: 190, fill: '#2b1f52' }, world);
el('rect', { x: LOT - 450, y: 520, width: 380, height: 300, fill: '#2b1f52' }, world);
el('polygon', { points: `${LOT - 900},970 ${LOT + 2000},970 ${LOT + 2000},2000 ${LOT - 900},2000`, fill: '#3d4052' }, world);
for (let i = 0; i < 9; i++) el('polygon', { points: `${LOT - 600 + i * 300},990 ${LOT - 585 + i * 300},990 ${LOT - 620 + i * 340},1500 ${LOT - 640 + i * 340},1500`, fill: '#e9e6f0', opacity: 0.8 }, world);
const sign = el('g', { transform: `translate(${LOT + 860},600)` }, world);
el('rect', { x: -6, y: 0, width: 12, height: 420, fill: '#8a8fa8' }, sign);
el('rect', { x: -70, y: -130, width: 140, height: 140, rx: 20, fill: '#3fd0ff' }, sign);
el('text', { x: 0, y: -22, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 110, fill: '#fff' }, sign).textContent = 'P';
function car(x, y, col, dent = false) {
  const g = el('g', { transform: `translate(${x},${y})` }, world);
  el('ellipse', { cx: 0, cy: 10, rx: 270, ry: 22, fill: '#000', opacity: 0.25 }, g);
  el('rect', { x: -260, y: -130, width: 520, height: 120, rx: 40, fill: col }, g);
  el('path', { d: dent ? 'M-150 -128 L-110 -230 L110 -230 L150 -128 L60 -128 Q0 -60 -60 -128 Z' : 'M-150 -128 L-110 -230 L110 -230 L150 -128 Z', fill: col }, g);
  el('path', { d: 'M-118 -136 L-92 -210 L-8 -210 L-8 -136 Z M8 -136 L8 -210 L92 -210 L118 -136 Z', fill: '#bfe6ff', opacity: 0.8 }, g);
  for (const s of [-1, 1]) { el('circle', { cx: s * 160, cy: -10, r: 52, fill: '#1c1236' }, g); el('circle', { cx: s * 160, cy: -10, r: 22, fill: '#9aa0b8' }, g); }
  el('rect', { x: 230, y: -100, width: 30, height: 22, rx: 6, fill: '#ffe08a' }, g);
  return g;
}
car(LOT + 60, 1260, '#7c6cf0'); car(LOT + 1040, 1260, '#ff8a3d');
const dentCar = car(LOT + 560, 1330, '#e8364f', true);
const alarm = el('circle', { cx: LOT + 560, cy: 1330 - 250, r: 26, fill: '#ffc53d', opacity: 0 }, world);

// ---------- whale gag set ----------
const whale = el('g', { transform: `translate(${WX - 330},${FLOOR - 40})` }, world);
el('ellipse', { cx: 0, cy: 18, rx: 560, ry: 30, fill: '#000', opacity: 0.25 }, whale);
el('rect', { x: -470, y: -40, width: 940, height: 40, rx: 12, fill: '#8a5a32' }, whale); // cart
for (const x of [-380, -130, 130, 380]) { el('circle', { cx: x, cy: 6, r: 38, fill: '#1c1236' }, whale); el('circle', { cx: x, cy: 6, r: 14, fill: '#9aa0b8' }, whale); }
el('path', { d: 'M-520 -150 Q-480 -330 -200 -360 Q200 -390 420 -250 L520 -320 Q560 -250 500 -180 L560 -110 Q480 -90 430 -130 Q300 -40 -100 -40 Q-480 -40 -520 -150 Z', fill: '#3a7bd5' }, whale);
el('path', { d: 'M-500 -120 Q-300 -60 -100 -60 Q200 -60 380 -130 Q260 -50 -100 -44 Q-420 -44 -500 -120 Z', fill: '#cfe4ff' }, whale);
for (let i = 0; i < 6; i++) el('rect', { x: -470 + i * 50, y: -110 + i * 4, width: 34, height: 6, rx: 3, fill: '#2a5fae' }, whale);
el('circle', { cx: -400, cy: -200, r: 16, fill: '#fff' }, whale); el('circle', { cx: -404, cy: -198, r: 8, fill: '#1c1236' }, whale);
const spout = el('g', {}, whale);
for (let i = 0; i < 5; i++) el('circle', { cx: -260 + (i - 2) * 26, cy: -420 - Math.abs(i - 2) * -10, r: 18, fill: '#bfefff' }, spout);
const whaleRope = el('path', { fill: 'none', stroke: '#d9b26f', 'stroke-width': 10, 'stroke-linecap': 'round' }, world);

// ---------- Big Tony (origin: between his feet) ----------
const TONY_X = 780;
const tony = el('g', {}, world);
const tonyBody = el('g', {}, tony);
const skin = '#c98a5e', red = '#e8364f';
el('ellipse', { cx: 0, cy: 0, rx: 150, ry: 20, fill: '#000', opacity: 0.25 }, tony);
const legs = [];
for (const s of [-1, 1]) { const g = el('g', {}, tonyBody); el('rect', { x: -28, y: 0, width: 56, height: 200, rx: 18, fill: skin }, g); el('rect', { x: -40, y: 184, width: 80, height: 30, rx: 12, fill: '#1c1236' }, g); legs.push({ g, s }); }
el('rect', { x: -95, y: -300, width: 190, height: 120, rx: 26, fill: '#1c1236' }, tonyBody); // shorts
el('rect', { x: -110, y: -520, width: 220, height: 240, rx: 70, fill: skin }, tonyBody);
el('path', { d: 'M-86 -470 L-50 -520 L50 -520 L86 -470 L96 -300 L-96 -300 Z', fill: red }, tonyBody); // tank top
el('text', { x: 0, y: -370, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 80, fill: '#fff' }, tonyBody).textContent = 'T';
const head = el('g', { transform: 'translate(0,-585)' }, tonyBody);
el('rect', { x: -26, y: 40, width: 52, height: 40, fill: skin }, head);
const face = el('circle', { cx: 0, cy: 0, r: 82, fill: skin }, head);
const strainFace = el('circle', { cx: 0, cy: 0, r: 82, fill: '#ff3b3b', opacity: 0 }, head);
const greenFace = el('circle', { cx: 0, cy: 0, r: 82, fill: '#7ccf4a', opacity: 0 }, head);
el('path', { d: 'M-80 -18 Q-78 -90 0 -86 Q78 -90 80 -18 Q50 -54 0 -52 Q-50 -54 -80 -18Z', fill: '#2a1a10' }, head);
const eyes = [], whites = [];
for (const s of [-1, 1]) { whites.push(el('ellipse', { cx: s * 30, cy: 0, rx: 22, ry: 22, fill: '#fff' }, head)); eyes.push(el('circle', { cx: s * 30 - 6, cy: 2, r: 10, fill: '#1c1236' }, head)); }
const browL = el('rect', { x: -58, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10' }, head);
const browR = el('rect', { x: 12, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10' }, head);
const mouth = el('rect', { x: -22, y: 40, width: 44, height: 10, rx: 5, fill: '#5a2a1a' }, head);
const sweat = el('g', {}, head);
for (let i = 0; i < 4; i++) el('path', { d: 'M0 -14 Q9 0 0 8 Q-9 0 0 -14Z', fill: '#bfefff' }, sweat);
const stars = el('g', {}, head);
for (let i = 0; i < 4; i++) el('path', { d: 'M0 -16 L5 -5 L16 -4 L7 3 L10 15 L0 8 L-10 15 L-7 3 L-16 -4 L-5 -5Z', fill: '#ffc53d' }, stars);
const arms = [];
for (const s of [-1, 1]) {
  const a = el('g', {}, tonyBody);
  el('rect', { x: -22, y: 0, width: 44, height: 150, rx: 20, fill: skin }, a);
  el('circle', { cx: 0, cy: 165, r: 34, fill: skin }, a);
  arms.push({ g: a, s });
}
const shaker = el('g', { opacity: 0 }, tony);
el('rect', { x: -30, y: -70, width: 60, height: 110, rx: 14, fill: '#3fd0ff' }, shaker);
el('rect', { x: -34, y: -92, width: 68, height: 26, rx: 8, fill: '#1c1236' }, shaker);
el('rect', { x: -6, y: -116, width: 12, height: 26, rx: 4, fill: '#1c1236' }, shaker);
el('text', { x: 0, y: 0, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 22, fill: '#fff' }, shaker).textContent = 'PROTEIN';

// ---------- the dung beetle (origin: under its body, facing right toward Tony) ----------
const BEETLE_X = 250;
const ball = el('g', {}, world);
el('circle', { cx: 0, cy: 0, r: 74, fill: '#7a4f2a' }, ball);
for (let i = 0; i < 9; i++) el('circle', { cx: (hash(i, 31) - 0.5) * 100, cy: (hash(i, 32) - 0.5) * 100, r: 6 + hash(i, 33) * 12, fill: i % 2 ? '#5e3a1d' : '#916238' }, ball);
el('ellipse', { cx: -24, cy: -30, rx: 22, ry: 12, fill: '#a77748', opacity: 0.8 }, ball);
const stink = Array.from({ length: 3 }, () => el('path', { d: 'M0 0 Q-14 -20 0 -40 Q14 -60 0 -80', fill: 'none', stroke: '#9bd16a', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0 }, world));
const beetle = el('g', {}, world);
el('ellipse', { cx: 0, cy: 0, rx: 72, ry: 9, fill: '#000', opacity: 0.25 }, beetle);
const bLegs = [];
for (let i = 0; i < 6; i++) {
  const side = i % 2, k = Math.floor(i / 2);
  const g = el('g', {}, beetle);
  el('path', { d: 'M0 0 L-22 22 L-30 44', fill: 'none', stroke: side ? '#14101f' : '#2a2440', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  bLegs.push({ g, x: -26 + k * 30, side, k });
}
const bBody = el('g', {}, beetle);
el('ellipse', { cx: -8, cy: -46, rx: 58, ry: 38, fill: '#2a2440' }, bBody);
el('path', { d: 'M-8 -84 L-8 -10', stroke: '#14101f', 'stroke-width': 4 }, bBody);
el('ellipse', { cx: -24, cy: -64, rx: 26, ry: 10, fill: '#7c6cf0', opacity: 0.55 }, bBody);
el('ellipse', { cx: 14, cy: -70, rx: 14, ry: 6, fill: '#3fd0ff', opacity: 0.4 }, bBody);
el('ellipse', { cx: 52, cy: -44, rx: 24, ry: 26, fill: '#1f1a33' }, bBody); // pronotum
const bHead = el('g', { transform: 'translate(78,-40)' }, bBody);
el('ellipse', { cx: 0, cy: 0, rx: 20, ry: 17, fill: '#2a2440' }, bHead);
for (const s of [-1, 1]) el('path', { d: `M${-4 + s * 5} -12 Q${-10 + s * 6} -44 ${-30 + s * 4} -48`, fill: 'none', stroke: '#2a2440', 'stroke-width': 8, 'stroke-linecap': 'round' }, bHead); // bull horns (taurus)
el('rect', { x: -18, y: -14, width: 36, height: 7, rx: 3, fill: '#ff4f9a' }, bHead); // sweatband
const bEye = el('ellipse', { cx: 10, cy: 0, rx: 9, ry: 10, fill: '#fff' }, bHead);
const bPupil = el('circle', { cx: 13, cy: 1, r: 4.5, fill: '#1c1236' }, bHead);
const bLid = el('rect', { x: 0, y: -11, width: 20, height: 0, fill: '#2a2440' }, bHead);
const paperclip = el('path', { d: 'M0 0 L150 0 Q180 0 180 -22 Q180 -44 150 -44 L20 -44 Q0 -44 0 -26 Q0 -10 20 -10 L130 -10', fill: 'none', stroke: '#c9cbd6', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0 }, world);

// rope + flag
const rope = el('path', { fill: 'none', stroke: '#d9b26f', 'stroke-width': 11, 'stroke-linecap': 'round' }, world);
const flag = el('path', { fill: '#ff4f9a' }, world);

const front = [];
for (let i = 0; i < 16; i++) {
  const x = -560 + i * 150 + (hash(i, 9) - 0.5) * 40, y = FLOOR + 560;
  const g = el('g', {}, world);
  el('rect', { x: x - 80, y: y + 40, width: 160, height: 400, rx: 60, fill: '#140c2a' }, g);
  el('circle', { cx: x, cy: y, r: 62, fill: '#140c2a' }, g);
  front.push({ g, ph: hash(i, 4) * 6.3 });
}
const cooler = el('g', {}, world);
el('rect', { x: -110, y: -100, width: 220, height: 100, rx: 16, fill: '#3fd0ff' }, cooler);
el('rect', { x: -120, y: -112, width: 240, height: 26, rx: 10, fill: '#ffffff' }, cooler);
const dust = Array.from({ length: 14 }, () => el('circle', { r: 0, fill: '#c8a878', opacity: 0 }, world));
const speed = Array.from({ length: 10 }, () => el('rect', { x: 0, y: 0, width: 260, height: 9, rx: 4, fill: '#fff', opacity: 0 }, world));

// ---------- stickers ----------
const STK = [
  [wAt('red', 'big'), 'BIG TONY', '#ffffff', T.blue],
  [wAt('red', 'two'), 'WEIGHT: 250 LB ✓', '#ffc53d', T.blue],
  [wAt('red', 'once'), 'PULLED A TRUCK ✓', '#7cff9a', T.blue],
  [wAt('red', 'slowly'), '(SLOWLY)', '#b18cff', T.blue],
  [wAt('blue', 'dung'), 'A DUNG BEETLE', '#ffffff', T.r1],
  [wAt('blue', 'lighter'), 'LIGHTER THAN A PAPERCLIP ✓', '#3fd0ff', T.r1],
  [wAt('blue', 'complicated'), 'SMELL: COMPLICATED ✗', '#ff4f9a', T.r1],
  [wAt('r1b', 'everything'), 'TONY EFFORT: 100%', '#ffc53d', T.r1c],
  [wAt('r1b', 'does'), 'BEETLE EFFORT: 0%', '#7cff9a', T.r1c],
  [T.eleven, '1,141× ITS WEIGHT ✓', '#7cff9a', T.diet],
  [wAt('real', 'tony'), 'TONY × 1,141 ≈ 129 TONNES', '#ffc53d', T.diet],
  [wAt('real', 'blue'), '= ONE BLUE WHALE ✓', '#3fd0ff', T.diet],
  [wAt('diet', 'diet'), 'SECRET: GOOD DIET ✓', '#7cff9a', T.final],
  [wAt('diet2', 'second'), 'SECOND PLACE: FINE ✓', '#ffc53d', T.final],
  [wAt('final', 'protein'), 'NEW PLAN: PROTEIN SHAKES ✓', '#3fd0ff', DURATION + 1],
];
const stickWrap = $('stickers');
const stkEls = STK.map(([, txt, bg]) => { const d = document.createElement('div'); d.className = 'stk'; d.textContent = txt; d.style.background = bg; stickWrap.appendChild(d); return d; });
function stamp(id, t, a, b, rot) {
  const e = $(id), dt = t - a;
  if (t < a || t > b) { e.style.opacity = 0; return; }
  const k = spring(dt, 18, 9);
  e.style.opacity = Math.min(1, dt / 0.05) * clamp01((b - t) / 0.12);
  e.style.transform = `translateX(-50%) rotate(${rot}deg) scale(${lerp(2.4, 1, k)})`;
}

const captions = makeCaptions($('captions'), TL);
const pills = [
  [T.red, '<span class="red">RED CORNER</span>'],
  [T.blue, '<span class="blue">BLUE CORNER</span>'],
  [T.r1, 'ROUND <span class="y">1</span>'],
  [T.real, '<span class="y">THE SCIENCE</span>'],
  [T.diet, 'THE <span class="y">SECRET</span>'],
  [T.final, 'FINAL <span class="y">RECORD</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
const landT = T.lot + 0.45;
const rad = (d) => d * Math.PI / 180;
const rot = (x, y, a) => [x * Math.cos(rad(a)) - y * Math.sin(rad(a)), x * Math.sin(rad(a)) + y * Math.cos(rad(a))];

window.renderAt = (t) => {
  const sub = (a, b) => clamp01((t - a) / (b - a));
  // ----- camera -----
  let s = 1.0, cx = 520, cy = 960;
  const wide = (z, x, base = 0) => { s = z; cx = x + base; cy = FLOOR - 220 / z; };
  const shotBeetle = (z, dx = 0) => { s = z; cx = BEETLE_X + dx; cy = FLOOR - 90; };
  const shotTony = (z) => { s = z; cx = TONY_X - 40; cy = 760; };
  if (t < T.red) wide(lerp(0.98, 1.06, ease(t / 3)), 520);
  else if (t < T.blue) shotTony(lerp(1.5, 1.6, sub(T.red, T.blue)));
  else if (t < T.r1) shotBeetle(lerp(3.0, 3.3, sub(T.blue, T.r1)), -40);
  else if (t < T.tonyPull) wide(1.05, 520);
  else if (t < T.beetleShot) shotTony(lerp(1.4, 1.55, sub(T.tonyPull, T.beetleShot)));
  else if (t < T.r1c) shotBeetle(lerp(2.8, 3.1, sub(T.beetleShot, T.r1c)), 10);
  else if (t < T.lot) wide(t < T.yank ? 1.0 : lerp(1.0, 0.8, ease(sub(T.yank, T.yank + 0.3))), 520);
  else if (t < T.real) { s = 1.0; cx = LOT + 640; cy = 1000; }
  else if (t < T.whale) shotBeetle(lerp(2.6, 3.1, ease(sub(T.real, T.whale))), 10);
  else if (t < T.diet) wide(0.62, 40, WX);
  else if (t < T.final) { s = 1.3; cx = 500; cy = FLOOR - 330; }
  else wide(0.85, 540);
  let shake = 0;
  if (t > T.yank && t < T.yank + 0.5) shake = (1 - (t - T.yank) / 0.5) * 24;

  if (t > landT && t < landT + 0.4) shake = (1 - (t - landT) / 0.4) * 20;
  world.setAttribute('transform', `translate(${540 + Math.sin(t * 90) * shake},${960 + Math.cos(t * 77) * shake}) scale(${s}) translate(${-cx},${-cy})`);

  // ----- stadium life -----
  spots.forEach((p, i) => {
    const a = Math.sin(t * 0.7 + i * 1.3) * 0.35, x0 = 90 + i * 180, len = 1500;
    const x1 = x0 + Math.sin(a) * len, y1 = -100 + Math.cos(a) * len;
    p.setAttribute('points', `${x0 - 12},-100 ${x0 + 12},-100 ${x1 + 170},${y1} ${x1 - 170},${y1}`);
  });
  const hype = t > T.yank && t < T.yank + 3 ? 2.5 : 1;
  front.forEach((c) => c.g.setAttribute('transform', `translate(0,${Math.min(0, Math.sin(t * 6 * hype + c.ph)) * 18 * hype})`));
  crowd.forEach((c) => c.g.setAttribute('transform', `translate(0,${Math.min(0, Math.sin(t * 7 * hype + c.ph)) * 10 * hype})`));

  // ----- Tony -----
  let tx = TONY_X, ty = FLOOR, tr = 0, bob = Math.sin(t * 5) * 5;
  let armA = [70, 70]; // [left, right] angle: 0 = hanging down, 90 = pointing left
  let ts = 1, strain = 0, green = 0, ko = false, sit = false, legSpread = 0;
  const pulling = t >= T.pull && t < T.yank;
  if (t < T.red) { armA = [70, 62]; }
  else if (t < T.blue) { const f = spring(t - wAt('red', 'big')); armA = [lerp(70, 160, f), lerp(62, -160, f)]; } // flex
  else if (t < T.pull) { armA = [70, 62]; }
  if (pulling) {
    const k = ease(sub(T.pull, T.pull + 0.5));
    tr = lerp(0, 22, k) + Math.sin(t * 31) * 1.5 * k;
    strain = clamp01((t - T.pull) / 3) * 0.6;
    armA = [80, 74]; bob = 0; legSpread = 18 * k;
  }
  // the yank: Tony leaves the stadium
  const flyK = clamp01((t - T.yank) / 0.9);
  if (t >= T.yank && t < T.lot) {
    tx = lerp(TONY_X, -1100, ease(flyK) * 0.6 + flyK * 0.4);
    ty = FLOOR - Math.sin(flyK * Math.PI * 0.8) * 900;
    tr = lerp(22, -760, flyK); armA = [150, -150]; bob = 0; strain = 0.3;
  }
  // parking lot: falls onto the roof of a car
  if (t >= T.lot && t < T.real) {
    const k = clamp01((t - T.lot) / 0.45);
    tx = LOT + 420; ty = lerp(-300, 1000, k * k); tr = 90; armA = [170, -150]; bob = 0;
    ko = k >= 1;
  }
  // the whale: tiny Tony tries the beetle-equivalent
  if (t >= T.whale && t < T.diet) {
    tx = WX + 330; ty = FLOOR; ts = 0.55; tr = 24 + Math.sin(t * 31) * 2; armA = [80, 74]; bob = 0; strain = 0.8; legSpread = 18;
  }
  // diet: Tony leans over to ask
  if (t >= T.diet && t < T.final) {
    tx = 610; ty = FLOOR; bob = 0;
    tr = t < T.asks ? 0 : lerp(0, -16, ease(sub(T.asks, T.asks + 0.4)));
    armA = [20, -20];
    if (t >= T.poop) { green = ease(sub(T.poop + 0.1, T.poop + 0.5)); tr = lerp(-16, 14, ease(sub(T.poop, T.poop + 0.3))); armA = [40, -150]; }
    if (t >= T.diet2) { tx = lerp(610, 650, ease(sub(T.diet2, T.diet2 + 1))); armA = [20, -160 + Math.sin(t * 5) * 6]; }
  }
  if (t >= T.final) { tx = 760; ty = FLOOR + 68; sit = true; bob = 0; const sip = (t % 2.2) > 1.6 ? 1 : 0; armA = [lerp(30, 150, sip), -20]; green = 0; }
  tony.setAttribute('transform', `translate(${tx},${ty}) rotate(${tr}) scale(${ts}) translate(0,${bob})`);
  legs.forEach(({ g, s: side }) => {
    const ang = sit ? side * -12 : side * -legSpread;
    g.setAttribute('transform', `translate(${side * 46},-210) rotate(${ang}) scale(1,${sit ? 0.5 : 1})`);
  });
  arms.forEach(({ g, s: side }, i) => g.setAttribute('transform', `translate(${side * 120},-480) rotate(${armA[i]})`));
  // face
  const look = t >= T.diet && t < T.final ? -10 : -6;
  eyes.forEach((e, i) => {
    e.setAttribute('cx', (i ? 30 : -30) + (ko ? Math.cos(t * 12 + i * 3) * 8 : look));
    e.setAttribute('cy', ko ? Math.sin(t * 12 + i * 3) * 8 : 2);
  });
  const squint = pulling || (t >= T.whale && t < T.diet) ? 0.35 : 1;
  whites.forEach((w) => w.setAttribute('ry', 22 * squint));
  const browAng = pulling || (t >= T.whale && t < T.diet) ? 22 : (green > 0 ? -10 : 0);
  browL.setAttribute('transform', `rotate(${browAng} -35 -30)`); browR.setAttribute('transform', `rotate(${-browAng} 35 -30)`);
  mouth.setAttribute('height', ko ? 26 : pulling ? 18 : green > 0 ? 6 : 10);
  mouth.setAttribute('width', pulling ? 60 : 44); mouth.setAttribute('x', pulling ? -30 : -22);
  strainFace.setAttribute('opacity', strain);
  greenFace.setAttribute('opacity', green * 0.75);
  stars.setAttribute('opacity', ko ? 1 : 0);
  [...stars.children].forEach((st, i) => { const a = t * 4 + i * Math.PI / 2; st.setAttribute('transform', `translate(${Math.cos(a) * 110},${-70 + Math.sin(a) * 26})`); });
  const sweatOn = pulling || (t >= T.whale && t < T.diet);
  sweat.setAttribute('opacity', sweatOn ? 1 : 0);
  [...sweat.children].forEach((d, i) => { const ph = (t * 1.6 + i * 0.25) % 1; d.setAttribute('transform', `translate(${(i % 2 ? 1 : -1) * (70 + ph * 40)},${-40 + ph * 90})`); d.setAttribute('opacity', 1 - ph); });
  shaker.setAttribute('opacity', t >= T.final ? 1 : 0);
  cooler.setAttribute('opacity', t >= T.final ? 1 : 0); cooler.setAttribute('transform', `translate(760,${FLOOR})`);
  { const [hx, hy] = [-120 - 165 * Math.sin(rad(armA[0])), -480 + 165 * Math.cos(rad(armA[0]))]; shaker.setAttribute('transform', `translate(${hx},${hy - 20})`); }
  // hands → world (for the rope)
  const handLocal = [-120 - 165 * Math.sin(rad(armA[0])) + 0, -480 + 165 * Math.cos(rad(armA[0])) + bob];
  const [hrx, hry] = rot(handLocal[0] * ts, handLocal[1] * ts, tr);
  const hand = [tx + hrx, ty + hry];

  // ----- beetle -----
  let bx = BEETLE_X, bLean = 0;
  const tug = t > T.yank - 0.12 && t < T.yank + 0.25 ? Math.sin(clamp01((t - T.yank + 0.12) / 0.37) * Math.PI) : 0;
  bLean = -12 * tug;
  const walking = t >= T.final;
  if (walking) bx = BEETLE_X - 40 + ((t - T.final) * 40) % 1;
  beetle.setAttribute('transform', `translate(${bx},${FLOOR}) rotate(${bLean})`);
  bLegs.forEach(({ g, x, side, k }) => {
    const w = walking || (t > T.real && t < T.whale) ? Math.sin(t * 14 + k * 2 + side * 3) * 18 : 0;
    g.setAttribute('transform', `translate(${x},-18) rotate(${(side ? -8 : 8) + w + (tug ? -15 : 0)})`);
  });
  bBody.setAttribute('transform', `translate(0,${-Math.abs(Math.sin(t * 3)) * 2})`);
  // bored eyelid while Tony pulls; normal otherwise
  const bored = t >= T.beetleShot && t < T.yank;
  bLid.setAttribute('height', bored ? 11 : (Math.floor(t * 0.7) % 4 === 0 && (t * 0.7) % 1 < 0.08 ? 20 : 0));
  bPupil.setAttribute('cy', bored ? 4 : 1);
  // dung ball: behind the beetle; patted in the poop gag; rolled in the final
  let ballX = BEETLE_X - 135, ballY = FLOOR - 74, ballR = 0;
  if (t >= T.poop && t < T.final) ballY -= Math.abs(Math.sin((t - T.poop) * 10)) * 8 * (t < T.poop + 0.8 ? 1 : 0);
  if (walking) { ballX = bx - 135; ballR = -(t - T.final) * 40; }
  ball.setAttribute('transform', `translate(${ballX},${ballY}) rotate(${ballR})`);
  stink.forEach((p, i) => {
    const on = (t >= T.blue && t < T.r1) || (t >= T.poop && t < T.final);
    const ph = (t * 0.8 + i / 3) % 1;
    p.setAttribute('opacity', on ? Math.sin(ph * Math.PI) * 0.9 : 0);
    p.setAttribute('transform', `translate(${ballX - 30 + i * 30},${ballY - 70 - ph * 60})`);
  });
  paperclip.setAttribute('opacity', t >= wAt('blue', 'lighter') - 0.05 && t < T.r1 ? 1 : 0);
  paperclip.setAttribute('transform', `translate(${BEETLE_X - 60},${FLOOR + 40}) rotate(-4)`);

  // ----- rope -----
  const ropeOn = t < T.yank + 0.25 && !(t >= T.lot);
  rope.setAttribute('opacity', ropeOn ? 1 : 0);
  flag.setAttribute('opacity', ropeOn ? 1 : 0);
  if (ropeOn) {
    const ax = bx + 30, ay = FLOOR - 40;
    const tight = pulling || tug ? 1 : 0;
    const sag = tight ? Math.sin(t * 40) * 3 : 60;
    const mx = (ax + hand[0]) / 2, my = (ay + hand[1]) / 2 + sag;
    rope.setAttribute('d', `M${ax} ${ay} Q${mx} ${my + sag} ${hand[0]} ${hand[1]}`);
    const fx0 = (ax + 2 * mx + hand[0]) / 4, fy0 = (ay + 2 * (my + sag) + hand[1]) / 4;
    flag.setAttribute('d', `M${fx0 - 8} ${fy0} L${fx0 + 8} ${fy0} L${fx0 + 4} ${fy0 + 70} L${fx0 - 4} ${fy0 + 70} Z`);
  }
  // whale rope
  const wOn = t >= T.whale && t < T.diet;
  whaleRope.setAttribute('opacity', wOn ? 1 : 0);
  if (wOn) whaleRope.setAttribute('d', `M${WX - 330 + 520} ${FLOOR - 250} Q${(WX + 190 + hand[0]) / 2} ${FLOOR - 230} ${hand[0]} ${hand[1]}`);
  spout.setAttribute('opacity', wOn ? 0.5 + 0.5 * Math.sin(t * 6) : 0);
  alarm.setAttribute('opacity', t >= landT && t < T.real && Math.floor(t * 4) % 2 === 0 ? 0.9 : 0);

  // dust at the yank + landing, speed lines while flying
  dust.forEach((d, i) => {
    const t0 = i < 7 ? T.yank : landT, age = t - t0;
    if (age < 0 || age > 0.8) { d.setAttribute('opacity', 0); return; }
    const a = hash(i, 41) * Math.PI, sp = 140 + hash(i, 42) * 220;
    const ox = i < 7 ? TONY_X : LOT + 560, oy = i < 7 ? FLOOR : 1330 - 240;
    d.setAttribute('cx', ox + Math.cos(a) * sp * age * 1.6 * (i % 2 ? 1 : -1)); d.setAttribute('cy', oy - Math.sin(a) * sp * age);
    d.setAttribute('r', 14 + age * 40); d.setAttribute('opacity', 0.7 * (1 - age / 0.8));
  });
  speed.forEach((l, i) => {
    const on = t >= T.yank && t < T.lot;
    l.setAttribute('opacity', on ? 0.7 : 0);
    if (on) l.setAttribute('transform', `translate(${tx + 120 + i * 30 + ((t * 900) % 200)},${ty - 600 + i * 50})`);
  });

  // ----- overlays -----
  captions(t);
  show($('title'), t, 0.05, T.red - 0.05, { pop: false });
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill) {
    if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
    show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05);
  } else $('pill').style.opacity = 0;
  STK.forEach(([a, , , b], i) => {
    const e = stkEls[i], on = t >= a - 0.03 && t < b - 0.1;
    e.style.display = on ? 'block' : 'none';
    if (!on) return;
    const k = spring(t - a + 0.03, 16, 8);
    e.style.opacity = 1; e.style.transform = `scale(${lerp(0.3, 1, k)}) rotate(${(hash(i, 1) - 0.5) * 6}deg)`;
  });
  stamp('stampPull', t, T.pull, T.pull + 0.9, -8);
  stamp('stampYank', t, T.yank, T.yank + 0.9, 8);
  stamp('stampLot', t, landT, T.real - 0.1, -6);
  stamp('stampPoop', t, T.poop, T.diet2 + 0.6, -7);
  stamp('stampBig', t, T.eleven, T.whale - 0.1, 0);
  $('ask').style.opacity = t >= T.asks + 0.15 && t < T.poop ? 1 : 0;
  $('ask').style.transform = `scale(${lerp(0.5, 1, spring(t - T.asks - 0.15, 16, 8))})`;
  stickWrap.style.top = t > T.final ? '470px' : '300px';
  show($('score'), t, wAt('final', 'beetle') - 0.05, DURATION + 1);
  show($('srcCard'), t, T.eleven + 0.3, T.diet - 0.1, { pop: false });
};
window.DURATION = DURATION;
window.SFX = [
  { t: 0.0, type: 'thump', f: 60, gain: 0.8 },
  { t: wAt('hook', 'dung'), type: 'blip', f: 300, slope: -200, dur: 0.25, gain: 0.5 },
  { t: wAt('red', 'big'), type: 'chime', f: 784, gain: 0.6 },
  { t: wAt('blue', 'smells'), type: 'blip', f: 200, slope: -120, dur: 0.35, gain: 0.5 },
  { t: wAt('r1', 'round'), type: 'chime', f: 1046, gain: 1.0 }, { t: wAt('r1', 'round') + 0.18, type: 'chime', f: 1046, gain: 0.9 },
  { t: T.pull, type: 'thump', f: 70, gain: 1.0 },
  { t: T.pull + 0.3, type: 'scrape', dur: 3.5, gain: 0.35 },
  { t: T.yank - 0.08, type: 'swell', dur: 0.4, gain: 0.8 },
  { t: T.yank, type: 'thump', f: 45, gain: 1.6 },
  { t: T.yank, type: 'whoosh', dur: 1.0, gain: 0.9 },
  { t: T.yank + 0.05, type: 'crackle', dur: 1.6, gain: 0.6 },
  { t: landT, type: 'thump', f: 55, gain: 1.6 },
  ...[0, 0.5, 1.0, 1.5].map((d) => ({ t: landT + 0.1 + d, type: 'blip', f: 880, slope: -800, dur: 0.24, gain: 0.45 })), // car alarm
  { t: T.eleven, type: 'thump', f: 70, gain: 1.0 }, { t: T.eleven + 0.03, type: 'chime', f: 1318, gain: 0.7 },
  { t: wAt('real', 'blue'), type: 'thump', f: 40, gain: 1.0 },
  { t: T.asks + 0.15, type: 'blip', f: 660, slope: 600, dur: 0.12, gain: 0.4 },
  { t: T.poop, type: 'thump', f: 50, gain: 1.2 }, { t: T.poop + 0.1, type: 'blip', f: 240, slope: -200, dur: 0.5, gain: 0.5 },
  { t: wAt('final', 'beetle'), type: 'chime', f: 1568, gain: 0.8 },
  ...[T.red, T.blue, T.r1, T.lot, T.real, T.whale, T.diet, T.final, T.outro].map((c) => ({ t: c - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 })),
];
window.MUSIC = { style: 'beat', bpm: 100, roots: [55, 41.2, 49, 36.71], gain: 0.8 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
