// "What if we built an elevator to space?" (blueprint style)
// A technical drawing on blueprint paper: thin white lines plotted in with stroke-dashoffset,
// dimension lines, hand-lettered notes, a CAD crosshair following the pen, and a title block.
// Sheet 2 is drawn to true scale (Earth radius 6,371 km = 55 px).
import { makeCaptions } from '/lib/captions.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
const INK = '#eaf3ff', YEL = '#ffd84a', RED = '#ff7b7b';

const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/elevator/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const W = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
await document.fonts.load('60px Arch'); await document.fonts.load('60px Mono');

// ---------- sheets ----------
const world = $('world');
const SEC = [0, L.plan.start - 0.15, L.problem.start - 0.15, L.ride.start - 0.15, L.real.start - 0.15, L.end.start - 0.15];
const TITLES = ['OVERVIEW', 'CABLE LAYOUT', 'MATERIALS', 'CLIMBER', 'HISTORY + PLANS', 'PRE-FLIGHT'];
const SX = 1300;
const secs = SEC.map((_, i) => el('g', { transform: `translate(${i * SX},0)` }, world));

// ---------- geometry ----------
const P = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
const ln = (x1, y1, x2, y2) => `M${x1} ${y1} L${x2} ${y2}`;
const circle = (cx, cy, r, a0 = -Math.PI / 2) => { const pts = []; for (let i = 0; i <= 64; i++) { const a = a0 + (i / 64) * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P(pts); };
const dashedCircle = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => { const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = a0 + (Math.PI * 2 / n) * 0.55; return `M${cx + Math.cos(a0) * r} ${cy + Math.sin(a0) * r} A${r} ${r} 0 0 1 ${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r}`; }).join(' ');
const dashedLine = (x1, y1, x2, y2, n) => Array.from({ length: n }, (_, i) => { const a = i / n, b = a + 0.55 / n; return ln(lerp(x1, x2, a), lerp(y1, y2, a), lerp(x1, x2, b), lerp(y1, y2, b)); }).join(' ');
const rect = (x, y, w, h) => P([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]);
// vertical dimension line with end ticks and arrowheads
const vdim = (x, y1, y2) => `${ln(x - 22, y1, x + 22, y1)} ${ln(x - 22, y2, x + 22, y2)} ${ln(x, y1, x, y2)} M${x - 10} ${y2 + 22} L${x} ${y2} L${x + 10} ${y2 + 22} M${x - 10} ${y1 - 22} L${x} ${y1} L${x + 10} ${y1 - 22}`;
const arrow = (x1, y1, x2, y2, h = 24) => { const a = Math.atan2(y2 - y1, x2 - x1); return `${ln(x1, y1, x2, y2)} M${x2 - Math.cos(a - 0.45) * h} ${y2 - Math.sin(a - 0.45) * h} L${x2} ${y2} L${x2 - Math.cos(a + 0.45) * h} ${y2 - Math.sin(a + 0.45) * h}`; };

