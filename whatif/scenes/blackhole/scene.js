// "What if you fell into a black hole?" (whiteboard doodle style)
// Every line is a marker stroke revealed with stroke-dashoffset, text is wiped on, and a hand
// holding a marker follows the pen tip. The camera pans along one long whiteboard.
import { makeCaptions } from '/lib/captions.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
const K = '#1d1d1f', RED = '#e23b3b', BLUE = '#2f6fd6', ORANGE = '#f08a24', GREEN = '#2fa35a', GRAY = '#9a9aa2';

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/blackhole/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
await document.fonts.load('80px Hand');

// ---------- board + sections ----------
const world = $('world');
const SEC = [0, L.pick.start - 0.1, L.small.start - 0.1, L.big.start - 0.1, L.cross.start - 0.1, L.friend.start - 0.1, L.real.start - 0.1, L.end.start - 0.1];
const SX = 1300;
el('rect', { x: -1000, y: -1000, width: SX * 9 + 2000, height: 4000, fill: '#fcfcf9' }, world);
for (let i = 0; i < 26; i++) el('ellipse', { cx: hash(i, 1) * SX * 8, cy: hash(i, 2) * 1900, rx: 120 + hash(i, 3) * 260, ry: 40 + hash(i, 4) * 90, fill: '#8a8a96', opacity: 0.045, filter: 'url(#blurSm)' }, world);
const secs = SEC.map((_, i) => el('g', { transform: `translate(${i * SX},0)` }, world));

// ---------- rough marker geometry ----------
let seed = 1;
const jit = (a) => (hash(seed++, 77) - 0.5) * 2 * a;
function crPath(pts, closed = false) {
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${P[1][0].toFixed(1)} ${P[1][1].toFixed(1)}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}
const line = (x1, y1, x2, y2, j = 4) => { const mx = (x1 + x2) / 2 + jit(j), my = (y1 + y2) / 2 + jit(j); return crPath([[x1, y1], [mx, my], [x2 + jit(1.5), y2 + jit(1.5)]]); };
function circ(cx, cy, r, { ry = r, over = 0.35, a0 = -2.2, n = 18 } = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI * 2 + over), k = 1 + jit(0.025) + (i / n) * 0.03; pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * ry * k]); }
  return crPath(pts);
}
function arrow(x1, y1, x2, y2, h = 34) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = (s) => x2 - Math.cos(a + s) * h, hy = (s) => y2 - Math.sin(a + s) * h;
  return `${line(x1, y1, x2, y2)} M${hx(0.5)} ${hy(0.5)} L${x2} ${y2} L${hx(-0.5)} ${hy(-0.5)}`;
}
// stick figure, origin at the feet, 'up' angle in degrees (0 = upright)
function stick(x, y, s = 1, up = 0) {
  const r = (up * Math.PI) / 180, R = (px, py) => [x + (px * Math.cos(r) - py * Math.sin(r)) * s, y + (px * Math.sin(r) + py * Math.cos(r)) * s];
  const seg = (a, b) => { const [x1, y1] = R(...a), [x2, y2] = R(...b); return line(x1, y1, x2, y2, 2); };
  const [hx, hy] = R(0, -150);
  return [circ(hx, hy, 26 * s, { n: 10 }), seg([0, -124], [0, -50]), seg([0, -105], [-42, -70]), seg([0, -105], [42, -72]), seg([0, -50], [-30, 0]), seg([0, -50], [30, 0])].join(' ');
}

// ---------- drawing schedule ----------
const items = [];
function stroke(sec, d, t0, dur, { color = K, w = 9, fill = null, fillAt = null, op = 1 } = {}) {
  const p = el('path', { d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: op }, secs[sec]);
  const it = { kind: 'path', el: p, t0, dur, sec };
  if (fill) { it.fillEl = el('path', { d, fill, stroke: 'none', opacity: 0 }, secs[sec]); secs[sec].insertBefore(it.fillEl, p); it.fillAt = fillAt ?? t0 + dur; }
  items.push(it); return it;
}
function write(sec, x, y, s, t0, dur, { size = 80, color = K, anchor = 'middle' } = {}) {
  const id = 'c' + items.length;
  const cp = el('clipPath', { id }, $('defs'));
  const r = el('rect', { x: 0, y: 0, width: 0, height: 0 }, cp);
  const g = el('g', { 'clip-path': `url(#${id})` }, secs[sec]);
  const tx = el('text', { x, y, 'font-family': 'Hand', 'font-size': size, fill: color, 'text-anchor': anchor }, g);
  tx.textContent = s;
  const it = { kind: 'text', el: g, tx, rect: r, t0, dur, sec };
  items.push(it); return it;
}
const W = (id, w) => wAt(id, w);

