// "The Slit-Mouthed Woman" — a ~2-minute folk-horror story in flat 2D vector.
// First-person narrator (Hana), grandma, and the Kuchisake-onna; an old-paper "legend" section in woodblock colours.
import { makeCaptions, show } from '/lib/captions.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const sub = (t, a, b) => clamp01((t - a) / (b - a));
const backOut = (x) => { x = clamp01(x); const c = 1.8; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
function hash(...n) { let h = 2166136261 >>> 0; for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 13), 16777619) >>> 0; } return (h >>> 0) / 4294967296; }
const mixHex = (a, b, k) => { const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(',')})`; };

function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
const R = (p, x, y, w, h, fill, ex = {}) => el('rect', { x, y, width: w, height: h, fill, ...ex }, p);
const C = (p, cx, cy, r, fill, ex = {}) => el('circle', { cx, cy, r, fill, ...ex }, p);
const E = (p, cx, cy, rx, ry, fill, ex = {}) => el('ellipse', { cx, cy, rx, ry, fill, ...ex }, p);
const P = (p, d, fill, ex = {}) => el('path', { d, fill, ...ex }, p);
const S = (p, d, stroke, w, ex = {}) => el('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...ex }, p);
const TX = (p, x, y, txt, size, fill, ex = {}) => { const e = el('text', { x, y, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': size, fill, ...ex }, p); e.textContent = txt; return e; };
const vis = (e, on) => e.setAttribute('display', on ? 'inline' : 'none');

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/mask/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  B: L.m1.start - 0.25, C: L.m2.start - 0.15, D: L.l1.start - 0.25, E: L.s1.start - 0.3, F: L.s3.start - 0.15,
  G: L.s7.start - 0.1, door: wAt('s10', "didn't") - 0.1, H: L.t1.start - 0.2, C2: L.t2.start - 0.15, I: L.end.start - 0.2,
  closeUp: L.o3.start - 0.1, pretty: wAt('o2', 'am'),
  candy: wAt('m3', 'candy'), kuchi: wAt('m4', 'kuchisake-onna'),
  l2: L.l2.start - 0.15, l3: L.l3.start - 0.15, q1: L.q1.start - 0.15, alone: wAt('q1', 'alone'), q2: L.q2.start - 0.15, no: wAt('q2', 'no'), scissors: wAt('q3', 'scissors'),
  q4: L.q4.start - 0.15, pulls: wAt('q4', 'pulls'), ear: wAt('q5', 'ear'), now: wAt('q5', 'how'),
  e1: L.e1.start - 0.15, average: wAt('e1', 'average'), pomade: wAt('e2', 'pomade'), throwCandy: wAt('e3', 'candy'),
  sun: wAt('s2', 'going'), flick1: wAt('s3', 'flickered'), standing: wAt('s4', 'standing'), flick2: wAt('s5', 'flickered'), flick3: wAt('s6', 'and'),
  bent: L.s7.start, prettyQ: L.s8.start, grab: wAt('s9', 'grabbed'), threw: wAt('s9', 'threw'), spun: wAt('s10', 'spun'), ran: wAt('s10', 'ran'), doorW: wAt('s10', 'door'),
  wrapper: wAt('t1', 'doorstep'), two: wAt('t2', 'two'), hungry: L.t3.start, just: wAt('end', 'just'),
};

const root = $('root');
const shot = (name) => el('g', { id: name }, root);
const cam = (g, cx, cy, s = 1, r = 0) => g.setAttribute('transform', `translate(540 960) rotate(${r}) scale(${s}) translate(${-cx} ${-cy})`);
const GROUND = 1150;

// ---------- characters ----------
const SKIN = '#f1c9a5';
function makeGirl(parent) {
  const g = el('g', {}, parent), flip = el('g', {}, g);
  const legs = [-1, 1].map((s) => { const l = el('g', {}, flip); R(l, -11, 0, 22, 62, SKIN); R(l, -12, 44, 24, 22, '#fff'); P(l, 'M-14 64 h30 a8 8 0 0 1 0 16 h-30z', '#3a2b4a'); return { l, s }; });
  P(flip, 'M-46 -112 L46 -112 L56 -78 L-56 -78 Z', '#2c3557');
  const bag = R(flip, -58, -206, 116, 96, '#c0392b', { rx: 18 });
  const arms = [-1, 1].map((s) => { const a = el('g', {}, flip); R(a, -12, -4, 24, 84, '#3f8f6b', { rx: 10 }); C(a, 0, 86, 13, SKIN); return { a, s }; });
  P(flip, 'M-50 -196 Q-52 -210 -30 -212 L30 -212 Q52 -210 50 -196 L52 -104 L-52 -104 Z', '#3f8f6b');
  R(flip, -34, -150, 68, 26, '#367d5d', { rx: 10 });
  for (const s of [-1, 1]) R(flip, s * 34 - 6, -210, 12, 70, '#c0392b', { rx: 5 });
  const head = el('g', {}, flip);
  R(head, -90, -88, 180, 156, '#1b1622', { rx: 54 });
  C(head, 0, 0, 72, SKIN);
  P(head, 'M-76 -2 Q-78 -82 0 -84 Q78 -82 76 -2 L66 -30 L40 -26 L20 -34 L-4 -26 L-28 -34 L-50 -26 L-66 -30 Z', '#1b1622');
  R(head, 34, -62, 30, 14, '#e8a13a', { rx: 6, transform: 'rotate(-20 49 -55)' });
  const calm = el('g', {}, head); for (const s of [-1, 1]) E(calm, s * 26, 6, 7, 10, '#1b1622');
  const scared = el('g', {}, head); for (const s of [-1, 1]) { C(scared, s * 27, 4, 19, '#fff', { stroke: '#1b1622', 'stroke-width': 3 }); C(scared, s * 27 + 2, 6, 6, '#1b1622'); }
  const shut = el('g', {}, head); for (const s of [-1, 1]) S(shut, `M${s * 26 - 10} 6 Q${s * 26} 14 ${s * 26 + 10} 6`, '#1b1622', 5);
  const happy = el('g', {}, head); for (const s of [-1, 1]) S(happy, `M${s * 26 - 10} 10 Q${s * 26} -2 ${s * 26 + 10} 10`, '#1b1622', 5);
  for (const s of [-1, 1]) E(head, s * 44, 30, 12, 7, '#f29a9a', { opacity: 0.6 });
  const mSmile = S(head, 'M-12 36 Q0 46 12 36', '#7a3a2a', 5), mO = E(head, 0, 42, 9, 12, '#5a2020'), mFlat = S(head, 'M-10 40 L10 40', '#7a3a2a', 5), mFrown = S(head, 'M-12 44 Q0 34 12 44', '#7a3a2a', 5);
  const sweat = P(head, 'M58 -40 Q70 -20 58 -10 Q46 -20 58 -40Z', '#bfe6ff');
  const candyHand = el('g', {}, flip); drawCandy(candyHand, 0.55);
  function pose(o) {
    const s = o.s ?? 1, run = o.walk ?? 0, p = o.p ?? 0;
    const bob = -Math.abs(Math.sin(p)) * 10 * run;
    const shake = o.shake ? (hash(Math.floor((o.t ?? 0) * 30), 3) - 0.5) * o.shake : 0;
    g.setAttribute('transform', `translate(${o.x + shake} ${(o.y ?? GROUND) + bob}) scale(${s})`);
    flip.setAttribute('transform', `scale(${o.flip ? -1 : 1} 1)`);
    legs.forEach(({ l, s: sd }) => l.setAttribute('transform', `translate(${sd * 20} -80) rotate(${sd * Math.sin(p) * 30 * run})`));
    arms.forEach(({ a, s: sd }, i) => a.setAttribute('transform', `translate(${sd * 50} -200) rotate(${o.arms ? o.arms[i] : -sd * Math.sin(p) * 40 * run + sd * 8})`));
    head.setAttribute('transform', `translate(0 -280) rotate(${o.tilt ?? 0})`);
    const eye = o.eye ?? 'calm';
    vis(calm, eye === 'calm'); vis(scared, eye === 'scared'); vis(shut, eye === 'shut'); vis(happy, eye === 'happy');
    const m = o.mouth ?? 'smile';
    vis(mSmile, m === 'smile'); vis(mO, m === 'o'); vis(mFlat, m === 'flat'); vis(mFrown, m === 'frown');
    vis(sweat, !!o.sweat);
    vis(bag, !o.noBag);
    vis(candyHand, !!o.candy);
    if (o.candy) { const a = (o.arms ? o.arms[1] : 0) * Math.PI / 180; candyHand.setAttribute('transform', `translate(${50 - 92 * Math.sin(a)} ${-200 + 92 * Math.cos(a)})`); }
  }
  return { g, pose };
}

function makeGranny(parent) {
  const g = el('g', {}, parent), flip = el('g', {}, g);
  for (const s of [-1, 1]) { R(flip, s * 18 - 10, -40, 20, 40, SKIN); P(flip, `M${s * 18 - 13} -4 h28 a8 8 0 0 1 0 14 h-28z`, '#3a2b2a'); }
  P(flip, 'M-56 -150 L56 -150 L70 -36 L-70 -36 Z', '#7a5236');
  const arms = [-1, 1].map((s) => { const a = el('g', {}, flip); R(a, -13, -4, 26, 96, '#6f4a8a', { rx: 11 }); C(a, 0, 96, 14, SKIN); return { a, s }; });
  P(flip, 'M-54 -256 Q-56 -270 -32 -272 L32 -272 Q56 -270 54 -256 L58 -140 L-58 -140 Z', '#6f4a8a');
  S(flip, 'M0 -268 L0 -146', '#5a3a72', 4); for (let i = 0; i < 4; i++) C(flip, 8, -250 + i * 28, 5, '#e8d8a0');
  const head = el('g', {}, flip);
  C(head, 0, -78, 30, '#b8b4b0'); C(head, 0, 0, 68, SKIN);
  P(head, 'M-70 4 Q-72 -74 0 -74 Q72 -74 70 4 Q58 -40 0 -44 Q-58 -40 -70 4Z', '#cfcac6');
  for (const s of [-1, 1]) C(head, s * 25, 4, 19, 'none', { stroke: '#4a3a30', 'stroke-width': 5 });
  S(head, 'M-6 4 L6 4', '#4a3a30', 5);
  const eyesOpen = el('g', {}, head); for (const s of [-1, 1]) C(eyesOpen, s * 25, 6, 6, '#2a1a10');
  const eyesSmile = el('g', {}, head); for (const s of [-1, 1]) S(eyesSmile, `M${s * 25 - 8} 9 Q${s * 25} 1 ${s * 25 + 8} 9`, '#2a1a10', 4);
  for (const s of [-1, 1]) E(head, s * 44, 32, 11, 6, '#f29a9a', { opacity: 0.55 });
  const mSmile = S(head, 'M-14 38 Q0 50 14 38', '#7a3a2a', 5), mFlat = S(head, 'M-12 42 L12 42', '#7a3a2a', 5), mSly = S(head, 'M-14 40 Q4 50 16 34', '#7a3a2a', 5);
  const handCandy = el('g', {}, flip); drawCandy(handCandy, 0.55);
  const handCandy2 = el('g', {}, flip); drawCandy(handCandy2, 0.55);
  function pose(o) {
    const s = o.s ?? 1;
    g.setAttribute('transform', `translate(${o.x} ${o.y ?? GROUND}) scale(${s})`);
    flip.setAttribute('transform', `scale(${o.flip ? -1 : 1} 1)`);
    arms.forEach(({ a, s: sd }, i) => a.setAttribute('transform', `translate(${sd * 52} -262) rotate(${o.arms ? o.arms[i] : sd * 8})`));
    head.setAttribute('transform', `translate(0 -332) rotate(${o.tilt ?? 0})`);
    vis(eyesOpen, o.eye !== 'smile'); vis(eyesSmile, o.eye === 'smile');
    const m = o.mouth ?? 'smile'; vis(mSmile, m === 'smile'); vis(mFlat, m === 'flat'); vis(mSly, m === 'sly');
    const hand = (i, dx = 0) => { const a = (o.arms[i]) * Math.PI / 180, sd = i ? 1 : -1; return `translate(${sd * 52 - 100 * Math.sin(a) + dx} ${-262 + 100 * Math.cos(a)})`; };
    vis(handCandy, !!o.candy); vis(handCandy2, o.candy === 2);
    if (o.candy) { handCandy.setAttribute('transform', hand(1, -14)); handCandy2.setAttribute('transform', hand(1, 16)); }
  }
  return { g, pose };
}

const REAL = { coat: '#a88a5c', coatD: '#86693f', skin: '#e9e4da', hair: '#141218', mask: '#f6f6f2', fold: '#d6d6cc', boots: '#2a2a30', eye: '#120a10', pupil: '#e8fbff', shadow: '#5a4a6a' };
const PRINT = { coat: '#2c3e66', coatD: '#1f2d4c', skin: '#f3e6c8', hair: '#2a2420', mask: '#fbf5e6', fold: '#d9caa8', boots: '#2a2420', eye: '#2a2420', pupil: '#b5462e', shadow: '#8a7a6a' };
function makeWoman(parent, pal) {
  const g = el('g', {}, parent), flip = el('g', {}, g);
  for (const s of [-1, 1]) R(flip, s * 30 - 14, -80, 28, 80, pal.boots, { rx: 6 });
  P(flip, 'M-82 -430 L82 -430 L120 -66 L-120 -66 Z', pal.coat);
  P(flip, 'M-4 -430 L4 -430 L7 -66 L-7 -66Z', pal.coatD);
  const upper = el('g', {}, flip);
  P(upper, 'M-80 -700 Q-100 -560 -92 -440 L92 -440 Q100 -560 80 -700 Z', pal.hair);
  P(upper, 'M-76 -585 Q-80 -600 -50 -602 L50 -602 Q80 -600 76 -585 L86 -416 L-86 -416 Z', pal.coat);
  P(upper, 'M-42 -602 L0 -505 L42 -602 L24 -602 L0 -548 L-24 -602Z', pal.coatD);
  R(upper, -86, -440, 172, 22, pal.coatD);
  const arms = [-1, 1].map((s) => {
    const a = el('g', {}, upper);
    P(a, 'M-20 0 L20 0 L25 236 L-25 236 Z', pal.coat);
    E(a, 0, 252, 17, 22, pal.skin);
    for (let k = -1.5; k <= 1.5; k++) R(a, k * 8 - 2.5, 262, 5, 34 - Math.abs(k) * 6, pal.skin, { rx: 2.5 });
    return { a, s };
  });
  R(upper, -16, -622, 32, 30, pal.skin);
  const head = el('g', {}, upper);
  E(head, 0, 0, 50, 62, pal.skin);
  P(head, 'M-58 14 Q-64 -74 0 -72 Q64 -74 58 14 L46 -18 Q30 -46 0 -48 Q-30 -46 -46 -18 Z', pal.hair);
  P(head, 'M-58 6 L-46 -18 L-36 150 L-70 168 Z', pal.hair); P(head, 'M58 6 L46 -18 L36 150 L70 168 Z', pal.hair);
  for (const s of [-1, 1]) E(head, s * 20, -6, 18, 12, pal.shadow, { opacity: 0.45 });
  const eyes = [-1, 1].map((s) => E(head, s * 20, -6, 11, 6, pal.eye));
  const glow = el('g', { filter: 'url(#eyeGlow)' }, head); for (const s of [-1, 1]) C(glow, s * 20 + 2, -6, 5, pal.pupil);
  const pupils = [-1, 1].map((s) => C(head, s * 20 + 2, -6, 2.6, pal.pupil));
  P(head, 'M-50 6 Q-52 52 -20 62 Q0 68 20 62 Q52 52 50 6 Q0 -2 -50 6Z', pal.mask);
  S(head, 'M-40 24 Q0 18 40 24', pal.fold, 2.5); S(head, 'M-38 40 Q0 34 38 40', pal.fold, 2.5);
  S(head, 'M-50 8 L-54 -10', pal.fold, 2.5); S(head, 'M50 8 L54 -10', pal.fold, 2.5);
  function pose(o) {
    const s = o.s ?? 1;
    g.setAttribute('transform', `translate(${o.x} ${o.y ?? GROUND}) scale(${s})`);
    flip.setAttribute('transform', `scale(${(o.flip ? -1 : 1) * (o.squash ?? 1)} 1)`);
    upper.setAttribute('transform', `rotate(${o.bend ?? 0} 0 -430)`);
    arms.forEach(({ a, s: sd }, i) => a.setAttribute('transform', `translate(${sd * 82} -580) rotate(${o.arms ? o.arms[i] : sd * 4})`));
    head.setAttribute('transform', `translate(0 -660) rotate(${o.tilt ?? 0})`);
    const g2 = o.glow ?? 0.5; glow.setAttribute('opacity', g2);
    const wide = o.wide ?? 0; eyes.forEach((e) => e.setAttribute('ry', 6 + wide * 6));
  }
  return { g, pose, upper };
}

// close-up face (mask can slide down to reveal the legend's mouth)
function makeFace(parent, pal) {
  const g = el('g', {}, parent);
  P(g, 'M-330 -200 Q-360 300 -300 900 L300 900 Q360 300 330 -200 Q300 -440 0 -440 Q-300 -440 -330 -200Z', pal.hair);
  P(g, 'M-90 260 L90 260 L104 560 L-104 560Z', pal.skin);
  P(g, 'M-360 960 L-320 560 Q-140 470 0 620 Q140 470 320 560 L360 960Z', pal.coat ?? '#a88a5c');
  P(g, 'M-120 520 L0 640 L120 520 L80 500 L0 580 L-80 500Z', pal.coatD ?? '#86693f');
  E(g, 0, 0, 260, 320, pal.skin);
  const mouth = el('g', {}, g);
  P(mouth, 'M-70 160 Q0 140 70 160 Q0 196 -70 160Z', '#8a2424');
  const open = E(mouth, 0, 168, 50, 0, '#2a0c0c');
  for (const s of [-1, 1]) {
    S(mouth, `M${s * 70} 160 Q${s * 170} 140 ${s * 236} 60`, '#7a1a1a', 10);
    for (let k = 1; k <= 5; k++) { const u = k / 6, x = s * lerp(70, 236, u), y = lerp(160, 60, u * u) - 8 * Math.sin(u * Math.PI); S(mouth, `M${x - 10} ${y - 12} L${x + 10} ${y + 12}`, '#5a1010', 4); }
  }
  P(g, 'M-280 -60 Q-300 -330 0 -330 Q300 -330 280 -60 L240 -150 Q160 -250 0 -250 Q-160 -250 -240 -150Z', pal.hair);
  P(g, 'M-280 -80 L-240 -150 L-200 500 L-330 560Z', pal.hair); P(g, 'M280 -80 L240 -150 L200 500 L330 560Z', pal.hair);
  for (const s of [-1, 1]) E(g, s * 100, -30, 84, 54, pal.shadow, { opacity: 0.4 });
  const eyeW = [-1, 1].map((s) => P(g, `M${s * 100 - 58} -30 Q${s * 100} -70 ${s * 100 + 58} -30 Q${s * 100} 6 ${s * 100 - 58} -30Z`, '#f4f0ea'));
  const iris = [-1, 1].map((s) => C(g, s * 100, -30, 22, pal.eye));
  const glow = el('g', { filter: 'url(#eyeGlow)' }, g); for (const s of [-1, 1]) C(glow, s * 100 + 6, -34, 10, pal.pupil);
  for (const s of [-1, 1]) C(g, s * 100 + 6, -34, 5, pal.pupil);
  const mask = el('g', {}, g);
  P(mask, 'M-250 40 Q-260 280 -100 320 Q0 340 100 320 Q260 280 250 40 Q0 0 -250 40Z', pal.mask);
  for (const y of [110, 180, 250]) S(mask, `M-210 ${y} Q0 ${y - 30} 210 ${y}`, pal.fold, 6);
  for (const s of [-1, 1]) S(mask, `M${s * 250} 50 Q${s * 290} -10 ${s * 262} -70`, pal.fold, 7);
  function pose(o) {
    g.setAttribute('transform', `translate(${o.x ?? 540} ${o.y ?? 760}) scale(${o.s ?? 1}) rotate(${o.tilt ?? 0})`);
    const m = o.mask ?? 0; mask.setAttribute('transform', `translate(0 ${m * 420}) rotate(${m * 8})`); mask.setAttribute('opacity', 1 - clamp01((m - 0.7) / 0.3));
    const wide = o.wide ?? 0;
    eyeW.forEach((e, i) => { const s = i ? 1 : -1; e.setAttribute('d', `M${s * 100 - 58} -30 Q${s * 100} ${-70 - wide * 30} ${s * 100 + 58} -30 Q${s * 100} ${6 + wide * 26} ${s * 100 - 58} -30Z`); });
    iris.forEach((e) => e.setAttribute('r', 22 - wide * 6));
    glow.setAttribute('opacity', o.glow ?? 0.6);
    open.setAttribute('ry', (o.open ?? 0) * 26);
  }
  return { g, pose };
}

function drawCandy(p, s = 1) {
  const g = el('g', { }, p), c = el('g', { transform: `scale(${s})` }, g);
  P(c, 'M-34 0 L-62 -20 L-58 0 L-62 20Z', '#f3d27a'); P(c, 'M34 0 L62 -20 L58 0 L62 20Z', '#f3d27a');
  C(c, 0, 0, 34, '#e3922a'); C(c, 0, 0, 26, '#f0a83a'); E(c, -10, -12, 10, 6, '#fff3c8', { opacity: 0.8 });
  return g;
}

// ---------- shared street (dusk / night) ----------
function makeStreet(parent, w = 3200) {
  const g = el('g', {}, parent);
  R(g, -400, -200, w + 800, 1500, 'url(#skyStreet)');
  const moon = C(g, 760, 360, 46, '#f4f0dc');
  const sun = C(g, 520, 840, 90, '#ffd27a', { opacity: 0 });
  P(g, `M-400 900 L-200 720 L100 820 L420 640 L760 800 L1100 660 L1460 820 L1800 690 L2160 810 L2500 680 L2900 800 L${w + 400} 700 L${w + 400} 1000 L-400 1000Z`, '#3a3a66');
  const lit = [];
  for (let i = 0; i < 16; i++) {
    const x = -300 + i * 240 + hash(i, 1) * 40, h = 170 + hash(i, 2) * 110, ww = 190 + hash(i, 3) * 30;
    R(g, x, 960 - h, ww, h + 60, '#5a5a86');
    P(g, `M${x - 24} ${960 - h} L${x + ww / 2} ${960 - h - 70} L${x + ww + 24} ${960 - h}Z`, '#3a3a5e');
    for (let k = 0; k < 2; k++) if (hash(i, k, 7) > 0.35) lit.push(R(g, x + 30 + k * 90, 960 - h + 50, 50, 44, '#ffd98a', { opacity: 0.9 }));
  }
  R(g, -400, 930, w + 800, 120, '#7a7aa0');
  for (let x = -400; x < w + 400; x += 120) R(g, x, 930, 4, 120, '#6a6a90');
  R(g, -400, 922, w + 800, 14, '#8a8ab0');
  for (let x = -200; x < w + 400; x += 700) {
    R(g, x, 380, 22, 670, '#2a2a44'); R(g, x - 50, 420, 122, 12, '#2a2a44');
    S(g, `M${x + 11} 426 Q${x + 361} 486 ${x + 711} 426`, '#1c1c30', 3); S(g, `M${x - 40} 426 Q${x + 310} 506 ${x + 660} 426`, '#1c1c30', 3);
  }
  R(g, -400, 1050, w + 800, 1200, '#3e3e58');
  R(g, -400, 1050, w + 800, 10, '#5a5a78');
  for (let x = -400; x < w + 400; x += 260) R(g, x, 1460, 140, 14, '#d8d8e0', { opacity: 0.6 });
  const tint = R(g, -400, -200, w + 800, 2600, '#1a2560', { style: 'mix-blend-mode:multiply', opacity: 0.7 });
  const lamps = [];
  function lamp(x) {
    const lg = el('g', {}, g);
    R(lg, x - 7, 560, 14, 600, '#20203a'); P(lg, `M${x} 566 Q${x + 10} 540 ${x + 60} 548 L${x + 60} 558 Q${x + 14} 552 ${x + 6} 576Z`, '#20203a');
    const light = el('g', {}, lg);
    P(light, `M${x + 44} 564 L${x + 76} 564 L${x + 250} ${GROUND + 10} L${x - 130} ${GROUND + 10}Z`, 'url(#coneG)');
    E(light, x + 60, GROUND + 8, 220, 40, '#ffe2a0', { opacity: 0.28 });
    C(light, x + 60, 566, 70, 'url(#lampGlow)');
    const bulb = R(lg, x + 42, 556, 36, 12, '#fff3c8', { rx: 5 });
    lamps.push({ x: x + 60, light, bulb });
  }
  return { g, tint, lamps, lamp, moon, sun, lit };
}

// ---------- SHOT A / F / G / I: street ----------
const gStreet = shot('street');
const street = makeStreet(gStreet);
[300, 900, 1500, 2100, 2700].forEach((x) => street.lamp(x));
const streetActors = el('g', {}, gStreet);
const woman = makeWoman(streetActors, REAL);
const girl = makeGirl(streetActors);
const candyFly = el('g', {}, gStreet); drawCandy(candyFly, 0.7);
const speech = el('g', {}, gStreet);
const speechTxt = TX(speech, 0, 0, 'Am I pretty?', 64, '#f4ead2', { 'font-style': 'italic', 'font-weight': 800, stroke: '#000', 'stroke-width': 10, 'paint-order': 'stroke' });
const blackout = R(gStreet, -2000, -2000, 8000, 8000, '#000', { opacity: 0 });
const faceGroup = shot('face');
R(faceGroup, 0, 0, 1080, 1920, '#06070f');
const face = makeFace(faceGroup, REAL);
const faceTxt = TX(faceGroup, 540, 300, '', 70, '#f4ead2', { 'font-style': 'italic', 'font-weight': 800 });

// ---------- SHOT B: grandma's house (day / night) ----------
const gHouse = shot('house');
R(gHouse, -600, -200, 2400, 1400, 'url(#skyDay)');
for (const [x, y, s] of [[200, 360, 1], [820, 300, 0.8]]) { const c = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, gHouse); for (const [dx, dy, r] of [[-60, 10, 50], [0, -10, 64], [64, 12, 46], [10, 26, 50]]) C(c, dx, dy, r, '#fff', { opacity: 0.95 }); }
P(gHouse, 'M-600 860 L-300 600 L0 760 L300 560 L640 740 L960 600 L1300 780 L1700 640 L1700 1000 L-600 1000Z', '#5f9a68');
P(gHouse, 'M-600 900 L-200 760 L200 860 L560 740 L900 860 L1300 760 L1700 880 L1700 1000 L-600 1000Z', '#4c8458');
R(gHouse, -600, 1000, 2400, 1000, '#d8c49a');
R(gHouse, -600, GROUND - 30, 2400, 1000, '#ccb488');
const house = el('g', {}, gHouse);
R(house, 160, 700, 760, 430, '#f2ead8'); R(house, 160, 1100, 760, 40, '#5a3e2a');
for (const x of [160, 400, 680, 900]) R(house, x, 700, 20, 420, '#6b4a30');
P(house, 'M100 712 Q540 690 980 712 L900 560 Q540 540 180 560Z', '#3e4c5e'); R(house, 90, 700, 900, 22, '#2e3a4a');
for (let i = 0; i < 9; i++) S(house, `M${200 + i * 85} 566 L${180 + i * 90} 704`, '#34404f', 4);
const doorL = el('g', {}, house); R(doorL, 440, 820, 110, 280, '#8a6240'); for (let k = 0; k < 4; k++) R(doorL, 446, 836 + k * 64, 98, 6, '#6b4a30'); R(doorL, 492, 820, 6, 280, '#6b4a30');
const doorR = el('g', {}, house); R(doorR, 550, 820, 110, 280, '#8a6240'); for (let k = 0; k < 4; k++) R(doorR, 556, 836 + k * 64, 98, 6, '#6b4a30'); R(doorR, 602, 820, 6, 280, '#6b4a30');
const doorGlow = R(house, 440, 820, 220, 280, '#ffd27a', { opacity: 0 });
el('g', {}, house);
R(house, 210, 780, 160, 120, '#fff8e8', { stroke: '#6b4a30', 'stroke-width': 8 }); S(house, 'M290 780 L290 900 M210 840 L370 840', '#6b4a30', 6);
R(house, 720, 780, 160, 120, '#fff8e8', { stroke: '#6b4a30', 'stroke-width': 8 }); S(house, 'M800 780 L800 900 M720 840 L880 840', '#6b4a30', 6);
const winGlow = [R(house, 214, 784, 152, 112, '#ffd27a', { opacity: 0 }), R(house, 724, 784, 152, 112, '#ffd27a', { opacity: 0 })];
for (let i = 0; i < 5; i++) { const x = 60 + i * 50 + (i % 2) * 8; S(gHouse, `M${x} ${GROUND} L${x} ${GROUND - 190 - (i % 2) * 30}`, '#3f7a3a', 7); const fy = GROUND - 200 - (i % 2) * 30; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; E(gHouse, x + Math.cos(a) * 26, fy + Math.sin(a) * 26, 16, 8, '#f6c428', { transform: `rotate(${k * 36} ${x + Math.cos(a) * 26} ${fy + Math.sin(a) * 26})` }); } C(gHouse, x, fy, 18, '#6b4220'); }
R(gHouse, 980, 400, 22, 760, '#5a4a3a'); R(gHouse, 940, 440, 102, 12, '#5a4a3a');
const houseActors = el('g', {}, gHouse);
const granny = makeGranny(houseActors);
const girlH = makeGirl(houseActors);
const houseTint = R(gHouse, -600, -200, 2400, 2400, '#1a2560', { style: 'mix-blend-mode:multiply', opacity: 0 });
const houseLights = el('g', {}, gHouse);
const dg2 = R(houseLights, 440, 820, 220, 280, '#ffd27a', { opacity: 0 });

// ---------- SHOT C: interior ----------
const gIn = shot('interior');
R(gIn, -400, -200, 1900, 1500, '#e6cc9c');
R(gIn, -400, 1000, 1900, 1000, '#c9b47a');
for (let x = -400; x < 1500; x += 200) R(gIn, x, 1000, 4, 1000, '#b09a60');
R(gIn, -400, 1240, 1900, 4, '#b09a60');
for (const x of [60, 1000]) R(gIn, x, 300, 34, 700, '#8a5a34');
R(gIn, -400, 300, 1900, 26, '#8a5a34'); R(gIn, -400, 980, 1900, 24, '#7a4a2a');
const shoji = el('g', {}, gIn);
R(shoji, 640, 400, 340, 580, '#f8efd8'); for (let k = 1; k < 4; k++) R(shoji, 640 + k * 85, 400, 5, 580, '#b08a5a'); for (let k = 1; k < 6; k++) R(shoji, 640, 400 + k * 97, 340, 5, '#b08a5a');
R(shoji, 640, 400, 340, 580, 'none', { stroke: '#8a5a34', 'stroke-width': 12 });
const shadowLady = el('g', { opacity: 0 }, gIn);
{ const sg = el('g', { transform: 'translate(830 1010) scale(0.78)', opacity: 0.85 }, shadowLady); const w2 = makeWoman(sg, { coat: '#6b5a48', coatD: '#6b5a48', skin: '#6b5a48', hair: '#6b5a48', mask: '#6b5a48', fold: '#6b5a48', boots: '#6b5a48', eye: '#6b5a48', pupil: '#6b5a48', shadow: '#6b5a48' }); w2.pose({ x: 0, y: 0, tilt: 8 }); }
R(gIn, 160, 420, 300, 260, '#2b3566', { stroke: '#8a5a34', 'stroke-width': 14 });
const winSky = R(gIn, 167, 427, 286, 246, '#e9925a');
C(gIn, 380, 500, 24, '#fff3c8', { opacity: 0.9 });
S(gIn, 'M310 420 L310 680 M160 550 L460 550', '#8a5a34', 8);
C(gIn, 560, 470, 48, '#fff8e8', { stroke: '#6b4a30', 'stroke-width': 8 });
const clockHand = R(gIn, 557, 434, 6, 38, '#2a1a10'); R(gIn, 558, 466, 30, 6, '#2a1a10');
S(gIn, 'M540 -200 L540 210', '#3a2a1a', 5);
P(gIn, 'M470 260 L610 260 L580 210 L500 210Z', '#d98a3a');
const lampLight = el('g', {}, gIn);
P(lampLight, 'M480 262 L600 262 L860 1000 L220 1000Z', 'url(#coneG)', { opacity: 0.8 });
C(lampLight, 540, 270, 200, 'url(#warm)');
const inActors = el('g', {}, gIn);
const grannyIn = makeGranny(inActors);
const girlIn = makeGirl(inActors);
const candyMove = el('g', {}, gIn); drawCandy(candyMove, 0.55);
const table = el('g', {}, gIn);
R(table, 120, 1040, 840, 40, '#6b4428', { rx: 8 }); R(table, 150, 1080, 780, 40, '#57361f'); for (const x of [170, 870]) R(table, x, 1080, 40, 120, '#4a2c18');
for (const x of [380, 700]) { R(table, x - 26, 990, 52, 52, '#e8e0d0', { rx: 8 }); E(table, x, 992, 26, 7, '#8a6a3a'); }
const inTint = R(gIn, -400, -200, 1900, 2400, '#1a2560', { style: 'mix-blend-mode:multiply', opacity: 0 });

// ---------- SHOT D: legend scroll (woodblock colours) ----------
const gScroll = shot('scroll');
{ const cp = el('clipPath', { id: 'paperClip' }, document.querySelector('defs')); R(cp, 106, 296, 868, 888, '#000'); }
const INK = '#2a2420', IND = '#2c3e66', RUST = '#b5462e', CREAM = '#efe2c4';
R(gScroll, -100, -100, 1300, 2200, '#1a1410');
R(gScroll, 60, 250, 960, 980, 'url(#paperG)');
R(gScroll, 90, 280, 900, 920, 'none', { stroke: INK, 'stroke-width': 5 }); R(gScroll, 104, 294, 872, 892, 'none', { stroke: INK, 'stroke-width': 2 });
for (const [x, y] of [[90, 280], [990, 280], [90, 1200], [990, 1200]]) { R(gScroll, x - 14, y - 14, 28, 28, RUST, { transform: `rotate(45 ${x} ${y})` }); }
for (let i = 0; i < 30; i++) E(gScroll, 120 + hash(i, 1) * 840, 300 + hash(i, 2) * 880, 20 + hash(i, 3) * 50, 8 + hash(i, 4) * 20, '#c9ae78', { opacity: 0.35, transform: `rotate(${hash(i, 5) * 180} ${120 + hash(i, 1) * 840} ${300 + hash(i, 2) * 880})` });
const panels = {};
const panel = (k) => (panels[k] = el('g', {}, gScroll));
const seal = (p, x, y, txt) => { const g = el('g', { transform: `translate(${x} ${y}) rotate(-6)` }, p); R(g, -110, -44, 220, 88, 'none', { stroke: RUST, 'stroke-width': 7 }); TX(g, 0, 18, txt, 48, RUST); return g; };
// l1: 1979 newspaper
{
  const p = panel('l1');
  const n = el('g', { transform: 'translate(540 760) rotate(-4)' }, p);
  R(n, -330, -380, 660, 700, CREAM, { stroke: INK, 'stroke-width': 4 });
  TX(n, 0, -300, 'EVENING NEWS', 56, INK, { 'font-family': 'Georgia, serif' }); R(n, -300, -280, 600, 5, INK);
  TX(n, -180, -210, '1979', 96, RUST);
  for (let k = 0; k < 4; k++) R(n, 0, -260 + k * 26, 290, 12, '#8a7a6a');
  const fig = el('g', { transform: 'translate(-150 300) scale(0.62)' }, n); const w3 = makeWoman(fig, PRINT); w3.pose({ x: 0, y: 0, tilt: 6 });
  for (let k = 0; k < 14; k++) R(n, 0, -130 + k * 30, 290 - (k % 3) * 40, 12, '#8a7a6a');
  seal(p, 760, 1080, 'GIFU');
}
// l2: rumor ripples across rows of houses
const ripples = [];
{
  const p = panel('l2');
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const x = 210 + c * 132 + (r % 2) * 40, y = 420 + r * 130;
    R(p, x - 34, y - 10, 68, 50, CREAM, { stroke: INK, 'stroke-width': 3 }); P(p, `M${x - 46} ${y - 8} L${x} ${y - 44} L${x + 46} ${y - 8}Z`, IND);
    const rp = C(p, x, y + 10, 10, 'none', { stroke: RUST, 'stroke-width': 5, opacity: 0 });
    ripples.push({ rp, d: Math.hypot(c - 1, r - 4) });
  }
  seal(p, 540, 1140, 'ALL JAPAN');
}
// l3: kids walking home in a group, teacher with flag
const kidsRow = el('g', {}, (panel('l3')));
{
  const mk = (x, s, teacher) => {
    const g = el('g', { transform: `translate(${x} 0) scale(${s})` }, kidsRow);
    for (const d of [-1, 1]) R(g, d * 12 - 6, -60, 12, 60, INK);
    P(g, 'M-34 -160 L34 -160 L40 -56 L-40 -56Z', teacher ? IND : (x % 2 ? IND : RUST));
    C(g, 0, -196, 38, CREAM, { stroke: INK, 'stroke-width': 3 });
    if (!teacher) { P(g, 'M-42 -206 Q0 -262 42 -206Z', '#e2b23a', { stroke: INK, 'stroke-width': 3 }); R(g, -26, -150, 52, 60, RUST, { rx: 8 }); }
    else { P(g, 'M-38 -206 Q0 -250 38 -206Z', INK); R(g, 34, -300, 6, 200, INK); P(g, 'M40 -300 L120 -280 L40 -258Z', '#e2b23a', { stroke: INK, 'stroke-width': 3 }); }
    C(g, -12, -194, 4, INK); C(g, 12, -194, 4, INK);
    return g;
  };
  mk(0, 1.5, true); for (let i = 1; i <= 6; i++) mk(-i * 120, 1.05, false);
}
{ const p = panels.l3; R(p, 90, 1000, 900, 6, INK); for (let i = 0; i < 6; i++) { const x = 140 + i * 160; R(p, x, 620, 100, 140, CREAM, { stroke: INK, 'stroke-width': 3 }); P(p, `M${x - 14} 622 L${x + 50} 570 L${x + 114} 622Z`, IND); } }
// q1: the woman in an alley, a lone kid
const q1 = panel('q1');
R(q1, 106, 296, 868, 888, '#d9c08c');
for (let i = 0; i < 4; i++) R(q1, 120 + i * 60, 360, 40, 640, '#c9ac74');
R(q1, 106, 1000, 868, 6, INK);
const wPrint = makeWoman(el('g', {}, q1), PRINT);
const kidPrint = el('g', {}, q1);
{ for (const d of [-1, 1]) R(kidPrint, d * 10 - 5, -46, 10, 46, INK); P(kidPrint, 'M-26 -120 L26 -120 L30 -44 L-30 -44Z', RUST); C(kidPrint, 0, -146, 28, CREAM, { stroke: INK, 'stroke-width': 3 }); P(kidPrint, 'M-32 -154 Q0 -196 32 -154Z', '#e2b23a', { stroke: INK, 'stroke-width': 3 }); }
// q2/q3: NO -> scissors
const q2 = panel('q2');
const noBubble = el('g', {}, q2); P(noBubble, 'M330 420 Q330 340 420 340 L660 340 Q750 340 750 420 Q750 500 660 500 L470 500 L410 560 L420 500 Q330 500 330 420Z', CREAM, { stroke: INK, 'stroke-width': 5 }); TX(noBubble, 540, 452, 'NO', 96, RUST);
const scis = el('g', { transform: 'translate(540 820)' }, q2);
const bladeA = el('g', {}, scis), bladeB = el('g', {}, scis);
for (const [b, s] of [[bladeA, 1], [bladeB, -1]]) { P(b, `M0 0 L${-14 * s} -12 L${-30 * s} -300 L${6 * s} -330 L${18 * s} -12Z`, '#c8c8c0', { stroke: INK, 'stroke-width': 5 }); C(b, 30 * s, 110, 52, 'none', { stroke: RUST, 'stroke-width': 22 }); R(b, -8 + 14 * s, 0, 16, 64, RUST, { transform: `rotate(${-20 * s})` }); }
C(scis, 0, 0, 12, INK);
const snipFx = el('g', {}, q2); for (let k = 0; k < 6; k++) R(snipFx, -4, -40, 8, 40, RUST, { transform: `translate(540 500) rotate(${k * 60}) translate(0 -60)` });
// q4/q5: close-up mask pull (on paper)
const q4 = panel('q4');
R(q4, 106, 296, 868, 888, '#1a1410');
const faceP = makeFace(el('g', { 'clip-path': 'url(#paperClip)' }, q4), { ...REAL, skin: '#ece4d2' });
const howTxt = TX(q4, 540, 1140, 'HOW ABOUT NOW?', 74, '#e8402a', { 'font-style': 'italic', transform: 'rotate(-4 540 1140)' });
// e: three ways out
const e1 = panel('e');
const cards = [0, 1, 2].map((i) => el('g', {}, e1));
{
  const [a, b, c] = cards;
  R(a, -300, -100, 600, 200, CREAM, { stroke: INK, 'stroke-width': 5, rx: 20 }); TX(a, 0, -12, '"You look…', 54, INK); TX(a, 0, 60, 'average."', 64, RUST);
  R(b, -300, -100, 600, 200, CREAM, { stroke: INK, 'stroke-width': 5, rx: 20 }); TX(b, 0, -4, 'POMADE ×3', 80, RUST); TX(b, 0, 62, 'say it three times', 36, INK);
  R(c, -300, -100, 600, 200, CREAM, { stroke: INK, 'stroke-width': 5, rx: 20 }); const cc = el('g', { transform: 'translate(-190 0)' }, c); drawCandy(cc, 1.0); TX(c, 70, -6, 'throw a', 46, INK); TX(c, 70, 58, 'CANDY', 72, RUST);
}
const numBadges = cards.map((cg, i) => { const g = el('g', { transform: 'translate(-300 -100)' }, cg); C(g, 0, 0, 40, RUST); TX(g, 0, 18, String(i + 1), 50, CREAM); return g; });

// ---------- SHOT E: school at sunset ----------
const gSchool = shot('school');
R(gSchool, -600, -200, 3000, 1400, 'url(#skySchool)');
const schoolSun = C(gSchool, 700, 760, 110, '#ffd98a', { opacity: 0.95 });
P(gSchool, 'M-600 900 L-200 700 L200 820 L600 660 L1000 800 L1400 680 L1800 820 L2400 700 L2400 1000 L-600 1000Z', '#6a3e6a');
const sch = el('g', {}, gSchool);
R(sch, -300, 560, 900, 480, '#e8d8c0'); R(sch, -320, 540, 940, 30, '#b8a080');
for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) R(sch, -260 + c * 124, 600 + r * 130, 80, 80, '#7a8ab0', { stroke: '#b8a080', 'stroke-width': 6 });
C(sch, 150, 500, 50, '#fff8e8', { stroke: '#b8a080', 'stroke-width': 8 }); R(sch, 148, 466, 5, 36, '#2a1a10'); R(sch, 149, 498, 26, 5, '#2a1a10');
R(sch, 100, 450, 100, 90, '#e8d8c0');
R(gSchool, -600, 1040, 3200, 1000, '#7a5a50'); R(gSchool, -600, GROUND - 40, 3200, 1000, '#6a4a48');
for (const x of [700, 920]) { R(gSchool, x, 860, 60, 290, '#bfae96'); R(gSchool, x - 8, 850, 76, 22, '#a8987e'); }
R(gSchool, 980, 1000, 2000, 50, '#8a6a60'); for (let x = 980; x < 3000; x += 60) R(gSchool, x, 960, 10, 90, '#8a6a60');
for (const x of [1500, 2100]) { R(gSchool, x - 7, 560, 14, 600, '#3a2a40'); P(gSchool, `M${x} 566 Q${x + 10} 540 ${x + 60} 548 L${x + 60} 558 Q${x + 14} 552 ${x + 6} 576Z`, '#3a2a40'); R(gSchool, x + 42, 556, 36, 12, '#8a7a6a', { rx: 5 }); }
const schoolActors = el('g', {}, gSchool);
const girlS = makeGirl(schoolActors);
const schoolTint = R(gSchool, -600, -200, 3600, 2400, '#2a2060', { style: 'mix-blend-mode:multiply', opacity: 0 });

// ---------- SHOT H: doorstep in the morning ----------
const gStep = shot('step');
R(gStep, -400, -200, 1900, 2400, '#f2ead8');
R(gStep, 200, 300, 680, 720, '#8a6240'); for (let k = 0; k < 6; k++) R(gStep, 214, 330 + k * 112, 652, 10, '#6b4a30'); R(gStep, 534, 300, 12, 720, '#6b4a30');
R(gStep, -400, 1020, 1900, 60, '#5a3e2a');
R(gStep, -400, 1080, 1900, 1000, '#cdbb98');
E(gStep, 540, 1180, 330, 70, '#a8a090'); E(gStep, 540, 1168, 320, 62, '#bdb6a6');
const wrapper = el('g', { transform: 'translate(560 1150) rotate(-18)' }, gStep);
P(wrapper, 'M-60 -14 Q0 -30 60 -12 Q70 4 60 18 Q0 30 -60 14 Q-70 0 -60 -14Z', '#f3d27a', { stroke: '#c89a3a', 'stroke-width': 4 });
P(wrapper, 'M-60 -14 L-100 -36 L-92 0 L-100 30 L-60 14Z', '#f3d27a', { stroke: '#c89a3a', 'stroke-width': 4 }); P(wrapper, 'M60 -12 L96 -34 L90 2 L98 30 L60 18Z', '#f3d27a', { stroke: '#c89a3a', 'stroke-width': 4 });
S(wrapper, 'M-40 -6 L40 4 M-30 10 L30 14', '#c89a3a', 3);
const sunbeam = P(gStep, 'M-400 -200 L300 -200 L1100 1300 L200 1300Z', '#fff6d8', { opacity: 0.35 });

const SHOTS = [gStreet, faceGroup, gHouse, gIn, gScroll, gSchool, gStep];
const captions = makeCaptions($('captions'), TL);
const cuts = [T.closeUp, T.B, T.C, T.D, T.E, T.F, T.G, T.door, T.H, T.C2, T.I, T.l2, T.l3, T.q1, T.q2, T.q4, T.e1].sort((a, b) => a - b);

window.renderAt = (t) => {
  captions(t);
  SHOTS.forEach((s) => vis(s, false));
  for (const k in panels) vis(panels[k], false);
  vis(candyFly, false); vis(speech, false); blackout.setAttribute('opacity', 0);
  [woman.g, girl.g, girlH.g, granny.g].forEach((g) => vis(g, true));
  street.lamps.forEach((l) => { vis(l.light, true); l.bulb.setAttribute('fill', '#fff3c8'); });
  let fade = 0;
  for (const c of cuts) fade = Math.max(fade, 1 - Math.abs(t - c) / 0.28);
  fade = Math.max(fade, sub(t, DURATION - 1.2, DURATION - 0.2), 1 - t / 0.5);
  $('title').style.opacity = 0;

  // ===== street-based shots =====
  const streetNight = (dusk) => {
    vis(gStreet, true);
    street.tint.setAttribute('opacity', lerp(0.72, 0.38, dusk));
    $('ss0').setAttribute('stop-color', mixHex('#0b1030', '#3b2a63', dusk)); $('ss1').setAttribute('stop-color', mixHex('#2a3a6e', '#e07a6a', dusk));
    street.moon.setAttribute('opacity', 1 - dusk);
    street.lit.forEach((w, i) => w.setAttribute('opacity', hash(i, 9) < 0.5 + 0.5 * (1 - dusk) ? 0.9 : 0));
  };
  const lampOff = (idx, on) => { const l = street.lamps[idx]; vis(l.light, on); l.bulb.setAttribute('fill', on ? '#fff3c8' : '#4a4a5a'); };

  if (t < T.closeUp) {
    // A: cold open — the woman under a lamp, slow push
    streetNight(0);
    const k = ease(sub(t, 0, T.closeUp));
    cam(gStreet, lerp(1450, 1580, k), lerp(800, 760, k), lerp(0.7, 1.15, k));
    woman.pose({ x: 1560, tilt: 6 + 2 * Math.sin(t * 0.8), glow: 0.4 + 0.3 * Math.sin(t * 2) ** 2, arms: [3, -3] });
    girl.g.setAttribute('display', 'none');
    if (t > T.pretty - 0.1) { vis(speech, true); speech.setAttribute('transform', `translate(1560 420) scale(${backOut(sub(t, T.pretty - 0.1, T.pretty + 0.25))})`); speechTxt.textContent = 'Am I pretty?'; }
    if (hash(Math.floor(t * 30), 4) < 0.04) lampOff(2, false);
  } else if (t < T.B) {
    // A2: close-up of the masked face
    vis(faceGroup, true);
    const k = sub(t, T.closeUp, T.B);
    face.pose({ s: lerp(1.0, 1.12, k), y: 780, glow: 0.5 + 0.4 * k, wide: 0.3 * ease(sub(t, wAt('o3', 'no'), wAt('o3', 'no') + 0.3)) });
    faceTxt.textContent = '';
  } else if (t < T.C) {
    // B: arriving at grandma's house, summer day
    vis(gHouse, true); houseTint.setAttribute('opacity', 0); winGlow.forEach((w) => w.setAttribute('opacity', 0)); dg2.setAttribute('opacity', 0);
    const k = ease(sub(t, T.B, T.C));
    cam(gHouse, lerp(560, 600, k), lerp(820, 860, k), lerp(0.95, 1.08, k));
    doorL.setAttribute('transform', 'translate(0 0)'); doorR.setAttribute('transform', 'translate(0 0)');
    const walk = sub(t, T.B, T.B + 2.6);
    girlH.g.removeAttribute('display');
    girlH.pose({ x: lerp(-80, 330, walk), walk: walk < 1 ? 1 : 0, p: t * 9, eye: walk < 1 ? 'calm' : 'happy', mouth: 'smile' });
    granny.pose({ x: 720, eye: 'smile', arms: [8, 150 + 18 * Math.sin(t * 7)], mouth: 'smile' });
  } else if (t < T.D) {
    // C: grandma's rules (interior, evening)
    vis(gIn, true);
    const tm2 = L.m2.start, tm3 = L.m3.start - 0.1, tm4 = L.m4.start - 0.1;
    let cx = 540, cy = 760, s = 1.05;
    if (t < tm3) { const k = ease(sub(t, T.C, tm3)); cx = lerp(520, 470, k); cy = lerp(780, 720, k); s = lerp(1.05, 1.2, k); }
    else if (t < tm4) { const k = ease(sub(t, tm3, tm4)); cx = 540; cy = lerp(800, 780, k); s = lerp(1.2, 1.3, k); }
    else { const k = ease(sub(t, tm4, T.D)); cx = lerp(560, 640, k); cy = lerp(760, 720, k); s = lerp(1.1, 1.0, k); }
    cam(gIn, cx, cy, s);
    clockHand.setAttribute('transform', `rotate(${t * 6} 560 470)`);
    const dim = ease(sub(t, T.kuchi - 0.4, T.kuchi + 0.4));
    inTint.setAttribute('opacity', dim * 0.6); lampLight.setAttribute('opacity', 1 - dim * 0.7 + (dim > 0.5 && hash(Math.floor(t * 20), 2) < 0.12 ? -0.3 : 0));
    winSky.setAttribute('fill', mixHex('#e9925a', '#2b3566', ease(sub(t, T.C, T.D))));
    shadowLady.setAttribute('opacity', 0.9 * ease(sub(t, T.kuchi, T.kuchi + 1.2)));
    const giving = t >= tm3 && t < tm4;
    const gk = sub(t, T.candy - 0.3, T.candy + 0.6);
    const oneRule = t >= wAt('m2', 'one') - 0.1 && t < tm3;
    grannyIn.pose({ x: 340, y: 1060, eye: t >= tm4 ? 'open' : 'smile', mouth: t >= tm4 ? 'flat' : 'smile', arms: oneRule ? [8, 160] : giving ? [8, gk < 1 ? -70 : 8] : [8, -8], candy: giving && gk < 0.5 ? 1 : 0, tilt: t >= tm4 ? -6 : 0 });
    vis(candyMove, giving && gk >= 0.5 && gk < 1);
    if (giving) { const u = sub(gk, 0.5, 1); candyMove.setAttribute('transform', `translate(${lerp(500, 690, u)} ${lerp(860, 900, u) - Math.sin(u * Math.PI) * 60})`); }
    const scared = t >= T.kuchi;
    girlIn.pose({ x: 740, y: 1060, eye: scared ? 'scared' : 'calm', mouth: scared ? 'o' : t > T.candy + 0.6 && giving ? 'smile' : 'flat', flip: true, sweat: scared, arms: [8, -8] });
    if (t >= T.kuchi + 0.2) $('title').style.opacity = Math.min(1, (t - T.kuchi - 0.2) / 0.3, (T.D - t) / 0.3);
  } else if (t < T.E) {
    // D: the legend, on old paper
    vis(gScroll, true);
    const k = (a, b) => ease(sub(t, a, b));
    if (t < T.l2) {
      vis(panels.l1, true); cam(gScroll, 540, lerp(1000, 960, k(T.D, T.l2)), lerp(0.96, 1.0, k(T.D, T.l2)));
    } else if (t < T.l3) {
      vis(panels.l2, true); cam(gScroll, 540, 960, 1.0);
      ripples.forEach(({ rp, d }) => { const ph = t - T.l2 - d * 0.35; rp.setAttribute('opacity', ph > 0 ? Math.max(0, 1 - (ph % 1.2) / 1.2) : 0); rp.setAttribute('r', ph > 0 ? 10 + (ph % 1.2) * 70 : 10); });
    } else if (t < T.q1) {
      vis(panels.l3, true); cam(gScroll, 540, 960, 1.0);
      kidsRow.setAttribute('transform', `translate(${lerp(820, 1000, k(T.l3, T.q1))} 1000)`);
      [...kidsRow.children].forEach((kd, i) => kd.setAttribute('transform', kd.getAttribute('transform').replace(/translate\([^)]*\)/, `translate(${i === 0 ? 0 : -i * 120} ${-Math.abs(Math.sin(t * 8 + i)) * 8})`)));
    } else if (t < T.q2) {
      vis(panels.q1, true);
      const kk = k(T.q1, T.q2);
      cam(gScroll, lerp(540, 600, kk), lerp(960, 900, kk), lerp(1.0, 1.12, kk));
      wPrint.pose({ x: 720, y: 1000, s: 0.95, tilt: 8, glow: 0.8, bend: t > T.alone ? -10 * ease(sub(t, T.alone, T.alone + 0.6)) : 0 });
      kidPrint.setAttribute('transform', `translate(${lerp(300, 380, kk)} 1000) scale(1.4)`);
    } else if (t < T.q4) {
      vis(panels.q2, true); cam(gScroll, 540, 960, 1.0);
      noBubble.setAttribute('transform', `translate(540 440) scale(${backOut(sub(t, T.no - 0.1, T.no + 0.2))}) translate(-540 -440)`);
      noBubble.setAttribute('opacity', t > T.no - 0.1 ? 1 : 0);
      const sk = backOut(sub(t, T.scissors - 0.3, T.scissors + 0.1));
      const snip = t > T.scissors ? Math.abs(Math.sin((t - T.scissors) * 9)) : 0.15;
      scis.setAttribute('transform', `translate(540 860) scale(${sk * 1.1})`);
      bladeA.setAttribute('transform', `rotate(${snip * 22})`); bladeB.setAttribute('transform', `rotate(${-snip * 22})`);
      snipFx.setAttribute('opacity', t > T.scissors && snip < 0.25 ? 1 : 0);
    } else if (t < T.e1) {
      vis(panels.q4, true);
      const mk = ease(sub(t, T.pulls, T.pulls + 0.9));
      const shake = t > T.now ? (hash(Math.floor(t * 30), 8) - 0.5) * 8 : 0;
      cam(gScroll, 540 + shake, 960, lerp(1.0, 1.04, sub(t, T.q4, T.e1)));
      faceP.pose({ x: 540, y: 720, s: 1.0, mask: mk, wide: ease(sub(t, T.ear, T.ear + 0.4)), glow: 0.7, open: ease(sub(t, T.now, T.now + 0.3)) });
      howTxt.setAttribute('opacity', t > T.now ? 1 : 0);
    } else {
      vis(panels.e, true); cam(gScroll, 540, 960, 1.0);
      const at = [T.average - 0.5, T.pomade - 0.3, T.throwCandy - 0.3];
      cards.forEach((c, i) => { const kk = backOut(sub(t, at[i], at[i] + 0.3)); c.setAttribute('transform', `translate(540 ${480 + i * 270}) scale(${kk}) rotate(${(i - 1) * 2})`); c.setAttribute('opacity', t > at[i] ? 1 : 0); });
    }
  } else if (t < T.F) {
    // E: school at sunset, she walks out alone
    vis(gSchool, true);
    const k = sub(t, T.E, T.F);
    schoolTint.setAttribute('opacity', 0.55 * ease(sub(t, T.sun - 0.5, T.F)));
    schoolSun.setAttribute('cy', lerp(760, 960, ease(k)));
    const gx = lerp(640, 1500, k);
    cam(gSchool, lerp(500, gx + 60, ease(k)), 800, lerp(0.85, 1.0, ease(k)));
    girlS.pose({ x: gx, walk: 1, p: t * 8, eye: 'calm', mouth: 'flat', s: 1 });
  } else if (t < T.G) {
    // F: the flickering lamps — she gets closer each time
    streetNight(0.35 - 0.35 * sub(t, T.F, T.G));
    const fl = (w) => (t > w - 0.05 && t < w + 0.08) || (t > w + 0.2 && t < w + 0.3) || (t > w + 0.42 && t < w + 0.7);
    const dark1 = fl(T.flick1), dark2 = fl(T.flick2), dark3 = fl(T.flick3);
    const gx = t < T.standing - 0.5 ? lerp(620, 760, sub(t, T.F, T.standing - 0.5)) : 760;
    const walking = t < T.standing - 0.5;
    let wx = null, lampIdx = -1;
    if (t >= T.flick1 + 0.6) { wx = 2160; lampIdx = 3; }
    if (t >= T.flick2 + 0.3) { wx = 1560; lampIdx = 2; }
    if (t >= T.flick3 + 0.3) { wx = 1180; lampIdx = 2; }
    let cx = 1000, s = 0.72;
    if (t >= T.standing - 0.4) { const k = ease(sub(t, T.standing - 0.4, T.standing + 0.6)); cx = lerp(1000, 1500, k); s = lerp(0.72, 0.62, k); }
    if (t >= T.flick2 + 0.3) { cx = 1200; s = 0.75; }
    if (t >= T.flick3 + 0.3) { cx = 980; s = 0.92 + 0.04 * sub(t, T.flick3, T.G); }
    const shake = t >= T.flick3 + 0.3 ? (hash(Math.floor(t * 30), 2) - 0.5) * 6 : 0;
    cam(gStreet, cx + shake, 790, s);
    girl.g.removeAttribute('display');
    const scared = t >= T.standing - 0.2;
    girl.pose({ x: gx, walk: walking ? 1 : 0, p: t * 8, eye: scared ? 'scared' : 'calm', mouth: scared ? 'o' : 'flat', sweat: t > T.flick2, shake: t > T.flick2 ? 4 : 0, t });
    vis(woman.g, wx !== null);
    if (wx !== null) woman.pose({ x: wx, tilt: 8, glow: 0.9, arms: [3, -3], flip: true });
    const anyDark = dark1 || dark2 || dark3;
    if (anyDark) { [1, 2, 3, 4].forEach((i) => lampOff(i, false)); blackout.setAttribute('opacity', 0.55); }
  } else if (t < T.door) {
    // G: confrontation
    streetNight(0);
    girl.g.removeAttribute('display'); vis(woman.g, true);
    const bend = ease(sub(t, T.bent, T.bent + 2.4));
    const spun = t >= T.spun;
    if (!spun) {
      const zoom = lerp(1.25, 1.55, ease(sub(t, T.G, T.spun)));
      cam(gStreet, lerp(1000, 960, bend), lerp(820, 760, bend), zoom);
      const throwK = sub(t, T.threw - 0.2, T.threw + 0.1);
      const reach = t >= T.grab && t < T.threw - 0.2;
      girl.pose({ x: 860, eye: 'scared', mouth: 'o', sweat: true, shake: 5, t, arms: throwK > 0 ? [8, lerp(-30, 200, throwK)] : reach ? [8, -30] : [20, -20], candy: reach || (throwK > 0 && throwK < 1) });
      woman.pose({ x: 1110, flip: true, bend: bend * 38, tilt: -bend * 18, glow: 0.6 + 0.4 * (t > T.prettyQ), wide: t > T.prettyQ ? 0.5 : 0, arms: [3 + bend * 10, -3 + bend * 30] });
      if (t > T.prettyQ - 0.1 && t < T.grab) { vis(speech, true); speech.setAttribute('transform', `translate(1010 520) scale(${0.8 * backOut(sub(t, T.prettyQ - 0.1, T.prettyQ + 0.2))})`); }
      if (t > T.threw) { vis(candyFly, true); const u = sub(t, T.threw, T.threw + 0.9); candyFly.setAttribute('transform', `translate(${lerp(940, 300, u)} ${lerp(880, 1140, u) - Math.sin(u * Math.PI) * 420}) rotate(${u * 720})`); }
    } else {
      const k = sub(t, T.spun, T.door);
      cam(gStreet, lerp(960, 1050, k), 780, lerp(1.4, 1.1, k));
      woman.pose({ x: 1110 - ease(sub(t, T.spun + 0.15, T.spun + 1.2)) * 900, flip: false, squash: t < T.spun + 0.15 ? lerp(1, -0.2, sub(t, T.spun, T.spun + 0.15)) : 1, bend: 30, tilt: 6, glow: 1, arms: [-60, -20] });
      vis(candyFly, true); candyFly.setAttribute('transform', 'translate(300 1140) rotate(0)');
      const run = t >= T.ran - 0.1;
      girl.pose({ x: run ? 860 + (t - T.ran) * 900 : 860, flip: false, walk: run ? 1.4 : 0, p: t * 16, eye: 'scared', mouth: 'o', sweat: true, t });
    }
  } else if (t < T.H) {
    // G2: home — grandma's door at night slides shut
    vis(gHouse, true); houseTint.setAttribute('opacity', 0.75); winGlow.forEach((w) => w.setAttribute('opacity', 0.8)); dg2.setAttribute('opacity', 0);
    cam(gHouse, 560, 860, 1.05);
    const k = sub(t, T.door, T.doorW + 0.3);
    girlH.g.removeAttribute('display');
    girlH.pose({ x: lerp(-60, 550, k), walk: k < 1 ? 1.4 : 0, p: t * 16, eye: 'scared', mouth: 'o', sweat: true });
    vis(girlH.g, k < 1);
    granny.g.setAttribute('display', 'none');
    const shut = ease(sub(t, T.doorW + 0.2, T.doorW + 0.6));
    doorL.setAttribute('transform', `translate(${-100 * (1 - shut)} 0)`);
    dg2.setAttribute('opacity', 0.75 * (1 - shut));
  } else if (t < T.C2) {
    // H: next morning, the wrapper on the doorstep
    vis(gStep, true);
    const k = ease(sub(t, T.H, T.C2));
    cam(gStep, lerp(540, 560, k), lerp(900, 1100, k), lerp(1.0, 1.7, k));
  } else if (t < T.I) {
    // C2: grandma gives two candies — "She's always hungry."
    vis(gIn, true); inTint.setAttribute('opacity', 0); lampLight.setAttribute('opacity', 0.35); shadowLady.setAttribute('opacity', 0);
    winSky.setAttribute('fill', '#9fd3e8');
    const hungry = t >= T.hungry - 0.1;
    const k = ease(sub(t, T.hungry - 0.2, T.I));
    cam(gIn, lerp(560, 360, k), lerp(780, 680, k), lerp(1.1, 1.65, k));
    const gk = sub(t, T.two - 0.3, T.two + 0.6);
    grannyIn.pose({ x: 340, y: 1060, eye: 'smile', mouth: hungry ? 'sly' : 'smile', arms: [8, gk > 0 && gk < 1 ? -70 : 8], candy: gk < 0.6 ? 2 : 0 });
    girlIn.pose({ x: 740, y: 1060, flip: true, eye: hungry ? 'scared' : 'calm', mouth: hungry ? 'o' : 'flat', arms: [8, -8] });
    vis(candyMove, gk >= 0.6 && gk < 1);
    if (gk >= 0.6) { const u = sub(gk, 0.6, 1); candyMove.setAttribute('transform', `translate(${lerp(500, 690, u)} ${lerp(860, 900, u) - Math.sin(u * Math.PI) * 60})`); }
  } else {
    // I: walking home alone… she's under the far lamp
    const closeK = t >= T.just + 0.9;
    if (!closeK) {
      streetNight(0);
      const k = sub(t, T.I, T.just + 0.9);
      girl.g.removeAttribute('display');
      girl.pose({ x: lerp(500, 820, k), walk: 1, p: t * 8, eye: 'calm', mouth: 'flat' });
      vis(woman.g, t > T.just - 0.6);
      woman.pose({ x: 2160, flip: true, tilt: lerp(8, -4, sub(t, T.just - 0.2, T.just + 0.5)), glow: 1 });
      cam(gStreet, lerp(900, 1500, ease(k)), 800, lerp(0.8, 0.7, k));
      if (hash(Math.floor(t * 30), 6) < 0.05) lampOff(3, false);
    } else {
      vis(faceGroup, true);
      const k = sub(t, T.just + 0.9, DURATION);
      face.pose({ s: lerp(1.3, 1.5, k), y: 820, glow: 1, wide: 0.2 });
    }
  }
  $('fade').style.opacity = clamp01(fade);
  show($('src'), t, L.l1.start + 0.3, T.q1 - 0.1, { pop: false });
};

window.DURATION = DURATION;
const steps = (a, b, rate, g = 0.18) => Array.from({ length: Math.max(0, Math.floor((b - a) * rate)) }, (_, i) => ({ t: a + i / rate, type: 'scrape', dur: 0.06, gain: g }));
const flick = (w) => [{ t: w - 0.05, type: 'crackle', dur: 0.75, gain: 0.7 }, { t: w + 0.42, type: 'thump', f: 50, gain: 0.5 }];
window.SFX = [
  { t: 0.2, type: 'swell', dur: 0.2, gain: 0.3 },
  { t: T.pretty, type: 'whoosh', dur: 1.2, gain: 0.35 },
  { t: T.closeUp + 0.05, type: 'thump', f: 45, gain: 1.0 },
  { t: T.closeUp + 0.05, type: 'rumble', dur: 2.2, gain: 0.5 },
  { t: T.B + 0.1, type: 'chime', f: 1318, gain: 0.25 },
  ...steps(T.B + 0.1, T.B + 2.6, 4, 0.12),
  { t: T.candy, type: 'chime', f: 988, gain: 0.3 },
  { t: T.kuchi, type: 'thump', f: 48, gain: 0.9 }, { t: T.kuchi, type: 'rumble', dur: 2.5, gain: 0.5 },
  { t: T.D, type: 'whoosh', dur: 0.6, gain: 0.35 },
  ...[T.l2, T.l3, T.q1, T.q2, T.q4, T.e1].map((x) => ({ t: x, type: 'whoosh', dur: 0.5, gain: 0.3 })),
  ...Array.from({ length: 6 }, (_, i) => ({ t: T.scissors + i * 0.35, type: 'scrape', dur: 0.07, gain: 0.5 })),
  { t: T.pulls + 0.3, type: 'swell', dur: 1.2, gain: 0.5 },
  { t: T.now, type: 'thump', f: 42, gain: 1.1 }, { t: T.now, type: 'rumble', dur: 2.4, gain: 0.6 },
  { t: T.average - 0.5, type: 'thump', f: 140, gain: 0.35 }, { t: T.pomade - 0.3, type: 'thump', f: 140, gain: 0.35 }, { t: T.throwCandy - 0.3, type: 'chime', f: 988, gain: 0.3 },
  ...steps(T.E + 0.1, T.standing - 0.5, 4, 0.14),
  ...flick(T.flick1), ...flick(T.flick2), ...flick(T.flick3),
  { t: T.standing, type: 'swell', dur: 1.0, gain: 0.45 },
  { t: T.flick2 + 0.3, type: 'thump', f: 45, gain: 1.0 }, { t: T.flick3 + 0.3, type: 'thump', f: 40, gain: 1.2 },
  ...Array.from({ length: 10 }, (_, i) => ({ t: T.bent + i * 0.42, type: 'thump', f: 60, gain: 0.35 + i * 0.03 })),
  { t: T.prettyQ, type: 'swell', dur: 0.8, gain: 0.6 },
  { t: T.threw, type: 'whoosh', dur: 0.5, gain: 0.6 }, { t: T.threw + 0.9, type: 'chime', f: 1568, gain: 0.25 },
  { t: T.spun, type: 'whoosh', dur: 0.35, gain: 0.7 }, { t: T.spun, type: 'thump', f: 70, gain: 0.7 },
  ...steps(T.ran, T.doorW + 0.3, 7, 0.22),
  { t: T.doorW + 0.55, type: 'thump', f: 90, gain: 1.0 },
  { t: T.wrapper, type: 'chime', f: 784, gain: 0.25 },
  { t: T.two, type: 'chime', f: 988, gain: 0.25 },
  { t: T.hungry + 0.6, type: 'swell', dur: 0.8, gain: 0.45 },
  ...steps(T.I, T.just + 0.9, 4, 0.12),
  { t: T.just + 0.9, type: 'thump', f: 40, gain: 1.2 }, { t: T.just + 0.9, type: 'rumble', dur: 2.0, gain: 0.6 },
];
window.MUSIC = { style: 'dread', step: 0.85, gain: 0.85 };
window.renderAt(0);
window.sceneReady = true;
