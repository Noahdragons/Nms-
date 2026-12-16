// "What if you jumped into a hole through the Earth?" — paper-cutout style.
// Flat SVG shapes with hand-cut edges, soft drop shadows and paper grain;
// scene motion steps at 12 fps like stop-motion, captions stay smooth.
import { makeCaptions, show } from '/lib/captions.js';

const W = 1080, H = 1920, NS = 'http://www.w3.org/2000/svg';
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
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/tunnel/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T_JUMP = wAt('hook', 'jump');
const T_F0 = L.fall.start, T_F1 = wAt('out', 'pop');     // first trip: phase 0 → π
const T_BACK = wAt('twist', 'fall');                       // falls back: phase π → ...
const T_FLIP = wAt('out', 'slow');                         // camera turns the world upside down
const CUT = {
  and: wAt('hook', 'and') - 0.05, q: L.q.start - 0.1, fall: L.fall.start - 0.1, core: wAt('core', 'core') - 0.1, sun: wAt('core', 'surface') - 0.1,
  out: L.out.start - 0.1, exit: wAt('out', 'pop') - 0.15, twist: L.twist.start - 0.1, back: T_BACK - 0.15, outro: L.outro.start - 0.1,
};
const MIN_PER_TRIP = 38 + 11 / 60, VMAX = 8.0;
function phaseAt(t) {
  if (t < T_F0) return 0;
  if (t < T_F1) return Math.PI * Math.pow((t - T_F0) / (T_F1 - T_F0), 1.35); // slow start, top speed lands on "eight kilometers"
  if (t < T_BACK) return Math.PI;
  return Math.PI + (t - T_BACK) * Math.PI / 0.95;           // time-lapse: one trip every 0.95 s
}

// ---------- Earth (world units: R = 1000) ----------
const R = 1000;
const LAYERS = [
  { r: R, c: '#8a5a3b' },             // crust
  { r: R - 34, c: '#e46a3c' },        // upper mantle
  { r: R * 0.82, c: '#cf4a30' },      // lower mantle
  { r: R * 0.546, c: '#f2a93b' },     // outer core
  { r: R * 0.191, c: '#ffe27a' },     // inner core
];
const TUN = 15;                       // tunnel half-width