// S0 hook
const s0 = 0;
write(s0, 540, 250, 'What if you fell into a', 0.0, 0.5, { size: 88 });
const bh0 = stroke(s0, circ(540, 780, 210), 0.15, 0.45, { fill: K, fillAt: 0.6 });
stroke(s0, circ(540, 780, 360, { ry: 80, a0: 0.2 }), 0.65, 0.35, { color: ORANGE, w: 14 });
write(s0, 540, 420, 'BLACK HOLE?', W('hook', 'black') - 0.1, 0.4, { size: 150, color: RED });
const faller = stroke(s0, stick(860, 560, 0.8, 140), 1.0, 0.35);

// S1 pick
write(1, 540, 230, 'Pick your black hole:', SEC[1] + 0.25, 0.6, { size: 92 });
stroke(1, circ(270, 620, 70), W('pick', 'black') - 0.1, 0.3, { fill: K });
stroke(1, circ(740, 640, 210), W('pick', 'hole') - 0.05, 0.4, { fill: K });
write(1, 270, 800, 'small', W('pick', 'hole') + 0.2, 0.3, { size: 72, color: BLUE });
write(1, 740, 950, 'GIANT', W('pick', 'because'), 0.35, { size: 84, color: BLUE });
write(1, 540, 1120, 'size matters!', W('pick', 'size') - 0.05, 0.5, { size: 96, color: RED });
stroke(1, line(330, 1140, 750, 1134), W('pick', 'matters'), 0.25, { color: RED, w: 8 });

// S2 small: spaghettification
stroke(2, circ(540, 260, 95), SEC[2] + 0.3, 0.4, { fill: K });
stroke(2, circ(540, 260, 150, { ry: 34, a0: 0.2 }), SEC[2] + 0.75, 0.3, { color: ORANGE, w: 12 });
write(2, 560, 110, '~ as wide as a city', W('small', 'city') - 0.2, 0.55, { size: 66, color: BLUE, anchor: 'start' });
stroke(2, `${line(700, 140, 720, 120, 1)}`, W('small', 'city') - 0.2, 0.05, { color: BLUE, w: 0 });
const person = stroke(2, stick(540, 520, 1.2, 180), W('small', 'gravity') - 0.15, 0.45);
const footArrow = stroke(2, arrow(640, 640, 640, 420, 40), W('small', 'feet') - 0.1, 0.3, { color: RED, w: 14 });
write(2, 690, 540, 'STRONG pull', W('small', 'feet') + 0.15, 0.4, { size: 64, color: RED, anchor: 'start' });
const headArrow = stroke(2, arrow(440, 760, 440, 700, 24), W('small', 'head') - 0.1, 0.2, { color: RED, w: 7 });
write(2, 400, 790, 'weak', W('small', 'head') + 0.05, 0.25, { size: 52, color: RED, anchor: 'end' });
// the noodle version
const noodlePts = []; for (let i = 0; i <= 26; i++) { const y = lerp(370, 1110, i / 26); noodlePts.push([540 + Math.sin(i * 1.3) * 26, y]); }
const noodle = stroke(2, `${crPath(noodlePts)} ${circ(540, 1140, 26, { n: 10 })}`, W('spag', 'stretched'), 0.7, { w: 11 });
const fork = stroke(2, `${line(800, 1100, 800, 860, 2)} M770 860 L770 800 M790 860 L790 795 M810 860 L810 795 M830 860 L830 800 M770 860 Q800 880 830 860`, W('spag', 'noodle') - 0.1, 0.4, { color: GRAY, w: 8 });
write(2, 540, 1460, 'SPAGHETTIFICATION', W('spag', 'spaghettification') - 0.05, 0.75, { size: 104, color: RED });
stroke(2, line(110, 1490, 970, 1484), W('spag', 'spaghettification') + 0.7, 0.3, { color: RED, w: 8 });

