// "What if a tardigrade and an astronaut had a survival contest in space?" (comic book style)
// Inked outlines, flat fills, halftone dots, panels that slam in, lettered sound effects,
// and the narration set in a yellow caption box in the gutter.
import { makeCaptions } from '/lib/captions.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const spring = (dt, f = 16, d = 8) => (dt <= 0 ? 0 : 1 - Math.exp(-d * dt) * Math.cos(f * dt));
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
const INK = '#141414';
const ink = (w = 6) => ({ stroke: INK, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/tardigrade/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;

// ---------- defs: halftone dot patterns ----------
const defs = $('defs');
function dots(id, color, step, r) {
  const p = el('pattern', { id, width: step, height: step, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('circle', { cx: step / 2, cy: step / 2, r, fill: color }, p);
  return `url(#${id})`;
}
const DOT_INK = dots('dInk', INK, 14, 3.2);
const DOT_W = dots('dW', '#ffffff', 22, 4);
const DOT_Y = dots('dY', '#ffd23f', 26, 7);
let clipN = 0;

// ---------- drawing helpers ----------
function txt(parent, x, y, s, size, fill = '#fff', { rot = 0, sw = 8, anchor = 'middle', font = 'Bangers' } = {}) {
  const t = el('text', { x, y, 'font-family': font, 'font-size': size, fill, 'text-anchor': anchor, stroke: INK, 'stroke-width': sw, 'paint-order': 'stroke', 'stroke-linejoin': 'round', transform: `rotate(${rot} ${x} ${y})`, 'letter-spacing': 2 }, parent);
  t.textContent = s; return t;
}
function rays(parent, cx, cy, n, c1, c2, R = 2200) {
  el('rect', { x: -50, y: -50, width: 2000, height: 2000, fill: c1 }, parent);
  for (let i = 0; i < n; i += 2) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    el('polygon', { points: `${cx},${cy} ${cx + Math.cos(a0) * R},${cy + Math.sin(a0) * R} ${cx + Math.cos(a1) * R},${cy + Math.sin(a1) * R}`, fill: c2 }, parent);
  }
}
function space(parent, w, h, seed) {
  el('rect', { x: -50, y: -50, width: w + 100, height: h + 100, fill: '#16205a' }, parent);
  el('rect', { x: -50, y: -50, width: w + 100, height: h + 100, fill: DOT_W, opacity: 0.08 }, parent);
  for (let i = 0; i < 60; i++) {
    const x = hash(seed, i) * w, y = hash(seed, i, 7) * h, r = 2 + hash(seed, i, 3) * 4;
    if (hash(seed, i, 9) > 0.85) el('path', { d: `M${x} ${y - r * 3}L${x + r} ${y}L${x} ${y + r * 3}L${x - r} ${y}Z`, fill: '#fff' }, parent);
    else el('circle', { cx: x, cy: y, r, fill: '#fff', opacity: 0.85 }, parent);
  }
}
function burst(parent, cx, cy, r1, r2, n, fill) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = (i % 2 ? r1 : r2) * (0.85 + hash(i, n) * 0.3); pts.push(`${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`); }
  return el('polygon', { points: pts.join(' '), fill, ...ink(7) }, parent);
}
function box(parent, x, y, s, { size = 44, fill = '#ffe14d', color = INK, rot = 0, anchor = 'start' } = {}) {
  const g = el('g', {}, parent);
  const w = s.length * size * 0.47 + 40, h = size + 26;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  el('rect', { x: x0 + 6, y: y + 6, width: w, height: h, fill: INK }, g);
  el('rect', { x: x0, y, width: w, height: h, fill, ...ink(5) }, g);
  const t = el('text', { x: x0 + w / 2, y: y + h / 2 + size * 0.36, 'font-family': 'Bangers', 'font-size': size, fill: color, 'text-anchor': 'middle', 'letter-spacing': 1.5 }, g);
  t.textContent = s;
  g.dataset.rot = rot; g.dataset.cx = x0 + w / 2; g.dataset.cy = y + h / 2;
  return g;
}
function bubble(parent, x, y, w, h, s, size, tailX, tailY) {
  const g = el('g', {}, parent);
  el('polygon', { points: `${x - 30},${y + h * 0.3} ${x + 30},${y + h * 0.3} ${tailX},${tailY}`, fill: '#fff', ...ink(6) }, g);
  el('ellipse', { cx: x, cy: y, rx: w / 2, ry: h / 2, fill: '#fff', ...ink(6) }, g);
  el('polygon', { points: `${x - 24},${y + h * 0.3} ${x + 24},${y + h * 0.3} ${tailX},${tailY}`, fill: '#fff' }, g);
  const t = el('text', { x, y: y + size * 0.36, 'font-family': 'Bangers', 'font-size': size, fill: INK, 'text-anchor': 'middle', 'letter-spacing': 1.5 }, g);
  t.textContent = s;
  g.dataset.cx = x; g.dataset.cy = y;
  return g;
}
// pop something in at time a (spring scale about its centre), hide outside [a, b)
function pop(g, t, a, b = 1e9, { cx, cy, rot = 0, from = 0.2 } = {}) {
  cx ??= +g.dataset.cx || 0; cy ??= +g.dataset.cy || 0; rot = +g.dataset.rot || rot;
  if (t < a || t >= b) { g.setAttribute('display', 'none'); return 0; }
  g.removeAttribute('display');
  const k = spring(t - a, 18, 9);
  g.setAttribute('transform', `translate(${cx},${cy}) rotate(${rot}) scale(${lerp(from, 1, k)}) translate(${-cx},${-cy})`);
  return k;
}

// ---------- characters ----------
function makeDave(parent, { suit = true } = {}) {
  const root = el('g', {}, parent), body = el('g', {}, root);
  const SUIT = '#eef0f4', SKIN = '#f2c38f', SHIRT = '#ff8a1e';
  const P = {};
  if (suit) el('rect', { x: -145, y: -405, width: 290, height: 240, rx: 30, fill: '#b9bec9', ...ink() }, body);
  for (const s of [-1, 1]) {
    el('rect', { x: s * 42 - 28, y: -180, width: 56, height: 165, rx: 16, fill: suit ? SUIT : '#3557c8', ...ink() }, body);
    el('rect', { x: s * 42 - 38, y: -42, width: 76, height: 44, rx: 14, fill: suit ? '#8a8f9c' : '#e0201b', ...ink() }, body);
  }
  el('rect', { x: -115, y: -400, width: 230, height: 250, rx: 44, fill: suit ? SUIT : SHIRT, ...ink() }, body);
  el('path', { d: 'M60 -392 Q112 -380 112 -330 L112 -190 Q112 -154 70 -152 Z', fill: DOT_INK, opacity: 0.45 }, body);
  if (suit) {
    el('rect', { x: -55, y: -325, width: 110, height: 70, rx: 10, fill: '#5a6275', ...ink(5) }, body);
    ['#e0201b', '#ffd23f', '#2fb85a'].forEach((c, i) => el('circle', { cx: -30 + i * 30, cy: -290, r: 11, fill: c }, body));
  } else {
    el('polygon', { points: '0,-330 14,-298 48,-296 22,-274 30,-240 0,-258 -30,-240 -22,-274 -48,-296 -14,-298', fill: '#ffe14d', ...ink(4) }, body);
  }
  P.arms = [-1, 1].map((s) => {
    const g = el('g', {}, body);
    if (suit) el('rect', { x: -26, y: 0, width: 52, height: 170, rx: 22, fill: SUIT, ...ink() }, g);
    else { el('rect', { x: -24, y: 40, width: 48, height: 135, rx: 20, fill: SKIN, ...ink() }, g); el('rect', { x: -30, y: -6, width: 60, height: 70, rx: 22, fill: SHIRT, ...ink() }, g); }
    el('circle', { cx: 0, cy: 188, r: 34, fill: suit ? SUIT : SKIN, ...ink() }, g);
    return { g, s };
  });
  if (suit) el('rect', { x: -95, y: -420, width: 190, height: 40, rx: 16, fill: '#c9ced8', ...ink() }, body);
  const head = el('g', { transform: 'translate(0,-500)' }, body);
  for (const s of [-1, 1]) el('circle', { cx: s * 86, cy: 6, r: 22, fill: SKIN, ...ink(5) }, head);
  el('circle', { cx: 0, cy: 0, r: 88, fill: SKIN, ...ink() }, head);
  el('path', { d: 'M-84 -18 Q-90 -96 0 -98 Q92 -96 84 -18 Q60 -62 22 -58 Q30 -78 6 -70 Q-40 -66 -84 -18Z', fill: '#5b3a1e', ...ink(5) }, head);
  P.cheeks = el('g', { display: 'none' }, head);
  for (const s of [-1, 1]) el('circle', { cx: s * 62, cy: 34, r: 34, fill: '#f4a07a', ...ink(5) }, P.cheeks);
  P.eyes = [-1, 1].map((s) => {
    const g = el('g', { transform: `translate(${s * 32},-4)` }, head);
    const white = el('ellipse', { cx: 0, cy: 0, rx: 21, ry: 25, fill: '#fff', ...ink(5) }, g);
    const pupil = el('circle', { cx: 3, cy: 2, r: 9, fill: INK }, g);
    return { g, white, pupil };
  });
  P.brows = [-1, 1].map((s) => el('rect', { x: s * 32 - 24, y: -44, width: 48, height: 11, rx: 5, fill: INK }, head));
  P.mouth = el('path', { d: 'M-26 44 Q0 62 26 44', fill: 'none', ...ink(6) }, head);
  if (suit) {
    el('circle', { cx: 0, cy: 0, r: 128, fill: '#bfe6ff', opacity: 0.3 }, head);
    el('circle', { cx: 0, cy: 0, r: 128, fill: 'none', ...ink(8) }, head);
    el('path', { d: 'M-88 -54 Q-70 -96 -24 -110', fill: 'none', stroke: '#fff', 'stroke-width': 14, 'stroke-linecap': 'round' }, head);
  }
  P.head = head; P.root = root; P.body = body;
  P.setArms = (l, r) => P.arms.forEach(({ g, s }) => g.setAttribute('transform', `translate(${s * 112},-375) rotate(${s < 0 ? l : r})`));
  P.look = (dx, dy, open = 1) => P.eyes.forEach(({ g, pupil }) => { g.setAttribute('transform', `translate(${(g === P.eyes[0].g ? -32 : 32)},-4) scale(1,${Math.max(0.08, open)})`); pupil.setAttribute('cx', 3 + dx); pupil.setAttribute('cy', 2 + dy); });
  P.brow = (ang) => P.brows.forEach((b, i) => b.setAttribute('transform', `rotate(${i ? -ang : ang} ${i ? 32 : -32} -38)`));
  P.setArms(14, -14); P.brow(-8);
  return P;
}
function makeTardi(parent) {
  const root = el('g', {}, parent), body = el('g', {}, root);
  const C = '#eab08c';
  const legs = [-165, -60, 45, 145].map((x, i) => {
    const g = el('g', { transform: `translate(${x},-40)` }, body);
    el('ellipse', { cx: 0, cy: 18, rx: 32, ry: 44, fill: C, ...ink() }, g);
    for (const d of [-12, 0, 12]) el('path', { d: `M${d} 58 l${d * 0.6} 18`, ...ink(5), fill: 'none' }, g);
    return { g, x, i };
  });
  el('ellipse', { cx: 0, cy: -150, rx: 235, ry: 128, fill: C, ...ink() }, body);
  el('path', { d: 'M-180 -100 Q0 -10 180 -100 L190 -70 Q0 20 -190 -70Z', fill: DOT_INK, opacity: 0.28 }, body);
  for (const x of [-140, -60, 20, 95]) el('path', { d: `M${x} -258 Q${x + 26} -150 ${x} -36`, fill: 'none', stroke: INK, 'stroke-width': 5, opacity: 0.55, 'stroke-linecap': 'round' }, body);
  for (let i = 0; i < 8; i++) el('circle', { cx: -170 + hash(i, 3) * 300, cy: -230 + hash(i, 5) * 120, r: 5 + hash(i) * 5, fill: '#cf8f6c' }, body);
  el('circle', { cx: 236, cy: -150, r: 22, fill: '#d47c70', ...ink(5) }, body);
  el('circle', { cx: 236, cy: -150, r: 8, fill: INK }, body);
  el('ellipse', { cx: 175, cy: -128, rx: 20, ry: 11, fill: '#f08a8a', opacity: 0.8 }, body);
  const eyes = [[150, -196], [196, -186]].map(([x, y]) => { const g = el('g', { transform: `translate(${x},${y})` }, body); el('circle', { cx: 0, cy: 0, r: 19, fill: '#fff', ...ink(4) }, g); const p = el('circle', { cx: 4, cy: 2, r: 9, fill: INK }, g); return { g, p, x, y }; });
  const shades = el('g', { display: 'none' }, body);
  el('path', { d: 'M120 -214 L222 -206 L218 -176 Q196 -168 182 -186 L160 -184 Q146 -164 124 -180 Z', fill: INK }, shades);
  el('path', { d: 'M132 -206 l20 2', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round' }, shades);
  // tun: the dried-out "barrel" it curls into
  const tun = el('g', { display: 'none' }, root);
  el('ellipse', { cx: 0, cy: -100, rx: 150, ry: 100, fill: '#d99f78', ...ink() }, tun);
  for (const x of [-90, -30, 30, 90]) el('path', { d: `M${x} -190 Q${x + 18} -100 ${x} -10`, fill: 'none', stroke: INK, 'stroke-width': 5, opacity: 0.5 }, tun);
  el('path', { d: 'M-110 -40 Q0 20 110 -40 L116 -20 Q0 40 -116 -20Z', fill: DOT_INK, opacity: 0.3 }, tun);
  el('path', { d: 'M70 -130 q14 12 28 0 M108 -126 q12 10 24 0', fill: 'none', ...ink(5) }, tun);
  return {
    root, body, tun, shades, eyes,
    anim(t, { wig = 1 } = {}) {
      legs.forEach(({ g, x, i }) => g.setAttribute('transform', `translate(${x},-40) rotate(${Math.sin(t * 9 + i * 1.7) * 14 * wig})`));
      const blink = (t * 0.7) % 1 > 0.95 ? 0.1 : 1;
      eyes.forEach(({ g, x, y }) => g.setAttribute('transform', `translate(${x},${y}) scale(1,${blink})`));
    },
    curl(k) { // 0 = walking, 1 = tun
      body.setAttribute('display', k < 0.5 ? 'inline' : 'none');
      tun.setAttribute('display', k >= 0.5 ? 'inline' : 'none');
      const sq = k < 0.5 ? lerp(1, 0.55, k * 2) : lerp(1.25, 1, spring(k - 0.5, 20, 7) );
      root.dataset.sq = sq;
    },
  };
}
const place = (g, x, y, s, rot = 0, sx = 1) => g.setAttribute('transform', `translate(${x},${y}) rotate(${rot}) scale(${s * sx},${s})`);

// ---------- panels ----------
const pagesG = $('pages');
const panels = [];
// rect in stage px; [a, b) visibility; build(content, w, h) returns update(t)
function panel(rect, a, b, build) {
  const [x, y, w, h] = rect;
  const outer = el('g', {}, pagesG);
  el('rect', { x: x + 12, y: y + 12, width: w, height: h, fill: INK }, outer);
  const id = 'clip' + clipN++;
  const cp = el('clipPath', { id }, defs); el('rect', { x: 0, y: 0, width: w, height: h }, cp);
  const inner = el('g', { transform: `translate(${x},${y})` }, outer);
  const content = el('g', { 'clip-path': `url(#${id})` }, inner);
  const update = build(content, w, h, inner);
  const flash = el('rect', { x: 0, y: 0, width: w, height: h, fill: '#fff', opacity: 0 }, inner);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', stroke: INK, 'stroke-width': 10 }, inner);
  panels.push({ outer, flash, x, y, w, h, a, b, update });
}
const TOP = [40, 110, 1000, 770], BOT = [40, 1086, 1000, 770], FULL = [40, 110, 1000, 1746];
const cut = (id) => L[id].start - 0.12;
const PAGE = { hook: 0, red: cut('red'), blue: cut('blue'), r1: cut('r1'), r2: cut('r2'), r3: cut('r3'), real: cut('real'), final: cut('final'), end: DURATION + 1 };

// --- HOOK splash ---
panel(FULL, PAGE.hook, PAGE.red, (g, w, h) => {
  space(g, w, h, 1);
  el('circle', { cx: 500, cy: 2300, r: 1100, fill: '#2f7fe0', ...ink(8) }, g);
  el('circle', { cx: 500, cy: 2300, r: 1100, fill: DOT_INK, opacity: 0.25 }, g);
  const banner = el('g', {}, g);
  el('polygon', { points: '30,40 970,20 950,200 50,215', fill: '#e0201b', ...ink(8) }, banner);
  txt(banner, 500, 155, 'SURVIVAL CONTEST!', 120, '#ffe14d', { rot: -1.5, sw: 10 });
  banner.dataset.cx = 500; banner.dataset.cy = 120;
  const dave = makeDave(g, { suit: true });
  const vs = el('g', {}, g); burst(vs, 760, 560, 95, 175, 12, '#ffe14d'); txt(vs, 760, 600, 'VS!', 130, '#e0201b', { rot: -8, sw: 10 });
  vs.dataset.cx = 760; vs.dataset.cy = 560;
  const lens = el('g', {}, g);
  el('circle', { cx: 520, cy: 1330, r: 330, fill: '#bfe6ff', ...ink(10) }, lens);
  el('circle', { cx: 520, cy: 1330, r: 330, fill: DOT_W, opacity: 0.5 }, lens);
  const tg = makeTardi(lens);
  const zoom = box(g, 690, 1560, 'ZOOM ×1000', { size: 48, fill: '#fff', rot: 4 });
  const inSpace = el('g', {}, g); txt(inSpace, 500, 1690, '...IN SPACE!', 120, '#ffe14d', { rot: -3, sw: 10 });
  inSpace.dataset.cx = 500; inSpace.dataset.cy = 1650;
  return (t) => {
    pop(banner, t, 0.1);
    place(dave.root, 260, 820 + Math.sin(t * 2) * 12, 0.95, Math.sin(t * 1.3) * 4);
    dave.setArms(30 + Math.sin(t * 3) * 10, -150);
    dave.look(4, -2); dave.brow(-14);
    const k = pop(vs, t, wAt('hook', 'astronaut'), 1e9, { from: 3 });
    if (k) vs.setAttribute('transform', vs.getAttribute('transform') + ` rotate(${Math.sin(t * 6) * 3} 760 560)`);
    pop(lens, t, wAt('hook', 'tardigrade') - 0.05, 1e9, { cx: 520, cy: 1330 });
    tg.anim(t); place(tg.root, 520, 1440 + Math.sin(t * 4) * 8, 0.95);
    pop(zoom, t, wAt('hook', 'tardigrade') + 0.3);
    pop(inSpace, t, wAt('hook', 'in') - 0.05, 1e9, { from: 2.5 });
  };
});

// --- RED CORNER: Dave ---
panel(TOP, PAGE.red, PAGE.r1, (g) => {
  rays(g, 330, 470, 36, '#e0301e', '#f25a40');
  el('rect', { x: 0, y: 0, width: 1000, height: 770, fill: DOT_INK, opacity: 0.12 }, g);
  const dave = makeDave(g, { suit: true });
  const lab = box(g, 26, 26, 'RED CORNER', { size: 50, fill: '#ffe14d' });
  const tags = [
    [box(g, 560, 220, 'CMDR. DAVE', { size: 54, fill: '#fff', rot: -3 }), wAt('red', 'commander')],
    [box(g, 560, 360, 'TRAINING: 10 YRS ✓', { size: 44, fill: '#9ef0a6', rot: 2 }), wAt('red', 'ten')],
    [box(g, 560, 480, 'SUIT: $ MILLIONS ✓', { size: 44, fill: '#9ad8ff', rot: -2 }), wAt('red', 'suit')],
  ];
  return (t) => {
    pop(lab, t, PAGE.red + 0.1);
    tags.forEach(([b, a]) => pop(b, t, a - 0.05));
    const fx = spring(t - wAt('red', 'commander'), 12, 6);
    place(dave.root, 300, 800 + Math.sin(t * 5) * 6, 1.05);
    dave.setArms(lerp(14, 150, fx), lerp(-14, -150, fx));
    dave.look(4, 0); dave.brow(-16);
    dave.mouth.setAttribute('d', 'M-30 40 Q0 66 30 40');
  };
});
// --- BLUE CORNER: empty, then the tardigrade under the lens ---
panel(BOT, PAGE.red, PAGE.blue, (g) => {
  rays(g, 500, 400, 36, '#2357c9', '#2f6fe0');
  el('rect', { x: 0, y: 0, width: 1000, height: 770, fill: DOT_INK, opacity: 0.12 }, g);
  const lab = box(g, 26, 26, 'BLUE CORNER', { size: 50, fill: '#ffe14d' });
  const q = el('g', {}, g); txt(q, 500, 520, '?', 300, '#fff', { sw: 12 }); q.dataset.cx = 500; q.dataset.cy = 420;
  return (t) => { pop(lab, t, PAGE.red + 0.1); pop(q, t, PAGE.red + 0.3); };
});
panel(BOT, PAGE.blue, PAGE.r1, (g) => {
  rays(g, 340, 400, 36, '#2357c9', '#2f6fe0');
  el('rect', { x: 0, y: 0, width: 1000, height: 770, fill: DOT_INK, opacity: 0.12 }, g);
  const lens = el('g', {}, g);
  el('circle', { cx: 340, cy: 420, r: 290, fill: '#bfe6ff', ...ink(10) }, lens);
  el('circle', { cx: 340, cy: 420, r: 290, fill: DOT_W, opacity: 0.5 }, lens);
  const tg = makeTardi(lens);
  const lab = box(g, 26, 26, 'BLUE CORNER', { size: 50, fill: '#ffe14d' });
  const tags = [
    [box(g, 650, 200, 'LENGTH: 0.5 MM', { size: 44, fill: '#fff', rot: 3 }), wAt('blue', 'half')],
    [box(g, 650, 330, 'GUMMY BEAR? ✓', { size: 44, fill: '#ffb3d1', rot: -2 }), wAt('blue', 'gummy')],
    [box(g, 650, 460, 'LEGS: 8 ✓', { size: 44, fill: '#9ef0a6', rot: 2 }), wAt('blue', 'eight')],
  ];
  const actual = el('g', {}, g);
  txt(actual, 760, 650, 'ACTUAL SIZE →', 40, '#fff', { sw: 6 });
  el('circle', { cx: 900, cy: 636, r: 3, fill: '#fff', stroke: INK, 'stroke-width': 1.5 }, actual);
  actual.dataset.cx = 800; actual.dataset.cy = 640;
  return (t) => {
    pop(lab, t, PAGE.blue + 0.1);
    pop(lens, t, wAt('blue', 'tardigrade') - 0.1, 1e9, { cx: 340, cy: 420 });
    tg.anim(t); place(tg.root, 340, 540 + Math.abs(Math.sin(t * 5)) * -10, 0.95);
    tags.forEach(([b, a]) => pop(b, t, a - 0.05));
    pop(actual, t, wAt('blue', 'millimeter'));
  };
});

// --- ROUND 1: vacuum ---
panel(TOP, PAGE.r1, PAGE.r2, (g) => {
  space(g, 1000, 770, 3);
  el('circle', { cx: 500, cy: 1700, r: 1050, fill: '#2f7fe0', ...ink(8) }, g);
  el('circle', { cx: 500, cy: 1700, r: 1050, fill: DOT_INK, opacity: 0.25 }, g);
  const dave = makeDave(g, { suit: false });
  const lab = box(g, 26, 26, 'ROUND 1: NO SUIT', { size: 50, fill: '#ffe14d' });
  const fw = el('g', {}, g); txt(fw, 760, 200, 'FWOOSH!', 110, '#9ad8ff', { rot: 8, sw: 10 }); fw.dataset.cx = 760; fw.dataset.cy = 170;
  const sec = box(g, 700, 300, '15 SEC', { size: 70, fill: '#fff', rot: -5 });
  const sign = el('g', {}, g);
  el('rect', { x: -8, y: 0, width: 16, height: 150, fill: '#8a5a32', ...ink(4) }, sign);
  el('rect', { x: -130, y: -120, width: 260, height: 130, fill: '#fff', ...ink(6) }, sign);
  txt(sign, 0, -60, 'SUIT', 56, INK, { sw: 0 }); txt(sign, 0, -10, 'PLEASE?', 46, '#e0201b', { sw: 0 });
  return (t) => {
    pop(lab, t, PAGE.r1 + 0.1);
    pop(fw, t, wAt('r1', 'vacuum') - 0.05, 1e9, { from: 2 });
    pop(sec, t, wAt('r1b', 'fifteen') - 0.05);
    const asks = t >= wAt('r1b', 'suit') - 0.15;
    place(dave.root, 330, 820 + Math.sin(t * 1.8) * 16, 0.95, Math.sin(t * 1.1) * 8);
    dave.cheeks.setAttribute('display', t > wAt('r1', 'vacuum') ? 'inline' : 'none');
    dave.mouth.setAttribute('d', t > wAt('r1', 'vacuum') ? 'M-14 52 L14 52' : 'M-26 50 Q0 30 26 50');
    dave.look(Math.sin(t * 3) * 5, -4, 1.15); dave.brow(12);
    const ak = spring(t - (wAt('r1b', 'suit') - 0.15), 14, 7);
    dave.setArms(40 + Math.sin(t * 7) * 20, asks ? lerp(-40, -170, ak) : -40 - Math.sin(t * 7) * 20);
    if (asks) {
      sign.removeAttribute('display');
      const r = (8 + Math.sin(t * 1.1) * 8) * Math.PI / 180, s = 0.95;
      const hx = 330 + (112 * Math.cos(r) - (-375 - 180) * Math.sin(r)) * s, hy = 820 + Math.sin(t * 1.8) * 16 + (112 * Math.sin(r) + (-375 - 180) * Math.cos(r)) * s;
      sign.setAttribute('transform', `translate(${hx},${hy - 40}) rotate(${Math.sin(t * 4) * 6}) scale(${lerp(0.3, 1, ak)})`);
    } else sign.setAttribute('display', 'none');
  };
});
panel(BOT, PAGE.r1, PAGE.r2, (g) => {
  space(g, 1000, 770, 4);
  const lab = box(g, 26, 26, 'MEANWHILE...', { size: 50, fill: '#ffe14d' });
  const tg = makeTardi(g);
  const tun = box(g, 600, 200, 'TUN MODE ✓', { size: 54, fill: '#9ef0a6', rot: 4 });
  const z = el('g', {}, g);
  const zs = ['Z', 'z', 'Z'].map((c, i) => txt(z, 0, 0, c, 70 - i * 14, '#fff', { sw: 7 }));
  return (t) => {
    pop(lab, t, PAGE.r1 + 0.1);
    const ck = clamp01((t - wAt('r1c', 'dries')) / 0.9);
    tg.curl(ck);
    tg.anim(t, { wig: 1 - ck });
    const sq = +tg.root.dataset.sq || 1;
    tg.root.setAttribute('transform', `translate(500,${560 + Math.sin(t * 1.5) * 14}) rotate(${Math.sin(t * 0.9) * 6 + (ck >= 1 ? (t - wAt('r1c', 'dries') - 0.9) * 20 : 0)},0,-100) scale(${0.95 * (2 - sq)},${0.95 * sq})`);
    pop(tun, t, wAt('r1c', 'ball'));
    const tz = t - wAt('r1c', 'waits') + 0.1;
    z.setAttribute('display', tz > 0 ? 'inline' : 'none');
    zs.forEach((e, i) => { const u = ((tz * 0.6 + i / 3) % 1); e.setAttribute('x', 680 + u * 80 + i * 20); e.setAttribute('y', 470 - u * 220); e.setAttribute('opacity', Math.sin(u * Math.PI)); });
  };
});

// --- ROUND 2: radiation ---
let barTop = null;
panel(TOP, PAGE.r2, PAGE.r3, (g) => {
  rays(g, 330, 450, 40, '#2fb85a', '#5fd36f');
  el('rect', { x: 0, y: 0, width: 1000, height: 770, fill: DOT_Y, opacity: 0.35 }, g);
  const dave = makeDave(g, { suit: true });
  const lab = box(g, 26, 26, 'ROUND 2: RADIATION', { size: 50, fill: '#ffe14d' });
  // small dose meter for the human
  const meter = el('g', {}, g);
  el('rect', { x: 640, y: 560, width: 80, height: 120, fill: '#fff', ...ink(6) }, meter);
  const fill = el('rect', { x: 646, y: 674, width: 68, height: 0, fill: '#e0201b' }, meter);
  txt(meter, 680, 730, 'HUMAN: 5 GY', 44, '#fff', { sw: 7 });
  const yikes = el('g', {}, g); txt(yikes, 620, 230, 'YIKES!', 110, '#ffe14d', { rot: 10, sw: 10 }); yikes.dataset.cx = 620; yikes.dataset.cy = 200;
  const drops = [0, 1, 2].map((i) => el('path', { d: 'M0 -18 Q12 0 0 10 Q-12 0 0 -18Z', fill: '#9ad8ff', ...ink(3) }, g));
  return (t) => {
    pop(lab, t, PAGE.r2 + 0.1);
    pop(meter, t, wAt('r2', 'five') - 0.1, 1e9, { cx: 680, cy: 640 });
    fill.setAttribute('height', 100 * ease((t - wAt('r2', 'five')) / 0.4)); fill.setAttribute('y', 674 - 100 * ease((t - wAt('r2', 'five')) / 0.4));
    pop(yikes, t, wAt('r2', 'deadly'), 1e9, { from: 2.5 });
    const shake = t > wAt('r2', 'deadly') ? Math.sin(t * 60) * 4 : 0;
    place(dave.root, 330 + shake, 800, 1.0);
    dave.setArms(30, -30); dave.look(10, 0, 1.2); dave.brow(14);
    dave.mouth.setAttribute('d', 'M-30 50 Q-15 40 0 50 Q15 60 30 50');
    drops.forEach((d, i) => { const u = (t * 1.2 + i / 3) % 1; d.setAttribute('transform', `translate(${330 + (i - 1) * 120},${330 + u * 90})`); d.setAttribute('opacity', 1 - u); });
  };
});
panel(BOT, PAGE.r2, PAGE.r3, (g) => {
  rays(g, 400, 450, 40, '#2fb85a', '#5fd36f');
  el('rect', { x: 0, y: 0, width: 1000, height: 770, fill: DOT_Y, opacity: 0.35 }, g);
  const tg = makeTardi(g); tg.shades.setAttribute('display', 'inline');
  const lab = box(g, 26, 26, 'THE TARDIGRADE', { size: 50, fill: '#ffe14d' });
  return (t) => {
    pop(lab, t, PAGE.r2 + 0.1);
    tg.anim(t, { wig: 0.4 });
    tg.root.setAttribute('transform', `translate(380,${600 + Math.sin(t * 2) * 6}) rotate(-4) scale(0.9)`);
  };
});
{ // the tardigrade's dose bar breaks out of its panel and shoots off the top of the page
  const over = $('over');
  const g = el('g', {}, over);
  const bar = el('rect', { x: 800, y: 1800, width: 120, height: 0, fill: '#e0201b', ...ink(8) }, g);
  const dots = el('rect', { x: 800, y: 1800, width: 120, height: 0, fill: DOT_INK, opacity: 0.3 }, g);
  const lbl = el('g', {}, g); txt(lbl, 860, 0, '5,000 GY ✓', 64, '#ffe14d', { sw: 9 });
  const lbl2 = el('g', {}, g); txt(lbl2, 600, 1520, '1,000× MORE!', 70, '#fff', { rot: -6, sw: 9 }); lbl2.dataset.cx = 600; lbl2.dataset.cy = 1500;
  barTop = (t) => {
    const a = wAt('r2', 'takes') - 0.05;
    if (t < a || t >= PAGE.r3) { g.setAttribute('display', 'none'); return; }
    g.removeAttribute('display');
    const k = ease((t - a) / 0.8), top = lerp(1800, -60, k);
    for (const r of [bar, dots]) { r.setAttribute('y', top); r.setAttribute('height', 1800 - top); }
    lbl.setAttribute('transform', `translate(${-150},${Math.max(top, 1180) + 70})`);
    pop(lbl2, t, wAt('r2', 'thousand') + 0.3, 1e9, { from: 2 });
  };
}

// --- ROUND 3: cold ---
panel(TOP, PAGE.r3, PAGE.real, (g) => {
  rays(g, 400, 450, 40, '#7fd0f5', '#a8e2fa');
  el('rect', { x: 0, y: 0, width: 1000, height: 770, fill: DOT_W, opacity: 0.4 }, g);
  const dave = makeDave(g, { suit: true });
  const ice = el('g', {}, g);
  el('rect', { x: 130, y: 120, width: 420, height: 640, rx: 26, fill: '#d6f3ff', opacity: 0.55, ...ink(8) }, ice);
  el('path', { d: 'M170 170 L250 170 M170 200 L210 200 M480 680 L520 600', stroke: '#fff', 'stroke-width': 12, 'stroke-linecap': 'round' }, ice);
  const lab = box(g, 26, 26, 'ROUND 3: COLD', { size: 50, fill: '#ffe14d' });
  const kr = el('g', {}, g); txt(kr, 780, 230, 'KRSSH!', 110, '#fff', { rot: -8, sw: 10 }); kr.dataset.cx = 780; kr.dataset.cy = 200;
  const temp = box(g, 600, 380, '−272°C', { size: 96, fill: '#fff', color: '#2357c9', rot: 3 });
  const q = bubble(g, 760, 600, 220, 150, '?!', 90, 560, 520);
  return (t) => {
    pop(lab, t, PAGE.r3 + 0.1);
    const fz = wAt('r3', 'minus');
    pop(kr, t, fz, 1e9, { from: 2.2 });
    pop(ice, t, fz + 0.05, 1e9, { cx: 340, cy: 440, from: 1.3 });
    pop(temp, t, wAt('r3', 'seventy') - 0.1);
    place(dave.root, 340, 790, 0.95);
    dave.setArms(20, -20);
    const blink = Math.floor(t * 3) % 4 === 0 && t > fz + 0.6;
    dave.look(0, 0, blink ? 0.1 : 1); dave.brow(t > fz ? 10 : -6);
    dave.mouth.setAttribute('d', t > fz ? 'M-24 50 L24 50' : 'M-26 44 Q0 62 26 44');
    pop(q, t, wAt('r3', 'questions') - 0.1);
  };
});
panel(BOT, PAGE.r3, PAGE.real, (g) => {
  rays(g, 500, 450, 40, '#7fd0f5', '#a8e2fa');
  el('rect', { x: 0, y: 0, width: 1000, height: 770, fill: DOT_W, opacity: 0.4 }, g);
  const tg = makeTardi(g); tg.curl(1);
  const lab = box(g, 26, 26, 'THE TARDIGRADE', { size: 50, fill: '#ffe14d' });
  const ok = box(g, 560, 200, 'SURVIVES ✓', { size: 60, fill: '#9ef0a6', rot: -4 });
  const flakes = Array.from({ length: 24 }, (_, i) => el('circle', { r: 5 + hash(i, 2) * 6, fill: '#fff', ...ink(3) }, g));
  return (t) => {
    pop(lab, t, PAGE.r3 + 0.1);
    tg.root.setAttribute('transform', `translate(400,${640}) rotate(${Math.sin(t * 2) * 3},0,-100) scale(1.1)`);
    pop(ok, t, wAt('r3', 'degrees'));
    flakes.forEach((f, i) => { const u = (t * (0.15 + hash(i) * 0.1) + hash(i, 5)) % 1; f.setAttribute('cx', hash(i, 7) * 1000 + Math.sin(t + i) * 20); f.setAttribute('cy', u * 800 - 20); });
  };
});

// --- REAL LIFE splash ---
panel(FULL, PAGE.real, PAGE.final, (g) => {
  space(g, 1000, 1746, 9);
  const earth = el('g', {}, g);
  el('circle', { cx: 500, cy: 2900, r: 1500, fill: '#2f7fe0', ...ink(10) }, earth);
  el('path', { d: 'M100 1500 Q250 1430 420 1470 Q520 1500 480 1560 Q300 1620 120 1600Z M640 1450 Q800 1420 900 1480 Q860 1540 700 1530Z', fill: '#4cc05a', ...ink(7) }, earth);
  el('circle', { cx: 500, cy: 2900, r: 1500, fill: DOT_INK, opacity: 0.22 }, earth);
  const lab = box(g, 26, 26, 'REAL LIFE', { size: 60, fill: '#ffe14d' });
  const when = box(g, 26, 130, 'SEPT 2007 · ESA FOTON-M3', { size: 44, fill: '#fff' });
  const cap = el('g', {}, g);
  for (const s of [-1, 1]) { el('rect', { x: s > 0 ? 210 : -470, y: -40, width: 260, height: 80, fill: '#2357c9', ...ink(6) }, cap); for (let i = 1; i < 4; i++) el('path', { d: `M${(s > 0 ? 210 : -470) + i * 65} -40 v80`, stroke: '#9ad8ff', 'stroke-width': 4 }, cap); }
  el('circle', { cx: 0, cy: 0, r: 200, fill: '#c9ced8', ...ink(9) }, cap);
  el('path', { d: 'M60 -180 Q190 -80 170 90 L200 0 Q200 -150 60 -180Z', fill: DOT_INK, opacity: 0.35 }, cap);
  el('rect', { x: -70, y: -60, width: 140, height: 90, rx: 12, fill: '#5a6275', ...ink(6) }, cap);
  const riders = [[-120, -170, -25], [20, -205, 2], [150, -150, 30]].map(([x, y, r], i) => { const tg = makeTardi(cap); return { tg, x, y, r, i }; });
  const out = el('g', {}, g); txt(out, 760, 420, 'OUTSIDE!', 96, '#ffe14d', { rot: 8, sw: 10 }); out.dataset.cx = 760; out.dataset.cy = 390;
  const alive = el('g', {}, g); burst(alive, 500, 1150, 120, 230, 14, '#ffe14d'); txt(alive, 500, 1190, 'ALIVE!', 140, '#e0201b', { rot: -6, sw: 10 }); alive.dataset.cx = 500; alive.dataset.cy = 1150;
  const src = el('g', {}, g);
  el('rect', { x: 30, y: 1500, width: 940, height: 210, fill: '#fff', ...ink(6) }, src);
  const lines = ['SOURCES: Jönsson et al., Current Biology 2008 (space exposure)', 'Horikawa et al. 2006 (5,000 Gy) · NASA 1965 vacuum-chamber', 'accident (~15 s awake) · tun survival near −272 °C, few minutes'];
  lines.forEach((s, i) => { const e = el('text', { x: 54, y: 1556 + i * 54, 'font-family': 'Inter', 'font-weight': 800, 'font-size': 27, fill: INK }, src); e.textContent = s; });
  return (t) => {
    pop(lab, t, PAGE.real + 0.1); pop(when, t, wAt('real', 'twenty'));
    const cx = 500 + Math.sin(t * 0.5) * 30, cy = 610 + Math.sin(t * 0.8) * 20;
    cap.setAttribute('transform', `translate(${cx},${cy}) rotate(${Math.sin(t * 0.4) * 8 - 6})`);
    riders.forEach(({ tg, x, y, r, i }) => { tg.anim(t + i); tg.root.setAttribute('transform', `translate(${x},${y}) rotate(${r}) scale(0.28)`); });
    pop(out, t, wAt('real', 'outside') - 0.05, 1e9, { from: 2 });
    pop(alive, t, wAt('real', 'alive') - 0.05, 1e9, { from: 3 });
    pop(src, t, wAt('real', 'tardigrades'), 1e9, { cx: 500, cy: 1600, from: 0.9 });
  };
});

// --- FINAL ---
panel(TOP, PAGE.final, PAGE.end, (g) => {
  rays(g, 500, 400, 40, '#ffd23f', '#ffe680');
  el('rect', { x: 0, y: 0, width: 1000, height: 770, fill: DOT_INK, opacity: 0.1 }, g);
  const lab = box(g, 26, 26, 'FINAL SCORE', { size: 50, fill: '#fff' });
  const sc = el('g', {}, g);
  el('rect', { x: 120, y: 170, width: 760, height: 420, fill: '#fff', ...ink(10) }, sc);
  txt(sc, 500, 330, 'TARDIGRADE  3', 120, '#2357c9', { sw: 0 });
  txt(sc, 500, 480, 'DAVE  0', 120, '#e0201b', { sw: 0 });
  sc.dataset.cx = 500; sc.dataset.cy = 380;
  const und = box(g, 500, 610, 'UNDEFEATED!', { size: 64, fill: '#e0201b', color: '#fff', rot: -4, anchor: 'middle' });
  return (t) => { pop(lab, t, PAGE.final + 0.1); pop(sc, t, wAt('final', 'tardigrade') - 0.1, 1e9, { from: 1.6 }); pop(und, t, wAt('final', 'oh')); };
});
panel(BOT, PAGE.final, PAGE.end, (g) => {
  rays(g, 500, 450, 36, '#2357c9', '#2f6fe0');
  const dave = makeDave(g, { suit: true });
  const tg = makeTardi(g);
  const sb = bubble(g, 760, 170, 380, 190, 'NOT TAKING IT OFF.', 48, 560, 300);
  return (t) => {
    place(dave.root, 420, 800, 0.98);
    dave.setArms(-70 + Math.sin(t * 2) * 4, 70 - Math.sin(t * 2) * 4);  // hugging himself
    dave.look(-6, 0); dave.brow(-4);
    dave.mouth.setAttribute('d', 'M-26 50 Q0 38 26 50');
    tg.anim(t); tg.root.setAttribute('transform', `translate(450,${185 + Math.abs(Math.sin(t * 4)) * -12}) scale(0.18)`);
    pop(sb, t, wAt('final', 'keeping') - 0.1);
  };
});

// ---------- paper grain ----------
{
  const c = $('grain'), x = c.getContext('2d'), img = x.createImageData(540, 960);
  for (let i = 0; i < img.data.length; i += 4) { const v = 200 + hash(i, 77) * 55; img.data.set([v, v * 0.98, v * 0.93, 255], i); }
  x.putImageData(img, 0, 0);
}

const captions = makeCaptions($('captions'), TL, { maxWords: 3, maxChars: 14 });
window.renderAt = (t) => {
  for (const p of panels) {
    const on = t >= p.a && t < p.b;
    p.outer.setAttribute('display', on ? 'inline' : 'none');
    if (!on) continue;
    const dt = t - p.a, k = spring(dt, 20, 9), cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    p.outer.setAttribute('transform', `translate(${cx},${cy}) rotate(${lerp(-4, 0, k)}) scale(${lerp(1.18, 1, k)}) translate(${-cx},${-cy})`);
    p.flash.setAttribute('opacity', dt < 0.18 ? 0.85 * (1 - dt / 0.18) : 0);
    p.update(t);
  }
  barTop(t);
  captions(t);
};
window.DURATION = DURATION;
const cuts = [PAGE.red, PAGE.blue, PAGE.r1, PAGE.r2, PAGE.r3, PAGE.real, PAGE.final];
window.SFX = [
  ...cuts.map((c) => ({ t: c - 0.2, type: 'whoosh', dur: 0.3, gain: 0.4 })),
  ...cuts.map((c) => ({ t: c, type: 'thump', f: 90, gain: 0.7 })),
  ...['r1', 'r2', 'r3'].flatMap((id) => [{ t: wAt(id, 'round'), type: 'chime', f: 1046, gain: 0.9 }, { t: wAt(id, 'round') + 0.18, type: 'chime', f: 1046, gain: 0.8 }]),
  { t: wAt('hook', 'astronaut'), type: 'thump', f: 55, gain: 1.2 },
  { t: wAt('r1', 'vacuum') - 0.1, type: 'whoosh', dur: 1.2, gain: 0.7 },
  { t: wAt('r1c', 'dries'), type: 'scrape', dur: 0.8, gain: 0.4 },
  { t: wAt('r2', 'deadly'), type: 'crackle', dur: 1.2, gain: 0.6 },
  { t: wAt('r2', 'takes'), type: 'swell', dur: 0.8, gain: 0.8 }, { t: wAt('r2', 'thousand') + 0.3, type: 'thump', f: 50, gain: 1.4 },
  { t: wAt('r3', 'minus'), type: 'crackle', dur: 0.7, gain: 0.8 }, { t: wAt('r3', 'minus'), type: 'thump', f: 70, gain: 1.0 },
  { t: wAt('real', 'alive') - 0.05, type: 'thump', f: 55, gain: 1.4 }, { t: wAt('real', 'alive'), type: 'chime', f: 1318, gain: 0.8 },
  { t: wAt('final', 'tardigrade') - 0.1, type: 'chime', f: 1568, gain: 0.8 },
];
window.MUSIC = { style: 'beat', bpm: 112, roots: [49, 41.2, 55, 36.71], gain: 0.8 };
await document.fonts.load('80px Bangers');
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
