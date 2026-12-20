// "What if Big Tony had the metabolism of a hummingbird?" — flat motion comedy:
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
const rad = (d) => d * Math.PI / 180;

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/hummingbird/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
const T = {
  zap: wAt('hook', 'hummingbird') - 0.05,
  setup: L.setup.start - 0.1, hundred: wAt('setup', 'a') + 0.0, cal: wAt('setup', 'calories'),
  burgers: L.burgers.start - 0.1, two: wAt('burgers', 'two'), every: wAt('burgers', 'every'), single: wAt('burgers', 'single'), day: wAt('burgers', 'day'),
  heart: L.heart.start - 0.1, seventy: wAt('heart', 'seventy'), now: wAt('heart', 'now') - 0.05, twelve: wAt('heart', 'twelve') - 0.03,
  breath: L.breath.start - 0.1, sitting: wAt('breath', 'sitting'),
  snack: L.snack.start - 0.1, fifteen: wAt('snack', 'fifteen'),
  feeder: L.feeder.start - 0.1, slurp: L.feeder.end + 0.05,
  night: L.night.start - 0.1, sleep: wAt('night', 'sleep'), torporW: wAt('night', 'torpor') - 0.03,
  torpor: L.torpor.start - 0.1, cools: wAt('torpor', 'cools'), forty: wAt('torpor', 'forty'), ninety: wAt('torpor', 'ninety'),
  morning: L.morning.start - 0.1, thirty: wAt('morning', 'thirty'),
  hungry: L.hungry.start - 0.1, starving: wAt('hungry', 'starving') - 0.03,
  final: L.final.start - 0.1, job: wAt('final', 'job'), outro: L.outro.start - 0.1,
};
T.hundred = L.setup.words.find((w) => /hundred/.test(w.w)).s;

// ---------- world ----------
const world = $('world');
const FLOOR = 1150, DX = 4000, BX = 8000;
el('rect', { x: -2000, y: -3000, width: 14000, height: 7000, fill: '#1c1236' }, world);

// LIVING ROOM (x ≈ -300..1300)
el('rect', { x: -800, y: -1200, width: 2600, height: FLOOR + 1200, fill: '#3a2c6b' }, world);
for (let i = 0; i < 14; i++) el('rect', { x: -800 + i * 190, y: -1200, width: 90, height: FLOOR + 1200, fill: '#41327a', opacity: 0.6 }, world); // wallpaper stripes
el('rect', { x: -800, y: FLOOR, width: 2600, height: 1200, fill: '#6b4430' }, world);
for (let i = 0; i < 12; i++) el('rect', { x: -800, y: FLOOR + 30 + i * 70, width: 2600, height: 6, fill: '#5a3826' }, world);
el('rect', { x: -800, y: FLOOR - 40, width: 2600, height: 40, fill: '#2b2052' }, world); // skirting
// window (with the feeder hanging outside)
const WIN = { x: 640, y: 260, w: 400, h: 470 };
const winSky = el('rect', { x: WIN.x, y: WIN.y, width: WIN.w, height: WIN.h, fill: '#8fd3ff' }, world);
el('circle', { cx: WIN.x + 320, cy: WIN.y + 90, r: 46, fill: '#ffe27a' }, world);
for (let i = 0; i < 3; i++) el('ellipse', { cx: WIN.x + 80 + i * 120, cy: WIN.y + 200 + (i % 2) * 40, rx: 70, ry: 24, fill: '#ffffff', opacity: 0.8 }, world);
el('rect', { x: WIN.x, y: WIN.y + WIN.h - 120, width: WIN.w, height: 120, fill: '#5fbf6a' }, world);
const FEED = { x: WIN.x + 230, y: WIN.y + 150 };
const feeder = el('g', { transform: `translate(${FEED.x},${FEED.y})` }, world);
el('rect', { x: -3, y: -150, width: 6, height: 110, fill: '#3a3a4a' }, feeder);
el('rect', { x: -48, y: -50, width: 96, height: 170, rx: 30, fill: '#ff3b5c', opacity: 0.85 }, feeder);
el('rect', { x: -36, y: -10, width: 72, height: 110, rx: 20, fill: '#ff8aa0', opacity: 0.6 }, feeder);
el('ellipse', { cx: 0, cy: 132, rx: 92, ry: 26, fill: '#e8364f' }, feeder);
for (const s of [-1, 1]) { const f = el('g', { transform: `translate(${s * 66},124)` }, feeder); for (let i = 0; i < 5; i++) el('ellipse', { cx: Math.cos(i * 1.26) * 12, cy: Math.sin(i * 1.26) * 12, rx: 9, ry: 9, fill: '#ffc53d' }, f); el('circle', { cx: 0, cy: 0, r: 7, fill: '#ff8a3d' }, f); }
el('rect', { x: WIN.x - 20, y: WIN.y - 20, width: WIN.w + 40, height: 20, fill: '#f2e8d8' }, world);
el('rect', { x: WIN.x - 20, y: WIN.y + WIN.h, width: WIN.w + 40, height: 26, fill: '#f2e8d8' }, world);
el('rect', { x: WIN.x - 20, y: WIN.y, width: 20, height: WIN.h, fill: '#f2e8d8' }, world);
el('rect', { x: WIN.x + WIN.w, y: WIN.y, width: 20, height: WIN.h, fill: '#f2e8d8' }, world);
el('rect', { x: WIN.x + WIN.w / 2 - 6, y: WIN.y, width: 12, height: WIN.h, fill: '#f2e8d8' }, world);
const curtains = [0, 1].map((i) => el('path', { fill: '#ff4f9a' }, world));
// wall clock
const CLK = { x: 30, y: 560 };
el('circle', { cx: CLK.x, cy: CLK.y, r: 92, fill: '#f2e8d8' }, world);
el('circle', { cx: CLK.x, cy: CLK.y, r: 78, fill: '#ffffff' }, world);
for (let i = 0; i < 12; i++) el('rect', { x: CLK.x - 3, y: CLK.y - 72, width: 6, height: 14, fill: '#1c1236', transform: `rotate(${i * 30} ${CLK.x} ${CLK.y})` }, world);
const hourHand = el('rect', { x: CLK.x - 5, y: CLK.y - 42, width: 10, height: 46, rx: 5, fill: '#1c1236' }, world);
const minHand = el('rect', { x: CLK.x - 3, y: CLK.y - 64, width: 6, height: 68, rx: 3, fill: '#ff4f9a' }, world);
// lamp + plant
el('rect', { x: 1010, y: FLOOR - 420, width: 10, height: 420, fill: '#2b2052' }, world);
el('path', { d: `M960 ${FLOOR - 420} L1070 ${FLOOR - 420} L1040 ${FLOOR - 520} L990 ${FLOOR - 520} Z`, fill: '#ffc53d' }, world);
// couch (back + seat; the front panel is drawn after Tony)
const COUCH_X = 300, SEAT = FLOOR - 150;
el('rect', { x: COUCH_X - 300, y: SEAT - 260, width: 600, height: 270, rx: 50, fill: '#e2702f' }, world);
el('rect', { x: COUCH_X - 340, y: SEAT - 120, width: 90, height: 260, rx: 36, fill: '#c95f24' }, world);
el('rect', { x: COUCH_X + 250, y: SEAT - 120, width: 90, height: 260, rx: 36, fill: '#c95f24' }, world);