// S3 giant
stroke(3, circ(540, 600, 330), SEC[3] + 0.3, 0.6, { fill: K, fillAt: SEC[3] + 0.95 });
stroke(3, circ(540, 600, 470, { ry: 90, a0: 0.2 }), SEC[3] + 1.0, 0.4, { color: ORANGE, w: 16 });
const galPts = []; for (let i = 0; i <= 40; i++) { const a = i * 0.32, r = 10 + i * 4.6; galPts.push([540 + Math.cos(a) * r, 1560 + Math.sin(a) * r * 0.55]); }
const galPts2 = galPts.map(([x, y]) => [1080 - x, 3120 - y]);
stroke(3, `${crPath(galPts)} ${crPath(galPts2)}`, W('big', 'middle') - 0.1, 0.6, { color: BLUE, w: 7 });
stroke(3, arrow(800, 1430, 575, 1548, 30), W('big', 'galaxy') - 0.05, 0.3, { color: RED, w: 9 });
write(3, 1040, 1400, 'it lives here', W('big', 'galaxy') + 0.2, 0.4, { size: 60, color: RED, anchor: 'end' });
write(3, 540, 1100, '= 4,000,000 Suns', W('big', 'four') - 0.05, 0.6, { size: 104, color: RED });

// S4 crossing the event horizon (dark region below the curve)
const hor = [[-40, 760], [270, 690], [540, 665], [810, 690], [1120, 760]];
const horD = crPath(hor);
stroke(4, `${horD} L1120 1170 L-40 1170 Z`, SEC[4] + 0.3, 0.01, { w: 0, fill: '#2a2a33', fillAt: SEC[4] + 0.45 });
stroke(4, horD, SEC[4] + 0.25, 0.5, { color: ORANGE, w: 12 });
write(4, 540, 630, 'EVENT HORIZON', W('cross', 'event') - 0.05, 0.6, { size: 84, color: ORANGE });
const fallerG = el('g', {}, secs[4]);
const you4 = stroke(4, stick(540, 400, 1, 0), W('cross', 'cross') - 0.1, 0.35);
fallerG.appendChild(you4.el);
const bub = stroke(4, `${circ(800, 330, 170, { ry: 90 })} M700 400 L640 470 L740 410`, W('cross', 'feel'), 0.35, { w: 7 });
write(4, 800, 350, '...nothing?', W('cross', 'nothing') - 0.05, 0.4, { size: 66 });

// S5 the friend's view: you slow down, freeze and fade at the edge
const edge = [[880, 160], [850, 420], [840, 660], [850, 900], [880, 1170]];
stroke(5, `${crPath(edge)} L1200 1170 L1200 160 Z`, SEC[5] + 0.2, 0.01, { w: 0, fill: '#2a2a33', fillAt: SEC[5] + 0.3 });
stroke(5, crPath(edge), SEC[5] + 0.15, 0.4, { color: ORANGE, w: 12 });
write(5, 60, 220, 'what your friend sees:', SEC[5] + 0.3, 0.7, { size: 68, color: BLUE, anchor: 'start' });
stroke(5, `${stick(150, 1100, 1.1, 0)} ${line(196, 950, 290, 905, 1)} ${line(196, 975, 296, 930, 1)} ${line(290, 905, 296, 930, 1)}`, W('friend', 'friend') - 0.1, 0.5);
const copyX = [380, 560, 680, 750, 795, 818, 830, 836];
const copies = copyX.map((x, i) => stroke(5, stick(x, 760, 0.85, 0), lerp(W('friend', 'sees'), W('friend', 'freeze') + 0.1, i / (copyX.length - 1)), 0.22, { w: 8 }));
write(5, 560, 420, 'FROZEN?!', W('friend', 'freeze'), 0.4, { size: 110, color: RED });
const fadeT = W('friend', 'fading');
write(5, 560, 1080, 'fading...', fadeT - 0.05, 0.5, { size: 74, color: GRAY });

