// "The Kelpie" — a ~1:40 folk-horror story in flat 2D vector (Scottish water horse).
// Narrator Hana again (recurring), her grandad, a horse rig, and a Celtic-manuscript legend section.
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
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/kelpie/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  closeUp: L.o3.start - 0.1, drip: wAt('o2', 'dripping'),
  B: L.m1.start - 0.25, loch: wAt('m2', 'loch'), C: L.m3.start - 0.15, kelpieW: wAt('m4', 'kelpie'),
  D: L.l1.start - 0.25, l2: L.l2.start - 0.15, l3: L.l3.start - 0.15, l4: L.l4.start - 0.15, tenth: wAt('l4', 'tenth'), stuck: wAt('l4', 'stuck'), l5: L.l5.start - 0.15, ran: wAt('l5', 'ran'),
  e1: L.e1.start - 0.15, bridleW: wAt('e1', 'bridle'), controls: wAt('e2', 'controls'),
  E: L.s1.start - 0.3, splash: wAt('s1', 'splash'),
  F: L.s3.start - 0.15, s4: L.s4.start - 0.1, still: wAt('s4', 'perfectly'), s5: L.s5.start - 0.1, s6: L.s6.start - 0.1, s7: L.s7.start - 0.1, smiled: wAt('s7', 'smiled'),
  G: L.s8.start - 0.1, s9: L.s9.start - 0.1, gone: wAt('s9', 'gone'), ripples: wAt('s9', 'ripples'),
  H: L.t1.start - 0.25, chest: wAt('t1', 'unlocked'), t2: L.t2.start - 0.1, wet: wAt('t2', 'wet'), t3: L.t3.start - 0.1, t4: L.t4.start - 0.1,
  I: L.end.start - 0.2, pockets: wAt('end', 'pockets'),
};
const root = $('root');
const shot = (name) => el('g', { id: name }, root);
const cam = (g, cx, cy, s = 1, r = 0) => g.setAttribute('transform', `translate(540 960) rotate(${r}) scale(${s}) translate(${-cx} ${-cy})`);
const GROUND = 1180;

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


function drawCandy(p, s = 1) {
  const g = el('g', { }, p), c = el('g', { transform: `scale(${s})` }, g);
  P(c, 'M-34 0 L-62 -20 L-58 0 L-62 20Z', '#f3d27a'); P(c, 'M34 0 L62 -20 L58 0 L62 20Z', '#f3d27a');
  C(c, 0, 0, 34, '#e3922a'); C(c, 0, 0, 26, '#f0a83a'); E(c, -10, -12, 10, 6, '#fff3c8', { opacity: 0.8 });
  return g;
}



// ---------- grandad ----------
function makeGrandad(parent) {
  const g = el('g', {}, parent), flip = el('g', {}, g);
  const legs = [-1, 1].map((s) => { const l = el('g', {}, flip); R(l, -15, 0, 30, 140, '#4a4038'); P(l, 'M-17 130 h36 a9 9 0 0 1 0 18 h-36z', '#2a1e16'); return { l, s }; });
  const arms = [-1, 1].map((s) => { const a = el('g', {}, flip); R(a, -15, -4, 30, 120, '#4f6a4a', { rx: 12 }); C(a, 0, 122, 16, SKIN); return { a, s }; });
  P(flip, 'M-62 -300 Q-64 -316 -36 -318 L36 -318 Q64 -316 62 -300 L68 -136 L-68 -136 Z', '#4f6a4a');
  for (let k = 0; k < 6; k++) S(flip, `M${-56 + k * 22} -310 L${-58 + k * 23} -140`, '#455e40', 3);
  P(flip, 'M-30 -318 L0 -250 L30 -318Z', '#e8e0d0');
  const head = el('g', {}, flip);
  C(head, 0, 0, 70, SKIN);
  P(head, 'M-62 10 Q-70 90 0 104 Q70 90 62 10 Q40 40 0 42 Q-40 40 -62 10Z', '#e8e4de');
  P(head, 'M-30 30 Q0 20 30 30 Q20 44 0 42 Q-20 44 -30 30Z', '#d8d4ce');
  P(head, 'M-80 -24 Q-76 -86 0 -88 Q82 -86 86 -30 L104 -22 Q60 -40 -80 -24Z', '#6b5a48');
  R(head, -80, -30, 166, 10, '#57483a', { rx: 4 });
  for (const s of [-1, 1]) S(head, `M${s * 26 - 16} -20 L${s * 26 + 16} -18`, '#e8e4de', 7);
  const eyesOpen = el('g', {}, head); for (const s of [-1, 1]) C(eyesOpen, s * 26, -2, 6, '#2a1a10');
  const eyesWide = el('g', {}, head); for (const s of [-1, 1]) { C(eyesWide, s * 26, -2, 13, '#fff', { stroke: '#2a1a10', 'stroke-width': 3 }); C(eyesWide, s * 26, -1, 5, '#2a1a10'); }
  E(head, 0, 14, 12, 9, '#e8a888');
  const mFlat = S(head, 'M-14 50 L14 50', '#7a3a2a', 5), mOpen = E(head, 0, 54, 14, 16, '#5a2020');
  function pose(o) {
    const s = o.s ?? 1, p = o.p ?? 0, run = o.walk ?? 0;
    g.setAttribute('transform', `translate(${o.x} ${o.y ?? GROUND}) scale(${s})`);
    flip.setAttribute('transform', `scale(${o.flip ? -1 : 1} 1)`);
    legs.forEach(({ l, s: sd }) => l.setAttribute('transform', `translate(${sd * 26} -148) rotate(${sd * Math.sin(p) * 26 * run})`));
    arms.forEach(({ a, s: sd }, i) => a.setAttribute('transform', `translate(${sd * 62} -306) rotate(${o.arms ? o.arms[i] : sd * 6})`));
    head.setAttribute('transform', `translate(0 -380) rotate(${o.tilt ?? 0})`);
    vis(eyesOpen, !o.wide); vis(eyesWide, !!o.wide); vis(mFlat, !o.shout); vis(mOpen, !!o.shout);
  }
  return { g, pose };
}

