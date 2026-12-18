// "What if Big Tony did the Olympics on other planets?" — flat motion comedy.
// Same take-off speed everywhere, so jump height scales as 1/g. 1 m = 300 px.
import { makeCaptions, show } from '/lib/captions.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const spring = (dt, f = 14, d = 7) => (dt <= 0 ? 0 : 1 - Math.exp(-d * dt) * Math.cos(f * dt));
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/olympics/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T = {
  earth: L.earth.start - 0.1, moon: L.moon.start - 0.1, mars: L.mars.start - 0.1, jup: L.jup.start - 0.1, jup2: L.jup2.start - 0.1,
  comet: L.comet.start - 0.1, comet2: L.comet2.start - 0.1, real: L.real.start - 0.1, final: L.final.start - 0.1, outro: L.outro.start - 0.1,
};
const PX = 300; // px per metre
// jumps: [set x, take-off time, hang time, height m]
const J = {
  earth: { x0: 0, t0: wAt('earth', 'jumps'), dur: 0.64, h: 0.5 },
  moon: { x0: 4000, t0: wAt('moon', 'same') - 0.35, dur: 2.5, h: 3.0 },
  mars: { x0: 8000, t0: wAt('mars', 'one') - 0.75, dur: 1.7, h: 1.3 },
  jup: { x0: 12000, t0: wAt('jup', 'jumps'), dur: 0.36, h: 0.2 },
};
const C0 = 16000, CJ = wAt('comet', 'jump') - 0.1; // comet set, comet take-off
const PH = { touch: wAt('real', 'touched') + 0.3, bounce: wAt('real', 'it') - 0.1, land: L.real.end - 0.2 };

// ---------- world ----------
const world = $('world'), fx = $('fx');
const FLOOR = 1150;
const back = el('g', {}, world);
// --- Earth stadium (x 0, also the final podium) ---
el('rect', { x: -1600, y: -6000, width: 3800, height: 9000, fill: '#1c1236' }, back);
for (let i = 0; i < 50; i++) el('circle', { cx: -800 + hash(i, 1) * 2600, cy: -2400 + hash(i, 2) * 2700, r: 2 + hash(i, 3) * 3, fill: '#fff', opacity: 0.5 }, back);
const spots = [];
const spotCols = ['#ff4f9a', '#3fd0ff', '#ffc53d', '#7cff9a', '#b18cff'];
for (let i = 0; i < 6; i++) spots.push(el('polygon', { fill: spotCols[i % 5], opacity: 0.13 }, back));
const crowd = [];
for (let r = 0; r < 3; r++) for (let i = 0; i < 30; i++) {
  const x = -600 + i * 78 + (r % 2) * 39, y = 660 + r * 70;
  const g = el('g', {}, back);
  el('rect', { x: x - 30, y: y + 18, width: 60, height: 90, rx: 24, fill: ['#2b1f52', '#33265f', '#241a47'][r] }, g);
  el('circle', { cx: x, cy: y, r: 24, fill: ['#3a2c6b', '#43347a', '#2f235a'][r] }, g);
  crowd.push({ g, ph: hash(r, i) * 6.3 });
}
el('rect', { x: -700, y: 880, width: 2500, height: 40, fill: '#ff4f9a' }, back);
el('polygon', { points: `-700,${FLOOR - 230} 1800,${FLOOR - 230} 1900,${FLOOR + 400} -800,${FLOOR + 400}`, fill: '#d9603b' }, back);
for (let i = 0; i < 5; i++) el('rect', { x: -800, y: FLOOR - 200 + i * 120, width: 2800, height: 6, fill: '#fff', opacity: 0.55 }, back);
el('rect', { x: -900, y: FLOOR + 400, width: 2900, height: 900, fill: '#3b2a75' }, back);
// podium for the final
const podium = el('g', { transform: `translate(540,${FLOOR})`, opacity: 0 }, back);
[[-230, 120, '#c9cbd6', '2'], [0, 200, '#ffc53d', '1'], [230, 80, '#d08a4a', '3']].forEach(([x, h, c, n]) => {
  el('rect', { x: x - 115, y: -h, width: 230, height: h, fill: c }, podium);
  el('text', { x, y: -h + 70, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 64, fill: '#1c1236' }, podium).textContent = n;
});
const medal = el('g', { transform: 'translate(0,-330)' }, podium);
el('path', { d: 'M-40 -110 L0 -10 L40 -110', fill: 'none', stroke: '#3fd0ff', 'stroke-width': 18 }, medal);
el('circle', { cx: 0, cy: 30, r: 56, fill: '#ffc53d' }, medal);
el('circle', { cx: 0, cy: 30, r: 38, fill: '#ffdd6e' }, medal);
const farTony = el('g', {}, back); // a tiny Tony drifting in the night sky
el('circle', { cx: 0, cy: -16, r: 9, fill: '#c98a5e' }, farTony); el('rect', { x: -9, y: -6, width: 18, height: 20, rx: 4, fill: '#e8364f' }, farTony);
el('rect', { x: -22, y: -4, width: 44, height: 5, rx: 2, fill: '#c98a5e' }, farTony);
const twinkle = el('path', { d: 'M0 -30 L6 -6 L30 0 L6 6 L0 30 L-6 6 L-30 0 L-6 -6Z', fill: '#fff' }, back);