// DINER (x ≈ DX-700 .. DX+1600)
el('rect', { x: DX - 900, y: -1600, width: 2900, height: FLOOR + 1600, fill: '#1f6f78' }, world);
for (let i = 0; i < 30; i++) el('rect', { x: DX - 900, y: FLOOR - 260 + (i % 2) * 0, width: 2900, height: 0, fill: '#fff' }, world);
for (let i = 0; i < 26; i++) el('rect', { x: DX - 900 + i * 115, y: FLOOR - 220, width: 115, height: 220, fill: i % 2 ? '#ffffff' : '#ff4f5e' }, world); // checker wainscot
el('rect', { x: DX - 900, y: FLOOR, width: 2900, height: 1200, fill: '#e9e2d0' }, world);
for (let i = 0; i < 26; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) el('rect', { x: DX - 900 + i * 115, y: FLOOR + j * 115, width: 115, height: 115, fill: '#2b2052', opacity: 0.85 }, world);
const neon = el('text', { x: DX - 300, y: 420, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 64, fill: '#ffd23f' }, world);
neon.textContent = 'TONY’S DINER';
// burger stacks: 270 burgers in 9 stacks
const BURGERS = [];
const NST = 9;
function burger(parent) {
  const g = el('g', {}, parent);
  el('rect', { x: -34, y: 4, width: 68, height: 12, rx: 6, fill: '#d99a4e' }, g);
  el('rect', { x: -36, y: -4, width: 72, height: 10, rx: 5, fill: '#5a3018' }, g);
  el('path', { d: 'M-38 -4 L-30 -10 L-18 -3 L-6 -10 L6 -3 L18 -10 L30 -3 L38 -8 L38 -2 L-38 -2 Z', fill: '#7cd65a' }, g);
  el('path', { d: 'M-34 -8 Q-34 -32 0 -32 Q34 -32 34 -8 Z', fill: '#e8a85a' }, g);
  el('ellipse', { cx: -10, cy: -22, rx: 4, ry: 2, fill: '#fff6dc' }, g); el('ellipse', { cx: 12, cy: -18, rx: 4, ry: 2, fill: '#fff6dc' }, g);
  return g;
}
const burgerLayer = el('g', {}, world);
for (let i = 0; i < 270; i++) {
  const k = i % NST, lv = Math.floor(i / NST);
  BURGERS.push({ g: burger(burgerLayer), x: DX + 10 + k * 84 + (hash(i, 3) - 0.5) * 6, y: FLOOR - 22 - lv * 40, i });
}

// BEDROOM (x ≈ BX-600 .. BX+1400)
const bedWall = el('rect', { x: BX - 900, y: -1600, width: 2900, height: FLOOR + 1600, fill: '#1d2554' }, world);
el('rect', { x: BX - 900, y: FLOOR, width: 2900, height: 1200, fill: '#3b2f5e' }, world);
const BWIN = { x: BX + 720, y: 240, w: 320, h: 380 };
const bwinSky = el('rect', { x: BWIN.x, y: BWIN.y, width: BWIN.w, height: BWIN.h, fill: '#0b1030' }, world);
const moon = el('circle', { cx: BWIN.x + 220, cy: BWIN.y + 110, r: 52, fill: '#fff6d8' }, world);
const sunrise = el('circle', { cx: BWIN.x + 160, cy: BWIN.y + BWIN.h + 40, r: 90, fill: '#ffb347', opacity: 0 }, world);
const bstars = [];
for (let i = 0; i < 12; i++) bstars.push(el('circle', { cx: BWIN.x + 20 + hash(i, 1) * 280, cy: BWIN.y + 20 + hash(i, 2) * 300, r: 3, fill: '#fff' }, world));
el('rect', { x: BWIN.x - 18, y: BWIN.y - 18, width: BWIN.w + 36, height: 18, fill: '#c9c2e8' }, world);
el('rect', { x: BWIN.x - 18, y: BWIN.y + BWIN.h, width: BWIN.w + 36, height: 22, fill: '#c9c2e8' }, world);
el('rect', { x: BWIN.x - 18, y: BWIN.y, width: 18, height: BWIN.h, fill: '#c9c2e8' }, world);
el('rect', { x: BWIN.x + BWIN.w, y: BWIN.y, width: 18, height: BWIN.h, fill: '#c9c2e8' }, world);
const frostWin = el('path', { d: `M${BWIN.x} ${BWIN.y} h${BWIN.w} v60 q-40 -10 -80 20 q-40 -30 -80 0 q-50 -30 -90 10 q-40 -30 -70 0 Z M${BWIN.x} ${BWIN.y + BWIN.h} h${BWIN.w} v-50 q-50 10 -90 -10 q-50 20 -100 0 q-60 20 -130 -5 Z`, fill: '#dff4ff', opacity: 0 }, world);
// bed
el('rect', { x: BX - 40, y: FLOOR - 470, width: 60, height: 470, rx: 20, fill: '#7a4f2a' }, world); // headboard
el('rect', { x: BX - 20, y: FLOOR - 170, width: 820, height: 120, rx: 18, fill: '#8a5a32' }, world); // frame
el('rect', { x: BX + 780, y: FLOOR - 290, width: 50, height: 290, rx: 18, fill: '#7a4f2a' }, world); // footboard
el('rect', { x: BX - 20, y: FLOOR - 205, width: 810, height: 50, rx: 18, fill: '#f2f0ff' }, world); // mattress
el('rect', { x: BX + 10, y: FLOOR - 300, width: 170, height: 90, rx: 36, fill: '#ffffff' }, world); // pillow
// nightstand + alarm clock
el('rect', { x: BX - 260, y: FLOOR - 230, width: 180, height: 230, rx: 14, fill: '#5a3a5e' }, world);
const alarmClock = el('g', { transform: `translate(${BX - 170},${FLOOR - 290})` }, world);
el('circle', { cx: 0, cy: 0, r: 52, fill: '#ff4f9a' }, alarmClock); el('circle', { cx: 0, cy: 0, r: 40, fill: '#fff' }, alarmClock);
el('rect', { x: -3, y: -30, width: 6, height: 32, fill: '#1c1236' }, alarmClock); el('rect', { x: -2, y: -2, width: 24, height: 5, fill: '#1c1236' }, alarmClock);