// ---------- the horse (side view, facing left; origin at the hooves) ----------
const HORSE = { body: '#17181f', hi: '#2e3746', mane: '#0b0c10', far: '#0e0f14', eye: '#e8fbff', hoof: '#08080b' };
const HPRINT = { body: '#1f2a24', hi: '#3a5a4a', mane: '#141a16', far: '#141a16', eye: '#c84a32', hoof: '#141a16' };
function makeHorse(parent, pal, id) {
  const g = el('g', id ? { id } : {}, parent), flip = el('g', {}, g);
  const tail = el('g', {}, flip); P(tail, 'M0 0 Q90 40 84 210 Q80 260 62 300 Q50 200 26 130 Q10 70 -10 30Z', pal.mane);
  const legs = [[-150, 1], [80, 1], [-95, 0], [140, 0]].map(([x, far]) => { const l = el('g', {}, flip); P(l, 'M-16 0 L16 0 L12 150 Q16 170 10 190 L9 276 L-9 276 L-10 190 Q-16 170 -12 150Z', far ? pal.far : pal.body); R(l, -14, 270, 28, 30, pal.hoof, { rx: 6 }); return { l, x, far }; });
  legs.sort((a, b) => b.far - a.far);
  legs.forEach(({ l }) => flip.appendChild(l));
  const body = E(flip, 0, -400, 190, 112, pal.body);
  const bodyHi = E(flip, -10, -462, 150, 34, pal.hi, { opacity: 0.55 });
  const neck = el('g', {}, flip);
  P(neck, 'M50 50 L80 -50 L-40 -250 L-150 -205 L-80 70Z', pal.body);
  P(neck, 'M60 -30 L-40 -226 L-60 -220 L40 -20Z', pal.hi, { opacity: 0.45 });
  const head = el('g', {}, neck);
  P(head, 'M30 -10 Q50 30 20 70 L-80 180 Q-110 206 -140 190 Q-160 176 -150 150 L-60 30 Q-30 -20 30 -10Z', pal.body);
  P(head, 'M10 -12 L-6 -60 L22 -30Z', pal.body); P(head, 'M34 -6 L30 -56 L50 -20Z', pal.body);
  E(head, -142, 166, 9, 6, pal.mane, { transform: 'rotate(40 -142 166)' });
  E(head, -8, 30, 14, 9, pal.mane);
  const eyeGlow = el('g', { filter: 'url(#eyeGlow)' }, head); C(eyeGlow, -10, 29, 6, pal.eye);
  C(head, -10, 29, 3, pal.eye);
  const mouthFlat = S(head, 'M-150 178 Q-120 196 -96 186', pal.mane, 4);
  const smile = el('g', {}, head);
  P(smile, 'M-152 176 Q-110 214 -40 120 Q-90 186 -152 176Z', '#2a0a0a');
  for (let k = 0; k < 7; k++) { const u = k / 7, x = lerp(-146, -52, u), y = lerp(180, 126, u) + 12 * Math.sin(u * Math.PI); P(smile, `M${x} ${y - 6} L${x + 7} ${y + 8} L${x + 14} ${y - 6}Z`, '#f4f0e6'); }
  const mane = el('g', {}, neck);
  const MP = [];
  for (let k = 0; k < 9; k++) { const u = k / 8, x = lerp(-110, 50, u), y = lerp(-228, -20, u); MP.push([x - 30, y + 60 + (k % 2) * 30]); }
  P(mane, `M-120 -236 ${MP.map(([x, y], k) => `L${x + 20} ${y - 70} L${x} ${y}`).join(' ')} L70 -30 L60 -40 L-40 -232Z`, pal.mane);
  P(mane, 'M-10 -30 Q-50 0 -60 70 L-40 40 L-30 90 Q-10 20 10 -10Z', pal.mane, { transform: 'translate(0 0)' });
  const drips = MP.map((m, i) => C(neck, m[0], m[1], 5, '#9fc8e0', { opacity: 0 }));
  function pose(o) {
    const s = o.s ?? 1, long = o.long ?? 1, ext = (long - 1) * 190;
    g.setAttribute('transform', `translate(${o.x} ${o.y ?? GROUND}) scale(${s})`);
    flip.setAttribute('transform', `scale(${o.flip ? -1 : 1} 1)`);
    body.setAttribute('rx', 190 * long); body.setAttribute('cx', ext); bodyHi.setAttribute('rx', 150 * long); bodyHi.setAttribute('cx', ext - 10);
    const p = o.p ?? 0, run = o.walk ?? 0;
    legs.forEach(({ l, x }, i) => l.setAttribute('transform', `translate(${x + (x > 0 ? ext * 2 : 0)} -300) rotate(${Math.sin(p + i * 1.6) * 28 * run})`));
    tail.setAttribute('transform', `translate(${180 + ext * 2} -470) rotate(${6 * Math.sin((o.t ?? 0) * 1.3)})`);
    neck.setAttribute('transform', `translate(-130 -430) rotate(${-(o.lower ?? 0) * 55 + (o.toss ?? 0)})`);
    head.setAttribute('transform', `translate(-95 -232) rotate(${(o.lower ?? 0) * 14}) scale(1.35)`);
    vis(smile, !!o.smile); vis(mouthFlat, !o.smile);
    eyeGlow.setAttribute('opacity', o.glow ?? 0.5);
    const dr = o.drip ?? 0, t = o.t ?? 0;
    drips.forEach((d, i) => { const ph = (t * (0.9 + 0.2 * hash(i, 1)) + hash(i, 2)) % 1; d.setAttribute('opacity', dr * (1 - ph)); d.setAttribute('cy', MP[i][1] + ph * 220); d.setAttribute('cx', MP[i][0]); });
  }
  return { g, pose };
}
// close-up head (profile facing left)
function makeHorseHead(parent) {
  const g = el('g', {}, parent);
  P(g, 'M260 -420 Q420 -200 400 200 L480 900 L120 900 Q160 400 120 200Z', '#0b0c10');
  P(g, 'M200 -320 Q280 -200 250 0 Q220 200 60 330 Q-40 410 -170 390 Q-270 370 -258 286 Q-246 206 -152 120 Q-40 20 0 -120 Q40 -270 200 -320Z', '#17181f');
  P(g, 'M180 -300 L170 -440 L240 -330Z', '#17181f'); P(g, 'M230 -290 L250 -420 L290 -300Z', '#17181f');
  P(g, 'M120 -200 Q60 -60 -60 120', 'none', { stroke: '#2e3746', 'stroke-width': 26, 'stroke-linecap': 'round', opacity: 0.6 });
  E(g, -196, 300, 26, 16, '#08080b', { transform: 'rotate(40 -196 300)' });
  E(g, 110, -150, 38, 26, '#08080b');
  const glow = el('g', { filter: 'url(#eyeGlow)' }, g); C(glow, 108, -150, 16, '#e8fbff');
  C(g, 108, -150, 8, '#e8fbff');
  const flat = S(g, 'M-250 334 Q-180 380 -110 366', '#08080b', 8);
  const smile = el('g', {}, g);
  P(smile, 'M-256 330 Q-150 420 40 250 Q-120 370 -256 330Z', '#2a0a0a');
  for (let k = 0; k < 10; k++) { const u = k / 10, x = lerp(-246, 10, u), y = lerp(338, 262, u) + 26 * Math.sin(u * Math.PI); P(smile, `M${x} ${y - 10} L${x + 11} ${y + 16} L${x + 22} ${y - 10}Z`, '#f4f0e6'); }
  for (let k = 0; k < 6; k++) P(g, `M${250 + k * 26} ${-300 + k * 90} q40 60 10 140 q-20 -40 -40 -60z`, '#0b0c10');
  const drips = Array.from({ length: 8 }, (_, i) => C(g, 280 + i * 22, -100 + i * 90, 8, '#9fc8e0', { opacity: 0 }));
  function pose(o) {
    g.setAttribute('transform', `translate(${o.x ?? 540} ${o.y ?? 760}) scale(${o.s ?? 1}) rotate(${o.tilt ?? 0})`);
    const sm = o.smile ?? 0; vis(smile, sm > 0); vis(flat, sm <= 0); smile.setAttribute('transform', `translate(-256 330) scale(${0.3 + 0.7 * sm}) translate(256 -330)`);
    glow.setAttribute('opacity', o.glow ?? 0.6);
    const t = o.t ?? 0; drips.forEach((d, i) => { const ph = (t * 0.8 + hash(i, 3)) % 1; d.setAttribute('opacity', (o.drip ?? 0) * (1 - ph)); d.setAttribute('cy', -100 + i * 90 + ph * 300); });
  }
  return { g, pose };
}