// --- Moon ---
function starfield(x0, n, seed) { for (let i = 0; i < n; i++) el('circle', { cx: x0 - 1400 + hash(i, seed) * 3600, cy: -4000 + hash(i, seed + 1) * 5100, r: 1.5 + hash(i, seed + 2) * 3, fill: '#fff', opacity: 0.4 + 0.6 * hash(i, seed + 3) }, back); }
el('rect', { x: 4000 - 1600, y: -6000, width: 3800, height: 9000, fill: '#07070f' }, back);
starfield(4000, 220, 10);
el('circle', { cx: 4000 + 900, cy: -500, r: 160, fill: '#2f6fe0' }, back);
el('path', { d: `M${4000 + 800} ${-560} q60 -40 120 0 q40 60 -20 100 q-80 20 -100 -100Z`, fill: '#3fbf6a' }, back);
el('path', { d: `M${4000 - 1600} ${FLOOR - 200} Q${4000 - 600} ${FLOOR - 260} ${4000 + 400} ${FLOOR - 210} T${4000 + 2200} ${FLOOR - 220} L${4000 + 2200} 3000 L${4000 - 1600} 3000Z`, fill: '#a7a9b8' }, back);
for (let i = 0; i < 9; i++) { const x = 4000 - 900 + i * 320 + hash(i, 4) * 80, y = FLOOR - 120 + hash(i, 5) * 380, r = 40 + hash(i, 6) * 70; el('ellipse', { cx: x, cy: y, rx: r, ry: r * 0.3, fill: '#8b8d9e' }, back); el('ellipse', { cx: x, cy: y - r * 0.06, rx: r * 0.8, ry: r * 0.2, fill: '#9a9cad' }, back); }
const flagM = el('g', { transform: `translate(${4000 - 380},${FLOOR - 80})` }, back);
el('rect', { x: -4, y: -300, width: 8, height: 300, fill: '#e7e3f5' }, flagM); el('rect', { x: 4, y: -300, width: 150, height: 90, fill: '#ff4f9a' }, flagM);
el('text', { x: 79, y: -238, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 50, fill: '#fff' }, flagM).textContent = 'T';
// --- Mars ---
el('rect', { x: 8000 - 1600, y: -6000, width: 3800, height: 9000, fill: '#d9a066' }, back);
el('rect', { x: 8000 - 1600, y: -6000, width: 3800, height: 5600, fill: '#c9895a' }, back);
el('circle', { cx: 8000 + 820, cy: 300, r: 60, fill: '#eaf2ff', opacity: 0.85 }, back);
el('path', { d: `M${8000 - 1600} ${FLOOR - 330} L${8000 - 900} ${FLOOR - 520} L${8000 - 400} ${FLOOR - 360} L${8000 + 200} ${FLOOR - 470} L${8000 + 900} ${FLOOR - 300} L${8000 + 2200} ${FLOOR - 420} L${8000 + 2200} 3000 L${8000 - 1600} 3000Z`, fill: '#a5583a' }, back);
el('path', { d: `M${8000 - 1600} ${FLOOR - 220} Q${8000} ${FLOOR - 250} ${8000 + 2200} ${FLOOR - 210} L${8000 + 2200} 3000 L${8000 - 1600} 3000Z`, fill: '#c0643a' }, back);
for (let i = 0; i < 14; i++) el('ellipse', { cx: 8000 - 900 + hash(i, 7) * 2400, cy: FLOOR - 120 + hash(i, 8) * 400, rx: 18 + hash(i, 9) * 40, ry: 12 + hash(i, 9) * 22, fill: '#8e4428' }, back);
// --- Jupiter (cloud tops) ---
el('rect', { x: 12000 - 1600, y: -6000, width: 3800, height: 9000, fill: '#e8c9a0' }, back);
['#d9a46e', '#f2dcc0', '#c98654', '#ead2b2', '#b9744a'].forEach((c, i) => el('rect', { x: 12000 - 1600, y: -900 + i * 260, width: 3800, height: 140, fill: c, opacity: 0.7 }, back));
el('ellipse', { cx: 12000 + 760, cy: 80, rx: 200, ry: 90, fill: '#c25b3a', opacity: 0.8 }, back);
const jupClouds = el('g', {}, back);
for (let i = 0; i < 22; i++) el('circle', { cx: 12000 - 900 + i * 120, cy: FLOOR + 20 + (i % 3) * 30, r: 120 + hash(i, 12) * 60, fill: '#f0dcc0' }, jupClouds);
el('rect', { x: 12000 - 1600, y: FLOOR + 80, width: 3800, height: 3000, fill: '#e4c79f' }, back);
// --- Comet 67P ---
el('rect', { x: C0 - 1600, y: -9000, width: 3800, height: 12000, fill: '#05050c' }, back);
starfield(C0, 300, 20);
for (let i = 0; i < 40; i++) el('circle', { cx: C0 - 1400 + hash(i, 30) * 3600, cy: -9000 + hash(i, 31) * 5000, r: 2 + hash(i, 32) * 3, fill: '#fff', opacity: 0.8 }, back);
const cometBig = el('g', {}, back); // the whole nucleus for Philae's bounce (two lobes, ~4 km)
el('ellipse', { cx: C0 - 250, cy: FLOOR + 300, rx: 520, ry: 330, fill: '#4b4b57' }, cometBig);
el('ellipse', { cx: C0 + 430, cy: FLOOR + 140, rx: 380, ry: 280, fill: '#555563' }, cometBig);
el('ellipse', { cx: C0 + 120, cy: FLOOR + 200, rx: 220, ry: 160, fill: '#4b4b57' }, cometBig);
for (let i = 0; i < 12; i++) el('ellipse', { cx: C0 - 650 + hash(i, 33) * 1400, cy: FLOOR + 60 + hash(i, 34) * 420, rx: 24 + hash(i, 35) * 40, ry: 10 + hash(i, 35) * 14, fill: '#3a3a44' }, cometBig);
const cometFlat = el('path', { d: `M${C0 - 1600} ${FLOOR - 210} Q${C0 - 500} ${FLOOR - 300} ${C0 + 300} ${FLOOR - 220} T${C0 + 2200} ${FLOOR - 230} L${C0 + 2200} 3000 L${C0 - 1600} 3000Z`, fill: '#4b4b57' }, back);
const cometGround = el('g', {}, back);
for (let i = 0; i < 16; i++) el('ellipse', { cx: C0 - 900 + hash(i, 36) * 2400, cy: FLOOR - 120 + hash(i, 37) * 400, rx: 30 + hash(i, 38) * 60, ry: 16 + hash(i, 38) * 24, fill: '#3a3a44' }, cometGround);
// Philae: box body, solar panels, three legs
const philae = el('g', {}, back);
for (const a of [-28, 0, 28]) el('rect', { x: -3, y: 0, width: 6, height: 34, fill: '#c9cbd6', transform: `rotate(${a})` }, philae);
el('rect', { x: -26, y: -40, width: 52, height: 42, rx: 6, fill: '#e7e3f5' }, philae);
el('rect', { x: -22, y: -36, width: 44, height: 18, fill: '#2a3c8f' }, philae);
el('rect', { x: -22, y: -14, width: 44, height: 12, fill: '#2a3c8f' }, philae);
const philaeTrail = el('path', { fill: 'none', stroke: '#ffc53d', 'stroke-width': 5, 'stroke-dasharray': '14 12', opacity: 0 }, back);