// S6 inside: every direction points to the centre
stroke(6, circ(540, 640, 390), SEC[6] + 0.25, 0.6, { fill: '#2a2a33', fillAt: SEC[6] + 0.85 });
write(6, 540, 190, 'INSIDE:', W('real', 'inside') - 0.05, 0.4, { size: 96, color: BLUE });
const arrowT0 = W('real', 'every') - 0.05;
for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; stroke(6, arrow(540 + Math.cos(a) * 340, 640 + Math.sin(a) * 340, 540 + Math.cos(a) * 90, 640 + Math.sin(a) * 90, 30), arrowT0 + i * 0.15, 0.17, { color: '#ffffff', w: 9 }); }
stroke(6, circ(540, 640, 18, { n: 8 }), W('real', 'center') - 0.05, 0.15, { color: RED, w: 10, fill: RED });
stroke(6, `${line(150, 1430, 400, 1430)} ${line(150, 1430, 150, 1660)} ${line(150, 1660, 400, 1660)} ${line(400, 1430, 400, 1660)} ${line(150, 1490, 400, 1490)}`, W('real', 'escaping') - 0.1, 0.5, { w: 7 });
write(6, 275, 1590, 'YESTERDAY', W('real', 'escaping') + 0.4, 0.4, { size: 50 });
write(6, 470, 1520, '= escape?', W('real', 'impossible') - 0.1, 0.5, { size: 84, color: BLUE, anchor: 'start' });
stroke(6, `${line(130, 1410, 420, 1680, 6)} ${line(420, 1410, 130, 1680, 6)}`, W('real', 'yesterday'), 0.3, { color: RED, w: 14 });

// S7 enjoy from far away
stroke(7, circ(860, 330, 50), SEC[7] + 0.2, 0.3, { fill: K });
stroke(7, circ(860, 330, 90, { ry: 22, a0: 0.2 }), SEC[7] + 0.5, 0.2, { color: ORANGE, w: 10 });
stroke(7, `${stick(200, 1060, 1.1, 0)} ${line(246, 910, 340, 865, 1)} ${line(246, 935, 346, 890, 1)} ${line(340, 865, 346, 890, 1)}`, W('end', 'just') - 0.1, 0.45);
stroke(7, Array.from({ length: 12 }, (_, i) => { const k0 = i / 12, k1 = k0 + 0.045; return `M${lerp(360, 820, k0)} ${lerp(860, 370, k0)} L${lerp(360, 820, k1)} ${lerp(860, 370, k1)}`; }).join(' '), W('end', 'look'), 0.5, { color: GRAY, w: 7 });
write(7, 690, 700, 'very far ✓', W('end', 'far') - 0.05, 0.45, { size: 76, color: GREEN });
write(7, 540, 1500, 'Follow for more', W('outro', 'follow'), 0.45, { size: 96 });
write(7, 540, 1620, 'WHAT IFS!', W('outro', 'what') - 0.05, 0.4, { size: 120, color: RED });

// ---------- measure ----------
for (const it of items) {
  if (it.kind === 'path') { it.len = it.el.getTotalLength(); it.el.setAttribute('stroke-dasharray', `${it.len + 1} ${it.len + 1}`); }
  else { const b = it.tx.getBBox(); it.bb = b; it.rect.setAttribute('x', b.x - 10); it.rect.setAttribute('y', b.y - 20); it.rect.setAttribute('height', b.height + 40); }
}
items.sort((a, b) => a.t0 - b.t0);

// ---------- the hand ----------
const hand = $('hand');
const handG = el('g', {}, hand);
{
  const g = el('g', { transform: 'rotate(-58)' }, handG);
  el('polygon', { points: '0,0 22,-9 22,9', fill: K }, g);
  el('rect', { x: 20, y: -15, width: 30, height: 30, rx: 4, fill: '#cfd2d8', stroke: '#6b6f78', 'stroke-width': 3 }, g);
  el('rect', { x: 48, y: -19, width: 250, height: 38, rx: 10, fill: '#f6f6f6', stroke: '#6b6f78', 'stroke-width': 3 }, g);
  el('rect', { x: 250, y: -19, width: 48, height: 38, rx: 10, fill: K }, g);
  const skin = '#f1c6a0', line2 = '#c99773';
  el('ellipse', { cx: 150, cy: 52, rx: 92, ry: 70, fill: skin, stroke: line2, 'stroke-width': 4 }, g);
  el('ellipse', { cx: 82, cy: 22, rx: 40, ry: 20, fill: skin, stroke: line2, 'stroke-width': 4 }, g);
  el('ellipse', { cx: 100, cy: -24, rx: 46, ry: 18, fill: skin, stroke: line2, 'stroke-width': 4 }, g);
  el('ellipse', { cx: 132, cy: 92, rx: 60, ry: 22, fill: skin, stroke: line2, 'stroke-width': 4, transform: 'rotate(-10 132 92)' }, g);
  el('rect', { x: 180, y: 40, width: 220, height: 120, rx: 40, fill: '#3a7bd5', stroke: '#2a5aa0', 'stroke-width': 4 }, g);
}
const REST = [1300, 2150];
function tipOf(it, t) {
  const k = clamp01((t - it.t0) / it.dur);
  if (it.kind === 'path') {
    const p = it.el.getPointAtLength(it.len * k), m = it.el.getCTM();
    return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f];
  }
  const m = it.tx.getCTM(), b = it.bb, x = b.x + b.width * k, y = b.y + b.height * (0.75 + 0.12 * Math.sin(k * 40));
  return [x * m.a + y * m.c + m.e, x * m.b + y * m.d + m.f];
}
function handAt(t) {
  const visible = items.filter((it) => it.len !== 0 || it.kind === 'text');
  const act = visible.filter((it) => t >= it.t0 && t <= it.t0 + it.dur).pop();
  if (act) return tipOf(act, t);
  const prev = visible.filter((it) => it.t0 + it.dur < t).pop(), next = visible.find((it) => it.t0 > t);
  const a = prev ? tipOf(prev, prev.t0 + prev.dur) : REST, b = next ? tipOf(next, next.t0) : REST;
  const ta = prev ? prev.t0 + prev.dur : 0, tb = next ? next.t0 : DURATION + 1;
  if (tb - ta < 1.4) return [lerp(a[0], b[0], ease((t - ta) / (tb - ta))), lerp(a[1], b[1], ease((t - ta) / (tb - ta)))];
  const out = ease((t - ta) / 0.5), back = ease((t - (tb - 0.5)) / 0.5);
  if (t < tb - 0.5) return [lerp(a[0], REST[0], out), lerp(a[1], REST[1], out)];
  return [lerp(REST[0], b[0], back), lerp(REST[1], b[1], back)];
}