// ---------- SHOT: the loch (dawn fog / night) ----------
const gLoch = shot('loch');
R(gLoch, -800, -400, 3600, 1500, 'url(#skyLoch)');
P(gLoch, 'M-800 880 L-500 640 L-200 760 L100 560 L420 720 L760 540 L1100 700 L1460 600 L1800 760 L2200 620 L2800 760 L2800 920 L-800 920Z', '#3e4a58');
P(gLoch, 'M-800 900 L-400 780 L0 850 L400 760 L800 860 L1200 780 L1700 870 L2800 800 L2800 930 L-800 930Z', '#2e3a46');
const fogBack = el('g', { filter: 'url(#fog)' }, gLoch);
const fogB = [0, 1, 2, 3].map((i) => E(fogBack, i * 700, 880, 520, 90, '#dfe6ea', { opacity: 0.55 }));
R(gLoch, -800, 920, 3600, 1200, 'url(#waterG)');
const reflG = el('g', { opacity: 0.28 }, gLoch);
const ripples = el('g', {}, gLoch);
const ringEls = Array.from({ length: 5 }, () => E(ripples, 0, 0, 10, 3, 'none', { stroke: '#c8d8e0', 'stroke-width': 4, opacity: 0 }));
const lochActors = el('g', {}, gLoch);
const horse = makeHorse(lochActors, HORSE, 'horseMain');
{ const u = el('use', { href: '#horseMain' }, reflG); u.setAttribute('transform', `translate(0 ${2 * GROUND - 120}) scale(1 -1)`); }
const waterFront = R(gLoch, -800, GROUND - 110, 4300, 1200, '#2a3644', { opacity: 0.8 });
const wfLine = R(gLoch, -800, GROUND - 112, 4300, 4, '#8aa0b0', { opacity: 0.5 });
P(gLoch, `M-800 ${GROUND - 40} Q300 ${GROUND - 70} 820 ${GROUND - 60} Q960 ${GROUND - 40} 1000 ${GROUND + 60} Q1100 ${GROUND + 300} 1300 2200 L-800 2200Z`, '#5a5448');
for (let i = 0; i < 60; i++) E(gLoch, -700 + hash(i, 1) * 1800, GROUND - 20 + hash(i, 2) * 600, 10 + hash(i, 3) * 18, 6 + hash(i, 4) * 8, hash(i, 5) > 0.5 ? '#6e675a' : '#4a453c');
for (let i = 0; i < 24; i++) { const x = -600 + hash(i, 6) * 1300; S(gLoch, `M${x} ${GROUND - 30} q-6 -60 -14 -90 M${x + 10} ${GROUND - 30} q4 -70 12 -100`, '#4a5a3a', 5); }
const lochHumans = el('g', {}, gLoch);
const girl = makeGirl(lochHumans);
const grandadL = makeGrandad(lochHumans);
const fogFront = el('g', { filter: 'url(#fog)' }, gLoch);
const fogF = [0, 1, 2].map((i) => E(fogFront, i * 900, 1080, 700, 140, '#e4eaee', { opacity: 0.5 }));
const lochTint = R(gLoch, -800, -400, 3600, 3000, '#14203c', { style: 'mix-blend-mode:multiply', opacity: 0 });
const headGroup = shot('head');
R(headGroup, 0, 0, 1080, 1920, '#0a0d14');
const hFog = E(headGroup, 540, 1200, 700, 200, '#3a4a5a', { opacity: 0.5, filter: 'url(#fog)' });
const hhead = makeHorseHead(headGroup);

// ---------- SHOT: Highland farm (day) ----------
const gFarm = shot('farm');
R(gFarm, -800, -400, 3600, 1500, 'url(#skyHills)');
for (const [x, y, s] of [[160, 340, 1], [780, 280, 0.8], [1500, 360, 0.9]]) { const c = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, gFarm); for (const [dx, dy, r] of [[-60, 10, 50], [0, -10, 64], [64, 12, 46], [10, 26, 50]]) C(c, dx, dy, r, '#fff', { opacity: 0.95 }); }
P(gFarm, 'M-800 820 L-400 560 L0 700 L380 500 L760 680 L1200 520 L1700 700 L2400 560 L2800 700 L2800 1000 L-800 1000Z', '#6f8f7a');
P(gFarm, 'M-800 900 Q-200 760 400 880 Q900 980 1400 860 L1400 1000 L-800 1000Z', '#7aa05a');
P(gFarm, 'M1300 880 Q1700 860 2800 900 L2800 1100 L1300 1100Z', '#1e2a36');
R(gFarm, -800, 980, 2200, 1200, '#86ac5e'); P(gFarm, 'M1400 980 Q1500 1000 1460 1200 L1460 2200 L-800 2200 L-800 980Z', '#86ac5e');
R(gFarm, 1380, 940, 1600, 1300, '#1e2a36');
for (let k = 0; k < 6; k++) R(gFarm, 1450 + k * 160, 1000 + k * 30, 100, 4, '#4a5a68', { opacity: 0.6 });
const cottage = el('g', {}, gFarm);
R(cottage, 200, 760, 640, 380, '#9a948a');
for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) R(cottage, 206 + c * 72 + (r % 2) * 30, 766 + r * 54, 62, 46, '#a8a296', { rx: 10 });
P(cottage, 'M170 770 L870 770 L780 600 L260 600Z', '#3a4048'); R(cottage, 700, 520, 70, 120, '#8a847a');
const smoke = [0, 1, 2, 3].map((i) => C(gFarm, 735, 500, 30, '#e8ecee', { opacity: 0.6 }));
R(cottage, 460, 920, 120, 220, '#3e5a46'); C(cottage, 560, 1030, 7, '#d8c07a');
for (const x of [270, 650]) { R(cottage, x, 860, 110, 100, '#d8e4e8', { stroke: '#5a5048', 'stroke-width': 10 }); S(cottage, `M${x + 55} 860 L${x + 55} 960 M${x} 910 L${x + 110} 910`, '#5a5048', 6); }
for (let x = -700; x < 1300; x += 110) { R(gFarm, x, 1090, 14, 90, '#7a6248'); }
R(gFarm, -700, 1110, 2000, 10, '#7a6248'); R(gFarm, -700, 1140, 2000, 10, '#7a6248');
const sheep = [[-80, 1000], [60, 1030], [980, 1010]].map(([x, y], i) => { const g2 = el('g', { transform: `translate(${x} ${y})` }, gFarm); for (const [dx, dy] of [[-30, 0], [0, -16], [30, 0], [0, 10]]) C(g2, dx, dy, 32, '#f4f2ec'); E(g2, -56, 0, 22, 16, '#2a2a2a'); R(g2, -24, 30, 10, 30, '#2a2a2a'); R(g2, 16, 30, 10, 30, '#2a2a2a'); return g2; });
const farmActors = el('g', {}, gFarm);
const grandad = makeGrandad(farmActors);
const girlF = makeGirl(farmActors);

