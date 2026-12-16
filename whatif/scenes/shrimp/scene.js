// "What if a mantis shrimp boxed a heavyweight champ?" — flat motion style:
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
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/shrimp/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T = {
  tonyPunch: wAt('r1', 'punch') - 0.2, shrimpHit: wAt('r1b', 'twenty') - 0.05, ko: wAt('down', 'lying'),
  realZoom: L.real.start, twice: wAt('real', 'twice'), bubbles: wAt('real', 'bubbles'), slam: wAt('real', 'slam'),
  pong: wAt('final', 'ping') - 0.1,
};

// ---------- the arena ----------
const world = $('world'), fx = $('fx');
const FLOOR = 1150;
el('rect', { x: -2000, y: -2000, width: 5080, height: 5920, fill: '#1c1236' }, world);
const spots = [];
const spotCols = ['#ff4f9a', '#3fd0ff', '#ffc53d', '#7cff9a', '#b18cff'];
for (let i = 0; i < 6; i++) spots.push(el('polygon', { fill: spotCols[i % 5], opacity: 0.16 }, world));
// crowd: rows of bobbing heads
const crowd = [];
for (let r = 0; r < 3; r++) for (let i = 0; i < 28; i++) {
  const x = -500 + i * 78 + (r % 2) * 39, y = 640 + r * 70;
  const g = el('g', {}, world);
  el('rect', { x: x - 30, y: y + 18, width: 60, height: 90, rx: 24, fill: ['#2b1f52', '#33265f', '#241a47'][r] }, g);
  el('circle', { cx: x, cy: y, r: 24, fill: ['#3a2c6b', '#43347a', '#2f235a'][r] }, g);
  crowd.push({ g, ph: hash(r, i) * 6.3 });
}
// ring: floor, apron, ropes, posts
el('polygon', { points: `-400,${FLOOR - 40} 1480,${FLOOR - 40} 1600,${FLOOR + 380} -520,${FLOOR + 380}`, fill: '#2f6fe0' }, world);
el('rect', { x: -600, y: FLOOR + 380, width: 2300, height: 900, fill: '#3b2a75' }, world);
for (let i = 0; i < 14; i++) el('rect', { x: -600 + i * 170, y: FLOOR + 380, width: 85, height: 900, fill: '#4a3790' }, world);
for (const [x] of [[-300], [1380]]) el('rect', { x: x - 18, y: 760, width: 36, height: FLOOR - 760 + 10, rx: 10, fill: '#e7e3f5' }, world);
['#ff4f9a', '#ffffff', '#3fd0ff'].forEach((c, i) => el('rect', { x: -300, y: 820 + i * 90, width: 1680, height: 12, rx: 6, fill: c }, world));
el('rect', { x: -324, y: 780, width: 48, height: 48, rx: 10, fill: '#ff4f9a' }, world);
el('rect', { x: 1356, y: 780, width: 48, height: 48, rx: 10, fill: '#3fd0ff' }, world);