// ---------- drawing schedule ----------
const items = [];
function stroke(sec, d, t0, dur, { color = INK, w = 4, parent = null, fill = null } = {}) {
  const p = el('path', { d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent || secs[sec]);
  const it = { kind: 'path', el: p, t0, dur };
  if (fill) { it.fillEl = el('path', { d, fill, stroke: 'none', opacity: 0 }, parent || secs[sec]); (parent || secs[sec]).insertBefore(it.fillEl, p); }
  items.push(it); return it;
}
function write(sec, x, y, s, t0, dur, { size = 56, color = INK, anchor = 'start', font = 'Arch', parent = null } = {}) {
  const id = 'c' + items.length;
  const cp = el('clipPath', { id }, $('defs'));
  const r = el('rect', { x: 0, y: 0, width: 0, height: 0 }, cp);
  const g = el('g', { 'clip-path': `url(#${id})` }, parent || secs[sec]);
  const tx = el('text', { x, y, 'font-family': font, 'font-size': size, fill: color, 'text-anchor': anchor, 'letter-spacing': font === 'Mono' ? 2 : 1 }, g);
  tx.textContent = s;
  const it = { kind: 'text', el: g, tx, rect: r, t0, dur }; items.push(it); return it;
}

// Sheet 0: overview
write(0, 540, 300, 'SPACE ELEVATOR', 0.05, 0.55, { size: 112, anchor: 'middle', color: YEL });
stroke(0, ln(150, 330, 930, 330), 0.5, 0.25, { color: YEL });
stroke(0, `M-40 1150 Q540 960 1120 1150`, 0.15, 0.4, { w: 5 });
write(0, 540, 1110, 'EARTH', 0.45, 0.25, { size: 44, anchor: 'middle', font: 'Mono' });
stroke(0, ln(540, 1004, 540, 420), W('hook', 'elevator') - 0.15, 0.45, { w: 5 });
stroke(0, `${rect(495, 720, 90, 120)} ${ln(495, 760, 585, 760)} ${circle(510, 730, 0)} M510 800 L570 800`, W('hook', 'elevator') + 0.2, 0.35);
write(0, 610, 790, '← YOU', W('hook', 'space') - 0.05, 0.3, { size: 52 });
stroke(0, `${rect(470, 390, 140, 40)}`, W('hook', 'space'), 0.25);
write(0, 630, 420, 'SPACE', W('hook', 'space') + 0.15, 0.25, { size: 48, font: 'Mono' });

// Sheet 1: true-scale cable layout (top-down view over the North Pole)
const E = [400, 1080], RE = 55, KM = RE / 6371;
const yGeo = E[1] - (6371 + 35786) * KM, yTop = E[1] - (6371 + 96000) * KM;
const rotG = el('g', {}, secs[1]);
stroke(1, circle(E[0], E[1], RE), W('plan', 'blueprint') - 0.1, 0.5, { w: 5, fill: 'rgba(234,243,255,0.12)' });
write(1, E[0], E[1] + 12, 'N', W('plan', 'blueprint') + 0.3, 0.15, { size: 36, anchor: 'middle', font: 'Mono' });
write(1, E[0] + 70, E[1] + 80, 'EARTH  R = 6,371 KM', W('plan', 'one') - 0.2, 0.6, { size: 36, font: 'Mono' });
stroke(1, `M${E[0] - 16} ${E[1] - RE} L${E[0]} ${E[1] - RE - 22} L${E[0] + 16} ${E[1] - RE} Z`, W('plan', 'anchored') - 0.05, 0.25, { color: YEL, parent: rotG });
write(1, E[0] - 30, E[1] - RE - 40, 'ANCHOR (EQUATOR)', W('plan', 'equator') - 0.1, 0.5, { size: 32, anchor: 'end' });
stroke(1, ln(E[0], E[1] - RE - 22, E[0], yGeo), W('plan', 'going') - 0.05, 1.0, { w: 5, parent: rotG });
stroke(1, rect(E[0] - 24, yGeo - 16, 48, 32), W('plan', 'up') - 0.05, 0.3, { color: YEL, parent: rotG });
const geoLabel = write(1, E[0] - 40, yGeo + 10, 'GEO STATION', W('plan', 'thirty') - 0.1, 0.45, { size: 40, anchor: 'end' });
stroke(1, vdim(E[0] + 120, E[1] - RE, yGeo), W('plan', 'thirty') - 0.05, 0.5, { color: YEL, w: 3 });
write(1, E[0] + 150, (E[1] - RE + yGeo) / 2, '35,786 KM', W('plan', 'thousand'), 0.5, { size: 54, font: 'Mono', color: YEL });
stroke(1, dashedCircle(E[0], E[1], E[1] - yGeo), W('why', 'orbit') - 0.15, 0.7, { w: 3 });
write(1, 540, 560, '1 ORBIT = 1 DAY', W('why', 'one') - 0.05, 0.55, { size: 64, anchor: 'middle', color: YEL });
write(1, 540, 470, 'GEOSTATIONARY ORBIT', W('why', 'orbit') + 0.3, 0.6, { size: 38, anchor: 'middle', font: 'Mono' });
stroke(1, ln(E[0], yGeo - 16, E[0], yTop + 20), W('counter', 'keeps') - 0.1, 0.9, { w: 5 });
stroke(1, `${rect(E[0] - 40, yTop - 20, 80, 40)} ${ln(E[0] - 40, yTop - 20, E[0] + 40, yTop + 20)} ${ln(E[0] + 40, yTop - 20, E[0] - 40, yTop + 20)}`, W('counter', 'counterweight') - 0.05, 0.35, { color: YEL });
write(1, E[0] - 60, yTop + 12, 'COUNTERWEIGHT', W('counter', 'counterweight') + 0.2, 0.5, { size: 40, anchor: 'end' });
stroke(1, vdim(E[0] + 290, E[1] - RE, yTop), W('counter', 'hundred') - 0.15, 0.6, { color: YEL, w: 3 });
write(1, E[0] + 320, 380, '~96,000', W('counter', 'thousand') - 0.05, 0.4, { size: 54, font: 'Mono', color: YEL });
write(1, E[0] + 320, 440, 'KM', W('counter', 'thousand') + 0.25, 0.2, { size: 54, font: 'Mono', color: YEL });
stroke(1, `${arrow(E[0] + 70, yTop + 140, E[0] + 70, yTop + 40)} ${arrow(E[0] + 70, E[1] - RE - 160, E[0] + 70, E[1] - RE - 60)}`, W('counter', 'tight') - 0.25, 0.45, { color: RED, w: 4 });
write(1, E[0] + 90, yTop + 120, 'TENSION', W('counter', 'tight') - 0.05, 0.35, { size: 40, color: RED });

// Sheet 2: materials
stroke(2, `${ln(80, 200, 460, 200)} ${ln(80, 200, 100, 180)} ${ln(160, 200, 180, 180)} ${ln(240, 200, 260, 180)} ${ln(320, 200, 340, 180)} ${ln(400, 200, 420, 180)}`, SEC[2] + 0.25, 0.35);
write(2, 270, 160, 'STEEL', SEC[2] + 0.3, 0.3, { size: 56, anchor: 'middle' });
const steelTop = stroke(2, ln(270, 200, 270, 560), W('problem', 'steel') - 0.05, 0.4, { w: 6 });
const steelBot = stroke(2, `M270 610 L270 980 ${rect(230, 980, 80, 60)}`, W('problem', 'steel') + 0.3, 0.3, { w: 6 });
stroke(2, 'M240 560 L300 575 L240 590 L300 605', W('problem', 'snap') - 0.05, 0.2, { color: RED, w: 6 });
write(2, 330, 600, 'SNAP!', W('problem', 'snap'), 0.3, { size: 64, color: RED });
write(2, 270, 1110, '✗ TOO HEAVY', W('problem', 'weight') - 0.1, 0.4, { size: 50, anchor: 'middle', color: RED });
// nanotube: a cylinder with a hexagon lattice
const hx = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) { const cx = 660 + c * 60 + (r % 2) * 30, cy = 290 + r * 52; hx.push(P(Array.from({ length: 7 }, (_, k) => [cx + Math.cos(k * Math.PI / 3) * 18, cy + Math.sin(k * Math.PI / 3) * 18]))); }
stroke(2, `M640 240 Q750 205 860 240 M640 240 L640 780 M860 240 L860 780 M640 780 Q750 815 860 780 M640 240 Q750 275 860 240`, W('problem', 'carbon') - 0.1, 0.45, { w: 4 });
stroke(2, hx.join(' '), W('problem', 'carbon') + 0.25, 0.9, { w: 2 });
write(2, 750, 160, 'CARBON', W('problem', 'carbon'), 0.3, { size: 56, anchor: 'middle' });
write(2, 750, 880, 'NANOTUBE', W('problem', 'nanotubes') - 0.05, 0.35, { size: 56, anchor: 'middle' });
write(2, 750, 960, 'STRONG ENOUGH ✓', W('problem', 'nanotubes') + 0.35, 0.5, { size: 44, anchor: 'middle', color: YEL });
write(2, 750, 1040, 'LONG ENOUGH? ✗', W('problem', 'long') - 0.1, 0.5, { size: 44, anchor: 'middle', color: RED });
write(2, 750, 1120, '(YET)', W('problem', 'yet') - 0.05, 0.3, { size: 52, anchor: 'middle', color: YEL });