// ---------- SHOT: cottage interior ----------
const gIn = shot('interior');
R(gIn, -400, -200, 1900, 2400, '#7a746a');
for (let r = 0; r < 20; r++) for (let c = 0; c < 14; c++) R(gIn, -400 + c * 140 + (r % 2) * 70, -200 + r * 70, 128, 60, '#857e72', { rx: 14 });
R(gIn, -400, 1040, 1900, 1200, '#5a4632'); for (let x = -400; x < 1500; x += 120) R(gIn, x, 1040, 4, 1200, '#4a3828');
const fp = el('g', { transform: 'translate(220 0)' }, gIn);
R(fp, 560, 640, 420, 420, '#6a645a'); R(fp, 530, 620, 480, 40, '#5a3e2a'); R(fp, 640, 780, 260, 280, '#1a1410');
const fire = el('g', {}, fp);
const flames = [0, 1, 2].map((i) => P(fire, '', ['#ff7a2a', '#ffb23a', '#ffe08a'][i]));
R(fp, 660, 1030, 220, 20, '#3a2a1a');
const fireGlow = C(gIn, 990, 960, 420, 'url(#fireG)');
const win = el('g', {}, gIn);
R(win, 80, 520, 330, 300, '#5a6a78', { stroke: '#5a3e2a', 'stroke-width': 16 });
P(win, 'M88 700 L200 640 L300 690 L402 650 L402 812 L88 812Z', '#3e4a58'); R(win, 88, 720, 314, 92, '#2a3644');
const winHorse = el('g', { opacity: 0 }, win); { const h = el('g', { transform: 'translate(290 760) scale(0.17)' }, winHorse); const hs = makeHorse(h, { body: '#0e1016', hi: '#0e1016', mane: '#0e1016', far: '#0e1016', eye: '#e8fbff', hoof: '#0e1016' }); hs.pose({ x: 0, y: 0, glow: 1 }); }
S(win, 'M245 520 L245 820 M80 670 L410 670', '#5a3e2a', 10);
const inActors = el('g', {}, gIn);
const grandadIn = makeGrandad(inActors);
const girlIn = makeGirl(inActors);
const inTint = R(gIn, -400, -200, 1900, 2400, '#1a2560', { style: 'mix-blend-mode:multiply', opacity: 0 });

// ---------- SHOT: legend scroll (Celtic manuscript) ----------
const gScroll = shot('scroll');
const INK = '#1f2a24', GRN = '#2f5a46', TEAL = '#3a6a78', RUST = '#9a3a2a', PAPER = '#e8ead6';
R(gScroll, -100, -100, 1300, 2200, '#0e1412');
R(gScroll, 60, 250, 960, 980, 'url(#paperK)');
R(gScroll, 90, 280, 900, 920, 'none', { stroke: INK, 'stroke-width': 5 }); R(gScroll, 104, 294, 872, 892, 'none', { stroke: GRN, 'stroke-width': 3 });
for (const [x, y] of [[90, 280], [990, 280], [90, 1200], [990, 1200]]) { for (const [dx, dy] of [[-12, 0], [12, 0], [0, -12], [0, 12]]) C(gScroll, x + dx, y + dy, 14, 'none', { stroke: RUST, 'stroke-width': 5 }); }
for (let i = 0; i < 26; i++) E(gScroll, 120 + hash(i, 1) * 840, 300 + hash(i, 2) * 880, 20 + hash(i, 3) * 50, 8 + hash(i, 4) * 20, '#b8bc9c', { opacity: 0.35 });
{ const cp = el('clipPath', { id: 'paperClip' }, document.querySelector('defs')); R(cp, 106, 296, 868, 888, '#000'); }
const panels = {};
const panel = (k) => (panels[k] = el('g', { 'clip-path': 'url(#paperClip)' }, gScroll));
const seal = (p, x, y, txt, size = 46) => { const g = el('g', { transform: `translate(${x} ${y}) rotate(-5)` }, p); const w = txt.length * size * 0.62 + 40; R(g, -w / 2, -42, w, 84, 'none', { stroke: RUST, 'stroke-width': 6 }); TX(g, 0, 16, txt, size, RUST); return g; };
const waves = (p, y0, n, amp, col, w = 6) => { for (let k = 0; k < n; k++) { const y = y0 + k * 46; let d = `M100 ${y}`; for (let x = 100; x <= 1000; x += 60) d += ` q15 ${-amp} 30 0 q15 ${amp} 30 0`; S(p, d, col, w); } };
const kidP = (p, x, y, s, col) => { const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, p); for (const d of [-1, 1]) R(g, d * 10 - 5, -46, 10, 46, INK); P(g, 'M-26 -120 L26 -120 L30 -44 L-30 -44Z', col); C(g, 0, -146, 28, PAPER, { stroke: INK, 'stroke-width': 3 }); P(g, 'M-30 -150 Q0 -190 30 -150 Q0 -164 -30 -150Z', INK); C(g, -10, -144, 3.5, INK); C(g, 10, -144, 3.5, INK); return g; };
// l1: water spirit
const l1 = panel('l1');
waves(l1, 860, 7, 18, TEAL);
const spiral = el('g', { transform: 'translate(540 640)' }, l1);
for (let k = 0; k < 3; k++) S(spiral, `M0 0 ${Array.from({ length: 40 }, (_, i) => { const a = i * 0.32 + k * 2.1, r = i * 6; return `L${Math.cos(a) * r} ${Math.sin(a) * r}`; }).join(' ')}`, [TEAL, GRN, INK][k], 7);
const l1horse = makeHorse(el('g', {}, l1), HPRINT);
seal(l1, 540, 1120, 'WATER SPIRIT');
// l2: the beautiful horse
const l2 = panel('l2');
waves(l2, 1000, 4, 12, TEAL, 5);
const l2horse = makeHorse(el('g', {}, l2), HPRINT);
const sparkle = el('g', {}, l2); for (let i = 0; i < 6; i++) P(sparkle, 'M0 -22 L5 -5 L22 0 L5 5 L0 22 L-5 5 L-22 0 L-5 -5Z', '#c8a23a', { transform: `translate(${200 + hash(i, 1) * 680} ${380 + hash(i, 2) * 300})` });
seal(l2, 540, 1130, 'KELPIE');
// l3/l4: ten children
const l3 = panel('l3');
waves(l3, 1040, 3, 10, TEAL, 5);
const l3horse = makeHorse(el('g', {}, l3), HPRINT);
const kids3 = el('g', {}, l3); const KC = [RUST, GRN, TEAL, '#c8a23a', RUST, TEAL, GRN, '#c8a23a', RUST, GRN];
for (let i = 0; i < 10; i++) kidP(kids3, 0, 0, 1, KC[i]);
const l4 = panel('l4');
waves(l4, 1040, 3, 10, TEAL, 5);
const l4horse = makeHorse(el('g', {}, l4), HPRINT);
const riders = el('g', {}, l4); for (let i = 0; i < 9; i++) kidP(riders, 0, 0, 0.62, KC[i]);
const tenth = kidP(el('g', {}, l4), 0, 0, 0.9, KC[9]);
const stuckFx = el('g', {}, l4); for (let k = 0; k < 6; k++) R(stuckFx, -3, -40, 6, 26, RUST, { transform: `rotate(${k * 60}) translate(0 -14)` });
// l5: gone
const l5 = panel('l5');
R(l5, 106, 760, 868, 430, '#9db0b0'); waves(l5, 780, 9, 14, TEAL);
const l5horse = makeHorse(el('g', {}, l5), HPRINT);
const l5riders = el('g', {}, l5); for (let i = 0; i < 9; i++) kidP(l5riders, 0, 0, 0.62, KC[i]);
const l5water = R(l5, 106, 760, 868, 430, '#9db0b0', { opacity: 0.85 }); waves(l5, 790, 8, 14, TEAL, 5);
const rings5 = [0, 1, 2].map(() => E(l5, 540, 800, 10, 4, 'none', { stroke: INK, 'stroke-width': 5, opacity: 0 }));
seal(l5, 540, 1130, 'NEVER SEEN AGAIN', 40);
// e: the bridle
const eP = panel('e');
const bridle = el('g', { transform: 'translate(540 700)' }, eP);
S(bridle, 'M-150 -260 Q-200 -80 -120 80 Q-60 170 40 140 Q140 100 150 -40 Q160 -200 60 -280 Q-40 -330 -150 -260Z', '#6b4428', 26);
S(bridle, 'M-170 -120 Q0 -170 160 -110', '#6b4428', 22); S(bridle, 'M-140 40 Q0 0 150 30', '#6b4428', 22);
for (const [x, y] of [[-140, 60], [150, 40]]) { C(bridle, x, y, 34, 'none', { stroke: '#8a8a7a', 'stroke-width': 12 }); }
S(bridle, 'M-140 94 Q-200 300 -60 400 M150 74 Q220 300 80 400', '#6b4428', 18);
for (const [x, y] of [[-170, -120], [160, -110], [-140, 40], [150, 30]]) C(bridle, x, y, 12, '#c8a23a');
const eTxt1 = TX(eP, 540, 1080, 'WHOEVER HOLDS THE BRIDLE', 46, INK);
const eTxt2 = TX(eP, 540, 1140, 'CONTROLS THE KELPIE', 54, RUST);