// --- high jump kit (one per planet set) ---
function jumpKit(x0, barH) {
  const g = el('g', {}, back);
  el('rect', { x: x0 + 130, y: FLOOR - 60, width: 300, height: 70, rx: 16, fill: '#2f6fe0' }, g); // landing mat
  el('rect', { x: x0 + 130, y: FLOOR - 60, width: 300, height: 18, rx: 9, fill: '#5d93f0' }, g);
  for (const sx of [x0 + 450, x0 + 610]) el('rect', { x: sx - 7, y: FLOOR - barH - 60, width: 14, height: barH + 60, rx: 6, fill: '#e7e3f5' }, g);
  el('rect', { x: x0 + 440, y: FLOOR - barH - 8, width: 180, height: 14, rx: 7, fill: '#ffc53d' }, g);
  return g;
}
for (const k of Object.values(J)) k.kit = jumpKit(k.x0, Math.max(20, k.h * PX * 0.8));
// height ruler next to the jump
const ruler = el('g', {}, back);
const rulerBar = el('rect', { x: -10, y: 0, width: 20, height: 0, fill: '#ffffff', opacity: 0.85 }, ruler);
const rulerTicks = Array.from({ length: 7 }, (_, i) => {
  const g = el('g', {}, ruler);
  el('rect', { x: -34, y: -3, width: 34, height: 6, fill: '#fff' }, g);
  el('text', { x: -44, y: 14, 'text-anchor': 'end', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 40, fill: '#fff' }, g).textContent = `${(i + 1) * 0.5} m`;
  return g;
});
const bottle = el('g', {}, back);
el('rect', { x: -22, y: -60, width: 44, height: 60, rx: 10, fill: '#7fd6ff', opacity: 0.9 }, bottle);
el('rect', { x: -12, y: -72, width: 24, height: 14, rx: 4, fill: '#2f6fe0' }, bottle);