// Sheet 3: the climber
const climbG = el('g', {}, secs[3]);
stroke(3, ln(540, 120, 540, 1160), SEC[3] + 0.2, 0.4, { w: 6 });
stroke(3, `${rect(400, 500, 280, 220)} ${rect(430, 530, 80, 60)} ${rect(570, 530, 80, 60)} ${ln(400, 620, 680, 620)} ${circle(520, 470, 24)} ${circle(560, 470, 24)} ${circle(520, 750, 24)} ${circle(560, 750, 24)} ${ln(400, 720, 360, 790)} ${ln(680, 720, 720, 790)}`, SEC[3] + 0.35, 0.7, { parent: climbG });
write(3, 720, 520, 'CLIMBER', SEC[3] + 0.6, 0.35, { size: 52, parent: climbG });
write(3, 100, 300, 'SPEED:', W('ride', 'two') - 0.15, 0.25, { size: 48 });
write(3, 100, 370, '200 KM/H', W('ride', 'two'), 0.5, { size: 64, font: 'Mono', color: YEL });
write(3, 100, 1000, 'ETA:', W('ride', 'about') - 0.1, 0.2, { size: 48 });
write(3, 100, 1070, '~7.5 DAYS', W('ride', 'week') - 0.1, 0.4, { size: 64, font: 'Mono', color: YEL });
stroke(3, arrow(860, 900, 860, 300, 30), W('ride', 'ride') - 0.1, 0.4, { color: YEL, w: 5 });

