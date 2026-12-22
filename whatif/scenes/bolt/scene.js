// "What if you got struck by lightning?" — 2D anime style.
// SVG cel shading: flat base + hard shadow shapes, thick ink outlines, big anime eyes,
// impact frames (inverted), speed lines, glowing bolts, canvas rain. Character motion on twos (12 fps).
import { makeCaptions, show } from '/lib/captions.js';

const W = 1080, H = 1920, NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const sub = (t, a, b) => clamp01((t - a) / (b - a));
const backOut = (x) => { x = clamp01(x); const c = 2.4; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(16 * x);
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/bolt/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  light: wAt('hook', 'lightning'), strike: L.hot.start - 0.12,
  fifty: wAt('hot', 'fifty'), degrees: wAt('hot', 'degrees'),
  sun: L.sun.start - 0.08, five: wAt('sun', 'five'), sunW: wAt('sun', 'sun'),
  over: L.over.start - 0.08, game: wAt('over', 'game'), right: wAt('over', 'right'),
  surv: L.surv.start - 0.08, nine: wAt('surv', 'nine'), survive: wAt('surv', 'survive'),
  why: L.why.start - 0.08, micro: wAt('why', 'microseconds'), flashes: wAt('why', 'flashes'), through: wAt('why', 'through'),
  heart: L.heart.start - 0.08, heartW: wAt('heart', 'heart'), cpr: wAt('heart', 'cpr'),
  fern: L.fern.start - 0.08, red: wAt('fern', 'red'), fernW: wAt('fern', 'fern'), lich: wAt('fern', 'lichtenberg'),
  shoes: L.shoes.start - 0.08, zero: wAt('shoes', 'zero'),
  car: L.car.start - 0.08, metal: wAt('car', 'metal'), tires: wAt('car', 'tires'),
  end: L.end.start - 0.08, thunder: wAt('end', 'thunder'), go: wAt('end', 'go'),
  outro: L.outro.start - 0.08,
};