// ---------- SHOT: barn at night ----------
const gBarn = shot('barn');
R(gBarn, -400, -200, 1900, 2400, '#2a1e16');
for (let x = -400; x < 1500; x += 110) { R(gBarn, x, -200, 104, 1300, '#3a2a1e'); R(gBarn, x + 50, -200, 4, 1300, '#2a1e16', { opacity: 0.6 }); }
R(gBarn, -400, 1050, 1900, 1200, '#3e3020'); for (let i = 0; i < 40; i++) S(gBarn, `M${-300 + hash(i, 1) * 1700} ${1080 + hash(i, 2) * 500} l${30 + hash(i, 3) * 40} ${-6 + hash(i, 4) * 12}`, '#8a7a4a', 4);
const bWin = el('g', {}, gBarn);
R(bWin, 700, 420, 260, 240, '#141c2a', { stroke: '#1a120c', 'stroke-width': 16 });
const winEye = el('g', { opacity: 0 }, bWin); { const hh2 = makeHorseHead(el('g', {}, winEye)); hh2.pose({ x: 900, y: 600, s: 0.42, glow: 1, smile: 0 }); }
S(bWin, 'M830 420 L830 660 M700 540 L960 540', '#1a120c', 10);
R(gBarn, 690, 410, 280, 260, 'none', { stroke: '#1a120c', 'stroke-width': 20 });
const lantern = el('g', {}, gBarn);
R(lantern, 470, 640, 60, 80, '#ffd27a', { rx: 10 }); R(lantern, 462, 630, 76, 14, '#2a2a2a'); R(lantern, 462, 716, 76, 14, '#2a2a2a'); S(lantern, 'M480 630 Q500 600 520 630', '#2a2a2a', 4);
const lanternGlow = C(gBarn, 500, 700, 520, 'url(#fireG)');
const chest = el('g', {}, gBarn);
R(chest, 300, 980, 420, 160, '#6b4428', { rx: 10 }); R(chest, 300, 1040, 420, 14, '#3a2a1a'); R(chest, 490, 1000, 40, 50, '#c8a23a');
const lid = el('g', {}, chest); R(lid, 300, 930, 420, 60, '#7a5030', { rx: 14 }); R(lid, 300, 970, 420, 12, '#3a2a1a');
const heldBridle = el('g', {}, gBarn);
S(heldBridle, 'M-60 -100 Q-90 0 -50 70 Q0 110 50 70 Q90 0 60 -100 Q0 -140 -60 -100Z', '#5a3a22', 14); S(heldBridle, 'M-70 -40 Q0 -64 70 -40', '#5a3a22', 12);
C(heldBridle, -56, 64, 16, 'none', { stroke: '#8a8a7a', 'stroke-width': 7 }); C(heldBridle, 56, 64, 16, 'none', { stroke: '#8a8a7a', 'stroke-width': 7 });
const bDrips = Array.from({ length: 6 }, (_, i) => C(heldBridle, -50 + i * 20, 80, 6, '#9fc8e0', { opacity: 0 }));
const barnActors = el('g', {}, gBarn);
const grandadB = makeGrandad(barnActors);
const girlB = makeGirl(barnActors);
gBarn.appendChild(heldBridle);
const barnTint = R(gBarn, -400, -200, 1900, 2400, '#0a1030', { style: 'mix-blend-mode:multiply', opacity: 0.35 });

const SHOTS = [gLoch, headGroup, gFarm, gIn, gScroll, gBarn];
const captions = makeCaptions($('captions'), TL);
const cuts = [T.closeUp, T.B, T.C, T.D, T.l2, T.l3, T.l4, T.l5, T.e1, T.E, T.s6, T.s7, T.G, T.s9, T.H, T.I, T.pockets + 0.4].sort((a, b) => a - b);

function lochMood(night, fog) {
  lochTint.setAttribute('opacity', night * 0.75);
  $('sl0').setAttribute('stop-color', mixHex('#7a8a98', '#0c1424', night)); $('sl1').setAttribute('stop-color', mixHex('#c8d2d6', '#2a3a52', night));
  fogB.forEach((f, i) => f.setAttribute('opacity', 0.6 * fog));
  fogF.forEach((f, i) => f.setAttribute('opacity', 0.55 * fog));
}
function fogDrift(t) {
  fogB.forEach((f, i) => f.setAttribute('cx', -400 + ((i * 700 + t * 30) % 2800)));
  fogF.forEach((f, i) => f.setAttribute('cx', -500 + ((i * 900 + t * 45) % 2700)));
}
function rings(t, x, y, t0, n = 3, period = 1.6, on = true) {
  ringEls.forEach((r, i) => {
    if (!on || i >= n || t < t0) { r.setAttribute('opacity', 0); return; }
    const ph = ((t - t0) / period + i / n) % 1;
    r.setAttribute('cx', x); r.setAttribute('cy', y); r.setAttribute('rx', 20 + ph * 260); r.setAttribute('ry', 6 + ph * 60); r.setAttribute('opacity', (1 - ph) * 0.8);
  });
}