// Sheet 4: history + plans
const eiffel = `M150 1120 L250 700 L280 520 L290 380 L300 520 L330 700 L430 1120 M180 1000 L400 1000 M230 800 L350 800 M262 620 L318 620 M210 1120 Q290 1040 370 1120 M250 700 L330 700`;
write(4, 60, 200, '1895: K. TSIOLKOVSKY', W('real', 'eighteen') - 0.05, 0.8, { size: 54, color: YEL });
stroke(4, eiffel, W('real', 'eiffel') - 0.25, 0.8, { w: 4 });
write(4, 290, 1180, 'EIFFEL TOWER', W('real', 'tower') + 0.1, 0.4, { size: 40, anchor: 'middle', font: 'Mono' });
stroke(4, dashedLine(290, 370, 290, 270, 5), W('real', 'thought') - 0.05, 0.4, { w: 4, color: YEL });
write(4, 320, 300, '...TALLER', W('real', 'taller') - 0.05, 0.4, { size: 56, color: YEL });
stroke(4, rect(560, 620, 460, 330), W('real', 'japanese') - 0.15, 0.6, { w: 4 });
write(4, 790, 700, 'OBAYASHI CORP.', W('real', 'company') - 0.1, 0.5, { size: 46, anchor: 'middle' });
write(4, 790, 770, 'SPACE ELEVATOR PLAN', W('real', 'plans') - 0.05, 0.6, { size: 34, anchor: 'middle', font: 'Mono' });
write(4, 790, 890, 'TARGET: 2050', W('real', 'twenty') - 0.1, 0.5, { size: 64, anchor: 'middle', font: 'Mono', color: YEL });