const front = [];
for (let i = 0; i < 16; i++) {
  const x = -560 + i * 150 + (hash(i, 9) - 0.5) * 40, y = FLOOR + 560;
  const g = el('g', {}, null);
  el('rect', { x: x - 80, y: y + 40, width: 160, height: 400, rx: 60, fill: '#140c2a' }, g);
  el('circle', { cx: x, cy: y, r: 62, fill: '#140c2a' }, g);
  front.push({ g, ph: hash(i, 4) * 6.3 });
}
// ---------- Big Tony (origin: between his feet) ----------
const TONY_X = 700;
const tony = el('g', {}, world);
const tonyBody = el('g', {}, tony);
const skin = '#c98a5e', glove = '#e8364f';
el('ellipse', { cx: 0, cy: 0, rx: 150, ry: 20, fill: '#000', opacity: 0.25 }, tony);
for (const s of [-1, 1]) { el('rect', { x: s * 46 - 28, y: -210, width: 56, height: 200, rx: 18, fill: skin }, tonyBody); el('rect', { x: s * 46 - 40, y: -26, width: 80, height: 30, rx: 12, fill: '#1c1236' }, tonyBody); }
el('rect', { x: -95, y: -300, width: 190, height: 120, rx: 26, fill: glove }, tonyBody);
el('rect', { x: -95, y: -300, width: 190, height: 22, fill: '#fff' }, tonyBody);
el('rect', { x: -110, y: -520, width: 220, height: 240, rx: 70, fill: skin }, tonyBody);
el('path', { d: 'M-60 -440 Q0 -405 60 -440', stroke: '#a96f47', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, tonyBody);
const head = el('g', { transform: 'translate(0,-585)' }, tonyBody);
el('rect', { x: -26, y: 40, width: 52, height: 40, fill: skin }, head);
el('circle', { cx: 0, cy: 0, r: 82, fill: skin }, head);
el('path', { d: 'M-80 -18 Q-78 -90 0 -86 Q78 -90 80 -18 Q50 -54 0 -52 Q-50 -54 -80 -18Z', fill: '#2a1a10' }, head);
const eyes = [];
for (const s of [-1, 1]) { el('circle', { cx: s * 30, cy: 0, r: 22, fill: '#fff' }, head); eyes.push(el('circle', { cx: s * 30 + 6, cy: 2, r: 10, fill: '#1c1236' }, head)); }
const browL = el('rect', { x: -58, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10', transform: 'rotate(14 -35 -30)' }, head);
const browR = el('rect', { x: 12, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10', transform: 'rotate(-14 35 -30)' }, head);
const mouth = el('rect', { x: -22, y: 40, width: 44, height: 10, rx: 5, fill: '#5a2a1a' }, head);
const stars = el('g', {}, head);
for (let i = 0; i < 4; i++) el('path', { d: 'M0 -16 L5 -5 L16 -4 L7 3 L10 15 L0 8 L-10 15 L-7 3 L-16 -4 L-5 -5Z', fill: '#ffc53d' }, stars);
const arms = [];
for (const s of [-1, 1]) {
  const a = el('g', {}, tonyBody);
  el('rect', { x: -22, y: 0, width: 44, height: 150, rx: 20, fill: skin }, a);
  el('circle', { cx: 0, cy: 165, r: 52, fill: glove }, a);
  el('rect', { x: -40, y: 128, width: 80, height: 24, rx: 10, fill: '#fff' }, a);
  arms.push({ g: a, s });
}
const paddle = el('g', { opacity: 0 }, tony);
el('rect', { x: -12, y: 0, width: 24, height: 70, rx: 8, fill: '#8a5a32' }, paddle);
el('circle', { cx: 0, cy: -48, r: 58, fill: '#e8364f' }, paddle);
const pball = el('circle', { r: 14, fill: '#fff', opacity: 0 }, world);

// ---------- the shrimp (origin: under its body, facing right) ----------
const SHRIMP_X = 330;
const shrimp = el('g', {}, world);
const shBody = el('g', {}, shrimp);
el('ellipse', { cx: 0, cy: 0, rx: 70, ry: 9, fill: '#000', opacity: 0.25 }, shrimp);
const segCols = ['#2fbf71', '#25b3a0', '#2a9fd0', '#4c7fe0', '#6f62e8'];
el('path', { d: 'M-92 -40 L-130 -70 L-118 -36 L-134 -6 Z', fill: '#ff4f9a' }, shBody);           // tail fan
el('path', { d: 'M-92 -40 L-122 -52 L-100 -26 Z', fill: '#3fd0ff' }, shBody);
segCols.forEach((c, i) => el('ellipse', { cx: -80 + i * 28, cy: -38 - Math.sin(i / 4 * Math.PI) * 6, rx: 22, ry: 26 - i, fill: c }, shBody));
for (let i = 0; i < 5; i++) el('rect', { x: -60 + i * 20, y: -16, width: 6, height: 18, rx: 3, fill: '#ff8a3d' }, shBody);
const stalks = [];
for (const s of [0, 1]) {
  const g = el('g', {}, shBody);
  el('rect', { x: -4, y: -46, width: 8, height: 46, rx: 4, fill: '#25b3a0' }, g);
  el('ellipse', { cx: 0, cy: -56, rx: 16, ry: 20, fill: '#fff' }, g);
  const p = el('circle', { cx: 4, cy: -56, r: 8, fill: '#1c1236' }, g);
  el('rect', { x: -12, y: -60, width: 24, height: 3, fill: '#ff4f9a', opacity: 0.7 }, g);
  stalks.push({ g, p, s });
}
// the raptorial club: folded arm that snaps forward
const club = el('g', {}, shBody);
el('rect', { x: 0, y: -6, width: 46, height: 12, rx: 6, fill: '#ff8a3d' }, club);
const clubHead = el('g', { transform: 'translate(46,0)' }, club);
el('ellipse', { cx: 10, cy: 0, rx: 18, ry: 14, fill: '#e8364f' }, clubHead);
el('ellipse', { cx: 14, cy: -4, rx: 6, ry: 4, fill: '#ffb3c0' }, clubHead);
const gloveTiny = el('circle', { cx: 0, cy: 0, r: 0, fill: glove }, clubHead);

front.forEach((f) => world.appendChild(f.g));
// impact flash + bubbles + speed lines
const flash = el('rect', { x: -2000, y: -2000, width: 5000, height: 6000, fill: '#fff', opacity: 0 }, fx);
const burst = el('polygon', { fill: '#ffc53d', opacity: 0 }, world);
const bubbles = Array.from({ length: 26 }, (_, i) => el('circle', { r: 0, fill: 'none', stroke: '#bfefff', 'stroke-width': 4, opacity: 0 }, world));
const lines = Array.from({ length: 10 }, (_, i) => el('rect', { x: 0, y: 0, width: 220, height: 8, rx: 4, fill: '#fff', opacity: 0 }, world));

// ---------- stickers (the running gag) ----------
const STK = [
  // [time, text, bg, section-end]
  [wAt('red', 'big'), 'BIG TONY', '#ffffff', L.blue.start],
  [wAt('red', 'two'), 'WEIGHT: 250 LB ✓', '#ffc53d', L.blue.start],
  [wAt('red', 'undefeated'), 'UNDEFEATED ✓', '#7cff9a', L.blue.start],
  [wAt('blue', 'shrimp'), 'A SHRIMP', '#ffffff', L.r1.start],
  [wAt('blue', 'about'), 'SIZE: ONE HAND ✓', '#3fd0ff', L.r1.start],
  [wAt('blue', 'never'), 'KNOWS BOXING ✗', '#ff4f9a', L.r1.start],
  [wAt('r1', 'nine'), 'TONY: 9 m/s', '#ffc53d', L.down.start],
  [wAt('r1b', 'twenty'), 'SHRIMP: 23 m/s ✓', '#7cff9a', L.down.start],
  [wAt('real', 'ten'), 'ACCELERATION: 10,000 g ✓', '#3fd0ff', L.final.start],
  [wAt('real', 'twice'), 'HITS TWICE ✓', '#ff4f9a', L.final.start],
  [wAt('final', 'ping'), 'NEW HOBBY: PING PONG ✓', '#7cff9a', DURATION + 1],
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

// TV static for the review
const tvCtx = $('tvNoise').getContext('2d');
function tvStatic(t) {
  const img = tvCtx.createImageData(115, 60), f = Math.floor(t * 24);
  for (let i = 0; i < img.data.length; i += 4) { const v = hash(i, f) * 255; img.data.set([v, v, v, 255], i); }
  tvCtx.putImageData(img, 0, 0); tvCtx.drawImage(tvCtx.canvas, 0, 0, 115, 60, 0, 0, 460, 240);
}

const captions = makeCaptions($('captions'), TL);
const pills = [
  [L.red.start - 0.1, '<span class="red">RED CORNER</span>'],
  [L.blue.start - 0.1, '<span class="blue">BLUE CORNER</span>'],
  [L.r1.start - 0.1, 'ROUND <span class="y">1</span>'],
  [L.review.start - 0.1, 'VIDEO <span class="y">REVIEW</span>'],
  [L.real.start - 0.1, '<span class="y">THE SCIENCE</span>'],
  [L.final.start - 0.1, 'FINAL <span class="y">RECORD</span>'],
  [L.outro.start - 0.1, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;

window.renderAt = (t) => {
  const sub = (a, b) => clamp01((t - a) / (b - a));
  // ----- camera -----
  let s = 1.1, cx = 560, cy = 960;
  const wide = (z, x) => { s = z; cx = x; cy = FLOOR - 220 / z; };          // floor sits just above the captions
  const shotShrimp = (z, dx = 0) => { s = z; cx = SHRIMP_X - 10 + dx; cy = FLOOR - 80; };
  wide(1.1, 560);
  if (t < L.red.start - 0.1) wide(lerp(1.0, 1.1, ease(t / 3)), 560);
  else if (t < L.blue.start - 0.1) { s = lerp(1.5, 1.6, sub(L.red.start, L.blue.start)); cx = TONY_X; cy = 760; }
  else if (t < L.r1.start - 0.1) shotShrimp(lerp(3.1, 3.4, sub(L.blue.start, L.r1.start)));
  else if (t < wAt('r1b', 'shrimp') - 0.1) wide(1.1, 560);
  else if (t < T.shrimpHit + 0.05) shotShrimp(2.6, 60);
  else if (t < L.real.start - 0.1) wide(lerp(0.85, 0.72, ease(sub(T.shrimpHit, T.shrimpHit + 0.6))), 940);
  else if (t < L.final.start - 0.1) shotShrimp(lerp(2.4, 2.9, ease(sub(L.real.start, L.real.start + 1.5))), 70);
  else wide(0.95, 620);
  const shake = t > T.shrimpHit && t < T.shrimpHit + 0.4 ? (1 - (t - T.shrimpHit) / 0.4) * 22 : 0;
  world.setAttribute('transform', `translate(${540 + Math.sin(t * 90) * shake},${960 + Math.cos(t * 77) * shake}) scale(${s}) translate(${-cx},${-cy})`);
  fx.setAttribute('transform', '');

  // ----- arena life -----
  spots.forEach((p, i) => {
    const a = Math.sin(t * 0.7 + i * 1.3) * 0.35, x0 = 90 + i * 180, len = 1500;
    const x1 = x0 + Math.sin(a) * len, y1 = -100 + Math.cos(a) * len;
    p.setAttribute('points', `${x0 - 12},-100 ${x0 + 12},-100 ${x1 + 170},${y1} ${x1 - 170},${y1}`);
  });
  const hype = t > T.shrimpHit && t < T.shrimpHit + 3 ? 2.5 : 1;
  front.forEach((c) => c.g.setAttribute('transform', `translate(0,${Math.min(0, Math.sin(t * 6 * hype + c.ph)) * 18 * hype})`));
  crowd.forEach((c) => c.g.setAttribute('transform', `translate(0,${Math.min(0, Math.sin(t * 7 * hype + c.ph)) * 10 * hype})`));

  // ----- Tony -----
  const bob = Math.sin(t * 5) * 6;
  let tonyRot = 0, tonyDX = 0, tonyDY = 0;
  const flyK = clamp01((t - T.shrimpHit) / 0.55);
  if (t > T.shrimpHit) { tonyDX = 120 * ease(flyK); tonyDY = -Math.sin(flyK * Math.PI) * 220; tonyRot = 90 * ease(flyK); }
  const sitting = t >= L.final.start - 0.1, hasPaddle = t >= T.pong;
  if (sitting) { tonyRot = 0; tonyDX = 60; tonyDY = 0; }
  tony.setAttribute('transform', `translate(${TONY_X + tonyDX},${FLOOR + tonyDY + (t > T.shrimpHit && !sitting ? -110 * ease(flyK) : 0)}) rotate(${tonyRot}) translate(0,${t < T.shrimpHit ? bob : 0})`);
  // arms: guard, flex on intro, slow punch in round 1, limp after the KO, paddle at the end
  const flex = t > wAt('red', 'big') && t < L.blue.start ? spring(t - wAt('red', 'big')) : 0;
  const punchK = t > T.tonyPunch ? Math.sin(clamp01((t - T.tonyPunch) / 1.6) * Math.PI) : 0;
  arms.forEach(({ g, s: side }) => {
    let ang = side * 150 - side * 20 * Math.sin(t * 5);   // guard up
    if (flex) ang = lerp(ang, side * 200, flex);
    if (side < 0 && punchK) ang = lerp(ang, 60, punchK);  // left jab toward the shrimp, very slowly
    if (t > T.shrimpHit) ang = side * (170 + 10 * Math.sin(t * 3));
    if (sitting) ang = hasPaddle ? (side < 0 ? -150 + Math.sin(t * 8) * 20 : 30) : side * 25;
    g.setAttribute('transform', `translate(${side * 120},-480) rotate(${ang})`);
  });
  const ko = t > T.shrimpHit + 0.3;
  eyes.forEach((e, i) => { e.setAttribute('cx', (i ? 30 : -30) + (ko ? Math.cos(t * 12 + i * 3) * 8 : -8)); e.setAttribute('cy', ko ? Math.sin(t * 12 + i * 3) * 8 : 2); });
  mouth.setAttribute('height', ko && !sitting ? 26 : 10);
  stars.setAttribute('opacity', ko && !sitting ? 1 : 0);
  [...stars.children].forEach((st, i) => { const a = t * 4 + i * Math.PI / 2; st.setAttribute('transform', `translate(${Math.cos(a) * 110},${-70 + Math.sin(a) * 26})`); });
  paddle.setAttribute('opacity', hasPaddle ? 1 : 0);
  { const ang = (-150 + Math.sin(t * 8) * 20) * Math.PI / 180, gx = -120 - Math.sin(ang) * 165, gy = -480 + Math.cos(ang) * 165;
    paddle.setAttribute('transform', `translate(${gx},${gy - 40}) rotate(${-20 + Math.sin(t * 8) * 20})`); }
  if (hasPaddle) {
    const ph = ((t - T.pong) * 1.6) % 1;
    pball.setAttribute('opacity', 1);
    pball.setAttribute('cx', TONY_X + 60 - 120 - 300 * Math.abs(ph * 2 - 1));
    pball.setAttribute('cy', FLOOR - 700 - Math.sin(ph * Math.PI) * 160);
  } else pball.setAttribute('opacity', 0);

  // ----- shrimp -----
  const hop = Math.abs(Math.sin(t * 6)) * 10;
  const dodge = punchK > 0.3 ? -Math.sin(clamp01((t - T.tonyPunch - 0.4) / 0.8) * Math.PI) * 60 : 0;
  shrimp.setAttribute('transform', `translate(${SHRIMP_X + dodge},${FLOOR - hop})`);
  stalks.forEach(({ g, p, s: i }) => {
    const sway = Math.sin(t * 3 + i * 2) * 14;
    g.setAttribute('transform', `translate(${48 + i * 18},-58) rotate(${sway})`);
    p.setAttribute('cx', 4 + Math.sin(t * 2.3 + i * 4) * 6);
  });
  // club: folded back, then snaps forward at the hit (and again in the science part)
  const snap = (a) => (t > a && t < a + 0.35 ? (t - a < 0.04 ? (t - a) / 0.04 : 1 - (t - a - 0.04) / 0.31) : 0);
  const strike = Math.max(snap(T.shrimpHit), snap(T.twice - 0.05), snap(T.slam - 0.05));
  club.setAttribute('transform', `translate(70,-52) rotate(${lerp(-150, 0, strike)})`);
  gloveTiny.setAttribute('r', t > L.r1.start && t < L.real.start ? 0 : 0);

  // impact effects
  const hitAge = t - T.shrimpHit;
  flash.setAttribute('opacity', hitAge > 0 && hitAge < 0.15 ? 0.9 * (1 - hitAge / 0.15) : 0);
  const bk = hitAge > 0 && hitAge < 0.5 ? spring(hitAge, 22, 10) : 0;
  const bx = SHRIMP_X + 150, by = FLOOR - 60;
  burst.setAttribute('opacity', bk ? 1 - hitAge / 0.5 : 0);
  burst.setAttribute('points', Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, r = (i % 2 ? 30 : 80) * bk; return `${bx + Math.cos(a) * r},${by + Math.sin(a) * r}`; }).join(' '));
  lines.forEach((l, i) => {
    const on = hitAge > 0 && hitAge < 0.4;
    l.setAttribute('opacity', on ? 0.8 * (1 - hitAge / 0.4) : 0);
    l.setAttribute('transform', `translate(${bx + 40 + hitAge * 900 + i * 18},${by - 120 + i * 26})`);
  });
  // cavitation bubbles: grow, then collapse with a second hit
  bubbles.forEach((b, i) => {
    const t0 = T.bubbles - 0.1 + (i % 6) * 0.04, age = t - t0, life = 0.9;
    if (age < 0 || age > life + 0.2) { b.setAttribute('opacity', 0); return; }
    const r = age < life ? (4 + hash(i, 1) * 10) * Math.sin(clamp01(age / life) * Math.PI) : 0;
    b.setAttribute('cx', SHRIMP_X + 140 + (hash(i, 2) - 0.3) * 60); b.setAttribute('cy', FLOOR - 52 + (hash(i, 3) - 0.5) * 40);
    b.setAttribute('r', Math.max(0.1, r)); b.setAttribute('opacity', 0.9);
  });

  // ----- overlays -----
  captions(t);
  show($('title'), t, 0.05, L.red.start - 0.15, { pop: false });
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill) {
    if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
    show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05);
  } else $('pill').style.opacity = 0;
  STK.forEach(([a, , , b], i) => {
    const e = stkEls[i], on = t >= a - 0.03 && t < b - 0.1;
    e.style.display = t >= a - 0.03 && t < b - 0.1 ? 'block' : 'none';
    if (!on) return;
    const k = spring(t - a + 0.03, 16, 8);
    e.style.opacity = 1; e.style.transform = `scale(${lerp(0.3, 1, k)}) rotate(${(hash(i, 1) - 0.5) * 6}deg)`;
  });
  stamp('stampPow', t, T.shrimpHit, T.shrimpHit + 1.1, -8);
  stamp('stampKO', t, T.ko - 0.1, L.review.start - 0.1, -10);
  stamp('stampCam', t, wAt('review', 'missed'), L.real.start - 0.1, 6);
  stamp('stampPow2', t, T.slam - 0.05, T.slam + 1.0, 7);
  const tvOn = t >= L.review.start && t < L.real.start - 0.1;
  $('tv').style.opacity = tvOn ? 1 : 0;
  $('tv').style.transform = `scale(${tvOn ? lerp(0.6, 1, spring(t - L.review.start, 14, 8)) : 1})`;
  if (tvOn) tvStatic(t);
  stickWrap.style.top = t > L.final.start - 0.1 ? '470px' : '300px';
  show($('score'), t, wAt('final', 'shrimp') - 0.05, DURATION + 1);
  show($('srcCard'), t, wAt('real', 'ten') - 0.2, L.final.start - 0.1, { pop: false });
};
window.DURATION = DURATION;
window.SFX = [
  { t: 0.1, type: 'swell', dur: 0.1, gain: 0.0001 },
  { t: wAt('r1', 'round'), type: 'chime', f: 1046, gain: 1.0 }, { t: wAt('r1', 'round') + 0.18, type: 'chime', f: 1046, gain: 0.9 },
  { t: T.tonyPunch + 0.2, type: 'whoosh', dur: 1.4, gain: 0.5 },
  { t: T.shrimpHit - 0.15, type: 'swell', dur: 0.15, gain: 0.8 },
  { t: T.shrimpHit, type: 'thump', f: 45, gain: 1.8 }, { t: T.shrimpHit, type: 'crackle', dur: 2.5, gain: 0.8 },
  { t: T.ko, type: 'thump', f: 70, gain: 1.0 },
  { t: L.review.start, type: 'scrape', dur: 2.2, gain: 0.35 },
  { t: T.twice - 0.05, type: 'thump', f: 60, gain: 1.0 },
  { t: T.slam - 0.05, type: 'thump', f: 60, gain: 1.0 }, { t: T.slam, type: 'crackle', dur: 0.6, gain: 0.6 },
  { t: wAt('final', 'shrimp'), type: 'chime', f: 1568, gain: 0.8 },
  ...[L.red.start, L.blue.start, L.r1.start, L.review.start, L.real.start, L.final.start, L.outro.start].map((c) => ({ t: c - 0.3, type: 'whoosh', dur: 0.4, gain: 0.35 })),
];
window.MUSIC = { style: 'beat', bpm: 100, roots: [55, 41.2, 49, 36.71], gain: 0.8 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