const captions = makeCaptions($('captions'), TL, { maxWords: 3, maxChars: 16 });
window.renderAt = (t) => {
  // camera pans along the board between sections
  let cam = 0;
  SEC.forEach((s, i) => { if (i) cam += SX * ease((t - (s - 0.2)) / 0.5); });
  world.setAttribute('transform', `translate(${-cam},0)`);
  for (const it of items) {
    const k = clamp01((t - it.t0) / it.dur);
    if (it.kind === 'path') it.el.setAttribute('stroke-dashoffset', (it.len + 1) * (1 - k));
    else it.rect.setAttribute('width', k * (it.bb.width + 20));
    if (it.fillEl) it.fillEl.setAttribute('opacity', clamp01((t - it.fillAt) / 0.3));
  }
  // falling figure in the hook, crossing figure in S4, morphing figure in S2
  faller.el.setAttribute('transform', `translate(${-(t - 1) * 30},${Math.max(0, t - 1) * 60})`);
  const crossK = ease((t - (W('cross', 'edge') - 0.2)) / 1.6);
  fallerG.setAttribute('transform', `translate(0,${crossK * 430})`);
  you4.el.setAttribute('stroke', crossK > 0.62 ? '#ffffff' : K);
  const gone = clamp01((t - W('spag', 'stretched')) / 0.3);
  for (const it of [person, footArrow, headArrow]) it.el.setAttribute('opacity', 1 - gone);
  copies.forEach((c, i) => c.el.setAttribute('opacity', 1 - clamp01((t - fadeT - (copies.length - 1 - i) * 0.05) / 0.9) * (i === copies.length - 1 ? 0.85 : 0.6)));
  const [hx, hy] = handAt(t);
  handG.setAttribute('transform', `translate(${hx},${hy})`);
  captions(t);
};
window.DURATION = DURATION;
window.SFX = [
  ...SEC.slice(1).map((s) => ({ t: s - 0.2, type: 'whoosh', dur: 0.45, gain: 0.45 })),
  ...items.filter((it) => it.dur >= 0.2).map((it) => ({ t: it.t0, type: 'scrape', dur: Math.min(0.6, it.dur), gain: 0.18 })),
  { t: W('spag', 'spaghettification'), type: 'chime', f: 1046, gain: 0.7 },
  { t: W('cross', 'nothing'), type: 'chime', f: 784, gain: 0.5 },
  { t: W('friend', 'freeze'), type: 'thump', f: 70, gain: 1.0 },
  { t: W('real', 'yesterday'), type: 'thump', f: 60, gain: 1.0 },
  { t: L.hook.start + 0.1, type: 'rumble', dur: 1.8, gain: 0.7 },
];
window.MUSIC = { style: 'beat', bpm: 96, roots: [49, 41.2, 43.65, 36.71], gain: 0.7 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