// ---------- svg helpers ----------
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const G = (parent, attrs = {}) => el('g', attrs, parent);
const INK = '#14102a';
const ink = (w = 5) => ({ stroke: INK, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
const P = (parent, d, fill, extra = {}) => el('path', { d, fill, ...extra }, parent);
const PI = (parent, d, fill, w = 5, extra = {}) => P(parent, d, fill, { ...ink(w), ...extra });
const setT = (g, s) => g.setAttribute('transform', s);
const vis = (g, on) => g.setAttribute('display', on ? 'inline' : 'none');
const mirror = (d) => d.replace(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g, (m, x, y) => `${-parseFloat(x)},${y}`);

const C = {
  skin: '#ffe3cf', skinS: '#f0b39b', hair: '#2b3270', hairS: '#1b1f4d', hairH: '#5d70d0',
  coat: '#ffd23f', coatS: '#e3961c', pants: '#2a2d4a', pantsS: '#1c1e36', boot: '#d93a3a', bootS: '#a32631',
  umb: '#e8434b', umbS: '#b02a3a', mouth: '#7a1f2b',
};

const root = $('root');

// ---------- the hero ----------
function makeHead(parent) {
  const h = G(parent);
  const hairBack = G(h), hairZap = G(h);
  PI(hairBack, 'M-118,40 L-142,-30 L-172,-62 L-138,-92 L-160,-152 L-108,-150 L-100,-212 L-50,-176 L-8,-236 L30,-182 L90,-216 L96,-160 L150,-162 L130,-100 L170,-70 L140,-34 L118,40 Z', C.hair);
  PI(hairZap, 'M-118,40 L-150,-40 L-215,-120 L-150,-130 L-190,-260 L-115,-200 L-90,-330 L-40,-210 L0,-360 L40,-212 L95,-330 L110,-200 L190,-262 L150,-130 L215,-120 L150,-40 L118,40 Z', C.hair);
  P(hairZap, 'M-70,-200 L-40,-210 L0,-330 L5,-220Z', C.hairH);
  // ears + face
  PI(h, 'M-100,-20 C-122,-30 -124,18 -98,24Z', C.skin, 4);
  PI(h, 'M100,-20 C122,-30 124,18 98,24Z', C.skinS, 4);
  const face = 'M-100,-30 C-104,-120 104,-120 100,-30 C98,20 64,70 0,96 C-64,70 -98,20 -100,-30Z';
  P(h, face, C.skin);
  P(h, 'M100,-30 C98,20 64,70 0,96 C36,64 68,24 74,-30Z', C.skinS);
  P(h, 'M-100,-62 L-100,-20 L-78,-30 L-62,-8 L-40,-36 L-12,-6 L5,-44 L30,-10 L48,-38 L72,-4 L84,-34 L100,-6 L100,-62Z', C.skinS); // bang shadow
  P(h, face, 'none', ink(5));
  // blush
  const blush = G(h, { opacity: 0.5 });
  el('ellipse', { cx: -62, cy: 44, rx: 18, ry: 8, fill: '#ff8fa0' }, blush);
  el('ellipse', { cx: 62, cy: 44, rx: 18, ry: 8, fill: '#ff8fa0' }, blush);
  P(h, 'M4,28 L-2,38', 'none', ink(4));
  // eyes
  const eyes = {};
  const mk = (name, fn) => { const g = G(h); eyes[name] = g; for (const sx of [-1, 1]) { const e = G(g, { transform: `translate(${sx * 44},10) scale(${sx},1)` }); fn(e); } };
  mk('normal', (e) => {
    el('ellipse', { cx: 0, cy: 0, rx: 30, ry: 35, fill: '#fff', ...ink(3) }, e);
    el('ellipse', { cx: 2, cy: 4, rx: 23, ry: 30, fill: 'url(#irisG)' }, e);
    el('ellipse', { cx: 2, cy: 6, rx: 10, ry: 15, fill: '#08202c' }, e);
    el('circle', { cx: -7, cy: -9, r: 8, fill: '#fff' }, e);
    el('circle', { cx: 10, cy: 13, r: 4, fill: '#fff' }, e);
    P(e, 'M-34,-20 Q-4,-44 36,-24 L42,-32', 'none', ink(9));
  });
  mk('wide', (e) => {
    el('ellipse', { cx: 0, cy: -2, rx: 32, ry: 40, fill: '#fff', ...ink(3) }, e);
    el('ellipse', { cx: 0, cy: 0, rx: 9, ry: 12, fill: '#0c4a5c' }, e);
    el('circle', { cx: -3, cy: -4, r: 3, fill: '#fff' }, e);
    P(e, 'M-36,-28 Q-4,-52 38,-30', 'none', ink(8));
  });
  mk('closed', (e) => { P(e, 'M-30,6 Q0,-16 30,6', 'none', ink(8)); });
  mk('happy', (e) => { P(e, 'M-28,10 Q0,-22 28,10', 'none', ink(9)); });
  mk('dizzy', (e) => { P(e, 'M-20,-18 L20,18 M20,-18 L-20,18', 'none', ink(8)); });
  mk('star', (e) => {
    el('ellipse', { cx: 0, cy: 0, rx: 30, ry: 35, fill: '#fff', ...ink(3) }, e);
    el('ellipse', { cx: 2, cy: 4, rx: 23, ry: 30, fill: 'url(#irisG)' }, e);
    P(e, 'M2,-16 L7,-2 L22,2 L7,6 L2,22 L-3,6 L-18,2 L-3,-2Z', '#fff');
    P(e, 'M-34,-20 Q-4,-44 36,-24 L42,-32', 'none', ink(9));
  });
  // brows (drawn over bangs later)
  const mouths = {};
  const mm = (name, fn) => { const g = G(h, { transform: 'translate(0,60)' }); mouths[name] = g; fn(g); };
  mm('smile', (g) => P(g, 'M-16,-2 Q0,10 16,-2', 'none', ink(5)));
  mm('o', (g) => el('ellipse', { cx: 0, cy: 2, rx: 11, ry: 15, fill: C.mouth, ...ink(4) }, g));
  mm('scream', (g) => { PI(g, 'M-30,-8 Q0,44 30,-8 Z', C.mouth, 4); P(g, 'M-22,-4 L22,-4 L18,4 L-18,4Z', '#fff'); });
  mm('grin', (g) => { PI(g, 'M-26,-6 Q0,26 26,-6 Z', '#fff', 4); });
  mm('flat', (g) => P(g, 'M-12,2 L12,2', 'none', ink(5)));
  mm('cough', (g) => el('ellipse', { cx: 10, cy: 0, rx: 8, ry: 9, fill: C.mouth, ...ink(4) }, g));
  // front bangs
  const bangs = G(h), bangsZap = G(h);
  PI(bangs, 'M-112,-58 L-104,-34 L-80,-58 L-64,-28 L-40,-64 L-14,-30 L4,-74 L30,-34 L48,-66 L72,-26 L86,-58 L106,-30 L114,-58 Q60,-150 0,-150 Q-60,-150 -112,-58Z', C.hair);
  P(bangs, 'M-70,-118 Q0,-150 70,-118 L60,-106 Q0,-134 -60,-106Z', C.hairH);
  P(bangs, 'M40,-140 Q90,-120 112,-60 L96,-50 Q84,-100 40,-140Z', C.hairS);
  PI(bangsZap, 'M-108,-60 L-120,-120 L-80,-90 L-60,-160 L-30,-96 L0,-176 L30,-96 L60,-160 L80,-90 L120,-120 L108,-60 Q0,-120 -108,-60Z', C.hair);
  const brows = G(h);
  P(brows, 'M-70,-46 Q-46,-56 -22,-48', 'none', ink(6));
  P(brows, 'M70,-46 Q46,-56 22,-48', 'none', ink(6));
  // soot + sweat
  const soot = G(h);
  for (const [x, y, r] of [[-60, 10, 16], [52, 60, 14], [-30, 70, 10], [70, -10, 11], [10, -70, 18], [-80, -50, 13]]) el('circle', { cx: x, cy: y, r, fill: '#2a2530', opacity: 0.75 }, soot);
  const sweat = G(h);
  PI(sweat, 'M120,-60 Q132,-36 122,-24 Q108,-28 112,-46Z', '#bfefff', 4);
  return { h, eyes, mouths, hairBack, hairZap, bangs, bangsZap, brows, soot, sweat, blush };
}
function setFace(F, { eyes = 'normal', mouth = 'smile', zap = false, soot = false, sweat = false, brow = 0 } = {}) {
  for (const k in F.eyes) vis(F.eyes[k], k === eyes);
  for (const k in F.mouths) vis(F.mouths[k], k === mouth);
  vis(F.hairBack, !zap); vis(F.bangs, !zap); vis(F.hairZap, zap); vis(F.bangsZap, zap);
  vis(F.soot, soot); vis(F.sweat, sweat);
  setT(F.brows, `translate(0,${brow})`);
}

function makeUmbrella(parent) {
  const u = G(parent);
  P(u, 'M0,0 L0,-410', 'none', { ...ink(14) });
  P(u, 'M0,0 L0,-410', 'none', { stroke: '#6b4a2e', 'stroke-width': 7, 'stroke-linecap': 'round' });
  P(u, 'M0,0 Q0,40 -30,40 Q-50,40 -50,20', 'none', ink(12));
  const open = G(u), burnt = G(u);
  PI(open, 'M-250,-400 Q-236,-590 0,-612 Q236,-590 250,-400 Q208,-432 166,-400 Q124,-432 83,-400 Q42,-432 0,-400 Q-42,-432 -83,-400 Q-124,-432 -166,-400 Q-208,-432 -250,-400Z', C.umb, 6);
  P(open, 'M60,-608 Q236,-590 250,-400 Q208,-432 166,-400 Q140,-420 120,-410 Q120,-540 60,-608Z', C.umbS);
  P(open, 'M-250,-400 Q-236,-590 0,-612 Q236,-590 250,-400', 'none', ink(6));
  for (const x of [-166, -83, 0, 83, 166]) P(open, `M${x},-400 Q${x * 0.5},-520 0,-612`, 'none', ink(3));
  P(open, 'M-130,-560 Q-60,-596 0,-600', 'none', { stroke: '#ff9aa0', 'stroke-width': 10, 'stroke-linecap': 'round' });
  P(u, 'M0,-612 L0,-660', 'none', ink(9));
  // burnt: bare ribs
  for (const [x, y] of [[-230, -430], [-140, -380], [-40, -440], [60, -390], [160, -450], [240, -400]]) P(burnt, `M0,-612 Q${x * 0.6},${-612 + (y + 612) * 0.4 - 40} ${x},${y}`, 'none', ink(6));
  P(burnt, 'M-60,-600 L-20,-560 L-70,-540 Z M40,-590 L90,-560 L50,-530Z', '#3a2a30', ink(3));
  return { u, open, burnt };
}

function makeHero(parent) {
  const g = G(parent);
  const body = G(g);
  const legL = G(body), legR = G(body);
  PI(legL, 'M-72,-412 L-18,-412 L-22,-60 L-70,-60Z', C.pants);
  PI(legR, 'M18,-412 L72,-412 L70,-60 L22,-60Z', C.pantsS);
  PI(legL, 'M-82,-74 L-14,-74 L-10,-10 Q-10,0 -20,0 L-92,0 Q-100,0 -96,-14Z', C.boot);
  PI(legR, mirror('M-82,-74 L-14,-74 L-10,-10 Q-10,0 -20,0 L-92,0 Q-100,0 -96,-14Z'), C.bootS);
  const armBack = G(body, { transform: 'translate(-116,-690)' });
  const coat = 'M-112,-715 C-140,-620 -170,-500 -180,-392 Q-180,-372 -162,-372 L162,-372 Q180,-372 180,-392 C170,-500 140,-620 112,-715 Q0,-748 -112,-715Z';
  P(body, coat, C.coat);
  P(body, 'M30,-736 Q80,-728 112,-715 C140,-620 170,-500 180,-392 Q180,-372 162,-372 L70,-372 C82,-480 62,-620 30,-736Z', C.coatS);
  el('rect', { x: -180, y: -560, width: 360, height: 300, fill: 'url(#tone)', opacity: 0, 'clip-path': '' }, body);
  P(body, coat, 'none', ink(6));
  P(body, 'M0,-734 L0,-372', 'none', ink(4));
  P(body, 'M-120,-470 L-60,-470 M60,-470 L120,-470', 'none', ink(4));
  PI(body, 'M-26,-772 L26,-772 L24,-726 Q0,-716 -24,-726Z', C.skinS, 4);
  PI(body, 'M-104,-722 Q0,-688 104,-722 Q114,-762 72,-772 Q0,-742 -72,-772 Q-114,-762 -104,-722Z', C.coatS, 5);
  const armFront = G(body, { transform: 'translate(116,-690)' });
  for (const [a, s] of [[armBack, -1], [armFront, 1]]) {
    const inner = G(a); a.inner = inner;
    PI(inner, 'M-34,-10 L34,-10 L30,240 Q0,256 -30,240Z', s > 0 ? C.coatS : C.coat, 5);
    el('circle', { cx: 0, cy: 272, r: 30, fill: C.skin, ...ink(5) }, inner);
    a.hand = G(inner, { transform: 'translate(0,272)' });
  }
  const umb = makeUmbrella(armFront.hand);
  const headG = G(g);
  const F = makeHead(headG);
  return { g, body, legL, legR, armBack, armFront, umb, headG, F };
}
// pose: x,y feet; s scale; chibi: big head; armF/armB degrees; umbrella 'open'|'burnt'|false
function poseHero(R, o) {
  const { x = 0, y = 0, s = 1, chibi = false, armF = 10, armB = -10, umbrella = false, flip = 1, headRot = 0, bob = 0, legs = 0, squash = 1 } = o;
  setT(R.g, `translate(${x},${y}) scale(${s * flip},${s * squash})`);
  const bs = chibi ? 0.62 : 1, hs = chibi ? 1.6 : 1;
  setT(R.body, `translate(0,${bob}) scale(${bs})`);
  setT(R.armFront.inner, `rotate(${-armF})`);
  setT(R.armBack.inner, `rotate(${armB})`);
  setT(R.legL, `rotate(${legs},-45,-412)`);
  setT(R.legR, `rotate(${-legs},45,-412)`);
  const hy = -760 * bs - 92 * hs + bob;
  setT(R.headG, `translate(0,${hy}) rotate(${headRot}) scale(${hs})`);
  vis(R.umb.u, !!umbrella);
  if (umbrella) { vis(R.umb.open, umbrella === 'open'); vis(R.umb.burnt, umbrella === 'burnt'); setT(R.umb.u, `rotate(${armF})`); }
  setFace(R.F, o);
}

// world position of the umbrella tip for a standing (non-chibi) hero
function umbTip(x, y, s, armF) { const th = -armF * Math.PI / 180; const hx = 116 - 272 * Math.sin(th), hy = -690 + 272 * Math.cos(th); return [x + s * hx, y + s * (hy - 660)]; }
const TIP = umbTip(470, 1012, 0.62, 150);
// ---------- lightning ----------
function boltPts(x0, y0, x1, y1, seed, disp, depth = 6) {
  let pts = [[x0, y0], [x1, y1]];
  for (let d = 0; d < depth; d++) {
    const np = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      const off = (hash(seed, d, i) - 0.5) * disp * len / Math.hypot(x1 - x0, y1 - y0) * 2;
      np.push(pts[i], [(ax + bx) / 2 - dy / len * off, (ay + by) / 2 + dx / len * off]);
    }
    np.push(pts[pts.length - 1]); pts = np; disp *= 0.55;
  }
  return pts;
}
const ptsD = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
function makeBolt(parent) {
  const g = G(parent);
  const glow = P(g, '', 'none', { stroke: '#7fe6ff', 'stroke-width': 60, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: 'url(#glow)', opacity: 0.9 });
  const mid = P(g, '', 'none', { stroke: '#c8f6ff', 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const core = P(g, '', 'none', { stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  return { g, glow, mid, core };
}
// a bolt with branches; the end point (x1,y1) is hit; grow 0..1 reveals from the top
function setBolt(B, x0, y0, x1, y1, seed, { disp = 0.35, grow = 1, width = 1, branches = 4 } = {}) {
  const main = boltPts(x0, y0, x1, y1, seed, disp);
  const n = Math.max(2, Math.ceil(main.length * grow));
  let d = ptsD(main.slice(0, n));
  for (let b = 0; b < branches; b++) {
    const i = Math.floor((0.15 + 0.6 * hash(seed, b, 9)) * main.length);
    if (i >= n - 2) continue;
    const [bx, by] = main[i], len = Math.hypot(x1 - x0, y1 - y0) * (0.18 + 0.2 * hash(seed, b, 3));
    const ang = Math.atan2(y1 - y0, x1 - x0) + (hash(seed, b, 4) > 0.5 ? 1 : -1) * (0.5 + 0.5 * hash(seed, b, 5));
    const bp = boltPts(bx, by, bx + Math.cos(ang) * len, by + Math.sin(ang) * len, seed * 7 + b, disp * 1.2, 4);
    d += ptsD(bp.slice(0, Math.max(2, Math.ceil(bp.length * clamp01((grow * main.length - i) / (main.length * 0.4))))));
  }
  for (const p of [B.glow, B.mid, B.core]) p.setAttribute('d', d);
  B.mid.setAttribute('stroke-width', 22 * width); B.core.setAttribute('stroke-width', 9 * width); B.glow.setAttribute('stroke-width', 60 * width);
}

// ---------- background pieces ----------
function cloudBank(parent, y, seed, n, light = '#6f5fb4', base = '#2a2356', dark = '#1a1540') {
  const g = G(parent);
  const circles = [];
  for (let i = 0; i < n; i++) circles.push([-200 + (W + 400) * i / (n - 1) + (hash(seed, i) - 0.5) * 120, y + (hash(seed, i, 2) - 0.5) * 80, 90 + hash(seed, i, 3) * 110]);
  const lg = G(g), bg = G(g), dg = G(g);
  for (const [x, cy, r] of circles) {
    el('circle', { cx: x - 10, cy: cy - 16, r, fill: light }, lg);
    el('circle', { cx: x + 6, cy: cy + 6, r: r * 0.97, fill: base }, bg);
    el('circle', { cx: x + 16, cy: cy + r * 0.55, r: r * 0.7, fill: dark }, dg);
  }
  el('rect', { x: -400, y: y + 60, width: W + 800, height: 2000, fill: dark }, dg);
  g.lg = lg; return g;
}
function speedLines(parent) {
  const g = G(parent, { opacity: 0 });
  const paths = [];
  for (let i = 0; i < 70; i++) paths.push(P(g, '', '#fff'));
  g.paths = paths;
  return g;
}
function setSpeed(S, cx, cy, seed, color = '#fff', inner = 360) {
  S.paths.forEach((p, i) => {
    const a = (i / S.paths.length) * Math.PI * 2 + (hash(seed, i) - 0.5) * 0.08;
    const r0 = inner + hash(seed, i, 2) * 260, r1 = 1700, w = 0.004 + hash(seed, i, 3) * 0.012;
    p.setAttribute('d', `M${cx + Math.cos(a - w) * r1},${cy + Math.sin(a - w) * r1} L${cx + Math.cos(a) * r0},${cy + Math.sin(a) * r0} L${cx + Math.cos(a + w) * r1},${cy + Math.sin(a + w) * r1}Z`);
    p.setAttribute('fill', color);
  });
}

// ---------- SHOT A: hill in the storm (hook, strike, game over, ending) ----------
const shotHill = G(root);
el('rect', { x: -500, y: -500, width: W + 1000, height: H + 1000, fill: 'url(#skyG)' }, shotHill);
const hillCam = G(shotHill);
const skyFlash = el('rect', { x: -500, y: -500, width: W + 1000, height: H + 1000, fill: '#d8e6ff', opacity: 0 }, hillCam);
const farBolt = makeBolt(hillCam);
const cl1 = cloudBank(hillCam, 120, 11, 9), cl2 = cloudBank(hillCam, 330, 23, 8, '#5a4b9c', '#221c4a', '#151133');
// distant town lights
const town = G(hillCam);
P(town, 'M-300,1080 L-300,990 L-200,990 L-200,1010 L-120,1010 L-120,960 L-40,960 L-40,1000 L60,1000 L60,940 L130,940 L130,990 L240,990 L240,970 L320,970 L320,1010 L420,1010 L420,980 L520,980 L520,1080Z', '#1d1a44');
for (let i = 0; i < 26; i++) el('rect', { x: -280 + hash(5, i) * 780, y: 970 + hash(6, i) * 90, width: 10, height: 12, fill: '#ffd56a', opacity: 0.85 }, town);
// house for the ending
const house = G(hillCam, { transform: 'translate(820,1040)' });
PI(house, 'M-200,0 L-200,-300 L200,-300 L200,0Z', '#e9d7c0', 6);
P(house, 'M60,-300 L200,-300 L200,0 L60,0Z', '#c9b39a');
PI(house, 'M-250,-290 L0,-470 L250,-290Z', '#c8463f', 6);
P(house, 'M0,-470 L250,-290 L120,-290Z', '#9e3231');
const winLight = el('rect', { x: -150, y: -240, width: 110, height: 100, fill: '#2a2450', ...ink(5) }, house);
P(house, 'M-95,-240 L-95,-140 M-150,-190 L-40,-190', 'none', ink(4));
const doorFrame = el('rect', { x: 40, y: -210, width: 110, height: 210, fill: '#2a1f22', ...ink(5) }, house);
const doorWarm = el('rect', { x: 46, y: -204, width: 98, height: 204, fill: '#ffcf6a', opacity: 0 }, house);
const door = PI(house, 'M40,-210 L150,-210 L150,0 L40,0Z', '#7a4a32', 5);
const winHero = G(house);
const winGlow = el('circle', { cx: -95, cy: -190, r: 200, fill: 'url(#warm)', opacity: 0 }, house);
// hill
const hill = G(hillCam);
PI(hill, 'M-400,1180 C-100,1010 300,960 600,1000 C900,1040 1200,1120 1500,1200 L1500,2400 L-400,2400Z', '#2e5450', 6);
P(hill, 'M600,1000 C900,1040 1200,1120 1500,1200 L1500,2400 L700,2400 C760,1800 820,1300 600,1000Z', '#223f40');
P(hill, 'M-400,1180 C-100,1010 300,960 600,1000 L590,1016 C300,980 -100,1030 -400,1200Z', '#4c7a6c');
for (let i = 0; i < 40; i++) { const x = -300 + i * 46 + hash(3, i) * 20, y = 1060 + Math.abs(x - 500) * 0.12 + hash(4, i) * 400; P(hill, `M${x},${y} L${x + 6},${y - 26} L${x + 12},${y}`, '#4c7a6c'); }
const scorch = el('ellipse', { cx: 470, cy: 1010, rx: 0, ry: 0, fill: '#191424', opacity: 0.9 }, hill);
const heroHill = makeHero(hillCam);
const hillBolt = makeBolt(hillCam);
const smokeG = G(hillCam);
const puffs = Array.from({ length: 9 }, (_, i) => { const c = el('circle', { cx: 0, cy: 0, r: 0, fill: i % 2 ? '#8a85a0' : '#a6a1ba', ...ink(4) }, smokeG); return c; });
const hillSpeed = speedLines(shotHill);

// ---------- SHOT B: eye close-up ----------
const shotEye = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#1a1440' }, shotEye);
const eyeCam = G(shotEye);
const eyeHero = makeHead(eyeCam);
const eyeBoltRefl = makeBolt(eyeCam);
const eyeSpeed = speedLines(shotEye);

// ---------- SHOT C: bolt vs Sun ----------
const shotSun = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#1c1240' }, shotSun);
const sunSpeed = speedLines(shotSun);
const sunCam = G(shotSun);
const cmpBolt = makeBolt(sunCam);
const sunG = G(sunCam, { transform: 'translate(760,820)' });
const corona = G(sunG);
for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; PI(corona, `M${Math.cos(a - 0.12) * 150},${Math.sin(a - 0.12) * 150} L${Math.cos(a) * 225},${Math.sin(a) * 225} L${Math.cos(a + 0.12) * 150},${Math.sin(a + 0.12) * 150}Z`, '#ffb02a', 5); }
el('circle', { cx: 0, cy: 0, r: 160, fill: 'url(#sunG)', ...ink(7) }, sunG);
P(sunG, 'M40,-150 A160,160 0 0 1 40,150 A190,190 0 0 0 40,-150Z', '#ff8a2a', { opacity: 0.6 });
const sunFace = G(sunG);
P(sunFace, 'M-60,-20 Q-40,-40 -20,-20 M20,-20 Q40,-40 60,-20', 'none', ink(8));
PI(sunFace, 'M-30,30 Q0,70 30,30Z', C.mouth, 5);
const sunSweat = PI(sunG, 'M150,-120 Q168,-86 152,-70 Q132,-76 138,-100Z', '#bfefff', 5);
const fiveSuns = G(sunCam);
const miniSuns = Array.from({ length: 5 }, (_, i) => { const g = G(fiveSuns); el('circle', { cx: 0, cy: 0, r: 46, fill: 'url(#sunG)', ...ink(5) }, g); return g; });

// ---------- SHOT D: survivors grid ----------
const shotGrid = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#22305e' }, shotGrid);
el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#tone)', opacity: 0.6 }, shotGrid);
const gridSpeed = speedLines(shotGrid);
const gridHeads = Array.from({ length: 10 }, (_, i) => {
  const g = G(shotGrid);
  const ring = el('circle', { cx: 0, cy: 0, r: 120, fill: 'none', stroke: '#6dff9e', 'stroke-width': 12, opacity: 0 }, g);
  const hg = G(g);
  const F = makeHead(hg);
  const coat = PI(hg, 'M-80,96 Q0,80 80,96 L110,170 L-110,170Z', C.coat, 5);
  hg.insertBefore(coat, hg.firstChild);
  const check = G(g, { opacity: 0 });
  el('circle', { cx: 78, cy: -88, r: 34, fill: '#2ec46b', ...ink(5) }, check);
  P(check, 'M62,-88 L74,-74 L96,-102', 'none', { stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  return { g, hg, F, ring, check };
});

// ---------- SHOT E: x-ray body (flashover, heart) ----------
const shotX = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#0b1a3a' }, shotX);
el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#grid)' }, shotX);
const xCam = G(shotX);
const xHeroG = G(xCam, { filter: 'url(#xray)' });
const xHero = makeHero(xHeroG);
// body outline the current runs along (hero at x=540,y=1700,s=1.45 → local coords mapped below)
const outlineL = 'M0,-1110 C-110,-1110 -150,-1000 -140,-920 L-120,-780 C-170,-700 -190,-560 -200,-400 C-200,-372 -180,-372 -140,-372 L-80,-372 L-92,0';
const outlineR = mirror(outlineL);
const flowG = G(xCam);
const flowGlow = [outlineL, outlineR].map((d) => P(flowG, d, 'none', { stroke: '#ffe36a', 'stroke-width': 30, filter: 'url(#glowS)', opacity: 0.8, 'stroke-linecap': 'round' }));
const flowCore = [outlineL, outlineR].map((d) => P(flowG, d, 'none', { stroke: '#fffbe0', 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-dasharray': '60 50' }));
const thruLine = P(flowG, 'M0,-1110 L0,-900 L-10,-700 L10,-500 L-70,-60', 'none', { stroke: '#ff9a6a', 'stroke-width': 6, 'stroke-dasharray': '14 16', opacity: 0 });
const xBolt = makeBolt(xCam);
// heart
const heartG = G(xCam, { opacity: 0 });
const heartShape = 'M0,40 C-10,30 -60,0 -60,-30 C-60,-60 -20,-70 0,-40 C20,-70 60,-60 60,-30 C60,0 10,30 0,40Z';
const heartFill = PI(heartG, heartShape, '#ff4d5e', 3);
const heartShade = P(heartG, 'M10,-50 C30,-64 56,-56 56,-30 C56,-8 30,14 10,30 C26,6 34,-20 10,-50Z', '#c22a42');
P(heartG, 'M-40,-40 Q-34,-52 -22,-50', 'none', { stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round' });
const ecgG = G(shotX, { opacity: 0 });
el('rect', { x: 60, y: 990, width: 960, height: 200, rx: 24, fill: '#06121f', ...ink(6) }, ecgG);
const ecg = P(ecgG, '', 'none', { stroke: '#6dff9e', 'stroke-width': 7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
const ecgGlow = P(ecgG, '', 'none', { stroke: '#6dff9e', 'stroke-width': 18, opacity: 0.35, filter: 'url(#glowS)' });
const handsG = G(xCam, { opacity: 0 });
PI(handsG, 'M-90,-40 Q-100,-90 -60,-100 L70,-100 Q110,-96 100,-50 L90,-10 Q0,10 -80,-6Z', C.skin, 6);
P(handsG, 'M-60,-100 L-60,-60 M-20,-100 L-20,-58 M20,-100 L20,-58 M60,-100 L60,-60', 'none', ink(4));
PI(handsG, 'M-70,-60 L-80,-260 L80,-260 L70,-60', C.coat, 6);

// ---------- SHOT F: arm with Lichtenberg figure ----------
const shotFern = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#3b2a63' }, shotFern);
const fernSpeed = speedLines(shotFern);
const fernCam = G(shotFern);
// forearm across the frame
PI(fernCam, 'M-200,1250 C200,1080 600,820 1300,560 L1300,980 C700,1130 300,1300 -200,1560Z', C.skin, 8);
P(fernCam, 'M-200,1500 C300,1250 700,1080 1300,930 L1300,980 C700,1130 300,1300 -200,1560Z', C.skinS);
PI(fernCam, 'M900,700 L1300,520 L1300,1010 L1000,1080 C960,960 940,820 900,700Z', C.coat, 8);
P(fernCam, 'M1060,640 L1300,540 L1300,1010 L1120,1050 C1100,920 1090,780 1060,640Z', C.coatS);
const lich = G(fernCam);
const lichSegs = [];
(function grow(x, y, a, len, w, t0, gen, seed) {
  if (len < 9 || gen > 9) return;
  const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
  const cx = (x + x2) / 2 + (hash(seed, 1) - 0.5) * len * 0.5, cy = (y + y2) / 2 + (hash(seed, 2) - 0.5) * len * 0.5;
  const p = P(lich, `M${x.toFixed(1)},${y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`, 'none', { stroke: '#e0485a', 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0 });
  const t1 = t0 + len;
  lichSegs.push({ p, t0, t1, len });
  p.setAttribute('stroke-dasharray', `${len * 1.2} ${len * 1.2}`);
  const kids = hash(seed, 3) < 0.25 && gen > 2 ? 3 : 2;
  for (let k = 0; k < kids; k++) {
    const da = (k - (kids - 1) / 2) * (0.5 + hash(seed, k, 4) * 0.45) + (hash(seed, k, 5) - 0.5) * 0.3;
    grow(x2, y2, a + da, len * (0.7 + hash(seed, k, 6) * 0.12), w * 0.7, t1, gen + 1, seed * 3 + k + 1);
  }
})(940, 900, Math.PI * 1.02, 140, 22, 0, 0, 7);
const lichMax = Math.max(...lichSegs.map((s) => s.t1));
const lichGlow = el('ellipse', { cx: 650, cy: 960, rx: 420, ry: 200, fill: '#ff6a7a', opacity: 0, filter: 'url(#glow)' }, fernCam);
lich.parentNode.insertBefore(lichGlow, lich);
const fernFace = G(fernCam, { transform: 'translate(230,760) scale(1.1)' });
el('circle', { cx: 0, cy: 0, r: 190, fill: '#fff', ...ink(7) }, fernFace);
const fernHead = makeHead(fernFace);

// ---------- SHOT G: sneaker ----------
const shotShoe = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#2a2058' }, shotShoe);
const shoeSpeed = speedLines(shotShoe);
const shoeCam = G(shotShoe);
const shoe = G(shoeCam, { transform: 'translate(540,980)' });
PI(shoe, 'M-380,40 Q-400,-60 -330,-90 L-120,-130 Q-60,-260 60,-260 L140,-250 Q170,-160 260,-120 Q380,-90 400,-10 L400,40Z', '#f4f6ff', 8);
P(shoe, 'M140,-250 Q170,-160 260,-120 Q380,-90 400,-10 L400,40 L200,40 Q200,-100 140,-250Z', '#cfd4ee');
P(shoe, 'M-300,-60 Q-100,-40 60,-150 Q120,-120 200,-60', 'none', { stroke: '#3a6ff0', 'stroke-width': 24, 'stroke-linecap': 'round' });
P(shoe, 'M-40,-210 L60,-190 M-60,-170 L50,-150 M-80,-130 L40,-110', 'none', ink(6));
PI(shoe, 'M-400,30 L410,30 Q420,110 360,120 L-360,120 Q-420,110 -400,30Z', '#e8c76a', 8);
P(shoe, 'M-360,90 L360,90', 'none', { stroke: '#b8953e', 'stroke-width': 8, 'stroke-dasharray': '30 20' });
const shoeBolt = makeBolt(shoeCam);
const ground = el('rect', { x: 0, y: 1100, width: W, height: 900, fill: '#3a3060' }, shoeCam);
shoeCam.insertBefore(ground, shoe);

// ---------- SHOT H: car ----------
const shotCar = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#skyG)' }, shotCar);
const carCam = G(shotCar);
const carFlash = el('rect', { x: 0, y: 0, width: W, height: H, fill: '#d8e6ff', opacity: 0 }, carCam);
cloudBank(carCam, 200, 41, 8);
PI(carCam, 'M-50,1080 L1130,1080 L1130,2000 L-50,2000Z', '#262338', 6);
for (let i = 0; i < 6; i++) el('rect', { x: i * 220 - 40, y: 1150, width: 120, height: 14, fill: '#e8d36a', opacity: 0.8 }, carCam);
const car = G(carCam, { transform: 'translate(540,1060)' });
const carBody = 'M-420,-40 Q-430,-140 -360,-160 L-240,-180 L-130,-320 Q-110,-340 -80,-340 L170,-340 Q200,-340 220,-320 L320,-190 L400,-170 Q440,-150 440,-90 L440,-40Z';
PI(car, carBody, '#3f8ef0', 8);
P(car, 'M-420,-90 L440,-90 L440,-40 L-420,-40Z', '#2a64b8');
PI(car, 'M-210,-185 L-115,-305 L10,-305 L10,-185Z', '#bfe8ff', 6);
PI(car, 'M40,-185 L40,-305 L170,-305 L270,-185Z', '#bfe8ff', 6);
P(car, 'M-150,-300 L-90,-300 L-170,-200 L-200,-200Z', '#fff', { opacity: 0.6 });
const carKid = G(car, { transform: 'translate(-60,-180) scale(0.55)' });
const carHead = makeHead(carKid);
const thumb = G(car, { transform: 'translate(70,-200)' });
el('circle', { cx: 0, cy: 0, r: 26, fill: C.skin, ...ink(5) }, thumb);
PI(thumb, 'M-6,-20 L-6,-58 Q6,-66 14,-56 L12,-20Z', C.skin, 5);
for (const x of [-250, 270]) {
  el('circle', { cx: x, cy: -30, r: 92, fill: '#1a1724', ...ink(7) }, car);
  el('circle', { cx: x, cy: -30, r: 42, fill: '#9aa0b8', ...ink(5) }, car);
}
P(car, 'M-430,-110 L-400,-110 M410,-130 L440,-130', 'none', ink(10));
const carFlowGlow = P(car, 'M60,-340 L170,-340 Q200,-340 220,-320 L320,-190 L400,-170 Q440,-150 440,-90 L440,-40 L470,60', 'none', { stroke: '#ffe36a', 'stroke-width': 30, filter: 'url(#glowS)', opacity: 0, 'stroke-linecap': 'round' });
const carFlowGlow2 = P(car, 'M60,-340 L-80,-340 Q-110,-340 -130,-320 L-240,-180 L-360,-160 Q-430,-140 -420,-40 L-450,60', 'none', { stroke: '#ffe36a', 'stroke-width': 30, filter: 'url(#glowS)', opacity: 0, 'stroke-linecap': 'round' });
const carFlow = [carFlowGlow, carFlowGlow2].map((p) => { const c = p.cloneNode(); c.removeAttribute('filter'); c.setAttribute('stroke', '#fffbe0'); c.setAttribute('stroke-width', 10); c.setAttribute('stroke-dasharray', '50 40'); car.appendChild(c); return c; });
const carBolt = makeBolt(carCam);

// ---------- impact overlays (screen space) ----------
const flashTint = el('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff', opacity: 0 }, root);
const shots = [shotHill, shotEye, shotSun, shotGrid, shotX, shotFern, shotShoe, shotCar];
const showShot = (s) => shots.forEach((x) => vis(x, x === s));
const camT = (g, cx, cy, s, rot = 0) => setT(g, `translate(${W / 2},${H / 2}) rotate(${rot}) scale(${s}) translate(${-cx},${-cy})`);

// ---------- rain ----------
const rc = $('rain').getContext('2d');
function drawRain(t, amount, angle = 0.25) {
  rc.clearRect(0, 0, W, H);
  if (amount <= 0) return;
  const f = Math.floor(t * 24);
  rc.strokeStyle = 'rgba(200,215,255,0.38)'; rc.lineWidth = 3; rc.lineCap = 'round';
  rc.beginPath();
  for (let i = 0; i < 220 * amount; i++) {
    const x = hash(i, 1) * (W + 400) - 200, sp = 2400 + hash(i, 2) * 900, len = 50 + hash(i, 3) * 60;
    const y = ((hash(i, 4) * H + f / 24 * sp) % (H + 200)) - 100;
    rc.moveTo(x + y * angle, y); rc.lineTo(x + (y + len) * angle, y + len);
  }
  rc.stroke();
}

// ---------- overlay helpers ----------
const captions = makeCaptions($('captions'), TL);
const pillEl = $('pill'), pillText = $('pillText');
const pills = [
  [0, 'WHAT IF… <span class="y">⚡ STRUCK BY LIGHTNING</span>'],
  [T.sun, 'HOT. <span class="y">REALLY HOT.</span>'],
  [T.surv, 'THE <span class="y">SURVIVAL</span> ODDS'],
  [T.why, 'WHY YOU <span class="y">SURVIVE</span>'],
  [T.heart, 'THE REAL <span class="y">DANGER</span>'],
  [T.fern, 'THE <span class="y">SCAR</span> THAT ISN\'T'],
  [T.shoes, 'MYTH <span class="y">CHECK</span>'],
  [T.end, 'THE <span class="y">RULE</span>'],
];
function stamp(id, t, a, b, { rot = -4, from = 2.2 } = {}) {
  const e = $(id);
  if (t < a || t > b) { e.style.opacity = 0; return; }
  const k = spring((t - a) / 0.5);
  const s = lerp(from, 1, Math.min(1, k)) + (k > 1 ? (k - 1) * 0.6 : 0);
  e.style.opacity = Math.min(1, (t - a) / 0.06) * (1 - sub(t, b - 0.12, b));
  e.style.transform = `scale(${s}) rotate(${rot}deg)`;
}
function lab(id, t, a, b, x, y, rot = -3) {
  const e = $(id);
  show(e, t, a, b);
  e.style.left = x + 'px'; e.style.top = y + 'px';
  e.style.transform = `translate(-50%,-50%) rotate(${rot}deg) scale(${0.6 + 0.4 * backOut((t - a) / 0.3)})`;
}
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// ---------- render ----------
window.renderAt = (tReal) => {
  const t = Math.floor(tReal * 12) / 12; // animate on twos
  const tf = tReal;
  captions(tReal);
  let shake = 0, invert = false, flashA = 0, rain = 0;
  document.querySelectorAll('.ani').forEach((e) => (e.style.opacity = 0));
  for (const id of ['temp', 'timer']) $(id).style.opacity = 0;
  document.querySelectorAll('.lab').forEach((e) => (e.style.opacity = 0));

  // ===== HOOK: hill, then eye close-up =====
  if (t < T.strike) {
    if (t < T.light - 0.05) {
      showShot(shotHill); rain = 1;
      const push = sub(t, 0, T.light);
      camT(hillCam, 560, 620, lerp(1.12, 1.3, ease(push)));
      poseHero(heroHill, { x: 470, y: 1012, s: 0.62, armF: 150, armB: -14, umbrella: 'open', eyes: 'normal', mouth: 'smile', bob: Math.sin(t * 6) * 4 });
      vis(hillBolt.g, false); vis(farBolt.g, t > 0.35 && t < 0.55);
      setBolt(farBolt, 120, 0, 60, 1000, 3, { width: 0.5, branches: 3 });
      skyFlash.setAttribute('opacity', t > 0.35 && t < 0.55 ? 0.35 : 0);
      setSpeed(hillSpeed, 540, 700, 0); hillSpeed.setAttribute('opacity', 0);
      vis(winHero, false);
    } else {
      showShot(shotEye); rain = 0.4;
      const k = sub(t, T.light - 0.05, T.strike);
      camT(eyeCam, 44, 10, lerp(5.2, 6.2, ease(k)));
      setFace(eyeHero, { eyes: 'wide', mouth: 'o', sweat: true });
      setSpeed(eyeSpeed, 540, 960, Math.floor(tf * 12), '#ffffff', 600); eyeSpeed.setAttribute('opacity', 0.5);
      // reflected bolt in the eye
      vis(eyeBoltRefl.g, k > 0.45);
      setBolt(eyeBoltRefl, 44 - 8, -20, 44 + 6, 30, 5 + Math.floor(tf * 24), { disp: 0.6, width: 0.06, branches: 2 });
      shake = 3;
    }
  }
  // ===== STRIKE + 50,000° =====
  else if (t < T.sun) {
    showShot(shotHill); rain = 0.8;
    const k = t - T.strike;
    const hitDur = 1.25;
    const struck = k < hitDur;
    invert = (k > 0.08 && k < 0.25) || (k > 0.42 && k < 0.5);
    flashA = k < 0.08 ? 1 - k / 0.08 : 0;
    const zoom = struck ? lerp(1.3, 1.2, ease(k / hitDur)) : lerp(1.5, 1.6, sub(t, T.strike + hitDur, T.sun));
    camT(hillCam, struck ? 560 : 520, struck ? 560 : 700, zoom);
    poseHero(heroHill, { x: 470, y: 1012, s: 0.62, armF: 150, armB: struck ? -60 : -24, umbrella: struck ? 'open' : 'burnt', eyes: struck ? 'wide' : 'closed', mouth: struck ? 'scream' : 'flat', zap: true, soot: !struck, bob: struck ? Math.sin(tf * 60) * 6 : 0 });
    vis(hillBolt.g, struck);
    const tipX = 470 + Math.sin(-150 * Math.PI / 180) * 0, tipY = 1012 - 0.62 * 1450;
    setBolt(hillBolt, 420, -400, TIP[0], TIP[1], 17 + Math.floor(tf * 24) % 3, { grow: sub(k, 0, 0.08), width: 1.3, branches: 6 });
    skyFlash.setAttribute('opacity', struck ? 0.5 + 0.3 * Math.sin(tf * 50) : 0);
    vis(farBolt.g, false);
    hillSpeed.setAttribute('opacity', struck ? 0.8 : 0);
    setSpeed(hillSpeed, 540, 820, Math.floor(tf * 24), '#ffffff', 380);
    shake = struck ? 16 * (1 - k / hitDur) + 4 : 0;
    stamp('zap', t, T.strike + 0.05, T.strike + 1.1, { rot: -6 });
    // air temperature HUD
    const tk = sub(tf, T.strike + 0.3, T.fifty + 0.35);
    const temp = Math.round(50000 * ease(tk) / 100) * 100;
    show($('temp'), t, T.strike + 0.3, T.sun - 0.05, { pop: true });
    $('tempN').textContent = fmt(temp) + '°F';
    $('tempFill').style.width = (100 * ease(tk)) + '%';
    scorch.setAttribute('rx', 140 * sub(k, 0.1, 0.4)); scorch.setAttribute('ry', 26 * sub(k, 0.1, 0.4));
    // smoke after
    puffs.forEach((c, i) => { const pk = (k - hitDur - i * 0.12); const on = pk > 0 && !struck; c.setAttribute('r', on ? 26 + 30 * sub(pk, 0, 1.2) : 0); c.setAttribute('cx', 470 + Math.sin(i * 2.1) * 50 + pk * 20); c.setAttribute('cy', 1012 - 0.62 * 1000 - pk * 140); c.setAttribute('opacity', on ? 0.9 * (1 - sub(pk, 1, 2)) : 0); });
  }
  // ===== 5× hotter than the Sun =====
  else if (t < T.over) {
    showShot(shotSun); rain = 0;
    const k = t - T.sun;
    camT(sunCam, 540, 860, lerp(1.06, 1.0, ease(k / 2)));
    setBolt(cmpBolt, 300, 700, 300 + 20 * Math.sin(tf * 9), 1130, 31 + Math.floor(tf * 24) % 4, { width: 1.1, branches: 3, disp: 0.25 });
    setSpeed(sunSpeed, 300, 800, Math.floor(tf * 12), '#3a2878', 300); sunSpeed.setAttribute('opacity', 1);
    const sp = backOut(sub(t, T.sun + 0.15, T.sun + 0.55));
    setT(sunG, `translate(760,${840 + 8 * Math.sin(t * 5)}) scale(${0.55 * sp + 0.0001})`);
    vis(sunSweat, t > T.five);
    setT(sunFace, t > T.five ? 'translate(0,6)' : '');
    // five mini suns appear on "five", stacking up to the bolt
    miniSuns.forEach((m, i) => { const a = backOut(sub(t, T.five + i * 0.09, T.five + i * 0.09 + 0.3)); setT(m, `translate(${760 + (i - 2) * 100},${1060}) scale(${a + 0.0001})`); });
    stamp('x5', t, T.five, T.over - 0.05, { rot: -5 });
    lab('labBolt', t, T.sun + 0.2, T.over - 0.05, 250, 620, -4);
    lab('labSun', t, T.sun + 0.4, T.over - 0.05, 800, 690, 3);
  }
  // ===== game over? =====
  else if (t < T.surv) {
    showShot(shotHill); rain = 0.6;
    const k = t - T.over;
    camT(hillCam, 480, 760, lerp(1.7, 1.8, k / 1.5));
    const cough = t > T.right - 0.1 && t < T.right + 0.5;
    poseHero(heroHill, { x: 470, y: 1012, s: 0.62, chibi: true, armF: 30, armB: -30, umbrella: 'burnt', eyes: cough ? 'closed' : 'dizzy', mouth: cough ? 'cough' : 'flat', zap: true, soot: true, squash: cough ? 0.94 : 1 });
    vis(hillBolt.g, false); skyFlash.setAttribute('opacity', 0); hillSpeed.setAttribute('opacity', 0);
    scorch.setAttribute('rx', 140); scorch.setAttribute('ry', 26);
    puffs.forEach((c, i) => {
      const pk = ((k + i * 0.33) % 2.0);
      c.setAttribute('r', 18 + 26 * pk); c.setAttribute('cx', 470 + Math.sin(i * 1.7) * 40 + pk * 30); c.setAttribute('cy', 1012 - 0.62 * 1050 - pk * 160); c.setAttribute('opacity', 0.85 * (1 - pk / 2));
    });
    if (cough) { const c = puffs[0], pk = sub(t, T.right - 0.1, T.right + 0.5); c.setAttribute('cx', 500 + pk * 120); c.setAttribute('cy', 1012 - 0.62 * 800 + 20 - pk * 30); c.setAttribute('r', 16 + 30 * pk); c.setAttribute('opacity', 1 - pk); }
    const flick = Math.floor(tf * 8) % 4 !== 0 || t < T.game + 0.3;
    stamp('over', t, T.game - 0.05, T.surv - 0.05, { rot: -3, from: 1.6 });
    if (!flick) $('over').style.opacity = 0.35;
  }
  // ===== 9 out of 10 survive =====
  else if (t < T.why) {
    showShot(shotGrid); rain = 0;
    gridSpeed.setAttribute('opacity', t > T.nine ? 0.25 : 0); setSpeed(gridSpeed, 540, 900, 3, '#fff', 500);
    gridHeads.forEach((h, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      const x = 150 + col * 195, y = 800 + row * 280;
      const a = backOut(sub(t, T.surv + 0.05 + i * 0.05, T.surv + 0.35 + i * 0.05));
      const lit = i !== 7 && t > T.nine + i * 0.06;
      const dud = i === 7 && t > T.ten();
      setT(h.g, `translate(${x},${y + (lit ? -10 * Math.abs(Math.sin(t * 8 + i)) : 0)}) scale(${0.56 * a + 0.0001})`);
      setFace(h.F, { eyes: lit ? 'happy' : dud ? 'dizzy' : 'normal', mouth: lit ? 'grin' : dud ? 'flat' : 'o', soot: true, zap: true });
      h.ring.setAttribute('opacity', lit ? 1 : 0);
      h.check.setAttribute('opacity', lit ? 1 : 0);
      h.hg.setAttribute('opacity', dud ? 0.45 : 1);
    });
    stamp('nine', t, T.nine, T.why - 0.05, { rot: -4 });
  }
  // ===== microseconds + flashover, heart, CPR (x-ray) =====
  else if (t < T.fern) {
    showShot(shotX); rain = 0;
    const inHeart = t >= T.heart;
    const hz = inHeart ? ease(sub(t, T.heart, T.heart + 0.6)) : 0;
    camT(xCam, 540, lerp(820, 891, hz), lerp(0.64, 2.3, hz));
    poseHero(xHero, { x: 540, y: 1700, s: 1.45, armF: 12, armB: -12, eyes: 'wide', mouth: 'o', zap: true });
    setT(flowG, 'translate(540,1700) scale(1.45)');
    // strike flash at the start of "microseconds"
    const strikeOn = t > T.micro - 0.1 && t < T.micro + 0.18;
    vis(xBolt.g, strikeOn);
    setBolt(xBolt, 540, -100, 540, 1700 - 1.45 * 1110, 51 + Math.floor(tf * 24), { width: 1, branches: 4 });
    if (strikeOn) flashA = 0.5;
    show($('timer'), t, T.micro - 0.05, T.flashes - 0.1, { pop: true });
    const us = Math.max(1, Math.round(30 * sub(tf, T.micro, T.micro + 0.6)));
    $('timerN').textContent = `0.0000${String(us).padStart(2, '0')} s`;
    // current over the skin
    const fk = sub(t, T.flashes - 0.1, T.flashes + 0.4);
    const fon = t > T.flashes - 0.1 && !inHeart;
    flowGlow.forEach((p) => p.setAttribute('opacity', fon ? 0.85 * fk : 0));
    flowCore.forEach((p) => { p.setAttribute('opacity', fon ? fk : 0); p.setAttribute('stroke-dashoffset', -tf * 900); });
    thruLine.setAttribute('opacity', t > T.through - 0.1 && !inHeart ? 0.9 : 0);
    thruLine.setAttribute('stroke-dashoffset', -tf * 300);
    stamp('flashLab', t, T.flashes, T.heart - 0.1, { rot: -5 });
    lab('labThru', t, T.through - 0.1, T.heart - 0.1, 540, 1080, -2);
    // heart
    heartG.setAttribute('opacity', inHeart ? hz : 0);
    const danger = t > T.heartW && t < T.cpr;
    const cprOn = t >= T.cpr;
    const beatF = danger ? 0 : 2.2;
    const beat = cprOn ? 1 + 0.12 * Math.max(0, Math.sin((tf - T.cpr) * Math.PI * 2 * 2)) : !danger ? 1 + 0.1 * Math.max(0, Math.sin(tf * Math.PI * 2 * 1.6)) : 0.94;
    setT(heartG, `translate(${540 + 1.45 * 20},${1700 - 1.45 * 600}) scale(${1.15 * beat})`);
    heartFill.setAttribute('fill', danger ? '#8a8aa0' : '#ff4d5e'); heartShade.setAttribute('fill', danger ? '#5e5e78' : '#c22a42');
    handsG.setAttribute('opacity', cprOn ? 1 : 0);
    const press = cprOn ? Math.max(0, Math.sin((tf - T.cpr) * Math.PI * 2 * 2)) : 0;
    setT(handsG, `translate(${540 + 1.45 * 20},${1700 - 1.45 * 600 - 70 + press * 14}) scale(0.75)`);
    // ECG strip
    ecgG.setAttribute('opacity', inHeart ? hz : 0);
    let d = '';
    for (let i = 0; i <= 120; i++) {
      const x = 80 + i * 920 / 120, ts = tf - (120 - i) / 60;
      let yv = 0;
      const flat = ts > T.heartW && ts < T.cpr + 0.2;
      if (!flat) { const ph = ((ts * (ts > T.cpr ? 2 : 1.4)) % 1); yv = ph < 0.06 ? -Math.sin(ph / 0.06 * Math.PI) * 80 : ph < 0.1 ? Math.sin((ph - 0.06) / 0.04 * Math.PI) * 30 : 0; }
      d += `${i ? 'L' : 'M'}${x.toFixed(1)},${(1120 + yv).toFixed(1)}`;
    }
    ecg.setAttribute('d', d); ecgGlow.setAttribute('d', d);
    ecg.setAttribute('stroke', danger ? '#ff4d5e' : '#6dff9e');
    stamp('cpr', t, T.cpr, T.fern - 0.05, { rot: -4 });
    if (danger) shake = 3;
  }
  // ===== Lichtenberg figure =====
  else if (t < T.shoes) {
    showShot(shotFern); rain = 0;
    const k = t - T.fern;
    camT(fernCam, 560, 920, lerp(1.0, 1.08, k / 5));
    const g = sub(tf, T.red - 0.1, T.fernW + 0.6);
    lichSegs.forEach((s) => {
      const u = clamp01((g * lichMax - s.t0) / (s.t1 - s.t0));
      s.p.setAttribute('opacity', u > 0 ? 1 : 0);
      s.p.setAttribute('stroke-dashoffset', s.len * 1.2 * (1 - u));
    });
    lichGlow.setAttribute('opacity', 0.25 * g);
    setFace(fernHead, { eyes: t > T.fernW ? 'star' : 'normal', mouth: t > T.fernW ? 'o' : 'smile', blush: true });
    setT(fernFace, `translate(230,${760 + 6 * Math.sin(t * 4)}) scale(${1.1 * backOut(sub(t, T.fern, T.fern + 0.4)) + 0.0001})`);
    fernSpeed.setAttribute('opacity', 0.25); setSpeed(fernSpeed, 650, 960, 8, '#5a3f8a', 500);
    stamp('lich', t, T.lich - 0.05, T.shoes - 0.05, { rot: -3, from: 1.5 });
  }
  // ===== rubber shoes =====
  else if (t < T.car) {
    showShot(shotShoe); rain = 0.5;
    const k = t - T.shoes;
    camT(shoeCam, 540, 960, lerp(1.0, 1.06, k / 2));
    const hit = t > T.zero - 0.15;
    vis(shoeBolt.g, hit && t < T.zero + 0.5);
    setBolt(shoeBolt, 620, 200, 560, 1180, 71 + Math.floor(tf * 24), { width: 1.2, branches: 4, grow: sub(t, T.zero - 0.15, T.zero - 0.05) });
    if (hit && t < T.zero) invert = true;
    shake = hit && t < T.zero + 0.4 ? 10 : 0;
    shoeSpeed.setAttribute('opacity', hit ? 0.6 : 0); setSpeed(shoeSpeed, 560, 980, Math.floor(tf * 24), '#fff', 450);
    lab('labSole', t, T.shoes + 0.25, T.zero - 0.15, 540, 1190, -3);
    stamp('zero', t, T.zero, T.car - 0.05, { rot: -8 });
  }
  // ===== car =====
  else if (t < T.end) {
    showShot(shotCar); rain = 1;
    const k = t - T.car;
    camT(carCam, 540, 900, lerp(1.0, 1.05, k / 4));
    const strikeT = T.car + 0.5;
    const on = t > strikeT && t < strikeT + 0.5;
    vis(carBolt.g, on);
    setBolt(carBolt, 380, -50, 600, 1060 - 340, 91 + Math.floor(tf * 24), { width: 1.1, branches: 5, grow: sub(t, strikeT, strikeT + 0.08) });
    carFlash.setAttribute('opacity', on ? 0.45 : 0);
    if (t > strikeT && t < strikeT + 0.08) invert = true;
    shake = on ? 8 : 0;
    const fk = sub(t, strikeT + 0.05, strikeT + 0.6);
    const flowOn = t > strikeT && t < T.end - 0.05;
    [carFlowGlow, carFlowGlow2].forEach((p) => p.setAttribute('opacity', flowOn ? 0.9 * fk : 0));
    carFlow.forEach((p) => { p.setAttribute('opacity', flowOn ? fk : 0); p.setAttribute('stroke-dashoffset', -tf * 700); });
    setFace(carHead, { eyes: t > T.metal ? 'happy' : 'wide', mouth: t > T.metal ? 'grin' : 'o' });
    setT(thumb, `translate(70,${-200 + 20 * (1 - backOut(sub(t, T.metal, T.metal + 0.3)))}) scale(${t > T.metal - 0.1 ? 1 : 0.0001})`);
    lab('labMetal', t, T.metal - 0.05, T.end - 0.05, 560, 580, -3);
    lab('labTires', t, T.tires - 0.1, T.end - 0.05, 290, 1180, 4);
  }
  // ===== go indoors + outro =====
  else {
    showShot(shotHill); rain = 1;
    const k = t - T.end;
    camT(hillCam, 640, 860, 1.2);
    const runEnd = T.go + 0.05;
    const rk = sub(t, T.end, runEnd);
    const hx = lerp(300, 880, rk);
    const inside = t >= runEnd;
    vis(heroHill.g, !inside);
    poseHero(heroHill, { x: hx, y: 1030 - 20 * Math.sin(rk * Math.PI), s: 0.42, chibi: true, armF: 40 * Math.sin(t * 22), armB: -40 * Math.sin(t * 22), legs: 30 * Math.sin(t * 22), eyes: 'wide', mouth: 'scream', zap: false, soot: false, sweat: true, headRot: 8 });
    scorch.setAttribute('rx', 0);
    puffs.forEach((c) => c.setAttribute('opacity', 0));
    // door opens while running in, slams shut
    const doorOpen = t > T.end + 0.3 && t < runEnd + 0.1;
    setT(door, doorOpen ? 'translate(40,0) scale(0.25,1) translate(-40,0)' : '');
    doorWarm.setAttribute('opacity', doorOpen ? 1 : 0);
    winLight.setAttribute('fill', inside ? '#ffcf6a' : '#2a2450');
    winGlow.setAttribute('opacity', inside ? 1 : 0);
    // thunder hit on "thunder"
    const th = t > T.thunder && t < T.thunder + 0.35;
    vis(farBolt.g, th); setBolt(farBolt, 200, -100, 140, 1000, 101 + Math.floor(tf * 24), { width: 0.8, branches: 4 });
    skyFlash.setAttribute('opacity', th ? 0.45 : 0);
    vis(hillBolt.g, false); hillSpeed.setAttribute('opacity', 0);
    shake = (th ? 6 : 0) + (t > runEnd && t < runEnd + 0.25 ? 10 : 0);
    // hero peeks out of the window in the outro, waving
    vis(winHero, inside);
    if (inside && !winHero.firstChild) { winHero.F = makeHead(winHero); }
    if (winHero.F) { setT(winHero, `translate(-95,${-185 + 6 * Math.sin(t * 3)}) scale(0.3)`); setFace(winHero.F, { eyes: t > T.outro ? 'happy' : 'normal', mouth: t > T.outro ? 'grin' : 'smile' }); }
    stamp('indoors', t, T.go, T.outro - 0.05, { rot: -5 });
    stamp('outroT', t, T.outro + 0.1, DURATION, { rot: -3, from: 1.5 });
  }

  // camera shake + impact frame
  const sx = shake ? (hash(Math.floor(tf * 24), 1) - 0.5) * shake * 2 : 0, sy = shake ? (hash(Math.floor(tf * 24), 2) - 0.5) * shake * 2 : 0;
  setT(root, `translate(${sx},${sy})`);
  $('art').style.filter = invert ? 'grayscale(1) contrast(3) invert(1)' : '';
  flashTint.setAttribute('opacity', flashA);
  drawRain(tReal, rain);

  // pills + sources
  const pill = [...pills].reverse().find((p) => tReal >= p[0]);
  pillText.innerHTML = pill[1];
  show(pillEl, tReal, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  show($('srcTemp'), tReal, T.fifty, T.over - 0.1);
  show($('srcSurv'), tReal, T.nine, T.why - 0.1);
  show($('srcFlash'), tReal, T.flashes, T.fern - 0.1);
  show($('srcFern'), tReal, T.lich, T.shoes - 0.1);
  show($('srcMyth'), tReal, T.zero, T.end - 0.1);
};
T.ten = () => wAt('surv', 'ten');

window.DURATION = DURATION;
window.SFX = [
  { t: 0.35, type: 'rumble', dur: 1.4, gain: 0.5 },
  { t: T.light - 0.05, type: 'whoosh', dur: 0.5, gain: 0.7 },
  { t: T.strike, type: 'crackle', dur: 1.2, gain: 1.0 },
  { t: T.strike, type: 'thump', f: 45, gain: 1.2 },
  { t: T.strike + 0.15, type: 'rumble', dur: 2.2, gain: 0.8 },
  { t: T.fifty, type: 'blip', f: 500, slope: 900, dur: 0.6, gain: 0.4 },
  { t: T.sun + 0.15, type: 'whoosh', dur: 0.4, gain: 0.6 },
  ...[0, 1, 2, 3, 4].map((i) => ({ t: T.five + i * 0.09, type: 'blip', f: 600 + i * 120, dur: 0.08, gain: 0.35 })),
  { t: T.game - 0.05, type: 'blip', f: 400, slope: -300, dur: 0.6, gain: 0.45 },
  { t: T.right - 0.05, type: 'scrape', dur: 0.3, gain: 0.4 },
  ...Array.from({ length: 10 }, (_, i) => ({ t: T.surv + 0.05 + i * 0.05, type: 'blip', f: 700 + i * 40, dur: 0.05, gain: 0.2 })),
  { t: T.nine, type: 'chime', f: 880, gain: 0.5 },
  { t: T.micro - 0.1, type: 'crackle', dur: 0.4, gain: 0.8 },
  { t: T.micro - 0.1, type: 'thump', f: 55, gain: 0.9 },
  { t: T.flashes - 0.1, type: 'crackle', dur: 1.8, gain: 0.35 },
  { t: T.heartW, type: 'blip', f: 1000, dur: 0.9, gain: 0.3 },
  ...[0, 0.5, 1].map((d) => ({ t: T.cpr + d, type: 'thump', f: 70, gain: 0.6 })),
  { t: T.cpr + 0.25, type: 'chime', f: 660, gain: 0.35 },
  { t: T.red - 0.1, type: 'swell', dur: 1.4, gain: 0.4 },
  { t: T.lich - 0.05, type: 'chime', f: 990, gain: 0.4 },
  { t: T.zero - 0.15, type: 'crackle', dur: 0.5, gain: 0.8 },
  { t: T.zero, type: 'thump', f: 60, gain: 1.0 },
  { t: T.car + 0.5, type: 'crackle', dur: 0.6, gain: 0.9 },
  { t: T.car + 0.5, type: 'thump', f: 50, gain: 0.9 },
  { t: T.car + 0.6, type: 'rumble', dur: 1.6, gain: 0.6 },
  { t: T.metal, type: 'chime', f: 1046, gain: 0.4 },
  { t: T.thunder, type: 'crackle', dur: 0.4, gain: 0.7 },
  { t: T.thunder + 0.1, type: 'rumble', dur: 1.5, gain: 0.7 },
  { t: T.end + 0.2, type: 'scrape', dur: 0.8, gain: 0.3 },
  { t: T.go + 0.05, type: 'thump', f: 90, gain: 1.0 },
  { t: T.outro + 0.1, type: 'chime', f: 784, gain: 0.45 },
];
window.MUSIC = { style: 'beat', bpm: 128, roots: [43.65, 41.2, 36.71, 38.89], gain: 0.7 };
window.renderAt(0);
window.sceneReady = true;