window.renderAt = (t) => {
  captions(t);
  SHOTS.forEach((s) => vis(s, false));
  for (const k in panels) vis(panels[k], false);
  [horse.g, girl.g, grandadL.g, reflG].forEach((g) => vis(g, true));
  let fade = 0;
  for (const c of cuts) fade = Math.max(fade, 1 - Math.abs(t - c) / 0.28);
  fade = Math.max(fade, sub(t, DURATION - 1.2, DURATION - 0.2), 1 - t / 0.5);
  $('title').style.opacity = 0;
  fogDrift(t);
  rings(t, 0, 0, 1e9);

  if (t < T.closeUp) {
    // A: night loch, a horse in the shallows
    vis(gLoch, true); lochMood(0.85, 0.7);
    const k = ease(sub(t, 0, T.closeUp));
    const dz = ease(sub(t, T.drip - 0.3, T.closeUp));
    cam(gLoch, lerp(1150, 1080, k), lerp(820, 640, dz), lerp(0.62, 0.95, k) + dz * 0.35);
    horse.pose({ x: 1200, t, drip: 1, glow: 0.5 + 0.4 * dz, lower: 0.1 * Math.sin(t * 0.7) });
    vis(girl.g, false); vis(grandadL.g, false);
    rings(t, 1150, GROUND - 112, 0, 3, 2.2);
  } else if (t < T.B) {
    vis(headGroup, true);
    const k = sub(t, T.closeUp, T.B);
    hhead.pose({ x: 560, y: 760, s: lerp(1.0, 1.1, k), glow: 0.6 + 0.4 * k, drip: 1, t });
  } else if (t < T.C) {
    // B: arriving at the Highland farm; pan to the loch
    vis(gFarm, true);
    const pan = ease(sub(t, T.loch - 1.2, T.C));
    cam(gFarm, lerp(520, 1500, pan), lerp(820, 860, pan), lerp(1.0, 0.95, pan));
    const walk = sub(t, T.B, T.B + 2.6);
    girlF.pose({ x: lerp(-100, 300, walk), walk: walk < 1 ? 1 : 0, p: t * 9, eye: walk < 1 ? 'calm' : 'happy', mouth: 'smile', y: 1150 });
    grandad.pose({ x: 620, y: 1150, arms: [6, 150 + 18 * Math.sin(t * 7)] });
    smoke.forEach((s, i) => { const ph = (t * 0.25 + i / 4) % 1; s.setAttribute('cy', 500 - ph * 300); s.setAttribute('cx', 735 + ph * 80); s.setAttribute('r', 26 + ph * 40); s.setAttribute('opacity', 0.6 * (1 - ph)); });
    sheep.forEach((s, i) => s.setAttribute('transform', s.getAttribute('transform').replace(/translate\(([-\d.]+) ([-\d.]+)\)/, (m, x, y) => `translate(${x} ${parseFloat(y)})`)));
  } else if (t < T.D) {
    // C: the rule, by the fire
    vis(gIn, true);
    const tm4 = L.m4.start - 0.1;
    const k = ease(sub(t, T.C, tm4));
    cam(gIn, lerp(560, 520, k), lerp(780, 720, k), lerp(1.05, 1.2, k));
    if (t >= tm4) cam(gIn, lerp(360, 250, ease(sub(t, tm4, T.D))), lerp(720, 700, ease(sub(t, tm4, T.D))), lerp(1.3, 1.6, ease(sub(t, tm4, T.D))));
    const dim = ease(sub(t, T.kelpieW - 0.2, T.kelpieW + 0.4));
    flames.forEach((f, i) => { const h = (160 - i * 40) * (1 - dim * 0.6) * (0.9 + 0.1 * Math.sin(t * 13 + i)); const w = 90 - i * 22; f.setAttribute('d', `M${770 - w} 1040 Q${770 - w * 0.6} ${1040 - h * 0.6} ${770 + 10 * Math.sin(t * 9 + i)} ${1040 - h} Q${770 + w * 0.6} ${1040 - h * 0.6} ${770 + w} 1040Z`); });
    fireGlow.setAttribute('opacity', (0.9 + 0.1 * Math.sin(t * 11)) * (1 - dim * 0.6));
    inTint.setAttribute('opacity', dim * 0.5);
    winHorse.setAttribute('opacity', ease(sub(t, T.kelpieW, T.kelpieW + 0.8)));
    const oneRule = t >= wAt('m3', 'one') - 0.1;
    grandadIn.pose({ x: 420, y: 1110, arms: oneRule ? [6, 165] : [6, -6], wide: t >= T.kelpieW });
    girlIn.pose({ x: 660, y: 1110, flip: true, eye: t >= T.kelpieW ? 'scared' : 'calm', mouth: t >= T.kelpieW ? 'o' : 'flat', sweat: t >= T.kelpieW });
    if (t >= T.kelpieW + 0.2) $('title').style.opacity = Math.min(1, (t - T.kelpieW - 0.2) / 0.3, (T.D - t) / 0.3);
  } else if (t < T.E) {
    // D: the legend
    vis(gScroll, true); cam(gScroll, 540, 960, 1.0);
    if (t < T.l2) {
      vis(panels.l1, true);
      const k = sub(t, T.D, T.l2);
      spiral.setAttribute('transform', `translate(540 700) rotate(${t * 40}) scale(${0.8 + 0.3 * k})`);
      const rise = ease(sub(t, T.D + 0.4, T.D + 2.2));
      l1horse.pose({ x: 600, y: lerp(1300, 1010, rise), s: 0.95, glow: 1, t, lower: -0.1 });
    } else if (t < T.l3) {
      vis(panels.l2, true);
      l2horse.pose({ x: 620, y: 1010, s: 1.05, glow: 0.2, t, lower: 0.15 + 0.1 * Math.sin(t * 2) });
      sparkle.setAttribute('opacity', 0.5 + 0.5 * Math.sin(t * 5));
    } else if (t < T.l4) {
      vis(panels.l3, true);
      l3horse.pose({ x: 760, y: 1030, s: 0.8, t, lower: 0.3 });
      const k = sub(t, T.l3, T.l4);
      [...kids3.children].forEach((kd, i) => kd.setAttribute('transform', `translate(${lerp(150, 260, k) + (i % 5) * 70 - Math.floor(i / 5) * 30} ${1040 - Math.floor(i / 5) * 60 - Math.abs(Math.sin(t * 8 + i)) * 8}) scale(${0.95 - Math.floor(i / 5) * 0.1})`));
    } else if (t < T.l5) {
      vis(panels.l4, true);
      const grow = ease(sub(t, T.l4 + 0.2, T.tenth - 0.2));
      const long = 1 + grow * 0.9;
      l4horse.pose({ x: 560, y: 1030, s: 0.7, t, lower: 0.55, long });
      [...riders.children].forEach((kd, i) => { const u = i / 8, x = 560 + 0.7 * lerp(-120, 190 * long * 2 - 130, u), on = u <= grow + 0.05; kd.setAttribute('transform', `translate(${x} ${1030 - 0.7 * 500 + (on ? 0 : 500)}) scale(0.62)`); kd.setAttribute('opacity', on ? 1 : 0); });
      const nose = [560 + 0.7 * (-130 - 120), 1030 + 0.7 * (-430 + 40)];
      tenth.setAttribute('transform', `translate(${nose[0] - 70} 1040) scale(0.9)`);
      stuckFx.setAttribute('transform', `translate(${nose[0] - 20} ${nose[1] + 30})`); stuckFx.setAttribute('opacity', t > T.stuck ? (Math.sin(t * 20) > 0 ? 1 : 0.3) : 0);
    } else if (t < T.e1) {
      vis(panels.l5, true);
      const k = ease(sub(t, T.ran - 0.1, T.ran + 1.6));
      l5horse.pose({ x: lerp(380, 640, k), y: lerp(1000, 1500, k), s: 0.62, t, lower: lerp(0.3, -0.3, k), long: 1.9, walk: 1 - k, p: t * 10 });
      [...l5riders.children].forEach((kd, i) => { const u = i / 8; kd.setAttribute('transform', `translate(${lerp(380, 640, k) + 0.62 * lerp(-120, 560, u)} ${lerp(1000, 1500, k) - 0.62 * 500}) scale(0.62)`); });
      rings5.forEach((r, i) => { const ph = sub(t, T.ran + 1.0 + i * 0.4, T.ran + 3.2 + i * 0.4); r.setAttribute('rx', 20 + ph * 380); r.setAttribute('ry', 6 + ph * 70); r.setAttribute('opacity', ph > 0 ? 1 - ph : 0); });
    } else {
      vis(panels.e, true);
      const k = backOut(sub(t, T.e1 + 0.1, T.e1 + 0.6)) * (1 + 0.08 * Math.sin(Math.PI * sub(t, T.bridleW - 0.1, T.bridleW + 0.3)));
      bridle.setAttribute('transform', `translate(540 ${700 + 8 * Math.sin(t * 2)}) scale(${k * 0.95}) rotate(${4 * Math.sin(t * 1.5)})`);
      eTxt1.setAttribute('opacity', t > L.e2.start - 0.1 ? 1 : 0); eTxt2.setAttribute('opacity', t > T.controls - 0.1 ? 1 : 0);
    }
  } else if (t < T.G) {
    // E/F: foggy morning, down to the loch
    vis(gLoch, true);
    const night = 0.25;
    vis(grandadL.g, false);
    if (t < T.F) {
      lochMood(night, 1);
      const k = sub(t, T.E, T.F);
      cam(gLoch, lerp(200, 520, k), 860, 0.85);
      girl.pose({ x: lerp(-200, 520, k), walk: 1, p: t * 8, eye: t > T.splash ? 'scared' : 'calm', mouth: t > T.splash ? 'o' : 'flat' });
      vis(horse.g, false); vis(reflG, false);
      rings(t, 1300, GROUND - 100, T.splash, 3, 1.8);
    } else {
      const fogK = 1 - 0.6 * ease(sub(t, T.F, T.F + 1.5));
      lochMood(night, fogK);
      const lower = 0.55 * ease(sub(t, T.s5, T.s5 + 1.6));
      const reach = sub(t, T.s6 - 0.2, T.s6 + 1.2);
      const smiled = t >= T.smiled - 0.15;
      if (t < T.s4) cam(gLoch, lerp(860, 980, ease(sub(t, T.F, T.s4))), 820, lerp(0.85, 0.9, ease(sub(t, T.F, T.s4))));
      else if (t < T.s5) cam(gLoch, lerp(1080, 1120, ease(sub(t, T.s4, T.s5))), lerp(700, 660, ease(sub(t, T.s4, T.s5))), 1.35);
      else if (t < T.s6) cam(gLoch, 820, 840, lerp(1.0, 1.15, sub(t, T.s5, T.s6)));
      else cam(gLoch, lerp(820, 850, reach), lerp(860, 840, reach), lerp(1.6, 1.85, reach));
      horse.pose({ x: 1270, t, drip: 1, glow: 0.4 + 0.5 * (t > T.s6), lower, smile: false });
      girl.pose({ x: 620, eye: t > T.s4 ? 'scared' : 'calm', mouth: t > T.still ? 'o' : 'flat', arms: [8, t > T.s6 - 0.2 ? lerp(-10, -82, ease(reach)) : -8], sweat: t > T.s6, shake: t > T.s6 ? 2 : 0, t });
      rings(t, 1200, GROUND - 110, 0, 3, 2, false);
      if (t >= T.s7) {
        vis(gLoch, false); vis(headGroup, true);
        const k = sub(t, T.s7, T.G);
        hhead.pose({ x: 600, y: 720, s: lerp(1.15, 1.35, k), glow: 1, smile: ease(sub(t, T.smiled - 0.15, T.smiled + 0.5)), drip: 1, t, tilt: -4 * ease(sub(t, T.smiled, T.smiled + 0.6)) });
      }
    }
  } else if (t < T.H) {
    // G: Grandad shouting; the horse is gone
    vis(gLoch, true); lochMood(0.2, 0.5);
    if (t < T.s9) {
      cam(gLoch, 420, 760, 0.8);
      vis(horse.g, false); vis(reflG, false);
      grandadL.pose({ x: 120, y: 980, s: 0.7, arms: [150, -150], shout: Math.sin(t * 14) > -0.3 });
      girl.pose({ x: 640, eye: 'scared', mouth: 'o', flip: true, sweat: true });
    } else {
      const k = sub(t, T.s9, T.H);
      cam(gLoch, lerp(1000, 1150, k), lerp(820, 860, k), lerp(0.95, 1.1, k));
      const gone = t >= T.gone - 0.15;
      vis(horse.g, !gone); vis(reflG, !gone);
      horse.pose({ x: 1220, t, drip: 1, lower: 1 });
      vis(grandadL.g, false);
      girl.pose({ x: 600, eye: 'scared', mouth: 'o', flip: false });
      rings(t, 1180, GROUND - 112, T.gone - 0.15, 5, 2.2);
    }
  } else if (t < T.I) {
    // H: the barn, the wet bridle
    vis(gBarn, true);
    const open = ease(sub(t, T.chest + 0.3, T.chest + 1.2));
    lid.setAttribute('transform', `translate(0 ${-open * 120}) rotate(${-open * 18} 300 960)`);
    const lift = ease(sub(t, T.t2, T.t2 + 1.0));
    heldBridle.setAttribute('transform', `translate(${lerp(510, 540, lift)} ${lerp(1040, 840, lift)}) scale(${0.5 + 0.3 * lift})`);
    vis(heldBridle, open > 0.3);
    bDrips.forEach((d, i) => { const ph = (t * 1.1 + hash(i, 4)) % 1; d.setAttribute('opacity', lift * (1 - ph)); d.setAttribute('cy', 80 + ph * 200); });
    lanternGlow.setAttribute('opacity', 0.85 + 0.15 * Math.sin(t * 9) - (t > T.t4 && hash(Math.floor(t * 20), 5) < 0.2 ? 0.4 : 0));
    let cx = 540, cy = 860, s = 1.0;
    if (t < T.t2) { const k = ease(sub(t, T.H, T.t2)); cx = lerp(540, 520, k); cy = lerp(860, 900, k); s = lerp(0.95, 1.15, k); }
    else if (t < T.t3) { const k = ease(sub(t, T.t2, T.t3)); cx = 560; cy = lerp(860, 780, k); s = lerp(1.25, 1.6, k); }
    else if (t < T.t4) { const k = ease(sub(t, T.t3, T.t4)); cx = lerp(300, 280, k); cy = lerp(700, 660, k); s = lerp(1.5, 1.7, k); }
    else { const k = ease(sub(t, T.t4, T.I)); cx = lerp(700, 830, k); cy = lerp(720, 560, k); s = lerp(1.2, 2.0, k); }
    cam(gBarn, cx, cy, s);
    winEye.setAttribute('opacity', t > T.t4 + 0.3 ? 1 : 0);
    grandadB.pose({ x: 260, y: 1120, arms: [6, t > T.t2 ? -60 : -6], wide: false });
    girlB.pose({ x: 820, y: 1120, flip: true, eye: t > T.wet ? 'scared' : 'calm', mouth: t > T.wet ? 'o' : 'flat', sweat: t > T.t3 });
  } else {
    // I: back at the loch at night
    const close = t >= T.pockets + 0.4;
    if (!close) {
      vis(gLoch, true); lochMood(0.85, 0.5);
      const k = ease(sub(t, T.I, T.pockets + 0.4));
      cam(gLoch, lerp(1100, 1220, k), lerp(820, 700, k), lerp(0.7, 1.0, k));
      vis(girl.g, false); vis(grandadL.g, false);
      horse.pose({ x: 1220, t, drip: 1, glow: 1, lower: 0.1 });
      rings(t, 1180, GROUND - 112, 0, 3, 2.4);
    } else {
      vis(headGroup, true);
      const k = sub(t, T.pockets + 0.4, DURATION);
      hhead.pose({ x: 600, y: 720, s: lerp(1.3, 1.45, k), glow: 1, smile: 1, drip: 1, t });
    }
  }
  $('fade').style.opacity = clamp01(fade);
  show($('src'), t, T.l3 + 0.3, T.e1 - 0.1, { pop: false });
};