// ---------- Big Tony (origin: between his feet) ----------
const tony = el('g', {}, world);
const tonyBody = el('g', {}, tony);
const skin = '#c98a5e', red = '#e8364f';
const shadow = el('ellipse', { cx: 0, cy: 0, rx: 150, ry: 20, fill: '#000', opacity: 0.25 }, world);
const legs = [];
for (const s of [-1, 1]) { const g = el('g', {}, tonyBody); el('rect', { x: -28, y: 0, width: 56, height: 200, rx: 18, fill: skin }, g); el('rect', { x: -40, y: 184, width: 80, height: 30, rx: 12, fill: '#1c1236' }, g); legs.push({ g, s }); }
el('rect', { x: -95, y: -300, width: 190, height: 120, rx: 26, fill: '#1c1236' }, tonyBody);
el('rect', { x: -110, y: -520, width: 220, height: 240, rx: 70, fill: skin }, tonyBody);
el('path', { d: 'M-86 -470 L-50 -520 L50 -520 L86 -470 L96 -300 L-96 -300 Z', fill: red }, tonyBody);
el('text', { x: 0, y: -370, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 80, fill: '#fff' }, tonyBody).textContent = 'T';
const bib = el('g', {}, tonyBody);
el('rect', { x: -48, y: -352, width: 96, height: 44, rx: 6, fill: '#fff' }, bib);
el('text', { x: 0, y: -318, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 32, fill: '#1c1236' }, bib).textContent = '250';
const head = el('g', { transform: 'translate(0,-585)' }, tonyBody);
el('rect', { x: -26, y: 40, width: 52, height: 40, fill: skin }, head);
el('circle', { cx: 0, cy: 0, r: 82, fill: skin }, head);
const strainFace = el('circle', { cx: 0, cy: 0, r: 82, fill: '#ff3b3b', opacity: 0 }, head);
el('path', { d: 'M-80 -18 Q-78 -90 0 -86 Q78 -90 80 -18 Q50 -54 0 -52 Q-50 -54 -80 -18Z', fill: '#2a1a10' }, head);
const eyes = [], whites = [];
for (const s of [-1, 1]) { whites.push(el('ellipse', { cx: s * 30, cy: 0, rx: 22, ry: 22, fill: '#fff' }, head)); eyes.push(el('circle', { cx: s * 30, cy: 2, r: 10, fill: '#1c1236' }, head)); }
const browL = el('rect', { x: -58, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10' }, head);
const browR = el('rect', { x: 12, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10' }, head);
const mouth = el('rect', { x: -22, y: 40, width: 44, height: 10, rx: 5, fill: '#5a2a1a' }, head);
const helmet = el('g', { opacity: 0 }, head); // space bubble helmet
el('circle', { cx: 0, cy: 0, r: 120, fill: '#bfefff', opacity: 0.22 }, helmet);
el('path', { d: 'M-70 -70 Q-40 -100 0 -104', fill: 'none', stroke: '#fff', 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0.7 }, helmet);
const arms = [];
for (const s of [-1, 1]) {
  const a = el('g', {}, tonyBody);
  el('rect', { x: -22, y: 0, width: 44, height: 150, rx: 20, fill: skin }, a);
  el('circle', { cx: 0, cy: 165, r: 34, fill: skin }, a);
  arms.push({ g: a, s });
}
const jupFront = el('g', {}, world); // cloud tops drawn over Tony as he sinks
for (let i = 0; i < 18; i++) el('circle', { cx: 12000 - 700 + i * 130, cy: FLOOR + 130 + (i % 2) * 40, r: 120 + hash(i, 14) * 50, fill: '#ead2b2' }, jupFront);
el('rect', { x: 12000 - 1600, y: FLOOR + 160, width: 3800, height: 3000, fill: '#ead2b2' }, jupFront);
const front = [];
for (let i = 0; i < 16; i++) {
  const x = -560 + i * 150 + (hash(i, 9) - 0.5) * 40, y = FLOOR + 560;
  const g = el('g', {}, world);
  el('rect', { x: x - 80, y: y + 40, width: 160, height: 400, rx: 60, fill: '#140c2a' }, g);
  el('circle', { cx: x, cy: y, r: 62, fill: '#140c2a' }, g);
  front.push({ g, ph: hash(i, 4) * 6.3 });
}
const dust = Array.from({ length: 12 }, () => el('circle', { r: 0, opacity: 0 }, world));

// ---------- stickers ----------
const STK = [
  [wAt('earth', 'half'), 'EARTH: 0.5 m', '#ffffff', T.jup],
  [wAt('moon', 'three'), 'MOON: 3.0 m · GOLD ✓', '#ffc53d', T.jup],
  [wAt('mars', 'one'), 'MARS: 1.3 m · PB ✓', '#7cff9a', T.jup],
  [wAt('jup', 'two'), 'GRAVITY: 2.5× ✗', '#ff4f9a', T.comet],
  [wAt('jup', 'water'), 'JUPITER: 0.2 m ✗', '#3fd0ff', T.comet],
  [wAt('jup2', 'ground'), 'GROUND: NONE ✗', '#ffffff', T.comet],
  [wAt('comet', 'tony'), "TONY'S JUMP: 3.1 m/s", '#ffc53d', T.real],
  [wAt('comet', 'escape'), 'ESCAPE SPEED: 0.5 m/s ✓', '#7cff9a', T.real],
  [wAt('real', 'slower'), 'BOUNCE: 0.38 m/s ✓', '#ffc53d', T.final],
  [wAt('real', 'walking'), 'WALKING: ~1.4 m/s', '#ffffff', T.final],
  [wAt('real', 'two'), 'AIRTIME: ~2 HOURS ✓', '#3fd0ff', T.final],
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
  [T.earth, 'EVENT 1 · <span class="y">EARTH</span>'],
  [T.moon, 'EVENT 2 · <span class="y">THE MOON</span>'],
  [T.mars, 'EVENT 3 · <span class="y">MARS</span>'],
  [T.jup, 'EVENT 4 · <span class="y">JUPITER</span>'],
  [T.comet, 'EVENT 5 · <span class="y">COMET 67P</span>'],
  [T.real, 'THE <span class="y">REAL</span> PART'],
  [T.final, 'FINAL <span class="y">MEDALS</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
let cam = { s: 1, cx: 540, cy: 960 };
const toScreen = (wx, wy) => [540 + (wx - cam.cx) * cam.s, 960 + (wy - cam.cy) * cam.s];
function tagAt(id, wx, wy, vis) { const [x, y] = toScreen(wx, wy); const e = $(id); e.style.left = `${x}px`; e.style.top = `${y}px`; e.style.opacity = vis; }

// one jump: crouch 0.3 s, flight `dur`, land squash 0.3 s; arc from right to left over the bar
function jumpPose(j, t) {
  const u = (t - j.t0) / j.dur;
  const xA = j.x0 + 760, xB = j.x0 + 300;
  if (u < 0) { const c = clamp01((t - j.t0 + 0.35) / 0.3); return { x: xA, y: FLOOR, squash: c * 0.12, arms: lerp(10, -20, c), air: false }; }
  if (u <= 1) {
    const ux = ease(u) * 0.5 + u * 0.5;
    return { x: lerp(xA, xB, ux), y: FLOOR - 4 * j.h * PX * u * (1 - u), squash: -0.06, arms: 165, air: true, u, rot: -25 * Math.sin(u * Math.PI) };
  }
  const k = clamp01((t - j.t0 - j.dur) / 0.35);
  return { x: xB, y: FLOOR - 60, squash: 0.12 * (1 - k), arms: lerp(165, 120, k), air: false, landed: true };
}

window.renderAt = (t) => {
  const sub = (a, b) => clamp01((t - a) / (b - a));
  // ----- which set, Tony pose, camera -----
  let tx = 540, ty = FLOOR, tr = 0, squash = 0, armA = [15, -15], strain = 0, helmetOn = false, scaleT = 1;
  let set = 'earth', s = 1, cx = 540, cy = FLOOR - 220;
  let hTagOn = 0, hTagH = 0;
  const wide = (z, x) => { s = z; cx = x; cy = FLOOR - 220 / z; };
  const jumpSet = (key, z, follow = 0) => {
    const j = J[key], p = jumpPose(j, t);
    tx = p.x; ty = p.y; squash = p.squash; tr = p.rot || 0; armA = [p.arms, -p.arms];
    if (p.landed) ty = FLOOR - 60; // on the mat
    wide(z, j.x0 + 520);
    if (follow) cy -= follow * Math.max(0, FLOOR - ty) * 0.5;
    const peakH = (FLOOR - ty) / PX;
    if (p.air || p.landed) { hTagOn = 1; hTagH = p.landed ? j.h : Math.max(0, peakH); }
    ruler.setAttribute('transform', `translate(${j.x0 + 900},${FLOOR - 40})`);
    ruler.setAttribute('opacity', 1);
    const n = Math.ceil(j.h / 0.5 + 0.01);
    rulerBar.setAttribute('y', -n * 0.5 * PX); rulerBar.setAttribute('height', n * 0.5 * PX);
    rulerTicks.forEach((g, i) => { g.setAttribute('opacity', i < n ? 1 : 0); g.setAttribute('transform', `translate(0,${-(i + 1) * 0.5 * PX})`); });
    return p;
  };
  ruler.setAttribute('opacity', 0);
  bottle.setAttribute('opacity', 0);
  if (t < T.earth) {
    wide(lerp(0.95, 1.02, ease(t / 3)), 560); tx = 700; armA = [20 + 10 * Math.sin(t * 4), -20 - 10 * Math.sin(t * 4)];
  } else if (t < T.moon) {
    jumpSet('earth', 1.0);
  } else if (t < T.mars) {
    helmetOn = true;
    jumpSet('moon', 0.55);
    if (t > J.moon.t0 + J.moon.dur + 0.3) armA = [160 + 10 * Math.sin(t * 8), -160 - 10 * Math.sin(t * 8)]; // celebrate
  } else if (t < T.jup) {
    helmetOn = true;
    jumpSet('mars', 0.8);
  } else if (t < T.comet) {
    helmetOn = true;
    const j = J.jup;
    if (t < T.jup2) {
      const p = jumpSet('jup', 1.15);
      cy -= 80;
      strain = clamp01((t - T.jup) / 2) * 0.75;
      squash = Math.max(squash, 0.14 * smooth01(t, T.jup + 0.6, T.jup + 1.2)); // gravity crushes him
      if (!p.air && !p.landed) armA = [8, -8];
      bottle.setAttribute('opacity', 1); bottle.setAttribute('transform', `translate(${j.x0 + 860},${FLOOR - 40}) scale(${1})`);
      bottle.setAttribute('transform', `translate(${j.x0 + 960},${FLOOR}) scale(1.0)`);
    } else {
      // sinking: no ground on Jupiter
      const k = sub(T.jup2 + 1.0, L.jup2.end + 0.4);
      tx = j.x0 + 300; ty = FLOOR - 60 + ease(k) * 560; strain = 0.4;
      armA = [150 + 25 * Math.sin(t * 9), -150 - 25 * Math.sin(t * 9 + 1)];
      wide(1.0, j.x0 + 420); cy -= 60;
    }
  } else if (t < T.real) {
    helmetOn = true; set = 'comet';
    const vy = 3.1 * PX; // px per second, gravity negligible
    if (t < CJ) { tx = C0 + 540; ty = FLOOR; const c = clamp01((t - CJ + 0.35) / 0.3); squash = c * 0.12; armA = [lerp(15, -20, c), lerp(-15, 20, c)]; wide(1.0, C0 + 540); }
    else {
      const dt = t - CJ;
      tx = C0 + 540 + dt * 30; ty = FLOOR - vy * dt; tr = Math.sin(dt * 2) * 10; armA = [165, -165];
      if (t >= T.comet2) armA = [165 + 20 * Math.sin(t * 10), -60];
      const follow = Math.min(dt, 2.6);
      s = lerp(1.0, 0.3, ease(sub(CJ, CJ + 3.2))); cx = C0 + 540; cy = FLOOR - 220 / s - vy * follow;
      scaleT = 1;
    }
  } else if (t < T.final) {
    set = 'philae'; s = 0.6; cx = C0 + 120; cy = FLOOR + 120;
    tx = -99999;
  } else {
    wide(0.95, 560); tx = -99999; set = 'final';
  }
  function smooth01(x, a, b) { return ease((x - a) / (b - a)); }
  cam = { s, cx, cy };
  world.setAttribute('transform', `translate(540,960) scale(${s}) translate(${-cx},${-cy})`);

  // stadium life
  spots.forEach((p, i) => {
    const a = Math.sin(t * 0.7 + i * 1.3) * 0.35, x0 = 90 + i * 180, len = 1500;
    const x1 = x0 + Math.sin(a) * len, y1 = -100 + Math.cos(a) * len;
    p.setAttribute('points', `${x0 - 12},-100 ${x0 + 12},-100 ${x1 + 170},${y1} ${x1 - 170},${y1}`);
  });
  const hype = (t > J.earth.t0 && t < J.earth.t0 + 2) ? 2 : 1;
  front.forEach((c) => c.g.setAttribute('transform', `translate(0,${Math.min(0, Math.sin(t * 6 * hype + c.ph)) * 18 * hype})`));
  crowd.forEach((c) => c.g.setAttribute('transform', `translate(0,${Math.min(0, Math.sin(t * 7 * hype + c.ph)) * 10 * hype})`));

  // ----- Tony -----
  tony.setAttribute('transform', `translate(${tx},${ty}) rotate(${tr}) scale(${(1 + squash * 0.6) * scaleT},${(1 - squash) * scaleT})`);
  shadow.setAttribute('cx', tx); shadow.setAttribute('cy', set === 'comet' ? FLOOR : (t >= T.jup2 && t < T.comet ? FLOOR + 9999 : (ty < FLOOR - 70 ? FLOOR : ty)));
  shadow.setAttribute('rx', 150 * clamp01(1 - (FLOOR - ty) / 1200));
  legs.forEach(({ g, s: side }) => g.setAttribute('transform', `translate(${side * 46},-210) rotate(${side * (ty < FLOOR - 80 ? -12 : 0)})`));
  arms.forEach(({ g, s: side }, i) => g.setAttribute('transform', `translate(${side * 120},-480) rotate(${armA[i]})`));
  const happy = (t >= T.moon && t < T.jup) && t > J.moon.t0;
  const scared = (t >= T.jup2 && t < T.comet) || t >= T.comet2;
  eyes.forEach((e, i) => { e.setAttribute('cx', (i ? 30 : -30) + (scared ? Math.sin(t * 20) * 3 : 0)); e.setAttribute('r', scared ? 6 : 10); });
  whites.forEach((w) => w.setAttribute('ry', strain > 0.3 && !scared ? 10 : 22));
  const browAng = strain > 0.3 && !scared ? 22 : scared ? -14 : 0;
  browL.setAttribute('transform', `rotate(${browAng} -35 -30)`); browR.setAttribute('transform', `rotate(${-browAng} 35 -30)`);
  mouth.setAttribute('height', scared ? 34 : happy ? 22 : 10); mouth.setAttribute('rx', happy ? 11 : 5);
  strainFace.setAttribute('opacity', strain);
  helmet.setAttribute('opacity', helmetOn ? 1 : 0);
  jupFront.setAttribute('opacity', t >= T.jup && t < T.comet ? 1 : 0);

  // dust puffs on landings (colour per planet)
  const landings = [[J.earth, '#e8a27a'], [J.moon, '#c9cbd6'], [J.mars, '#d98a5a'], [J.jup, '#f0dcc0']];
  dust.forEach((d, i) => {
    const [j, col] = landings.find(([jj]) => t >= jj.t0 + jj.dur && t < jj.t0 + jj.dur + 0.9) || [];
    if (!j) { d.setAttribute('opacity', 0); return; }
    const age = t - j.t0 - j.dur, a = hash(i, 41) * Math.PI, sp = 120 + hash(i, 42) * 200;
    d.setAttribute('fill', col);
    d.setAttribute('cx', j.x0 + 300 + Math.cos(a) * sp * age * (i % 2 ? 1 : -1) * 1.6); d.setAttribute('cy', FLOOR - 40 - Math.sin(a) * sp * age * (j === J.moon ? 1.4 : 0.6));
    d.setAttribute('r', 16 + age * 40); d.setAttribute('opacity', 0.75 * (1 - age / 0.9));
  });

  // ----- Philae (the real part) -----
  const pOn = t >= T.real && t < T.final;
  philae.setAttribute('opacity', pOn ? 1 : 0);
  philaeTrail.setAttribute('opacity', 0);
  cometGround.setAttribute('opacity', set === 'philae' ? 0 : 1); cometFlat.setAttribute('opacity', set === 'philae' ? 0 : 1);
  if (pOn) {
    const KM = 250; // px per km on the whole-comet view
    const sx = C0 + 420, sy = FLOOR - 140 + 0; // touchdown spot on the head lobe
    let px = sx, py = sy, pr = 0;
    if (t < PH.touch) { const k = ease(sub(T.real + 0.3, PH.touch)); px = sx + 300 * (1 - k); py = sy - 700 * (1 - k); }
    else if (t < PH.bounce) { px = sx; py = sy; }
    else {
      const u = sub(PH.bounce, PH.land);
      px = sx - u * 1.0 * KM; py = sy - 4 * KM * u * (1 - u); pr = u * 300;
      philaeTrail.setAttribute('opacity', 0.9);
      const pts = []; for (let k = 0; k <= 24; k++) { const v = k / 24 * u; pts.push(`${sx - v * KM},${sy - 4 * KM * v * (1 - v)}`); }
      philaeTrail.setAttribute('d', 'M' + pts.join(' L'));
    }
    philae.setAttribute('transform', `translate(${px},${py - 60}) rotate(${pr}) scale(2.6)`);
    tagAt('tagPhilae', px, py - 200, sub(T.real + 0.4, T.real + 0.7));
  } else $('tagPhilae').style.opacity = 0;

  // final: tiny Tony drifting across the sky
  const fOn = t >= T.final;
  farTony.setAttribute('opacity', fOn ? 1 : 0); twinkle.setAttribute('opacity', fOn ? 0.5 + 0.5 * Math.sin(t * 9) : 0);
  if (fOn) { const u = t - T.final; farTony.setAttribute('transform', `translate(${850 + u * 14},${520 - u * 10}) rotate(${u * 40}) scale(2.4)`); twinkle.setAttribute('transform', `translate(${850 + u * 14 + 50},${490 - u * 10}) scale(${0.6 + 0.3 * Math.sin(t * 9)})`); }
  podium.setAttribute('opacity', fOn ? 1 : 0);
  medal.setAttribute('transform', `translate(0,${-330 + Math.sin(t * 2) * 6}) rotate(${Math.sin(t * 2.4) * 6})`);
  tagAt('tagTony', fOn ? 850 + (t - T.final) * 14 : 0, fOn ? 470 - (t - T.final) * 10 : 0, fOn && t > wAt('final', 'current') - 0.1 ? 1 : 0);

  // ----- overlays -----
  captions(t);
  show($('title'), t, 0.05, T.earth - 0.05, { pop: false });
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
  // live height tag above Tony's head
  if (hTagOn && t < T.jup2) { $('hTag').textContent = `${hTagH.toFixed(1)} m`; tagAt('hTag', tx, ty - 740, 1); }
  else $('hTag').style.opacity = 0;
  tagAt('tagBottle', J.jup.x0 + 960, FLOOR - 90, t >= wAt('jup', 'water') - 0.1 && t < T.jup2 ? 1 : 0);
  stamp('stampGold', t, wAt('moon', 'gold') - 0.05, T.mars - 0.1, -8);
  stamp('stampPB', t, wAt('mars', 'personal') - 0.05, T.jup - 0.1, 6);
  stamp('stampLb', t, wAt('jup', 'over') - 0.05, wAt('jup', 'and') + 0.2, -7);
  stamp('stampSink', t, wAt('jup2', 'no') - 0.05, T.comet - 0.1, 5);
  stamp('stampBye', t, wAt('comet2', 'not') - 0.05, T.real - 0.1, -6);
  stamp('stampKm', t, wAt('real', 'kilometer') - 0.1, T.final - 0.1, 0);
  stickWrap.style.top = t > T.final ? '470px' : '300px';
  show($('score'), t, wAt('final', 'tony') - 0.05, DURATION + 1);
  show($('srcCard'), t, wAt('real', 'slower') - 0.2, T.final - 0.1, { pop: false });
};
window.DURATION = DURATION;
const jumpSfx = (j, big) => [
  { t: j.t0 - 0.05, type: 'whoosh', dur: Math.min(1.2, j.dur + 0.2), gain: 0.5 },
  { t: j.t0, type: 'blip', f: big ? 330 : 440, slope: big ? 300 : 1600, dur: Math.min(0.5, j.dur), gain: 0.5 },
  { t: j.t0 + j.dur, type: 'thump', f: 65, gain: 1.1 },
];
window.SFX = [
  { t: 0.0, type: 'thump', f: 60, gain: 0.8 },
  { t: wAt('earth', 'event'), type: 'chime', f: 1046, gain: 0.8 }, { t: wAt('earth', 'event') + 0.18, type: 'chime', f: 1046, gain: 0.7 },
  ...jumpSfx(J.earth), ...jumpSfx(J.moon, true), ...jumpSfx(J.mars, true), ...jumpSfx(J.jup),
  { t: wAt('moon', 'gold'), type: 'chime', f: 1568, gain: 0.8 }, { t: wAt('moon', 'gold') + 0.1, type: 'chime', f: 2093, gain: 0.6 },
  { t: wAt('mars', 'personal'), type: 'chime', f: 1318, gain: 0.7 },
  { t: wAt('jup', 'over'), type: 'thump', f: 40, gain: 1.3 },
  { t: wAt('jup', 'water'), type: 'blip', f: 300, slope: -200, dur: 0.3, gain: 0.5 },
  { t: wAt('jup2', 'no'), type: 'thump', f: 50, gain: 1.0 },
  { t: T.jup2 + 1.0, type: 'blip', f: 500, slope: -500, dur: 1.4, gain: 0.45 }, // sinking slide-whistle
  { t: CJ, type: 'blip', f: 400, slope: 900, dur: 1.4, gain: 0.5 },
  { t: CJ, type: 'whoosh', dur: 1.6, gain: 0.7 },
  { t: wAt('comet2', 'not'), type: 'blip', f: 600, slope: -300, dur: 0.6, gain: 0.4 },
  { t: PH.touch, type: 'thump', f: 70, gain: 0.8 },
  { t: PH.bounce, type: 'blip', f: 300, slope: 200, dur: 0.5, gain: 0.4 },
  { t: wAt('real', 'kilometer') - 0.1, type: 'chime', f: 1318, gain: 0.6 },
  { t: wAt('final', 'one'), type: 'chime', f: 1568, gain: 0.8 },
  ...[T.earth, T.moon, T.mars, T.jup, T.comet, T.real, T.final, T.outro].map((c) => ({ t: c - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 })),
];
window.MUSIC = { style: 'beat', bpm: 104, roots: [49, 41.2, 55, 36.71], gain: 0.8 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