// hand-cut polygon: straight segments with tiny wobbles, like scissors
function cutPath(pts, seed, j = 0.6) {
  return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + (hash(seed, i, 1) - 0.5) * j).toFixed(2)},${(y + (hash(seed, i, 2) - 0.5) * j).toFixed(2)}`).join('') + 'Z';
}
const circlePts = (r, n, cx = 0, cy = 0, seed = 0, wob = 0.004) => Array.from({ length: n }, (_, i) => {
  const a = i / n * Math.PI * 2, rr = r * (1 + (hash(seed, i, 7) - 0.5) * wob);
  return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
});
const circle = (r, n, seed, cx = 0, cy = 0, wob) => cutPath(circlePts(r, n, cx, cy, seed, wob), seed, r * 0.004);
const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const root = $('root');
const worldGroups = [];
// a paper layer: its own drop shadow in screen space, world transform inside
function layer(shadow = true) {
  const outer = el('g', shadow ? { filter: 'url(#sh)' } : {}, root);
  const inner = el('g', {}, outer);
  worldGroups.push(inner);
  return inner;
}

// space: stars (screen-ish, but in world so they move with the camera a bit)
const space = layer(false);
for (let i = 0; i < 140; i++) {
  const a = hash(i, 1) * Math.PI * 2, r = R * 1.25 + hash(i, 2) * R * 2.4, s = 6 + hash(i, 3) * 12;
  const cx = Math.cos(a) * r, cy = Math.sin(a) * r;
  const pts = Array.from({ length: 10 }, (_, k) => { const rr = k % 2 ? s * 0.45 : s; const aa = k / 10 * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]; });
  el('path', { d: cutPath(pts, i + 900, 0.5), fill: hash(i, 4) < 0.7 ? '#f6efdc' : '#ffd86b' }, space);
}
// atmosphere + clouds
const air = layer();
el('path', { d: circle(R + 95, 180, 11), fill: '#a9d8f2' }, air);
const cloudsG = layer();
function cloud(cx, cy, s, seed, rot) {
  const g = el('g', { transform: `translate(${cx},${cy}) rotate(${rot}) scale(${s})` }, cloudsG);
  el('path', { d: circle(18, 24, seed, -16, 4) + circle(24, 26, seed + 1, 6, -4) + circle(16, 22, seed + 2, 26, 6) + cutPath(rectPts(-30, 4, 62, 16), seed + 3, 1), fill: '#fbf8ef' }, g);
}
for (let i = 0; i < 22; i++) {
  const a = (i / 22) * Math.PI * 2 + hash(i, 5) * 0.2, rr = R + 45 + hash(i, 6) * 30;
  cloud(Math.cos(a) * rr, Math.sin(a) * rr, 0.8 + hash(i, 7) * 0.6, 300 + i * 5, a * 180 / Math.PI + 90);
}
// near the tunnel mouths: a few close clouds for the surface shots
cloud(-120, -R - 60, 1.1, 500, 0); cloud(150, -R - 75, 0.9, 510, 0); cloud(120, R + 60, 1.0, 520, 180); cloud(-150, R + 70, 0.9, 530, 180);

// rock layers, each its own sheet of paper
const layerEls = LAYERS.map((Lr, i) => {
  const g = layer();
  el('path', { d: circle(Lr.r, Math.max(90, Math.round(Lr.r / 6)), 40 + i), fill: Lr.c }, g);
  return g;
});
// surface skin: land and ocean arcs on the crust
{
  const g = layerEls[0];
  for (let i = 0; i < 36; i++) {
    const a0 = i / 36 * Math.PI * 2, a1 = a0 + Math.PI * 2 / 36 + 0.002;
    const land = hash(i, 9) < 0.42 || Math.abs(Math.sin(a0 + 0.08)) > 0.985; // keep land at both tunnel mouths
    const pts = [];
    for (let k = 0; k <= 6; k++) { const a = lerp(a0, a1, k / 6); pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
    for (let k = 6; k >= 0; k--) { const a = lerp(a0, a1, k / 6); pts.push([Math.cos(a) * (R - 14), Math.sin(a) * (R - 14)]); }
    el('path', { d: cutPath(pts, 700 + i, 0.8), fill: land ? '#6fae4f' : '#3d8fd1' }, g);
  }
}
// inner-core glow rings
const glowG = layer(false);
const glow1 = el('path', { d: circle(R * 0.191 * 1.45, 90, 61), fill: '#fff3b0', opacity: 0.35 }, glowG);
const glow2 = el('path', { d: circle(R * 0.191 * 1.2, 80, 62), fill: '#fff8d0', opacity: 0.45 }, glowG);
layerEls[4].parentNode.parentNode.appendChild(layerEls[4].parentNode); // inner core above its glow

// tunnel: a dark slot cut through every layer
const tunG = layer(false);
const tunnel = el('rect', { x: -TUN, y: -R - 2, width: TUN * 2, height: 0, fill: '#2a1b17' }, tunG);
const tunEdgeL = el('rect', { x: -TUN, y: -R - 2, width: 4, height: 0, fill: '#000', opacity: 0.35 }, tunG);

// surface props: house + trees on top, palm + beach umbrella on the other side
const props = layer();
function tree(x, y, s, seed, flip = 0) {
  const g = el('g', { transform: `translate(${x},${y}) rotate(${flip}) scale(${s})` }, props);
  el('path', { d: cutPath(rectPts(-3, -18, 6, 18), seed, 0.5), fill: '#6b4a2f' }, g);
  el('path', { d: cutPath([[0, -52], [16, -16], [-16, -16]], seed + 1, 1), fill: '#3f8d3b' }, g);
  el('path', { d: cutPath([[0, -62], [12, -34], [-12, -34]], seed + 2, 1), fill: '#4fa046' }, g);
}
function house(x, y, s, seed) {
  const g = el('g', { transform: `translate(${x},${y}) scale(${s})` }, props);
  el('path', { d: cutPath(rectPts(-22, -30, 44, 30), seed, 0.6), fill: '#f2d4a0' }, g);
  el('path', { d: cutPath([[-27, -29], [0, -52], [27, -29]], seed + 1, 0.8), fill: '#d9452b' }, g);
  el('path', { d: cutPath(rectPts(-6, -16, 12, 16), seed + 2, 0.4), fill: '#6b4a2f' }, g);
  el('path', { d: cutPath(rectPts(8, -24, 9, 9), seed + 3, 0.3), fill: '#a9d8f2' }, g);
}
function palm(x, y, s, seed) {
  const g = el('g', { transform: `translate(${x},${y}) rotate(180) scale(${s})` }, props);
  el('path', { d: cutPath([[-3, 0], [3, 0], [8, -50], [3, -50]], seed, 0.5), fill: '#8a6236' }, g);
  for (let k = 0; k < 5; k++) { const a = -150 + k * 30; el('path', { d: cutPath([[0, 0], [30, -6], [34, 0], [30, 6]], seed + k, 0.6), fill: '#3f8d3b', transform: `translate(6,-50) rotate(${a})` }, g); }
}
house(70, -R + 2, 1.3, 1100); tree(-50, -R + 2, 1.1, 1110); tree(-95, -R + 2, 0.9, 1120); tree(130, -R + 2, 1.0, 1130);
palm(-60, R - 2, 1.2, 1140); palm(80, R - 2, 1.0, 1150); tree(140, R - 2, 1.0, 1160, 180);
// a dirt pile + shovel by the hole on top
{
  const g = el('g', {}, props);
  el('path', { d: cutPath([[-60, -R + 2], [-45, -R - 14], [-30, -R - 18], [-20, -R + 2]], 1170, 1), fill: '#8a5a3b' }, g);
  el('path', { d: cutPath(rectPts(-41, -R - 46, 3, 34), 1171, 0.3), fill: '#6b4a2f', transform: `rotate(-18 -40 ${-R - 14})` }, g);
  el('path', { d: cutPath([[-45, -R - 14], [-35, -R - 14], [-36, -R - 2], [-44, -R - 2]], 1172, 0.4), fill: '#9aa3ad', transform: `rotate(-18 -40 ${-R - 14})` }, g);
}

// the puppet: paper parts pinned at joints
const youG = layer();
const you = el('g', {}, youG);
function part(parent, pts, fill, seed) { return el('path', { d: cutPath(pts, seed, 0.3), fill }, parent); }
const legL = el('g', {}, you), legR = el('g', {}, you), armL = el('g', {}, you), armR = el('g', {}, you);
part(legL, rectPts(-3, 0, 6, 18), '#2f3b5c', 1); part(legL, rectPts(-3.5, 16, 8, 4), '#1b1b1b', 2);
part(legR, rectPts(-3, 0, 6, 18), '#2f3b5c', 3); part(legR, rectPts(-3.5, 16, 8, 4), '#1b1b1b', 4);
part(you, rectPts(-8, -20, 16, 21), '#e8453c', 5);
part(armL, rectPts(-2.5, 0, 5, 17), '#e8453c', 6); part(armL, circlePts(3, 8, 0, 18), '#e0ac69', 7);
part(armR, rectPts(-2.5, 0, 5, 17), '#e8453c', 8); part(armR, circlePts(3, 8, 0, 18), '#e0ac69', 9);
part(you, circlePts(9, 14, 0, -29), '#e0ac69', 10);
part(you, [[-9.5, -31], [-8, -38], [0, -40.5], [8, -38], [9.5, -31], [5, -34], [-4, -33.5]], '#3b2414', 11);
const eyeL = part(you, circlePts(1.3, 6, -3.2, -29), '#1b1b1b', 12), eyeR = part(you, circlePts(1.3, 6, 3.2, -29), '#1b1b1b', 13);
const mouth = part(you, circlePts(2.2, 8, 0, -24.5), '#7a2a20', 14);
you.appendChild(armL); you.appendChild(armR);

// speed lines (screen space, paper strips)
const linesG = el('g', { filter: 'url(#shs)' }, root);
const strips = Array.from({ length: 14 }, (_, i) => el('path', { d: cutPath(rectPts(0, 0, 10, 160), 2000 + i, 1), fill: '#f6efdc', opacity: 0 }, linesG));

// paper grain overlay (generated once)
{
  const g = $('grain').getContext('2d'), img = g.createImageData(540, 960);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 200 + hash(i, 3) * 55 - (hash(i >> 9, 4) < 0.02 ? 30 : 0);
    img.data[i] = n; img.data[i + 1] = n * 0.985; img.data[i + 2] = n * 0.95; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.08; g.strokeStyle = '#6b5a40';
  for (let i = 0; i < 900; i++) { const x = hash(i, 1) * 540, y = hash(i, 2) * 960, a = hash(i, 3) * 6.3, l = 4 + hash(i, 4) * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 1;
  // lighten so "multiply" mostly adds texture, not darkness
  g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(40,40,40,1)'; g.fillRect(0, 0, 540, 960);
}

// ---------- camera ----------
let camS = 1, camX = 0, camY = 0, camR = 0;
function applyCamera() {
  const tr = `translate(${W / 2},${H / 2 - 60}) rotate(${camR}) scale(${camS}) translate(${-camX},${-camY})`;
  for (const g of worldGroups) g.setAttribute('transform', tr);
}
function toScreen(x, y) {
  const a = camR * Math.PI / 180, dx = (x - camX) * camS, dy = (y - camY) * camS;
  return [W / 2 + dx * Math.cos(a) - dy * Math.sin(a), H / 2 - 60 + dx * Math.sin(a) + dy * Math.cos(a)];
}
function placeTag(e, x, y, o, dy = 0) {
  const [sx, sy] = toScreen(x, y);
  e.style.left = `${sx}px`; e.style.top = `${sy + dy}px`; e.style.opacity = o;
}
const FULL = 0.42;

const captions = makeCaptions($('captions'), TL);
const pills = [
  [0, 'WHAT IF YOU JUMPED <span class="y">THROUGH THE EARTH?</span>'],
  [CUT.fall, 'FREE FALL · <span class="y">FASTER AND FASTER</span>'],
  [CUT.core, 'THE CORE · <span class="y">~5,500 °C</span>'],
  [CUT.out, 'THE OTHER SIDE'],
  [CUT.twist, 'AND THEN… <span class="y">BACK AGAIN</span>'],
  [CUT.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;
const fmt = (m) => { const tot = Math.round(m * 60), mm = Math.floor(tot / 60), ss = tot % 60; return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`; };