window.DURATION = DURATION;
const steps = (a, b, rate, g = 0.16, kind = 'gravel') => Array.from({ length: Math.max(0, Math.floor((b - a) * rate)) }, (_, i) => ({ t: a + i / rate, type: 'step', kind, gain: g * 4, pan: (i % 2 ? 0.15 : -0.15) }));
const drips = (a, b, rate, g = 0.12) => Array.from({ length: Math.max(0, Math.floor((b - a) * rate)) }, (_, i) => ({ t: a + (i + hash(i, 7) * 0.7) / rate, type: 'drip', f: 700 + hash(i, 8) * 600, gain: g * 3 }));
window.SFX = [
  ...drips(0.3, T.closeUp, 2.2), { t: T.drip, type: 'swell', dur: 1.0, gain: 0.35 },
  { t: T.closeUp + 0.05, type: 'thump', f: 45, gain: 1.0 }, { t: T.closeUp + 0.05, type: 'rumble', dur: 2.2, gain: 0.5 },
  { t: T.B + 0.1, type: 'chime', f: 1318, gain: 0.22 }, ...steps(T.B + 0.1, T.B + 2.6, 4, 0.1),
  { t: T.kelpieW, type: 'thump', f: 48, gain: 0.9 }, { t: T.kelpieW, type: 'rumble', dur: 2.0, gain: 0.5 },
  ...[T.D, T.l2, T.l3, T.l4, T.l5, T.e1].map((x) => ({ t: x, type: 'whoosh', dur: 0.5, gain: 0.3 })),
  { t: T.stuck, type: 'thump', f: 60, gain: 0.8 },
  { t: T.ran + 1.0, type: 'whoosh', dur: 0.9, gain: 0.6 }, { t: T.ran + 1.0, type: 'rumble', dur: 1.8, gain: 0.5 },
  { t: T.bridleW, type: 'chime', f: 660, gain: 0.3 },
  ...steps(T.E + 0.1, T.F, 4, 0.13),
  { t: T.splash, type: 'splash', gain: 0.9, pan: 0.5 },
  { t: T.F + 0.2, type: 'swell', dur: 1.2, gain: 0.4 },
  ...drips(T.F, T.s7, 2.5), ...drips(T.s4, T.s5, 4, 0.16),
  ...Array.from({ length: 8 }, (_, i) => ({ t: T.s6 + i * 0.4, type: 'thump', f: 60, gain: 0.3 + i * 0.04 })),
  { t: T.smiled - 0.1, type: 'thump', f: 40, gain: 1.2 }, { t: T.smiled - 0.1, type: 'rumble', dur: 2.0, gain: 0.6 },
  { t: T.G, type: 'whoosh', dur: 0.4, gain: 0.4 },
  { t: T.gone - 0.15, type: 'splash', gain: 0.7, pan: 0.4 },
  { t: T.chest, type: 'creak', dur: 1.2, gain: 0.8 }, { t: T.chest + 0.3, type: 'thump', f: 110, gain: 0.4 }, ...drips(T.t2, T.I, 2.5, 0.14),
  { t: T.wet, type: 'swell', dur: 0.7, gain: 0.4 },
  { t: T.t4 + 0.3, type: 'thump', f: 42, gain: 1.1 }, { t: T.t4 + 0.3, type: 'rumble', dur: 1.8, gain: 0.5 },
  ...drips(T.I, T.pockets + 0.4, 2.2),
  { t: T.pockets + 0.4, type: 'thump', f: 40, gain: 1.2 }, { t: T.pockets + 0.4, type: 'rumble', dur: 2.0, gain: 0.6 },
];
window.SCORE = { bpm: 66, key: 'Am', cues: [
  { t: 0, mood: 'dread' }, { t: T.closeUp, mood: 'sting', vel: 0.8 }, { t: T.closeUp + 0.1, mood: 'dread' },
  { t: T.B, mood: 'home' }, { t: T.C, mood: 'calm', offset: 2 }, { t: T.kelpieW, mood: 'sting', vel: 0.7 }, { t: T.kelpieW + 0.1, mood: 'silence' },
  { t: T.D, mood: 'legend' }, { t: T.l5, mood: 'tension' }, { t: T.e1, mood: 'legend', offset: 1 },
  { t: T.E, mood: 'dread' }, { t: T.s5, mood: 'tension' }, { t: T.smiled - 0.1, mood: 'sting' }, { t: T.smiled, mood: 'silence' },
  { t: T.G, mood: 'dread' }, { t: T.H, mood: 'dread', offset: 2 }, { t: T.t4 + 0.3, mood: 'sting', vel: 0.8 }, { t: T.t4 + 0.4, mood: 'silence' },
  { t: T.I, mood: 'dread' }, { t: T.pockets + 0.4, mood: 'sting' }, { t: T.pockets + 0.5, mood: 'silence' } ] };
window.AMB = [
  { t: 0, end: T.B, kind: 'water', gain: 1 }, { t: 0, end: T.B, kind: 'night', gain: 0.6 },
  { t: T.B, end: T.C, kind: 'wind', gain: 0.5 }, { t: T.C, end: T.D, kind: 'fire', gain: 0.8 },
  { t: T.D, end: T.E, kind: 'room', gain: 0.6 },
  { t: T.E, end: T.H, kind: 'water', gain: 1 }, { t: T.E, end: T.H, kind: 'wind', gain: 0.6 },
  { t: T.H, end: T.I, kind: 'room', gain: 0.8 }, { t: T.H, end: T.I, kind: 'wind', gain: 0.3 },
  { t: T.I, end: DURATION, kind: 'water', gain: 1 }, { t: T.I, end: DURATION, kind: 'night', gain: 0.6 },
];
window.renderAt(0);
window.sceneReady = true;