// ---------- Big Tony (origin: between his feet) ----------
const TONY_X = COUCH_X;
const tony = el('g', {}, world);
const tonyBody = el('g', {}, tony);
const skin = '#c98a5e', red = '#e8364f';
const tShadow = el('ellipse', { cx: 0, cy: 0, rx: 150, ry: 20, fill: '#000', opacity: 0.25 }, tony);
const legs = [];
for (const s of [-1, 1]) { const g = el('g', {}, tonyBody); el('rect', { x: -28, y: 0, width: 56, height: 200, rx: 18, fill: skin }, g); el('rect', { x: -40, y: 184, width: 80, height: 30, rx: 12, fill: '#1c1236' }, g); legs.push({ g, s }); }
el('rect', { x: -95, y: -300, width: 190, height: 120, rx: 26, fill: '#1c1236' }, tonyBody);
const torso = el('g', {}, tonyBody);
el('rect', { x: -110, y: -520, width: 220, height: 240, rx: 70, fill: skin }, torso);
el('path', { d: 'M-86 -470 L-50 -520 L50 -520 L86 -470 L96 -300 L-96 -300 Z', fill: red }, torso);
const tLetter = el('text', { x: 0, y: -330, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': 64, fill: '#fff' }, torso); tLetter.textContent = 'T';
const heartG = el('g', {}, torso);
const heartShape = el('path', { d: 'M0 22 C-40 -6 -36 -42 -14 -42 C-4 -42 0 -34 0 -28 C0 -34 4 -42 14 -42 C36 -42 40 -6 0 22 Z', fill: '#ff2a55', stroke: '#fff', 'stroke-width': 5 }, heartG);
const heartLines = el('g', {}, heartG);
for (let i = 0; i < 6; i++) el('rect', { x: -4, y: -90, width: 8, height: 28, rx: 4, fill: '#fff', transform: `rotate(${i * 60})` }, heartLines);
const head = el('g', { transform: 'translate(0,-585)' }, tonyBody);
el('rect', { x: -26, y: 40, width: 52, height: 40, fill: skin }, head);
el('circle', { cx: 0, cy: 0, r: 82, fill: skin }, head);
const redFace = el('circle', { cx: 0, cy: 0, r: 82, fill: '#ff3b3b', opacity: 0 }, head);
const blueFace = el('circle', { cx: 0, cy: 0, r: 82, fill: '#8fd8ff', opacity: 0 }, head);
el('path', { d: 'M-80 -18 Q-78 -90 0 -86 Q78 -90 80 -18 Q50 -54 0 -52 Q-50 -54 -80 -18Z', fill: '#2a1a10' }, head);
const frostHair = el('path', { d: 'M-80 -18 Q-78 -90 0 -86 Q78 -90 80 -18 Q50 -54 0 -52 Q-50 -54 -80 -18Z', fill: '#e8f7ff', opacity: 0 }, head);
const eyes = [], whites = [];
for (const s of [-1, 1]) { whites.push(el('ellipse', { cx: s * 30, cy: 0, rx: 22, ry: 22, fill: '#fff' }, head)); eyes.push(el('circle', { cx: s * 30 - 6, cy: 2, r: 10, fill: '#1c1236' }, head)); }
const lids = [-1, 1].map((s) => el('rect', { x: s * 30 - 24, y: -24, width: 48, height: 0, fill: skin }, head));
const browL = el('rect', { x: -58, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10' }, head);
const browR = el('rect', { x: 12, y: -36, width: 46, height: 12, rx: 6, fill: '#2a1a10' }, head);
const mouth = el('rect', { x: -22, y: 40, width: 44, height: 10, rx: 5, fill: '#5a2a1a' }, head);
const icicle = el('path', { d: 'M-6 50 L6 50 L0 92 Z', fill: '#dff4ff', opacity: 0 }, head);
const sweat = el('g', {}, head);
for (let i = 0; i < 4; i++) el('path', { d: 'M0 -14 Q9 0 0 8 Q-9 0 0 -14Z', fill: '#bfefff' }, sweat);
const zzz = el('g', {}, head);
for (let i = 0; i < 3; i++) el('text', { x: 0, y: 0, 'font-family': 'Inter', 'font-weight': 900, 'font-size': 44 - i * 6, fill: '#bfe6ff' }, zzz).textContent = 'z';
const arms = [];
for (const s of [-1, 1]) {
  const a = el('g', {}, tonyBody);
  el('rect', { x: -22, y: 0, width: 44, height: 150, rx: 20, fill: skin }, a);
  el('circle', { cx: 0, cy: 165, r: 34, fill: skin }, a);
  arms.push({ g: a, s });
}
const snackItem = el('g', {}, tony);
el('circle', { cx: 0, cy: 0, r: 26, fill: '#d99a4e' }, snackItem);
for (let i = 0; i < 4; i++) el('circle', { cx: Math.cos(i * 1.7) * 12, cy: Math.sin(i * 1.7) * 12, r: 4, fill: '#5a3018' }, snackItem);
const fork = el('g', {}, tony);
el('rect', { x: -4, y: -70, width: 8, height: 90, rx: 4, fill: '#c9cbd6' }, fork);
for (let i = 0; i < 3; i++) el('rect', { x: -10 + i * 8, y: -96, width: 4, height: 30, rx: 2, fill: '#c9cbd6' }, fork);
// breath puffs
const puffs = Array.from({ length: 8 }, () => el('ellipse', { rx: 18, ry: 12, fill: '#ffffff', opacity: 0 }, world));
const growl = Array.from({ length: 3 }, (_, i) => el('path', { d: 'M0 0 q15 -12 30 0 q15 12 30 0 q15 -12 30 0', fill: 'none', stroke: '#ffc53d', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0 }, world));

const stool = el('g', {}, world);
{ const top = FEED.y + 124 + 540; el('rect', { x: FEED.x - 186, y: top, width: 240, height: 26, rx: 8, fill: '#ffc53d' }, stool); for (const x of [-170, 20]) el('rect', { x: FEED.x + x, y: top + 20, width: 18, height: FLOOR - top - 20, fill: '#d99a2b' }, stool); }
const sipPort = el('g', {}, world); // the feeder flower Tony drinks from (in front of his face)
el('path', { d: 'M0 0 Q60 -40 70 -120', fill: 'none', stroke: '#ff3b5c', 'stroke-width': 16, 'stroke-linecap': 'round' }, sipPort);
for (let i = 0; i < 5; i++) el('ellipse', { cx: Math.cos(i * 1.26) * 16, cy: Math.sin(i * 1.26) * 16, rx: 12, ry: 12, fill: '#ffc53d' }, sipPort);
el('circle', { cx: 0, cy: 0, r: 9, fill: '#ff8a3d' }, sipPort);
// couch front (covers Tony's legs when he sits)
const couchFront = el('g', {}, world);
el('rect', { x: COUCH_X - 270, y: SEAT - 20, width: 540, height: 150, rx: 30, fill: '#ff8a3d' }, couchFront);
el('rect', { x: COUCH_X - 270, y: SEAT + 100, width: 540, height: 30, rx: 10, fill: '#c95f24' }, couchFront);
el('rect', { x: COUCH_X - 340, y: SEAT - 120, width: 90, height: 260, rx: 36, fill: '#e2702f' }, couchFront);
el('rect', { x: COUCH_X + 250, y: SEAT - 120, width: 90, height: 260, rx: 36, fill: '#e2702f' }, couchFront);
// diner table front (Tony stands behind it)
const TABLE_X = DX - 260;
el('rect', { x: TABLE_X - 230, y: FLOOR - 330, width: 460, height: 34, rx: 12, fill: '#ff4f5e' }, world);
el('rect', { x: TABLE_X - 200, y: FLOOR - 300, width: 400, height: 300, rx: 10, fill: '#c93a48' }, world);
const plateBurger = burger(world); plateBurger.setAttribute('transform', `translate(${TABLE_X + 90},${FLOOR - 352}) scale(1.4)`);
el('ellipse', { cx: TABLE_X + 90, cy: FLOOR - 334, rx: 80, ry: 12, fill: '#ffffff' }, world);
// blanket (covers Tony in bed)
const blanket = el('g', {}, world);
el('path', { d: `M${BX + 160} ${FLOOR - 330} Q${BX + 450} ${FLOOR - 400} ${BX + 760} ${FLOOR - 320} L${BX + 780} ${FLOOR - 110} L${BX + 150} ${FLOOR - 110} Z`, fill: '#5ee08a' }, blanket);
el('path', { d: `M${BX + 160} ${FLOOR - 330} Q${BX + 200} ${FLOOR - 340} ${BX + 230} ${FLOOR - 338} L${BX + 220} ${FLOOR - 110} L${BX + 150} ${FLOOR - 110} Z`, fill: '#ffffff' }, blanket);
for (let i = 0; i < 4; i++) el('circle', { cx: BX + 320 + i * 120, cy: FLOOR - 230 + (i % 2) * 40, r: 18, fill: '#3fb86a' }, blanket);
const frostBlanket = el('path', { d: `M${BX + 160} ${FLOOR - 330} Q${BX + 450} ${FLOOR - 400} ${BX + 760} ${FLOOR - 320} L${BX + 762} ${FLOOR - 290} Q${BX + 450} ${FLOOR - 360} ${BX + 160} ${FLOOR - 300} Z`, fill: '#e8f7ff', opacity: 0 }, world);
const icicles = el('g', { opacity: 0 }, world);
for (let i = 0; i < 14; i++) el('path', { d: `M${BX + 170 + i * 44} ${FLOOR - 112} l14 0 l-7 ${30 + hash(i, 7) * 40} Z`, fill: '#dff4ff' }, icicles);
const flakes = Array.from({ length: 24 }, () => el('circle', { r: 5, fill: '#ffffff', opacity: 0 }, world));

// ---------- the hummingbird ----------
const bird = el('g', {}, world);
const wingBack = el('ellipse', { cx: -6, cy: -30, rx: 16, ry: 58, fill: '#bfe9d0', opacity: 0.55 }, bird);
el('path', { d: 'M-46 10 L-80 26 L-76 0 Z', fill: '#2f7d4a' }, bird); // tail
el('ellipse', { cx: -8, cy: 4, rx: 48, ry: 28, fill: '#3fbf6a' }, bird);
el('ellipse', { cx: -2, cy: 16, rx: 34, ry: 14, fill: '#eaf7ee' }, bird);
el('circle', { cx: 32, cy: -14, r: 22, fill: '#3fbf6a' }, bird);
el('path', { d: 'M18 0 Q32 18 48 2 Q36 -4 18 0 Z', fill: '#e8364f' }, bird); // ruby throat
el('path', { d: 'M50 -16 L112 -10 L50 -10 Z', fill: '#1c1236' }, bird); // beak
el('circle', { cx: 38, cy: -20, r: 7, fill: '#fff' }, bird);
el('circle', { cx: 40, cy: -20, r: 4, fill: '#1c1236' }, bird);
const birdBrow = el('rect', { x: 28, y: -34, width: 22, height: 6, rx: 3, fill: '#1c1236', opacity: 0 }, bird);
const wingFront = el('ellipse', { cx: -4, cy: -32, rx: 14, ry: 54, fill: '#9fdcb6', opacity: 0.85 }, bird);
const birdLines = el('g', {}, bird);
for (let i = 0; i < 3; i++) el('path', { d: `M${-30 + i * 14} -92 q-6 -10 0 -20`, fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.6 }, birdLines);

// ---------- stickers ----------
const STK = [
  [wAt('setup', 'hummingbirds'), 'METABOLISM: HUMMINGBIRD ✓', '#5ee08a', T.burgers],
  [wAt('setup', 'human'), 'SCALED UP TO TONY ✓', '#ffffff', T.burgers],
  [T.two, '≈270 BURGERS ✓', '#ff8a3d', T.heart],
  [T.every, 'EVERY. ✓', '#ffc53d', T.heart],
  [T.single, 'SINGLE. ✓', '#ffc53d', T.heart],
  [T.day, 'DAY. ✓', '#ffc53d', T.heart],
  [T.seventy, 'BEFORE: 70 BPM ✓', '#ffffff', T.breath],
  [T.twelve, 'NOW: UP TO 1,200 BPM ✗', '#ff4f9a', T.breath],
  [wAt('breath', 'two'), '250 BREATHS / MIN ✓', '#3fd0ff', T.snack],
  [T.sitting, 'ACTIVITY: SITTING ✓', '#ffffff', T.snack],
  [T.fifteen, 'MEAL EVERY 15–20 MIN ✓', '#ffc53d', T.night],
  [wAt('feeder', 'feeder'), 'NEW DRINK: SUGAR WATER ✓', '#ff4f9a', T.night],
  [T.sleep, 'SLEEP ✗', '#ffffff', T.morning],
  [T.cools, 'BODY TEMP: WAY DOWN ✓', '#7cc4ff', T.morning],
  [T.forty, 'HEART: ~40 BPM ✓', '#ffffff', T.morning],
  [T.ninety, 'ENERGY USE: −95% ✓', '#5ee08a', T.morning],
  [T.thirty, 'WARM-UP: 30 MIN ✓', '#ffc53d', T.final],
  [T.starving, 'BREAKFAST: NOW ✓', '#ff8a3d', T.final],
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
function meter(id, t, a, b) {
  const e = $(id);
  if (t < a || t > b) { e.style.opacity = 0; return false; }
  e.style.opacity = Math.min(1, (t - a) / 0.08) * clamp01((b - t) / 0.12);
  e.style.transform = `scale(${lerp(0.4, 1, spring(t - a, 16, 8))})`;
  return true;
}

const captions = makeCaptions($('captions'), TL);
const pills = [
  [T.setup, 'THE <span class="y">MATH</span>'],
  [T.heart, 'THE <span class="y">HEART</span>'],
  [T.snack, 'MEALTIME. <span class="y">AGAIN.</span>'],
  [T.night, '<span class="blue">NIGHT</span>'],
  [T.morning, '<span class="y">MORNING</span>'],
  [T.final, 'FINAL <span class="y">VERDICT</span>'],
  [T.outro, 'FOLLOW FOR <span class="y">MORE</span>'],
];
let lastPill = null;

window.renderAt = (t) => {
  const sub = (a, b) => clamp01((t - a) / (b - a));
  const frame = Math.round(t * 30);
  // ----- camera -----
  let s = 1.0, cx = 520, cy = 960;
  const wide = (z, x) => { s = z; cx = x; cy = FLOOR - 220 / z; };
  if (t < T.setup) wide(lerp(0.95, 1.02, ease(t / 3)), 500);
  else if (t < T.burgers) { s = lerp(1.35, 1.5, sub(T.setup, T.burgers)); cx = COUCH_X + 40; cy = FLOOR - 470; }
  else if (t < T.heart) { const k = ease(sub(T.burgers + 0.3, T.day + 0.4)); s = lerp(1.05, 0.62, k); cx = lerp(DX - 40, DX + 230, k); cy = lerp(FLOOR - 420, FLOOR - 700, k); }
  else if (t < T.breath) { s = t < T.now ? lerp(1.8, 1.9, sub(T.heart, T.now)) : lerp(2.2, 2.35, sub(T.now, T.breath)); cx = COUCH_X; cy = FLOOR - 520 + 40; }
  else if (t < T.snack) { s = lerp(1.25, 1.35, sub(T.breath, T.snack)); cx = COUCH_X + 60; cy = FLOOR - 470; }
  else if (t < T.feeder) wide(0.95, 480);
  else if (t < T.night) { s = lerp(1.3, 1.4, sub(T.feeder, T.night)); cx = FEED.x - 80; cy = FEED.y + 160; }
  else if (t < T.hungry) { const k = ease(sub(T.night, T.hungry)); s = lerp(0.95, 1.08, k); cx = BX + 420; cy = FLOOR - 220 / s - 40; }
  else if (t < T.final) { s = lerp(1.1, 1.2, sub(T.hungry, T.final)); cx = BX + 360; cy = FLOOR - 560; }
  else { wide(lerp(0.74, 0.8, sub(T.final, DURATION)), DX + 100); }
  let shake = 0;
  if (t > T.zap && t < T.zap + 0.6) shake = (1 - (t - T.zap) / 0.6) * 18;
  if (t > T.twelve && t < T.twelve + 0.9) shake = (1 - (t - T.twelve) / 0.9) * 22;
  if (t > T.morning && t < T.hungry) shake = 4;
  if (t > T.starving && t < T.starving + 0.4) shake = (1 - (t - T.starving) / 0.4) * 20;
  world.setAttribute('transform', `translate(${540 + Math.sin(t * 90) * shake},${960 + Math.cos(t * 77) * shake}) scale(${s}) translate(${-cx},${-cy})`);

  // ----- room bits -----
  const spin = t >= T.snack && t < T.feeder ? (t - T.snack) * 300 : 0; // clock races
  minHand.setAttribute('transform', `rotate(${60 + spin * 1.0} ${CLK.x} ${CLK.y})`);
  hourHand.setAttribute('transform', `rotate(${200 + spin / 12} ${CLK.x} ${CLK.y})`);
  const panting = t >= T.breath && t < T.snack;
  curtains.forEach((c, i) => {
    const flap = panting ? Math.sin(t * 26 + i) * 30 : Math.sin(t * 1.5 + i) * 4;
    const x0 = i ? WIN.x + WIN.w + 20 : WIN.x - 20, dir = i ? -1 : 1;
    c.setAttribute('d', `M${x0} ${WIN.y - 30} L${x0 + dir * 90} ${WIN.y - 30} Q${x0 + dir * (70 + flap)} ${WIN.y + 250} ${x0 + dir * (110 + flap * 1.6)} ${WIN.y + WIN.h + 40} L${x0} ${WIN.y + WIN.h + 40} Z`);
  });

  // ----- Tony -----
  let tx = TONY_X, ty = SEAT + 180, tr = 0, bob = Math.sin(t * 4) * 3;
  let armA = [20, -20];
  let sit = true, legSpread = 0, red_ = 0, blue_ = 0, vib = 0, eyeMode = 'normal', mouthH = 10, mouthW = 44, sweatOn = false, lid = 0;
  let snackOn = false, forkOn = false, lying = false, zz = false;
  couchFront.setAttribute('opacity', 1);
  if (t < T.setup) {
    // hook: chilling on the couch with a snack... then BZZZT
    const eat = (t % 1.6) > 1.2;
    armA = [eat ? -118 : 30, -20]; snackOn = true;
    if (t >= T.zap) { vib = 6; eyeMode = 'wide'; mouthH = 30; armA = [150, -150]; snackOn = false; }
  } else if (t < T.burgers) {
    vib = 3; eyeMode = 'wide'; sweatOn = true; red_ = 0.25 + 0.15 * Math.sin(t * 8); mouthH = 18;
    const eat = (t * 2.2) % 1 > 0.5; armA = [eat ? -118 : 10, -20]; snackOn = true;
  } else if (t < T.heart) {
    // the diner: Tony behind the table, burger tower rising
    sit = false; tx = TABLE_X - 30; ty = FLOOR; forkOn = true; armA = [10, -60];
    eyeMode = t > T.every ? 'wide' : 'normal'; sweatOn = t > T.day; mouthH = t > T.every ? 34 : 10;
    couchFront.setAttribute('opacity', 0);
  } else if (t < T.breath) {
    eyeMode = t >= T.now ? 'wide' : 'normal'; mouthH = t >= T.twelve ? 36 : 10; armA = [20, -20];
    if (t >= T.twelve) { vib = 5; red_ = 0.45; sweatOn = true; armA = [60, -60]; }
  } else if (t < T.snack) {
    const pant = Math.abs(Math.sin(t * 13));
    mouthH = 10 + pant * 30; mouthW = 50; sweatOn = true; red_ = 0.2; armA = [25, -25]; bob = pant * -6;
  } else if (t < T.feeder) {
    // snack every quarter turn of the racing clock
    const ph = ((t - T.snack) * 300 / 90) % 1;
    const eat = ph > 0.55 && ph < 0.9;
    armA = [eat ? -118 : 15, -20]; snackOn = true; mouthH = eat ? 30 : 10; eyeMode = 'wide';
  } else if (t < T.night) {
    // at the window, mouth on the feeder
    sit = false; tx = FEED.x - 66; ty = FEED.y + 124 + 540; armA = [20, -150]; mouthH = 14; mouthW = 30;
    tr = 0; eyeMode = t >= T.slurp ? 'closed' : 'normal';
    couchFront.setAttribute('opacity', 1);
  } else if (t < T.hungry) {
    lying = true; zz = t < T.morning;
    eyeMode = 'closed';
    blue_ = smooth01(t, T.cools, T.cools + 1.5) * (1 - sub(T.morning + 0.3, T.morning + 2.5));
    if (t >= T.morning) { vib = 7 * (1 - sub(T.thirty + 1.0, T.hungry)); mouthW = 50; mouthH = 6 + Math.abs(Math.sin(t * 40)) * 8; eyeMode = 'wide'; }
  } else if (t < T.final) {
    lying = false; sit = true; tx = BX + 300; ty = FLOOR - 205 + 180 - 30; eyeMode = t >= T.starving ? 'wide' : 'normal'; mouthH = t >= T.starving ? 40 : 10; armA = [40, -40];
    if (t >= T.starving + 0.6) { sit = false; tx = lerp(BX + 300, BX + 1500, ease(sub(T.starving + 0.6, T.final))); ty = FLOOR; tr = -10; armA = [Math.sin(t * 20) * 50 + 40, Math.sin(t * 20 + 3) * 50 - 40]; }
  } else {
    // the diner, open for business: Tony eats non-stop
    sit = false; tx = TABLE_X - 30; ty = FLOOR; forkOn = true;
    const eat = (t * 2.6) % 1 > 0.5; armA = [eat ? -118 : 10, -60]; mouthH = eat ? 28 : 10; eyeMode = 'happy';
  }
  const jx = vib ? (hash(frame, 1) - 0.5) * vib * 2 : 0, jy = vib ? (hash(frame, 2) - 0.5) * vib * 2 : 0;
  if (lying) {
    tx = BX + 700; ty = FLOOR - 280; tr = -90; bob = 0; sit = false; armA = [0, 0];
    couchFront.setAttribute('opacity', 1);
  }
  tony.setAttribute('transform', `translate(${tx + jx},${ty + jy}) rotate(${tr}) translate(0,${bob})`);
  tShadow.setAttribute('opacity', lying || sit ? 0 : 0.25);
  legs.forEach(({ g, s: side }) => {
    const ang = sit ? side * -12 : side * -legSpread;
    g.setAttribute('transform', `translate(${side * 46},-210) rotate(${ang}) scale(1,${sit ? 0.5 : 1})`);
  });
  arms.forEach(({ g, s: side }, i) => g.setAttribute('transform', `translate(${side * 120},-480) rotate(${armA[i]})`));
  const handL = [-120 - 165 * Math.sin(rad(armA[0])), -480 + 165 * Math.cos(rad(armA[0]))];
  const handR = [120 - 165 * Math.sin(rad(armA[1])), -480 + 165 * Math.cos(rad(armA[1]))];
  snackItem.setAttribute('opacity', snackOn ? 1 : 0); snackItem.setAttribute('transform', `translate(${handL[0]},${handL[1] + bob})`);
  fork.setAttribute('opacity', forkOn ? 1 : 0); fork.setAttribute('transform', `translate(${handR[0]},${handR[1] + bob}) rotate(-20)`);
  // face
  const wideEye = eyeMode === 'wide';
  eyes.forEach((e, i) => { e.setAttribute('cx', (i ? 30 : -30) + (wideEye ? 0 : -6)); e.setAttribute('r', wideEye ? 7 : 10); e.setAttribute('cy', 2); });
  whites.forEach((w) => { w.setAttribute('ry', wideEye ? 28 : 22); w.setAttribute('rx', wideEye ? 26 : 22); });
  lid = eyeMode === 'closed' ? 46 : eyeMode === 'happy' ? 26 : 0;
  lids.forEach((l) => l.setAttribute('height', lid));
  const browAng = wideEye ? -14 : 0;
  browL.setAttribute('transform', `rotate(${browAng} -35 -30) translate(0,${wideEye ? -10 : 0})`); browR.setAttribute('transform', `rotate(${-browAng} 35 -30) translate(0,${wideEye ? -10 : 0})`);
  mouth.setAttribute('height', mouthH); mouth.setAttribute('width', mouthW); mouth.setAttribute('x', -mouthW / 2);
  redFace.setAttribute('opacity', red_);
  blueFace.setAttribute('opacity', blue_ * 0.75); frostHair.setAttribute('opacity', blue_); icicle.setAttribute('opacity', blue_);
  sweat.setAttribute('opacity', sweatOn ? 1 : 0);
  [...sweat.children].forEach((d, i) => { const ph = (t * 1.6 + i * 0.25) % 1; d.setAttribute('transform', `translate(${(i % 2 ? 1 : -1) * (70 + ph * 40)},${-40 + ph * 90})`); d.setAttribute('opacity', 1 - ph); });
  zzz.setAttribute('opacity', zz ? 1 : 0);
  [...zzz.children].forEach((z, i) => { const ph = (t * 0.5 + i / 3) % 1; z.setAttribute('transform', `rotate(90) translate(${60 + ph * 120},${-90 - ph * 60})`); z.setAttribute('opacity', (1 - ph) * (1 - blue_)); });
  // the heart
  let bpm = 70;
  if (t >= T.now) bpm = lerp(70, 1200, ease(sub(T.now + 0.2, T.twelve + 0.3)));
  const heartOn = t >= T.heart && t < T.breath;
  heartG.setAttribute('opacity', heartOn ? 1 : 0); tLetter.setAttribute('opacity', heartOn ? 0 : 1);
  if (heartOn) {
    const beat = bpm < 400 ? Math.pow(Math.max(0, Math.sin(t * Math.PI * bpm / 60)), 6) : hash(frame, 9);
    const big = t >= T.twelve ? 1.6 + 0.5 * spring(t - T.twelve, 20, 6) : 1.1;
    heartG.setAttribute('transform', `translate(-42,${-420 - (t >= T.twelve ? 20 : 0)}) scale(${big * (1 + 0.28 * beat)})`);
    heartLines.setAttribute('opacity', t >= T.twelve ? 0.5 + 0.5 * hash(frame, 3) : 0);
  }
  // breath puffs
  puffs.forEach((p, i) => {
    if (!panting) { p.setAttribute('opacity', 0); return; }
    const ph = (t * 3.2 + i / puffs.length) % 1;
    p.setAttribute('cx', tx + 70 + ph * 200); p.setAttribute('cy', ty - 545 + Math.sin(ph * 6 + i) * 12 - ph * 30);
    p.setAttribute('opacity', 0.8 * (1 - ph)); p.setAttribute('rx', 14 + ph * 22); p.setAttribute('ry', 10 + ph * 14);
  });
  growl.forEach((g, i) => {
    const on = t >= T.starving - 0.1 && t < T.starving + 0.9;
    const ph = (t * 2 + i / 3) % 1;
    g.setAttribute('opacity', on ? 1 - ph : 0);
    g.setAttribute('transform', `translate(${BX + 300 + 130 + ph * 60},${FLOOR - 25 - 380 + i * 30}) scale(${0.8 + ph * 0.5})`);
  });

  sipPort.setAttribute('opacity', t >= T.feeder && t < T.night ? 1 : 0); sipPort.setAttribute('transform', `translate(${FEED.x - 66 + 6},${FEED.y + 124 + (t >= T.slurp ? Math.sin(t * 30) * 3 : 0)})`);
  stool.setAttribute('opacity', t >= T.feeder && t < T.night ? 1 : 0);
  // ----- burgers -----
  const b0 = T.two - 0.4, b1 = T.day + 0.35;
  BURGERS.forEach((b) => {
    const at = b0 + (b1 - b0) * (b.i / 270) ** 0.85;
    const showB = (t >= at && t < T.heart) || t >= T.final;
    b.g.setAttribute('opacity', showB ? 1 : 0);
    if (!showB) return;
    const drop = t >= T.final ? 0 : (1 - clamp01((t - at) / 0.14)) ** 2 * 300;
    b.g.setAttribute('transform', `translate(${b.x},${b.y - drop})`);
  });
  plateBurger.setAttribute('opacity', 1);

  // ----- bedroom -----
  const morning = sub(T.morning - 0.2, T.morning + 1.2);
  bwinSky.setAttribute('fill', morning > 0 ? `rgb(${lerp(11, 255, morning)},${lerp(16, 190, morning)},${lerp(48, 140, morning)})` : '#0b1030');
  moon.setAttribute('opacity', 1 - morning); sunrise.setAttribute('opacity', morning);
  sunrise.setAttribute('cy', BWIN.y + BWIN.h + 40 - morning * 160);
  bstars.forEach((st) => st.setAttribute('opacity', 1 - morning));
  bedWall.setAttribute('fill', morning > 0 ? `rgb(${lerp(29, 80, morning)},${lerp(37, 70, morning)},${lerp(84, 120, morning)})` : '#1d2554');
  const frost = t >= T.night ? smooth01(t, T.cools - 0.2, T.cools + 2.0) * (1 - sub(T.thirty, T.hungry)) : 0;
  frostWin.setAttribute('opacity', frost * 0.9); frostBlanket.setAttribute('opacity', frost); icicles.setAttribute('opacity', frost);
  flakes.forEach((f, i) => {
    const ph = (t * 0.25 + hash(i, 1)) % 1;
    f.setAttribute('cx', BX + 60 + hash(i, 2) * 900 + Math.sin(t * 2 + i) * 20); f.setAttribute('cy', FLOOR - 900 + ph * 900);
    f.setAttribute('opacity', frost * 0.8);
  });
  blanket.setAttribute('transform', t >= T.morning && t < T.hungry ? `translate(${(hash(frame, 5) - 0.5) * 10},${(hash(frame, 6) - 0.5) * 6})` : '');
  alarmClock.setAttribute('transform', `translate(${BX - 170 + (t > T.morning && t < T.hungry ? (hash(frame, 8) - 0.5) * 14 : 0)},${FLOOR - 290})`);

  // ----- the hummingbird -----
  let bxp = -999, byp = 0, bsc = 1, bflip = 1, angry = 0;
  if (t < T.setup) { const k = ease(sub(T.zap - 1.0, T.zap)); bxp = lerp(FEED.x + 60, TONY_X + 180, k); byp = lerp(FEED.y + 60, SEAT - 520, k) + Math.sin(t * 3) * 10; bflip = -1; }
  else if (t >= T.breath && t < T.snack) { bxp = TONY_X + 300; byp = SEAT - 560 + Math.sin(t * 3) * 10; bflip = -1; } // unimpressed spectator
  else if (t >= T.feeder && t < T.night) { bxp = FEED.x + 160; byp = FEED.y + 40 + Math.sin(t * 4) * 10; bflip = -1; angry = 1; }
  else if (t >= T.final) { bxp = TABLE_X + 210; byp = FLOOR - 520 + Math.sin(t * 3) * 12; bflip = -1; }
  bird.setAttribute('transform', `translate(${bxp},${byp}) scale(${bflip * bsc},${bsc})`);
  const wf = frame % 2;
  wingFront.setAttribute('transform', `rotate(${wf ? -35 : 25} -4 -10)`); wingBack.setAttribute('transform', `rotate(${wf ? 30 : -30} -4 -10)`);
  birdBrow.setAttribute('opacity', angry); birdBrow.setAttribute('transform', angry ? 'rotate(18 39 -31)' : '');
  birdLines.setAttribute('opacity', angry);

  // ----- overlays -----
  captions(t);
  show($('title'), t, 0.05, T.setup - 0.05, { pop: false });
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
  stamp('stampZap', t, T.zap, T.setup - 0.05, -6);
  stamp('stampCal', t, T.hundred - 0.05, T.burgers - 0.1, 0);
  stamp('stampSlurp', t, T.slurp, T.night - 0.05, -7);
  stamp('stampTorpor', t, T.torporW, T.torpor + 0.6, 5);
  stamp('stampStarve', t, T.starving, T.final - 0.1, -6);
  if (meter('bpm', t, T.seventy - 0.1, T.breath - 0.1)) $('bpmN').textContent = Math.round(t >= T.twelve + 0.3 ? 1200 : bpm).toLocaleString('en-US');
  if (meter('count', t, T.two - 0.4, T.heart - 0.1)) {
    let n = 0; BURGERS.forEach((b) => { if (t >= b0 + (b1 - b0) * (b.i / 270) ** 0.85) n++; });
    $('countN').textContent = n;
  }
  if (meter('timer', t, T.morning + 0.2, T.hungry - 0.1)) {
    const m = 30 * ease(sub(T.morning + 0.3, T.thirty + 0.6)) + 0.0001;
    $('timerN').textContent = `${String(Math.floor(m)).padStart(2, '0')}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`;
  }
  show($('score'), t, T.job - 0.1, DURATION + 1);
  stickWrap.style.top = t > T.final ? '520px' : '300px';
  show($('srcA'), t, T.cal, T.heart - 0.1, { pop: false });
  show($('srcB'), t, T.twelve + 0.4, T.night - 0.1, { pop: false });
  show($('srcC'), t, T.forty, T.hungry - 0.1, { pop: false });
};
function smooth01(t, a, b) { return ease((t - a) / (b - a)); }
window.DURATION = DURATION;
window.SFX = [
  { t: 0.0, type: 'thump', f: 60, gain: 0.8 },
  { t: T.zap - 0.6, type: 'blip', f: 1800, slope: 300, dur: 0.6, gain: 0.25 }, // hummingbird buzz
  { t: T.zap, type: 'thump', f: 55, gain: 1.2 }, { t: T.zap, type: 'crackle', dur: 0.8, gain: 0.7 }, { t: T.zap + 0.05, type: 'chime', f: 1318, gain: 0.5 },
  { t: T.hundred - 0.05, type: 'thump', f: 70, gain: 1.0 }, { t: T.hundred, type: 'chime', f: 1046, gain: 0.6 },
  ...Array.from({ length: 14 }, (_, i) => ({ t: lerp(T.two - 0.4, T.day + 0.35, i / 13), type: 'blip', f: 300 + i * 40, slope: -200, dur: 0.06, gain: 0.35 })),
  { t: T.every, type: 'thump', f: 60, gain: 0.8 }, { t: T.single, type: 'thump', f: 60, gain: 0.8 }, { t: T.day, type: 'thump', f: 50, gain: 1.1 },
  ...[0, 1, 2].map((i) => ({ t: T.seventy + i * 0.86, type: 'thump', f: 60, gain: 0.6 })),
  { t: T.now + 0.2, type: 'swell', dur: 1.2, gain: 0.6 },
  ...Array.from({ length: 14 }, (_, i) => ({ t: T.twelve + i * 0.05, type: 'thump', f: 65, gain: 0.5 })),
  { t: T.twelve, type: 'crackle', dur: 0.8, gain: 0.5 },
  { t: T.fifteen, type: 'chime', f: 1568, gain: 0.5 },
  ...Array.from({ length: 6 }, (_, i) => ({ t: T.snack + 0.3 + i * 0.75, type: 'blip', f: 880, slope: 0, dur: 0.08, gain: 0.3 })),
  { t: T.slurp, type: 'scrape', dur: 0.5, gain: 0.5 }, { t: T.slurp + 0.1, type: 'blip', f: 600, slope: -500, dur: 0.3, gain: 0.5 },
  { t: T.torporW, type: 'chime', f: 523, gain: 0.7 }, { t: T.torporW + 0.08, type: 'chime', f: 392, gain: 0.5 },
  { t: T.cools, type: 'whoosh', dur: 1.2, gain: 0.4 },
  ...[0, 1.5].map((d) => ({ t: T.forty + d, type: 'thump', f: 50, gain: 0.5 })),
  { t: T.morning, type: 'rumble', dur: 2.8, gain: 0.5 },
  { t: T.morning + 0.1, type: 'scrape', dur: 2.5, gain: 0.25 },
  { t: T.starving - 0.1, type: 'blip', f: 120, slope: -60, dur: 0.6, gain: 0.7 }, // stomach growl
  { t: T.starving, type: 'thump', f: 50, gain: 1.2 },
  { t: T.starving + 0.6, type: 'whoosh', dur: 0.8, gain: 0.6 },
  { t: T.job, type: 'chime', f: 1568, gain: 0.8 },
  ...[T.setup, T.burgers, T.heart, T.breath, T.snack, T.feeder, T.night, T.hungry, T.final, T.outro].map((c) => ({ t: c - 0.2, type: 'whoosh', dur: 0.4, gain: 0.35 })),
];
window.MUSIC = { style: 'beat', bpm: 104, roots: [49, 41.2, 55, 36.71], gain: 0.8 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