window.renderAt = (t) => {
  const tq = Math.floor(t * 12 + 1e-6) / 12;            // stop-motion clock
  const sub = (a, b) => clamp01((tq - a) / (b - a));
  const ph = phaseAt(tq);
  // where you are: y along the tunnel (top = -R)
  let youY = -R * Math.cos(ph) + 22, youRot = 0, youX = 0;
  // before the jump: standing next to the hole; jump arcs in
  if (tq < T_JUMP) { youX = 32; youY = -R - 20; }
  else if (tq < T_F0) { const k = clamp01((tq - T_JUMP) / 0.45); youX = lerp(32, 0, k); youY = -R - 20 - Math.sin(k * Math.PI) * 26 + k * k * 50; }
  // tumble through the core so you come out head-up on the other side
  youRot = 180 * smooth(Math.PI * 0.42, Math.PI * 0.62, ph) + (ph > Math.PI ? 180 * smooth(Math.PI * 1.42, Math.PI * 1.62, ph) : 0) + (ph > 2 * Math.PI ? 360 * Math.floor((ph - 2 * Math.PI) / (2 * Math.PI)) : 0);
  if (tq >= T_F1 && tq < T_BACK) { youY = R - 22 + Math.sin(sub(T_F1, T_F1 + 0.5) * Math.PI) * 6; }
  const speed = VMAX * Math.abs(Math.sin(ph));

  // shots
  if (tq < CUT.and) { const k = ease(sub(0.25, CUT.and - 0.1)); camS = lerp(5.2, FULL * 1.15, k); camX = 0; camY = lerp(-R - 20, -60, k); camR = 0; }
  else if (tq < CUT.q) { camS = 5.4; camX = 10; camY = -R - 22; camR = 0; }
  else if (tq < CUT.fall) { camS = lerp(FULL * 1.25, FULL, ease(sub(CUT.q, CUT.fall))); camX = 0; camY = -60; camR = 0; }
  else if (tq < CUT.core) { camS = lerp(3.2, 2.4, ease(sub(CUT.fall, CUT.core))); camX = 0; camY = youY - 10; camR = 0; }
  else if (tq < CUT.out) { const k = ease(sub(CUT.core, CUT.core + 0.8)); camS = lerp(2.4, 0.95, k); camX = 0; camY = lerp(youY - 10, 0, k); camR = 0; }
  else if (tq < CUT.exit) { const k = ease(sub(CUT.out, CUT.out + 0.6)); camS = lerp(0.95, 2.4, k); camX = 0; camY = lerp(0, youY, k); camR = 180 * ease(sub(T_FLIP - 0.1, T_FLIP + 0.6)); }
  else if (tq < CUT.back) { camS = lerp(4.2, 4.6, sub(CUT.exit, CUT.back)); camX = 0; camY = R + 12; camR = 180; }
  else if (tq < CUT.outro) { camS = FULL; camX = 0; camY = -60; camR = 0; }
  else { camS = lerp(FULL, FULL * 0.8, ease(sub(CUT.outro, DURATION))); camX = 0; camY = -60; camR = 8 * ease(sub(CUT.outro, DURATION)); }
  applyCamera();

  // tunnel digs itself during the hook
  const dig = ease(sub(0.3, CUT.and - 0.2));
  tunnel.setAttribute('height', 2 * R * dig + 4); tunEdgeL.setAttribute('height', 2 * R * dig + 4);

  // puppet pose
  const falling = tq >= T_F0 && !(tq >= T_F1 && tq < T_BACK);
  const flail = Math.sin(tq * 22), flail2 = Math.sin(tq * 17 + 1);
  const armA = tq < T_JUMP ? 12 : falling ? 150 + 25 * flail : (tq >= T_F1 && tq < T_BACK) ? 160 + 15 * Math.sin(tq * 14) : 120;
  armL.setAttribute('transform', `translate(-9,-18) rotate(${armA})`);
  armR.setAttribute('transform', `translate(9,-18) rotate(${-armA - (falling ? 10 * flail2 : 0)})`);
  legL.setAttribute('transform', `translate(-4,0) rotate(${falling ? 18 * flail2 : 4})`);
  legR.setAttribute('transform', `translate(4,0) rotate(${falling ? -18 * flail : -4})`);
  mouth.setAttribute('transform', falling || tq >= T_JUMP ? 'translate(0,-24.5) scale(1,1.6) translate(0,24.5)' : 'translate(0,-24.5) scale(1.2,0.5) translate(0,24.5)');
  const jitter = falling ? (hash(Math.round(tq * 12), 5) - 0.5) * 2 : 0;
  you.setAttribute('transform', `translate(${youX + jitter},${youY}) rotate(${youRot})`);

  // core glow pulses; speed lines while fast
  const pulse = 0.5 + 0.5 * Math.sin(tq * 6);
  glow1.setAttribute('opacity', 0.25 + 0.2 * pulse); glow2.setAttribute('opacity', 0.35 + 0.2 * pulse);
  const showLines = camS > 1.5 && falling && speed > 1.2;
  strips.forEach((s, i) => {
    const x = 120 + hash(i, 1) * 840; if (Math.abs(x - 540) < 120) { s.setAttribute('opacity', 0); return; }
    const dir = Math.cos(ph) > 0 ? -1 : 1; // lines rush up while falling down
    const y = ((hash(i, 2) * 2400 + dir * tq * 2600 * speed / VMAX) % 2400 + 2400) % 2400 - 240;
    s.setAttribute('transform', `translate(${x},${y})`);
    s.setAttribute('opacity', showLines ? 0.85 * clamp01(speed / 3) : 0);
  });

  // overlays
  captions(t);
  const pill = [...pills].reverse().find(([a]) => t >= a);
  if (pill !== lastPill) { $('pillText').innerHTML = pill[1]; lastPill = pill; }
  show($('pill'), t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: false });
  const minutes = tq < T_F0 ? 0 : MIN_PER_TRIP * ph / Math.PI;
  const hudOn = (t >= CUT.q && t < CUT.outro);
  show($('hud'), t, CUT.q + 0.05, CUT.outro - 0.05, { pop: false });
  $('clock').textContent = minutes >= 60 ? `${Math.floor(minutes / 60)}h ${fmt(minutes % 60)}` : fmt(minutes);
  $('speed').innerHTML = `${speed >= 7.95 ? '8+' : speed.toFixed(1)} <small>km/s</small>`;
  show($('bigQ'), t, wAt('q', 'take') - 0.1, CUT.fall - 0.05);
  placeTag($('tagYou'), youX, youY, (t >= CUT.q && t < CUT.fall) || (t >= CUT.back && t < CUT.outro) ? (hudOn ? 1 : 0) : 0, -70);
  placeTag($('tagCore'), 0, -R * 0.27, t >= CUT.core + 0.6 && t < CUT.sun ? 1 : 0);
  show($('cardHot'), t, CUT.sun + 0.1, CUT.out - 0.1);
  show($('cardTime'), t, wAt('out', 'thirty') - 0.1, CUT.twist - 0.1);
  show($('cardLoop'), t, T_BACK + 0.4, CUT.outro - 0.1);
};
window.DURATION = DURATION;
window.SFX = [
  { t: CUT.and, type: 'whoosh', dur: 0.4, gain: 0.35 },
  { t: T_JUMP + 0.3, type: 'whoosh', dur: 0.8, gain: 0.6 },
  { t: T_F0 + 0.2, type: 'rumble', dur: T_F1 - T_F0, gain: 0.8 },
  { t: CUT.core, type: 'crackle', dur: 2.5, gain: 0.5 },
  { t: T_F1, type: 'thump', f: 80, gain: 1.0 }, { t: wAt('out', 'thirty'), type: 'chime', f: 1568, gain: 0.8 },
  { t: T_BACK, type: 'whoosh', dur: 1.2, gain: 0.5 },
  ...[CUT.q, CUT.fall, CUT.out, CUT.exit, CUT.back, CUT.outro].map((c) => ({ t: c - 0.22, type: 'whoosh', dur: 0.4, gain: 0.35 })),
];
window.MUSIC = { style: 'beat', bpm: 110, roots: [49, 41.2, 55, 43.65], gain: 0.85 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