// Sheet 5: pre-flight checklist + outro
write(5, 120, 320, 'PRE-FLIGHT CHECKLIST', SEC[5] + 0.15, 0.6, { size: 60, color: YEL });
stroke(5, `${rect(140, 420, 60, 60)} ${rect(140, 540, 60, 60)} ${rect(140, 660, 60, 60)}`, SEC[5] + 0.3, 0.4);
write(5, 240, 470, 'SPACE SUIT', SEC[5] + 0.4, 0.3, { size: 56 });
write(5, 240, 590, 'SNACKS', W('end', 'snacks') - 0.15, 0.3, { size: 56 });
write(5, 240, 710, 'MORE SNACKS', W('end', 'snacks') + 0.2, 0.35, { size: 56 });
stroke(5, `M150 450 L168 470 L196 430 M150 570 L168 590 L196 550 M150 690 L168 710 L196 670`, W('end', 'snacks'), 0.6, { color: YEL, w: 6 });
write(5, 540, 900, 'FOLLOW FOR MORE', W('outro', 'follow') - 0.05, 0.45, { size: 72, anchor: 'middle' });
write(5, 540, 1010, 'WHAT IFS', W('outro', 'what') - 0.05, 0.35, { size: 100, anchor: 'middle', color: YEL });

// ---------- drawing frame + title block (fixed) ----------
const frame = $('frame');
el('path', { d: `${rect(30, 30, 1020, 1860)} ${rect(42, 42, 996, 1836)}`, fill: 'none', stroke: INK, 'stroke-width': 3, opacity: 0.8 }, frame);
el('path', { d: `${rect(42, 1560, 996, 318)} ${ln(42, 1640, 1038, 1640)} ${ln(42, 1720, 1038, 1720)} ${ln(42, 1800, 1038, 1800)} ${ln(700, 1640, 700, 1878)}`, fill: 'none', stroke: INK, 'stroke-width': 3, opacity: 0.8 }, frame);
const tb = (x, y, s, size = 34, color = INK, font = 'Mono') => { const t = el('text', { x, y, 'font-family': font, 'font-size': size, fill: color, 'letter-spacing': 2 }, frame); t.textContent = s; return t; };
tb(66, 1614, 'PROJECT: SPACE ELEVATOR', 44, YEL, 'Arch');
const tbTitle = tb(66, 1693, '');
const tbScale = tb(66, 1773, '');
tb(66, 1853, 'DRAWN BY: WHAT IF?');
const tbSheet = tb(724, 1693, '');
tb(724, 1773, 'REV: A');
tb(724, 1853, 'DATE: 2026');

// ---------- measure ----------
for (const it of items) {
  if (it.kind === 'path') { it.len = it.el.getTotalLength(); it.el.setAttribute('stroke-dasharray', `${it.len + 1} ${it.len + 1}`); }
  else { const b = it.tx.getBBox(); it.bb = b; it.rect.setAttribute('x', b.x - 10); it.rect.setAttribute('y', b.y - 20); it.rect.setAttribute('height', b.height + 40); }
}
items.sort((a, b) => a.t0 - b.t0);

// ---------- CAD crosshair cursor ----------
const cur = $('cursor');
const chH = el('line', { x1: 42, x2: 1038, stroke: INK, 'stroke-width': 1.5, opacity: 0.35 }, cur);
const chV = el('line', { y1: 42, y2: 1560, stroke: INK, 'stroke-width': 1.5, opacity: 0.35 }, cur);
const chBox = el('rect', { width: 22, height: 22, fill: 'none', stroke: YEL, 'stroke-width': 3 }, cur);
const chTxt = el('text', { 'font-family': 'Mono', 'font-size': 26, fill: YEL, 'letter-spacing': 1 }, cur);
const REST = [980, 1500];
function tipOf(it, t) {
  const k = clamp01((t - it.t0) / it.dur);
  let x, y, m;
  if (it.kind === 'path') { const p = it.el.getPointAtLength(it.len * k); x = p.x; y = p.y; m = it.el.getCTM(); }
  else { const b = it.bb; x = b.x + b.width * k; y = b.y + b.height * 0.7; m = it.tx.getCTM(); }
  return [x * m.a + y * m.c + m.e, x * m.b + y * m.d + m.f];
}
function cursorAt(t) {
  const act = items.filter((it) => t >= it.t0 && t <= it.t0 + it.dur).pop();
  if (act) return tipOf(act, t);
  const prev = items.filter((it) => it.t0 + it.dur < t).pop(), next = items.find((it) => it.t0 > t);
  const a = prev ? tipOf(prev, prev.t0 + prev.dur) : REST, b = next ? tipOf(next, next.t0) : REST;
  const ta = prev ? prev.t0 + prev.dur : 0, tb2 = next ? next.t0 : DURATION + 1;
  return [lerp(a[0], b[0], ease((t - ta) / Math.min(0.6, tb2 - ta))), lerp(a[1], b[1], ease((t - ta) / Math.min(0.6, tb2 - ta)))];
}

const captions = makeCaptions($('captions'), TL, { maxWords: 3, maxChars: 16 });
window.renderAt = (t) => {
  let cam = 0, sheet = 0;
  SEC.forEach((s, i) => { if (i) { cam += SX * ease((t - s) / 0.5); if (t >= s) sheet = i; } });
  world.setAttribute('transform', `translate(${-cam},0)`);
  for (const it of items) {
    const k = clamp01((t - it.t0) / it.dur);
    if (it.kind === 'path') it.el.setAttribute('stroke-dashoffset', (it.len + 1) * (1 - k));
    else it.rect.setAttribute('width', k * (it.bb.width + 20));
    if (it.fillEl) it.fillEl.setAttribute('opacity', clamp01((t - it.t0 - it.dur) / 0.3));
  }
  // the station turns with the Earth: one full turn while the narrator says so
  const turn = ease((t - W('why', 'so')) / (L.why.end - W('why', 'so') + 0.1));
  rotG.setAttribute('transform', `rotate(${turn * 360} ${E[0]} ${E[1]})`);
  geoLabel.el.setAttribute('opacity', turn > 0 && turn < 1 ? 0 : 1);
  // steel cable: the bottom half falls away after the snap
  const fall = Math.max(0, t - W('problem', 'snap'));
  steelBot.el.setAttribute('transform', `translate(0,${fall * fall * 900})`);
  // climber slowly rises
  climbG.setAttribute('transform', `translate(0,${-Math.max(0, t - SEC[3] - 1) * 60})`);
  // cursor
  const [cx, cy] = cursorAt(t);
  chH.setAttribute('y1', cy); chH.setAttribute('y2', cy); chV.setAttribute('x1', cx); chV.setAttribute('x2', cx);
  chBox.setAttribute('x', cx - 11); chBox.setAttribute('y', cy - 11);
  chTxt.setAttribute('x', Math.min(cx + 20, 860)); chTxt.setAttribute('y', cy - 20);
  chTxt.textContent = `X${String(Math.round(cx)).padStart(4, '0')} Y${String(Math.round(cy)).padStart(4, '0')}`;
  tbTitle.textContent = `SHEET TITLE: ${TITLES[sheet]}`;
  tbSheet.textContent = `SHEET ${sheet + 1} OF ${SEC.length}`;
  tbScale.textContent = sheet === 1 ? 'SCALE: TRUE (1 PX = 116 KM)' : 'SCALE: NOT TO SCALE';
  captions(t);
};
window.DURATION = DURATION;
window.SFX = [
  ...SEC.slice(1).map((s) => ({ t: s - 0.05, type: 'whoosh', dur: 0.5, gain: 0.45 })),
  ...items.filter((it) => it.dur >= 0.3).map((it) => ({ t: it.t0, type: 'blip', f: 1500, slope: 0, dur: 0.05, gain: 0.25 })),
  { t: W('plan', 'thousand'), type: 'chime', f: 1046, gain: 0.6 },
  { t: W('why', 'one'), type: 'chime', f: 1318, gain: 0.6 },
  { t: W('counter', 'thousand'), type: 'chime', f: 1046, gain: 0.6 },
  { t: W('problem', 'snap'), type: 'crackle', dur: 0.25, gain: 1.0 }, { t: W('problem', 'snap'), type: 'thump', f: 70, gain: 1.2 },
  { t: W('real', 'twenty'), type: 'thump', f: 60, gain: 1.0 },
  { t: W('end', 'snacks'), type: 'blip', f: 880, slope: 1500, dur: 0.15, gain: 0.6 },
];
window.MUSIC = { style: 'beat', bpm: 92, roots: [55, 49, 41.2, 43.65], gain: 0.7 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
