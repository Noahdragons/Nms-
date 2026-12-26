// "Baba Yaga" — folk-horror story #3, built on the v2 look (lib/look.js) and rigs (lib/rigs.js).
import { makeCaptions, show } from '/lib/captions.js';
import { $, clamp01, lerp, ease, easeOut, sub, backOut, hash, noise1, mixHex, el, R, C, E, P, S, TX, vis, grad, setupLook, contactShadow, camera, particles, blinking } from '/lib/look.js';
import { makeHana, makeElder, makeDog } from '/lib/rigs.js';

const svg = $('art');
const LOOK = setupLook(svg, { grade: 'rgba(40,70,140,.22)', warm: 'rgba(255,160,80,.12)', grain: 0.08 });

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/yaga/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  legs: wAt('o2', 'chicken'), knock: L.o3.start - 0.1,
  B: L.m1.start - 0.25, C: L.m2.start - 0.15, fence: wAt('m3', 'white'), yagaW: wAt('m4', 'baba'),
  D: L.l1.start - 0.25, l2: L.l2.start - 0.15, l3: L.l3.start - 0.1, broom: wAt('l3', 'broom'), l4: L.l4.start - 0.15, turns: wAt('l4', 'turns'),
  l5: L.l5.start - 0.15, glowW: wAt('l5', 'glow'), l6: L.l6.start - 0.15, l7: L.l7.start - 0.15, doll: wAt('l7', 'magic'),
  E: L.s1.start - 0.3, chased: wAt('s1', 'chased'), gone: wAt('s2', 'gone'),
  F: L.s3.start - 0.15, sticks: wAt('s3', 'white'), s4: L.s4.start - 0.1, glowS: wAt('s4', 'glow'),
  G: L.s5.start - 0.1, creaked: wAt('s5', 'creaked'), standing: wAt('s5', 'standing'), s6: L.s6.start - 0.1, me: wAt('s6', 'me'),
  H: L.s7.start - 0.1, voice: wAt('s7', 'come'),
  I: L.s8.start - 0.1, barking: wAt('s8', 'pip'), s9: L.s9.start - 0.1,
  J: L.t1.start - 0.25, snow: wAt('t1', 'snow'), second: wAt('t2', 'second'), t3: L.t3.start - 0.1, sweeping: wAt('t3', 'like'),
  K: L.end.start - 0.2, behind: wAt('end', 'check'),
};
const GROUND = 1160;
const root = $('root');
const shot = (name) => el('g', { id: name }, root);
const layer = (parent, opts = {}) => el('g', opts, parent);

// ---------- shared art ----------
const BARK = '#ece6da';
function birch(p, x, h, w, seed, { col = BARK, mark = '#2a2622', base = GROUND } = {}) {
  const g = el('g', {}, p);
  P(g, `M${x - w / 2} ${base} L${x - w * 0.32} ${base - h} L${x + w * 0.32} ${base - h} L${x + w / 2} ${base}Z`, col);
  P(g, `M${x + w * 0.12} ${base} L${x + w * 0.1} ${base - h} L${x + w * 0.32} ${base - h} L${x + w / 2} ${base}Z`, '#000', { opacity: 0.12 });
  for (let k = 0; k < h / 60; k++) { const y = base - 30 - k * 60 - hash(seed, k) * 30, ww = w * (0.3 + hash(seed, k, 2) * 0.5); R(g, x - w / 2 + hash(seed, k, 3) * (w - ww), y, ww, 5 + hash(seed, k, 4) * 6, mark, { rx: 3 }); }
  for (let k = 0; k < 4; k++) { const y = base - h + 20 + k * 40, s = k % 2 ? 1 : -1; S(g, `M${x} ${y} q${s * 40} -30 ${s * (80 + hash(seed, k, 5) * 60)} -70`, col, Math.max(2, w * 0.12)); }
  return g;
}
function forest(p, { n, y = GROUND, hmin, hmax, wmin, wmax, seed, col, mark, x0 = -1600, x1 = 3800 }) {
  const g = el('g', {}, p);
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + hash(seed, i) * 0.8) / n); birch(g, x, lerp(hmin, hmax, hash(seed, i, 1)), lerp(wmin, wmax, hash(seed, i, 2)), seed * 100 + i, { col, mark, base: y + hash(seed, i, 3) * 20 }); }
  return g;
}
function snowGround(p, y, col1 = '#e8eef6', col2 = '#9fb0cc', x0 = -1600, x1 = 3800) {
  const d = `M${x0} ${y} ` + Array.from({ length: 30 }, (_, i) => { const x = lerp(x0, x1, (i + 1) / 30); return `Q${x - 90} ${y - 18 - hash(i, 77) * 20} ${x} ${y}`; }).join(' ') + ` L${x1} ${y + 1200} L${x0} ${y + 1200}Z`;
  return P(p, d, grad([[0, col1], [1, col2]]));
}
function nightSky(p, top = '#070b1e', bot = '#24345e') {
  R(p, -2000, -800, 6000, 2400, grad([[0, top], [1, bot]]));
  const stars = Array.from({ length: 90 }, (_, i) => C(p, -800 + hash(i, 1) * 3000, -300 + hash(i, 2) * 1000, 1 + hash(i, 3) * 2.2, '#fff', { opacity: 0.8 }));
  return stars;
}
const twinkle = (stars, t) => stars.forEach((s, i) => s.setAttribute('opacity', 0.35 + 0.6 * Math.abs(Math.sin(t * (0.6 + hash(i, 4)) + i))));
function moon(p, x, y, r) { const g = el('g', {}, p); C(g, x, y, r * 2.6, '#9fb8ff', { opacity: 0.18, filter: 'url(#glow)' }); C(g, x, y, r, '#f4f2e6'); C(g, x - r * 0.3, y - r * 0.2, r * 0.18, '#dcd8c8'); C(g, x + r * 0.35, y + r * 0.3, r * 0.12, '#dcd8c8'); return g; }

// skull on a stake; returns {g, eyes}
function skullStake(p, x, h, seed, base = GROUND, s = 1) {
  const g = el('g', { transform: `translate(${x} ${base}) scale(${s})` }, p);
  P(g, `M-9 0 L-6 ${-h} L6 ${-h} L9 0Z`, '#e8e2d2'); R(g, 1, -h, 4, h, '#000', { opacity: 0.1 });
  const sk = el('g', { transform: `translate(0 ${-h - 26}) rotate(${(hash(seed, 1) - 0.5) * 14})` }, g);
  C(sk, 0, 0, 30, '#f0ead8'); R(sk, -16, 18, 32, 18, '#f0ead8', { rx: 5 });
  for (let k = -1; k <= 1; k++) R(sk, k * 9 - 2, 28, 4, 9, '#3a342a');
  const eyes = el('g', {}, sk);
  for (const sd of [-1, 1]) E(sk, sd * 11, 2, 8, 9, '#2a241c');
  const glow = el('g', { opacity: 0 }, sk);
  for (const sd of [-1, 1]) { C(glow, sd * 11, 2, 16, '#ffb040', { filter: 'url(#glow)' }); C(glow, sd * 11, 2, 6, '#fff0b0'); }
  E(sk, 0, 18, 4, 5, '#2a241c');
  return { g, glow };
}

// Hut on chicken legs: stand 0..1, turn 0 (side) .. 1 (door facing), door 0..1
function makeHut(parent, { print = false } = {}) {
  const col = print ? { log: '#7a4a22', logD: '#5a321a', roof: '#3a2a1a', snow: '#f4efe2', leg: '#d89a2a', legD: '#a86a1a', claw: '#241c16', win: '#ffd27a' }
    : { log: '#6a4a32', logD: '#4a3222', roof: '#2a2026', snow: '#eef2f8', leg: '#d99a4a', legD: '#9a6228', claw: '#2a2018', win: '#ffcf70' };
  const g = el('g', {}, parent);
  const sh = print ? null : contactShadow(g, 260, 30, 0.5);
  const legs = [-1, 1].map((sd) => { const lg = el('g', {}, g); const thigh = el('g', {}, lg); const shin = el('g', {}, lg); const foot = el('g', {}, lg);
    P(thigh, 'M-34 0 Q-50 90 -14 190 L14 190 Q50 90 34 0Z', col.leg); for (let k = 0; k < 5; k++) S(thigh, `M-26 ${30 + k * 32} q26 14 52 0`, col.legD, 4);
    P(shin, 'M-12 0 L12 0 L9 200 L-9 200Z', col.leg); for (let k = 0; k < 8; k++) S(shin, `M-11 ${12 + k * 24} l22 0`, col.legD, 3);
    for (const a of [-50, -15, 20]) { const tg = el('g', { transform: `rotate(${a})` }, foot); P(tg, 'M-7 0 L7 0 L4 70 L-4 70Z', col.leg); P(tg, 'M-5 68 L5 68 L0 92Z', col.claw); }
    { const tg = el('g', { transform: 'rotate(150)' }, foot); P(tg, 'M-6 0 L6 0 L3 40 L-3 40Z', col.leg); P(tg, 'M-4 38 L4 38 L0 54Z', col.claw); }
    return { lg, thigh, shin, foot, sd }; });
  const body = el('g', {}, g);
  const side = el('g', {}, body), front = el('g', {}, body);
  const logs = (p2, w, n) => { for (let k = 0; k < n; k++) { R(p2, -w / 2, -k * 36 - 36, w, 34, col.log, { rx: 16 }); R(p2, -w / 2, -k * 36 - 12, w, 6, col.logD, { opacity: 0.6 }); C(p2, -w / 2, -k * 36 - 19, 17, col.logD); C(p2, w / 2, -k * 36 - 19, 17, col.logD); C(p2, -w / 2, -k * 36 - 19, 9, '#8a6a4a'); C(p2, w / 2, -k * 36 - 19, 9, '#8a6a4a'); } };
  logs(side, 420, 7); R(side, -60, -190, 120, 90, col.win, { rx: 8, filter: print ? '' : 'url(#bloom)', class: 'hwin' }); S(side, 'M0 -190 L0 -100 M-60 -145 L60 -145', col.logD, 8);
  P(side, 'M-250 -248 L250 -248 L170 -420 L-170 -420Z', col.roof); P(side, 'M-250 -248 L250 -248 L240 -268 Q0 -290 -240 -268Z', col.snow);
  logs(front, 300, 7);
  P(front, 'M-180 -248 L0 -430 L180 -248Z', col.roof); P(front, 'M-190 -248 L0 -440 L190 -248 L170 -248 L0 -410 L-170 -248Z', col.snow);
  S(front, 'M-120 -270 L0 -390 L120 -270', '#c8a070', 6);
  R(front, -60, -230, 120, 230, '#2a1a10');
  const doorG = el('g', {}, front);
  const inside = R(front, -56, -226, 112, 224, '#ff9a3a', { opacity: 0, filter: print ? '' : 'url(#bloom)' });
  const door = R(doorG, -60, -230, 120, 230, col.logD); for (let k = 0; k < 5; k++) R(doorG, -56, -220 + k * 46, 112, 6, '#3a2414'); C(doorG, 40, -110, 8, '#c8a23a');
  front.appendChild(doorG);
  const winF = R(front, -30, -330, 60, 50, col.win, { rx: 6 });
  function ik(hx, hy, fx, fy, l1, l2, sd) {
    const dx = fx - hx, dy = fy - hy, d = Math.min(l1 + l2 - 1, Math.hypot(dx, dy));
    const a = Math.atan2(dy, dx), b = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
    const ta = a + b * sd; return [hx + Math.cos(ta) * l1, hy + Math.sin(ta) * l1];
  }
  function pose(o) {
    const stand = o.stand ?? 1, turn = o.turn ?? 0, t = o.t ?? 0;
    const h = lerp(70, 340, stand), sway = Math.sin(t * 1.3) * 6 * stand;
    g.setAttribute('transform', `translate(${o.x} ${o.y ?? GROUND}) scale(${o.s ?? 1})`);
    if (sh) { sh.setAttribute('rx', 260); sh.setAttribute('opacity', 0.5); }
    const step = o.step ?? 0;
    legs.forEach(({ lg, thigh, shin, foot, sd }, i) => {
      const hx = sd * 70 + sway, hy = -h;
      const lift = Math.max(0, Math.sin(step * Math.PI * 2 + i * Math.PI)) * 40 * (o.walk ?? 0);
      const fx = sd * 90 + (o.walk ? Math.sin(step * Math.PI * 2 + i * Math.PI) * 40 : 0), fy = -lift;
      const [kx, ky] = ik(hx, hy, fx, fy - 20, 190, 200, -1);
      const ta = Math.atan2(ky - hy, kx - hx) * 180 / Math.PI - 90, sa = Math.atan2(fy - 20 - ky, fx - kx) * 180 / Math.PI - 90;
      thigh.setAttribute('transform', `translate(${hx} ${hy}) rotate(${ta})`); shin.setAttribute('transform', `translate(${kx} ${ky}) rotate(${sa})`);
      foot.setAttribute('transform', `translate(${fx} ${fy - 20}) rotate(${(o.flex ?? 0) * Math.sin(t * 6 + i) * 8})`);
    });
    const k = turn < 0.5 ? (0.5 - turn) * 2 : (turn - 0.5) * 2;
    vis(side, turn < 0.5); vis(front, turn >= 0.5);
    body.setAttribute('transform', `translate(${sway} ${-h + 10}) scale(${Math.max(0.02, k)} 1) rotate(${Math.sin(t * 1.3) * 1.2 * stand})`);
    const dr = o.door ?? 0; doorG.setAttribute('transform', `translate(-60 0) scale(${1 - dr * 0.9} 1) translate(60 0)`);
    inside.setAttribute('opacity', dr);
    const gl = o.glow ?? 1; svgSet(body, gl);
    winF.setAttribute('opacity', 0.4 + 0.6 * gl);
  }
  function svgSet(b, gl) { b.querySelectorAll('.hwin').forEach((w) => w.setAttribute('opacity', 0.35 + 0.65 * gl)); }
  return { g, pose };
}

// Baba Yaga: hunched witch. mode 'full' | 'door' (silhouette in a lit doorway)
function makeYaga(parent, pal) {
  const g = el('g', {}, parent), flip = el('g', {}, g);
  const mortar = el('g', {}, flip);
  P(mortar, 'M-120 -10 L120 -10 L90 170 Q0 200 -90 170Z', pal.mortar); P(mortar, 'M-130 -30 L130 -30 L120 0 L-120 0Z', pal.mortarD);
  for (let k = 0; k < 3; k++) S(mortar, `M-100 ${30 + k * 45} Q0 ${50 + k * 45} 100 ${30 + k * 45}`, pal.mortarD, 6);
  const body = el('g', {}, flip);
  P(body, 'M-70 0 Q-90 -160 -30 -250 Q20 -280 60 -240 Q90 -160 80 0Z', pal.dress);
  for (let k = 0; k < 5; k++) P(body, `M${-70 + k * 32} 0 l14 30 l14 -30Z`, pal.dress);
  P(body, 'M-50 -240 Q-100 -230 -110 -170 L-80 -160 Q-70 -200 -40 -210Z', pal.scarf);
  const head = el('g', { transform: 'translate(10 -280)' }, body);
  P(head, 'M-70 -20 Q-60 -100 10 -96 Q80 -90 70 -10 Q60 60 0 70 Q-60 60 -70 -20Z', pal.skin);
  P(head, 'M-40 -6 Q-120 10 -150 60 Q-110 50 -60 30Z', pal.skin);
  E(head, -150, 58, 10, 8, pal.wart ?? pal.skin);
  P(head, 'M-90 -40 Q-60 -150 30 -130 Q110 -110 100 0 L120 80 Q90 20 80 -20 Q40 -80 -40 -60 Q-70 -50 -90 -40Z', pal.hair);
  P(head, 'M-90 -40 Q-80 -110 10 -116 Q90 -110 96 -30 L80 -40 Q40 -100 -60 -70Z', pal.scarf);
  const eyeG = el('g', {}, head); E(eyeG, -30, -10, 14, 9, pal.eyeW ?? '#fff'); C(eyeG, -34, -9, 5, pal.eye);
  const eyeGlow = el('g', { opacity: 0 }, head); C(eyeGlow, -32, -10, 16, '#ffb040', { filter: 'url(#glow)' }); C(eyeGlow, -32, -10, 6, '#fff3c0');
  const mouth = P(head, 'M-50 30 Q-20 44 10 30', 'none', { stroke: pal.ink, 'stroke-width': 5 });
  const teeth = el('g', {}, head); for (let k = 0; k < 4; k++) R(teeth, -46 + k * 13, 30, 9, 12, '#8a8a90');
  const arm = el('g', { transform: 'translate(-40 -210)' }, body);
  P(arm, 'M-14 0 L14 0 L10 130 L-10 130Z', pal.dress);
  const hand = el('g', { transform: 'translate(0 140)' }, arm);
  E(hand, 0, 0, 18, 22, pal.skin);
  for (let k = 0; k < 4; k++) P(hand, `M${-12 + k * 8} 14 L${-8 + k * 8} 14 L${-10 + k * 8 + (k - 1.5) * 6} ${60 + (k === 1 || k === 2 ? 14 : 0)} L${-14 + k * 8 + (k - 1.5) * 6} ${58 + (k === 1 || k === 2 ? 14 : 0)}Z`, pal.skin);
  const pestle = el('g', {}, flip); P(pestle, 'M-8 0 L8 0 L12 -260 Q0 -290 -12 -260Z', pal.mortarD);
  const broom = el('g', {}, flip); R(broom, -5, -40, 10, 320, '#6a4a2a'); P(broom, 'M-10 270 L10 270 L60 400 L-60 400Z', '#b8902a'); for (let k = -4; k <= 4; k++) S(broom, `M${k * 3} 280 L${k * 13} 400`, '#8a6a1a', 3);
  function pose(o) {
    g.setAttribute('transform', `translate(${o.x} ${o.y ?? 0}) scale(${o.s ?? 1}) rotate(${o.rot ?? 0})`);
    flip.setAttribute('transform', `scale(${o.flip ? -1 : 1} 1)`);
    vis(mortar, !!o.mortar); vis(pestle, !!o.mortar); vis(broom, !!o.broom);
    body.setAttribute('transform', o.mortar ? 'translate(0 -10)' : '');
    pestle.setAttribute('transform', `translate(70 ${-40}) rotate(${-20 + Math.sin((o.t ?? 0) * 3) * 8})`);
    broom.setAttribute('transform', `translate(${o.mortar ? -100 : 50} ${o.mortar ? 60 : -200}) rotate(${(o.broomA ?? 30) + Math.sin((o.t ?? 0) * 6) * 10})`);
    arm.setAttribute('transform', `translate(-40 -210) rotate(${o.reach ?? 10})`);
    hand.setAttribute('transform', `translate(0 140) rotate(${o.beckon ? Math.sin((o.t ?? 0) * 5) * 18 : 0})`);
    eyeGlow.setAttribute('opacity', o.glow ?? 0);
    vis(teeth, !!o.grin);
  }
  return { g, pose };
}
const YAGA = { dress: '#2a2430', scarf: '#5a2a3a', skin: '#b8a88a', hair: '#9a968e', eye: '#1a1010', ink: '#1a1010', mortar: '#4a4a52', mortarD: '#2e2e36', wart: '#8a7a5a' };
const YAGA_SIL = { dress: '#0e0a0e', scarf: '#0e0a0e', skin: '#0e0a0e', hair: '#0e0a0e', eye: '#0e0a0e', eyeW: '#0e0a0e', ink: '#0e0a0e', mortar: '#0e0a0e', mortarD: '#0e0a0e' };

// ================= SHOTS =================
// ---------- FOREST (A, E–I, K) ----------
const gF = shot('forest');
const fSky = layer(gF), fFar = layer(gF), fMid = layer(gF), fMain = layer(gF), fNear = layer(gF);
const stars = nightSky(fSky);
moon(fSky, 820, 220, 60);
const snowFar = particles(fSky, { n: 50, r: [1.5, 3], op: 0.6, seed: 2 });
forest(fFar, { n: 60, hmin: 500, hmax: 800, wmin: 14, wmax: 22, seed: 3, col: '#5a6a8e', mark: '#3a4664', y: GROUND - 60 });
R(fFar, -2000, GROUND - 80, 6000, 200, '#aab8d4', { opacity: 0.5, filter: 'url(#glow)' });
forest(fMid, { n: 34, hmin: 700, hmax: 1000, wmin: 24, wmax: 38, seed: 4, col: '#a8b2c8', mark: '#4a5266', y: GROUND - 20 });
snowGround(fMain, GROUND - 10, '#b8c6e2', '#3e4c74');
for (let i = 0; i < 26; i++) { const x = -1400 + i * 200 + hash(i, 61) * 80; P(fMain, `M${x - 20} ${GROUND} L${x + 20} ${GROUND} L${x + 260} ${GROUND + 420} L${x + 200} ${GROUND + 420}Z`, '#2a3458', { opacity: 0.35 }); }
const fenceG = layer(fMain);
const FENCE = [];
for (let i = 0; i < 13; i++) { const x = 1250 + i * 85 + hash(i, 9) * 20; const st = skullStake(fenceG, x, 200 + hash(i, 8) * 60, i, GROUND + 6, 0.95); FENCE.push({ ...st, x }); }
for (let i = 0; i < 12; i++) S(fenceG, `M${1250 + i * 85} ${GROUND - 120} L${1335 + i * 85} ${GROUND - 120}`, '#d8d2c2', 7);
const hutG = layer(fMain);
const hut = makeHut(hutG);
fMain.insertBefore(hutG, fenceG);
const fActors = layer(fMain);
const hana = makeHana(fActors, { outfit: 'winter' });
const pip = makeDog(fActors);
const yagaDoor = makeYaga(layer(fMain), YAGA_SIL);
const flyer = makeYaga(layer(fSky), YAGA_SIL);
const trail = layer(fMain);
const steps = Array.from({ length: 40 }, (_, i) => E(trail, 0, 0, 14, 6, '#8a9ab8', { opacity: 0 }));
const sweeps = Array.from({ length: 14 }, (_, i) => S(trail, '', '#7a8aa8', 6, { opacity: 0 }));
forest(fNear, { n: 7, hmin: 1800, hmax: 2200, wmin: 70, wmax: 110, seed: 5, col: '#3a4054', mark: '#1a1e2a', y: GROUND + 500, x0: -1400, x1: 3600 }).setAttribute('filter', 'url(#dof2)');
const snowMid = particles(fMain, { n: 70, r: [3, 5], op: 0.85, seed: 3 });
const snowNear = particles(fNear, { n: 26, r: [8, 13], op: 0.7, seed: 4, blur: 'dof1' });
const fDark = R(gF, -3000, -3000, 9000, 9000, '#02030a', { opacity: 0 });
const camF = camera([{ g: fSky, f: 0.15 }, { g: fFar, f: 0.45 }, { g: fMid, f: 0.75 }, { g: fMain, f: 1 }, { g: fNear, f: 1.35 }]);

// ---------- VILLAGE (B, C, J) ----------
const gV = shot('village');
const vSky = layer(gV), vFar = layer(gV), vMain = layer(gV), vNear = layer(gV);
const vStars = nightSky(vSky, '#101a3e', '#5a6a9e');
const dusk = R(vSky, -2000, -800, 6000, 2400, grad([[0, '#2a3a7a', 0], [0.6, '#c87a8a', 0.55], [1, '#f0a870', 0.8]]));
forest(vFar, { n: 70, hmin: 420, hmax: 700, wmin: 12, wmax: 20, seed: 6, col: '#6a7aa0', mark: '#465276', y: GROUND - 180 });
R(vFar, -2000, GROUND - 200, 6000, 200, '#c8d0e8', { opacity: 0.45, filter: 'url(#glow)' });
snowGround(vMain, GROUND - 20, '#d4dcee', '#5a6890');
const houses = [];
function izba(p, x, s, seed) {
  const g = el('g', { transform: `translate(${x} ${GROUND - 10}) scale(${s})` }, p);
  for (let k = 0; k < 8; k++) { R(g, -200, -k * 34 - 34, 400, 32, k % 2 ? '#7a5236' : '#6e4a30', { rx: 14 }); }
  P(g, 'M-240 -270 L0 -470 L240 -270Z', '#3a2a2a'); P(g, 'M-250 -268 L0 -480 L250 -268 L220 -268 L0 -446 L-220 -268Z', '#f2f4fa');
  R(g, 90, -560, 50, 140, '#5a4a40');
  const wins = [-110, 110].map((wx) => { R(g, wx - 52, -210, 104, 110, '#e8eef8'); const w = R(g, wx - 40, -198, 80, 86, '#ffcf70', { filter: 'url(#bloom)' }); S(g, `M${wx} -198 L${wx} -112 M${wx - 40} -155 L${wx + 40} -155`, '#e8eef8', 6); P(g, `M${wx - 60} -212 L${wx} -244 L${wx + 60} -212Z`, '#4a7ac8'); return w; });
  P(g, 'M-200 0 L200 0 L210 10 L-210 10Z', '#eef2fa');
  const smoke = [0, 1, 2, 3].map(() => C(g, 115, -580, 30, '#dfe4ee', { opacity: 0.5 }));
  houses.push({ g, wins, smoke });
  return g;
}
izba(vMain, -350, 0.9, 1); izba(vMain, 380, 1.0, 2); izba(vMain, 1150, 0.85, 3);
const vFence = layer(vMain); for (let x = -900; x < 1800; x += 46) { R(vFence, x, GROUND - 120, 26, 130, '#8a6a4a', { rx: 4 }); } R(vFence, -900, GROUND - 90, 2700, 10, '#6a4a30');
const gate = layer(vMain); R(gate, 620, GROUND - 200, 22, 210, '#5a3a22'); R(gate, 790, GROUND - 200, 22, 210, '#5a3a22'); P(gate, 'M610 -0 L822 0', 'none');
P(gate, `M600 ${GROUND - 210} Q716 ${GROUND - 260} 832 ${GROUND - 210} L832 ${GROUND - 196} Q716 ${GROUND - 244} 600 ${GROUND - 196}Z`, '#5a3a22');
const lantern = layer(vMain); R(lantern, -18, -30, 36, 50, '#ffcf70', { rx: 6, filter: 'url(#bloom)' }); R(lantern, -22, -36, 44, 10, '#2a2a2a'); R(lantern, -22, 18, 44, 8, '#2a2a2a');
const whiteFence = layer(vMain);
E(whiteFence, 2100, GROUND - 330, 800, 300, '#0e1428', { opacity: 0.75, filter: 'url(#glow)' });
for (let i = 0; i < 16; i++) { const u = i / 15; R(whiteFence, lerp(1550, 2500, u), lerp(GROUND - 170, GROUND - 230, u), lerp(16, 7, u), lerp(170, 60, u), '#f6f2e8', { stroke: '#6a7090', 'stroke-width': 2 }); C(whiteFence, lerp(1558, 2504, u), lerp(GROUND - 182, GROUND - 236, u), lerp(14, 6, u), '#f6f2e8', { stroke: '#6a7090', 'stroke-width': 2 }); }
const vActors = layer(vMain);
const hanaV = makeHana(vActors, { outfit: 'winter', seed: 4 });
const olga = makeElder(vActors, { scarf: '#b8322a', dress: '#3e4a7a' });
const pipV = makeDog(vActors);
const vTrail = layer(vMain);
const vSteps = Array.from({ length: 30 }, () => E(vTrail, 0, 0, 18, 8, '#3e4c70', { opacity: 0 }));
const vSweeps = Array.from({ length: 12 }, () => S(vTrail, '', '#3a4868', 10, { opacity: 0 }));
const vSnow = particles(vNear, { n: 70, r: [3, 6], op: 0.85, seed: 7 });
const vSnowN = particles(vNear, { n: 20, r: [8, 13], op: 0.6, seed: 8, blur: 'dof1' });
const vNight = R(gV, -3000, -3000, 9000, 9000, '#0a1030', { style: 'mix-blend-mode:multiply', opacity: 0 });
const camV = camera([{ g: vSky, f: 0.15 }, { g: vFar, f: 0.5 }, { g: vMain, f: 1 }, { g: vNear, f: 1.3 }]);

// ---------- LUBOK PRINT (D) ----------
const gD = shot('lubok');
const INK = '#241c16', RED = '#b8322a', OCH = '#d89a2a', GRN = '#4a7a3a', BLU = '#2e4a7a', PAPER = '#efe0bf';
R(gD, -100, -100, 1300, 2200, '#1a120e');
R(gD, 60, 250, 960, 980, grad([[0, '#f4e8c8'], [0.8, '#e8d4a8'], [1, '#c8a878']], { radial: true, cx: 0.5, cy: 0.45, r: 0.8 }));
R(gD, 86, 276, 908, 928, 'none', { stroke: INK, 'stroke-width': 6 }); R(gD, 104, 294, 872, 892, 'none', { stroke: RED, 'stroke-width': 4 });
for (let i = 0; i < 24; i++) { const u = i / 24, pos = u < 0.25 ? [lerp(104, 976, u * 4), 294] : u < 0.5 ? [976, lerp(294, 1186, (u - 0.25) * 4)] : u < 0.75 ? [lerp(976, 104, (u - 0.5) * 4), 1186] : [104, lerp(1186, 294, (u - 0.75) * 4)]; C(gD, pos[0], pos[1], 9, i % 2 ? RED : OCH, { stroke: INK, 'stroke-width': 2 }); }
{ const cp = el('clipPath', { id: 'paperClip' }, svg.querySelector('defs')); R(cp, 108, 298, 864, 884, '#000'); }
const panels = {};
const panel = (k) => (panels[k] = el('g', { 'clip-path': 'url(#paperClip)' }, gD));
const PYAGA = { dress: BLU, scarf: RED, skin: '#e8c8a0', hair: '#8a8478', eye: INK, ink: INK, mortar: '#8a6a4a', mortarD: '#5a3a22', wart: OCH };
const pTree = (p, x, h, s = 1) => { const g = el('g', { transform: `translate(${x} 1120) scale(${s})` }, p); R(g, -8, -h * 0.3, 16, h * 0.3, '#5a3a22'); for (let k = 0; k < 4; k++) P(g, `M${-70 + k * 10} ${-h * 0.3 - k * h * 0.17} L0 ${-h * 0.3 - (k + 1) * h * 0.2} L${70 - k * 10} ${-h * 0.3 - k * h * 0.17}Z`, GRN, { stroke: INK, 'stroke-width': 3 }); return g; };
const pFlowers = (p) => { for (let i = 0; i < 9; i++) { const x = 150 + i * 98, y = 1140; S(p, `M${x} ${y} l0 -36`, GRN, 5); for (let k = 0; k < 5; k++) E(p, x + Math.cos(k * 1.26) * 12, y - 44 + Math.sin(k * 1.26) * 12, 9, 6, i % 2 ? RED : OCH, { transform: `rotate(${k * 72} ${x + Math.cos(k * 1.26) * 12} ${y - 44 + Math.sin(k * 1.26) * 12})` }); C(p, x, y - 44, 6, INK); } };
// d1 portrait
const d1 = panel('d1'); pFlowers(d1);
const y1 = makeYaga(el('g', {}, d1), PYAGA);
const d1t = TX(d1, 540, 400, 'BABA YAGA', 80, RED, { stroke: INK, 'stroke-width': 3, 'paint-order': 'stroke' });
// d2 flight
const d2 = panel('d2'); for (let i = 0; i < 9; i++) pTree(d2, 140 + i * 100, 380 + hash(i, 5) * 160, 1);
C(d2, 820, 420, 50, OCH, { stroke: INK, 'stroke-width': 3 });
const y2 = makeYaga(el('g', {}, d2), PYAGA);
const d2trail = S(d2, '', INK, 4, { 'stroke-dasharray': '14 12' });
// d3 broom sweeps tracks
const d3 = panel('d3'); R(d3, 108, 900, 864, 300, '#f4f0e4');
const d3steps = Array.from({ length: 12 }, (_, i) => E(d3, 160 + i * 66, 1000 + (i % 2) * 30, 16, 9, INK));
const y3 = makeYaga(el('g', {}, d3), PYAGA);
const d3sw = Array.from({ length: 10 }, (_, i) => S(d3, `M${150 + i * 72} 960 q30 50 0 100`, OCH, 6, { opacity: 0 }));
// d4 turning hut
const d4 = panel('d4'); for (let i = 0; i < 4; i++) pTree(d4, 160 + i * 250, 520, 1.1);
const hutP = makeHut(el('g', {}, d4), { print: true });
const d4arrow = S(d4, 'M300 520 A260 70 0 1 0 780 520', RED, 8, { 'stroke-dasharray': '20 14' });
// d5 fence of bones
const d5 = panel('d5'); R(d5, 108, 298, 864, 884, '#1e2236');
for (let i = 0; i < 6; i++) pTree(d5, 140 + i * 160, 600, 1);
const d5f = []; for (let i = 0; i < 7; i++) d5f.push(skullStake(d5, 180 + i * 120, 300, i + 40, 1130, 1.25));
// d6 Vasilisa with skull lantern
const d6 = panel('d6'); for (let i = 0; i < 9; i++) pTree(d6, 140 + i * 100, 420 + hash(i, 6) * 120, 1);
const vas = el('g', {}, d6);
{ P(vas, 'M-60 0 L60 0 L40 -200 L-40 -200Z', RED, { stroke: INK, 'stroke-width': 4 }); for (let k = 0; k < 3; k++) S(vas, `M-56 ${-30 - k * 16} L56 ${-30 - k * 16}`, OCH, 5); C(vas, 0, -240, 44, '#f0d8b8', { stroke: INK, 'stroke-width': 4 }); P(vas, 'M-46 -250 Q0 -300 46 -250 L56 -150 Q40 -200 30 -240 Q0 -270 -30 -240 Q-40 -200 -56 -150Z', OCH, { stroke: INK, 'stroke-width': 3 }); C(vas, -14, -238, 5, INK); C(vas, 14, -238, 5, INK); S(vas, 'M-12 -218 Q0 -210 12 -218', INK, 3); S(vas, 'M40 -170 L110 -120', '#5a3a22', 8); }
const vasLamp = skullStake(vas, 120, 10, 77, -110, 1);
// d7 the doll
const d7 = panel('d7');
const doll = el('g', { transform: 'translate(540 760)' }, d7);
{ P(doll, 'M-120 220 Q-140 0 -80 -60 L80 -60 Q140 0 120 220Z', RED, { stroke: INK, 'stroke-width': 6 }); for (let k = 0; k < 4; k++) C(doll, -60 + k * 40, 80, 14, OCH, { stroke: INK, 'stroke-width': 3 }); C(doll, 0, -140, 90, '#f0d8b8', { stroke: INK, 'stroke-width': 6 }); P(doll, 'M-96 -150 Q0 -270 96 -150 Q60 -200 0 -206 Q-60 -200 -96 -150Z', RED, { stroke: INK, 'stroke-width': 5 }); C(doll, -30, -140, 9, INK); C(doll, 30, -140, 9, INK); S(doll, 'M-24 -100 Q0 -84 24 -100', INK, 5); E(doll, -54, -112, 14, 9, '#f29a9a'); E(doll, 54, -112, 14, 9, '#f29a9a'); }
const dollGlow = C(d7, 540, 760, 300, '#ffd27a', { opacity: 0, filter: 'url(#glow)' });
d7.insertBefore(dollGlow, doll);

// ---------- CLOSE-UP: doorway ----------
const gH = shot('door');
R(gH, -200, -200, 1500, 2400, '#140c08');
const hGlow = C(gH, 540, 900, 700, grad([[0, '#ffb050', 0.85], [0.5, '#ff7a2a', 0.35], [1, '#ff7a2a', 0]], { radial: true, cx: 0.5, cy: 0.5, r: 0.5 }));
const fireP = particles(gH, { n: 30, kind: 'embers', x0: 300, x1: 800, y0: 500, y1: 1300, r: [2, 4], color: '#ffc060', op: 0.9, seed: 9 });
R(gH, 140, 180, 800, 1200, 'none', { stroke: '#3a2414', 'stroke-width': 80 });
const yagaClose = makeYaga(layer(gH), YAGA_SIL);
const hDoor = R(gH, 180, 220, 720, 1120, '#4a3222');

const SHOTS = [gF, gV, gD, gH];
const captions = makeCaptions($('captions'), TL);
const cuts = [T.knock, T.B, T.D, T.l2, T.l3, T.l4, T.l5, T.l6, T.l7, T.E, T.F, T.H, T.I, T.J, T.K].sort((a, b) => a - b);

function setTrail(stepEls, sweepEls, t, { x0, x1, y, nSteps, showSweeps, k = 1 }) {
  stepEls.forEach((s, i) => { const on = i < nSteps * k; const u = i / Math.max(1, nSteps), x = lerp(x0, x1, u); s.setAttribute('cx', x); s.setAttribute('cy', y + (i % 2 ? 14 : -14) + 30 * u); s.setAttribute('rx', 14 - u * 6); s.setAttribute('opacity', on ? 0.85 : 0); });
  sweepEls.forEach((s, i) => { const u = i / sweepEls.length, x = lerp(x0, x1, u), yy = y + 70 + 30 * u; s.setAttribute('d', `M${x - 40} ${yy - 20} Q${x} ${yy + 30} ${x + 40} ${yy - 20}`); s.setAttribute('opacity', showSweeps ? 0.8 * clamp01(showSweeps * sweepEls.length - i) : 0); });
}

window.renderAt = (t) => {
  captions(t); LOOK.grainFrame(t);
  SHOTS.forEach((s) => vis(s, false));
  for (const k in panels) vis(panels[k], false);
  let fade = 0;
  for (const c of cuts) fade = Math.max(fade, 1 - Math.abs(t - c) / 0.28);
  fade = Math.max(fade, sub(t, DURATION - 1.2, DURATION - 0.2), 1 - t / 0.5);
  $('title').style.opacity = 0;
  twinkle(stars, t); twinkle(vStars, t);
  [hana.g, pip.g, yagaDoor.g, flyer.g, hutG, fenceG, trail].forEach((g) => vis(g, true));
  fDark.setAttribute('opacity', 0);
  FENCE.forEach((f) => f.glow.setAttribute('opacity', 0));

  const forestOn = () => { vis(gF, true); snowFar(t); snowMid(t, { wind: 0.3 }); snowNear(t, { wind: 0.3 }); };
  if (t < T.B) {
    // A: cold open
    forestOn(); vis(hana.g, false); vis(pip.g, false); vis(yagaDoor.g, false); vis(flyer.g, false); vis(trail, false);
    const k = ease(sub(t, 0, T.knock));
    if (t < T.legs - 0.3) camF(lerp(1500, 1650, k), lerp(820, 760, k), lerp(0.55, 0.7, k), { t });
    else if (t < T.knock) { const kk = ease(sub(t, T.legs - 0.3, T.knock)); camF(lerp(1650, 1660, kk), lerp(760, 1040, kk), lerp(0.7, 1.25, kk), { t }); }
    else { const kk = ease(sub(t, T.knock, T.B)); camF(1660, lerp(820, 790, kk), lerp(1.4, 1.6, kk), { t }); }
    hut.pose({ x: 1660, stand: 1, turn: 1, door: 0, t, flex: 1, glow: 0.8 + 0.2 * Math.sin(t * 3) });
    FENCE.forEach((f, i) => f.glow.setAttribute('opacity', 0.55 + 0.25 * Math.sin(t * 2 + i)));
  } else if (t < T.D) {
    // B/C: the village at dusk; Olga's rule
    vis(gV, true); vSnow(t); vSnowN(t);
    vNight.setAttribute('opacity', lerp(0.1, 0.45, sub(t, T.B, T.D)));
    dusk.setAttribute('opacity', 1 - 0.5 * sub(t, T.B, T.D));
    houses.forEach((h, hi) => { h.smoke.forEach((s, i) => { const ph = (t * 0.22 + i / 4 + hi * 0.3) % 1; s.setAttribute('cy', -580 - ph * 300); s.setAttribute('cx', 115 + ph * 90); s.setAttribute('r', 26 + ph * 50); s.setAttribute('opacity', 0.5 * (1 - ph)); }); h.wins.forEach((w, i) => w.setAttribute('opacity', 0.85 + 0.15 * Math.sin(t * 4 + i * 2 + hi))); });
    vis(lantern, false); vSteps.forEach((s) => s.setAttribute('opacity', 0)); vSweeps.forEach((s) => s.setAttribute('opacity', 0));
    if (t < T.C) {
      const k = sub(t, T.B, T.C);
      camV(lerp(300, 520, ease(k)), 840, lerp(0.82, 0.9, k), { t });
      hanaV.pose({ x: lerp(-200, 380, Math.min(1, k * 1.2)), y: GROUND, walk: k < 0.83 ? 1 : 0, p: t * 8, eye: 'calm', mouth: 'smile', cold: true, t });
      pipV.pose({ x: lerp(-100, 480, Math.min(1, k * 1.2)), y: GROUND, walk: k < 0.83 ? 1 : 0, p: t * 12, t });
      olga.pose({ x: 760, y: GROUND, eye: 'smile', arms: [8, 150 + 15 * Math.sin(t * 6)], t });
    } else {
      const look = ease(sub(t, T.fence - 0.4, T.fence + 0.8));
      const deep = ease(sub(t, T.yagaW - 0.2, T.D));
      camV(lerp(640, lerp(1750, 2000, deep), look), lerp(820, 900, look), lerp(1.1, lerp(1.1, 1.5, deep), look), { t });
      hanaV.pose({ x: 560, y: GROUND, eye: t > T.yagaW ? 'scared' : 'calm', mouth: t > T.yagaW ? 'o' : 'flat', cold: true, t, sweat: t > T.yagaW + 0.5 });
      pipV.pose({ x: 450, y: GROUND, t });
      olga.pose({ x: 760, y: GROUND, eye: t > T.fence ? 'open' : 'smile', mouth: t > T.fence ? 'flat' : 'smile', arms: [8, t > T.fence - 0.5 ? -110 : 8], t });
      if (t >= T.yagaW + 0.2) $('title').style.opacity = Math.min(1, (t - T.yagaW - 0.2) / 0.3, (T.D - t) / 0.3);
    }
  } else if (t < T.E) {
    // D: the legend as a lubok folk print
    vis(gD, true);
    const kp = (a, b) => ease(sub(t, a, b));
    if (t < T.l2) { vis(panels.d1, true); y1.pose({ x: 540, y: 1100, s: 1.5, t, broom: true, broomA: -20, grin: true }); d1t.setAttribute('opacity', kp(T.D + 0.3, T.D + 0.8)); }
    else if (t < T.l3) { vis(panels.d2, true); const k = kp(T.l2, T.l3); const x = lerp(1000, 180, k), y = 620 + Math.sin(k * 5) * 40; y2.pose({ x, y, s: 0.75, t, mortar: true, rot: -8 }); d2trail.setAttribute('d', `M1100 560 Q${(1100 + x) / 2} ${y - 120} ${x + 60} ${y}`); }
    else if (t < T.l4) { vis(panels.d3, true); const k = kp(T.l3, T.l4); const x = lerp(1000, 160, k); y3.pose({ x, y: 1000, s: 0.85, t, broom: true, broomA: 40, flip: false }); d3steps.forEach((s, i) => s.setAttribute('opacity', 160 + i * 66 < x - 40 ? 1 : 0)); d3sw.forEach((s, i) => s.setAttribute('opacity', 150 + i * 72 > x + 40 ? 0.9 : 0)); }
    else if (t < T.l5) { vis(panels.d4, true); const k = kp(T.turns - 0.2, T.turns + 1.6); hutP.pose({ x: 540, y: 1110, s: 0.9, stand: 1, turn: k, t, flex: 1 }); d4arrow.setAttribute('stroke-dashoffset', -t * 60); }
    else if (t < T.l6) { vis(panels.d5, true); d5f.forEach((f, i) => f.glow.setAttribute('opacity', t > T.glowW - 0.3 + i * 0.08 ? 0.9 + 0.1 * Math.sin(t * 6 + i) : 0)); }
    else if (t < T.l7) { vis(panels.d6, true); const k = kp(T.l6, T.l7); vas.setAttribute('transform', `translate(${lerp(300, 560, k)} ${1120 - Math.abs(Math.sin(t * 6)) * 8}) scale(1.7)`); vasLamp.glow.setAttribute('opacity', 1); }
    else { vis(panels.d7, true); const pulse = t > T.doll ? 0.4 + 0.3 * Math.sin(t * 4) : 0; dollGlow.setAttribute('opacity', pulse); doll.setAttribute('transform', `translate(540 ${760 + 6 * Math.sin(t * 2)}) scale(${0.9 + 0.1 * backOut(sub(t, T.l7, T.l7 + 0.5))}) rotate(${3 * Math.sin(t * 1.5)})`); }
  } else if (t < T.J) {
    forestOn(); vis(yagaDoor.g, false); vis(trail, false);
    if (t < T.F) {
      // E: chasing Pip into the trees
      const k = sub(t, T.E, T.F);
      const hx = lerp(-300, 900, k), dx = lerp(150, 1100, Math.min(1, k * 1.3));
      camF(hx + 200, 840, 0.9, { t, drift: 1.6 });
      hana.pose({ x: hx, y: GROUND, walk: 1.3, p: t * 14, eye: t > T.gone ? 'scared' : 'calm', mouth: 'o', cold: true, t });
      pip.pose({ x: dx, y: GROUND, walk: 1, p: t * 16, t });
      hut.pose({ x: 4000, stand: 0, t }); vis(flyer.g, false);
      fDark.setAttribute('opacity', 0.25 * sub(t, T.gone - 0.5, T.F));
    } else if (t < T.H) {
      // F/G: the fence, the eyes, the hut stands and turns
      vis(pip.g, false); vis(flyer.g, false);
      const stand = ease(sub(t, T.standing - 0.6, T.standing + 1.8));
      const turn = ease(sub(t, T.s6 + 0.2, T.me - 0.1));
      let cx = 1100, cy = 840, s = 0.95;
      if (t < T.s4) { const k = ease(sub(t, T.F, T.s4)); cx = lerp(950, 1350, k); cy = lerp(850, 900, k); s = lerp(0.9, 1.25, k); }
      else if (t < T.G) { const k = ease(sub(t, T.s4, T.G)); cx = lerp(1350, 1650, k); cy = 920; s = lerp(1.25, 1.5, k); }
      else { const k = ease(sub(t, T.G, T.standing + 1)); cx = lerp(1500, 1450, k); cy = lerp(880, 700, k); s = lerp(1.0, 0.72, k); }
      camF(cx, cy, s, { t, shake: t > T.creaked && t < T.standing + 2 ? 5 : 0 });
      hana.pose({ x: 1080, y: GROUND, eye: t > T.sticks + 0.5 ? 'scared' : 'calm', mouth: t > T.s4 ? 'o' : 'flat', cold: true, t, sweat: t > T.s4, shake: t > T.G ? 3 : 0, tilt: t > T.G ? -8 : 0 });
      hut.pose({ x: 1700, stand: t < T.G ? 0 : stand, turn, door: 0, t, flex: stand, glow: t > T.G ? 1 : 0.2 });
      FENCE.forEach((f, i) => { const on = t > T.glowS - 1.2 + i * 0.12; f.glow.setAttribute('opacity', on ? 0.85 + 0.15 * Math.sin(t * 5 + i) : 0); });
      fDark.setAttribute('opacity', 0.25);
    } else if (t < T.I) {
      // H: the doorway
      vis(gF, false); vis(gH, true); fireP(t);
      const open = ease(sub(t, T.H, T.H + 1.2));
      hDoor.setAttribute('transform', `translate(180 0) scale(${1 - open * 0.92} 1) translate(-180 0)`);
      const k = sub(t, T.H, T.I);
      yagaClose.pose({ x: 600, y: 1360, s: 1.9, t, glow: t > T.voice - 0.3 ? 1 : 0.3, reach: lerp(10, -50, ease(sub(t, T.voice, T.voice + 1.5))), beckon: t > T.voice, grin: t > T.voice + 1 });
      hGlow.setAttribute('opacity', 0.8 + 0.2 * Math.sin(t * 7) * Math.sin(t * 3.1));
      root.setAttribute('transform', `translate(540 960) scale(${lerp(1, 1.12, k)}) translate(-540 -960)`);
    } else {
      // I: barking far away — run; something flies over the trees
      root.removeAttribute('transform');
      const run = t >= T.s9;
      const k = sub(t, T.s9, T.J);
      const hx = run ? lerp(1080, -200, k) : 1080;
      camF(run ? hx + 100 : 1000, 820, run ? 0.85 : 1.1, { t, drift: run ? 1.8 : 1 });
      hana.pose({ x: hx, y: GROUND, flip: true, walk: run ? 1.4 : 0, p: t * 15, eye: 'scared', mouth: 'o', cold: true, t, tilt: run ? 0 : -10 });
      hut.pose({ x: 1700, stand: 1, turn: 1, door: 1, t, glow: 1 });
      vis(pip.g, false);
      const fk = sub(t, T.barking - 0.5, T.J);
      flyer.pose({ x: lerp(2600, -800, fk), y: 260 + Math.sin(fk * 6) * 40, s: 0.5, t, mortar: true, rot: -10, flip: false });
      FENCE.forEach((f, i) => f.glow.setAttribute('opacity', 0.9));
      fDark.setAttribute('opacity', 0.2);
    }
  } else if (t < T.K) {
    // J: back at the gate; the second trail
    root.removeAttribute('transform');
    vis(gV, true); vSnow(t); vSnowN(t);
    vNight.setAttribute('opacity', 0.75); dusk.setAttribute('opacity', 0.15);
    houses.forEach((h) => { h.wins.forEach((w, i) => w.setAttribute('opacity', 0.9)); h.smoke.forEach((s) => s.setAttribute('opacity', 0)); });
    vis(lantern, true); lantern.setAttribute('transform', `translate(820 ${GROUND - 250}) rotate(${Math.sin(t * 2) * 4})`);
    const look = ease(sub(t, T.snow - 0.2, T.snow + 1.2));
    const reveal = ease(sub(t, T.second - 0.3, T.second + 1.2));
    let cx = lerp(620, 1100, look), cy = lerp(820, 1100, look), s = lerp(1.0, 1.05, look);
    if (t > T.t3) { const k = ease(sub(t, T.t3, T.K)); cx = lerp(1100, 1180, k); cy = lerp(1100, 1200, k); s = lerp(1.05, 1.7, k); }
    camV(cx, cy, s, { t });
    hanaV.pose({ x: 640, y: GROUND, eye: t > T.second ? 'scared' : 'calm', mouth: t > T.second ? 'o' : 'flat', cold: true, t, flip: true, sweat: t > T.sweeping });
    olga.pose({ x: 840, y: GROUND, eye: t > T.snow ? 'wide' : 'open', mouth: t > T.snow ? 'o' : 'flat', arms: [8, 150], t });
    pipV.pose({ x: 520, y: GROUND, t, bark: t > T.sweeping });
    setTrail(vSteps, vSweeps, t, { x0: 720, x1: 2400, y: GROUND + 60, nSteps: 30, showSweeps: reveal });
  } else {
    // K: the forest at night — the hut, watching
    root.removeAttribute('transform');
    const close = t >= T.behind - 0.1;
    if (!close) {
      forestOn(); vis(hana.g, false); vis(pip.g, false); vis(yagaDoor.g, false); vis(flyer.g, false);
      const k = ease(sub(t, T.K, T.behind));
      camF(lerp(1300, 1650, k), lerp(860, 800, k), lerp(0.55, 0.75, k), { t });
      hut.pose({ x: 1700, stand: 1, turn: 1, door: 0, t, glow: 1, flex: 1 });
      FENCE.forEach((f, i) => f.glow.setAttribute('opacity', 0.8 + 0.2 * Math.sin(t * 3 + i)));
      setTrail(steps, sweeps, t, { x0: 900, x1: 1500, y: GROUND + 60, nSteps: 0, showSweeps: 1 });
    } else {
      vis(gH, true); fireP(t);
      hDoor.setAttribute('transform', 'translate(180 0) scale(0.08 1) translate(-180 0)');
      yagaClose.pose({ x: 640, y: 1360, s: 2.1, t, glow: 1, reach: 10, grin: true });
      const k = sub(t, T.behind - 0.1, DURATION);
      root.setAttribute('transform', `translate(540 960) scale(${lerp(1.1, 1.25, k)}) translate(-540 -960)`);
    }
  }
  $('fade').style.opacity = clamp01(fade);
  show($('src'), t, L.l5.start, T.E - 0.1, { pop: false });
};

window.DURATION = DURATION;
const stepsFx = (a, b, rate, g = 0.6, kind = 'dirt') => Array.from({ length: Math.max(0, Math.floor((b - a) * rate)) }, (_, i) => ({ t: a + i / rate, type: 'step', kind, gain: g, pan: i % 2 ? 0.12 : -0.12 }));
window.SFX = [
  { t: T.legs - 0.2, type: 'creak', dur: 1.4, gain: 0.7, pan: 0.3 },
  { t: T.knock, type: 'impact', f: 50, gain: 0.9 },
  ...stepsFx(T.B + 0.2, T.B + 4.2, 3.6, 0.5),
  { t: T.fence, type: 'riser', dur: 1.2, gain: 0.4 },
  { t: T.yagaW, type: 'impact', f: 45, gain: 1.0 }, { t: T.yagaW, type: 'rumble', dur: 2.2, gain: 0.5 },
  ...[T.D, T.l2, T.l3, T.l4, T.l5, T.l6, T.l7].map((x) => ({ t: x, type: 'whoosh', dur: 0.5, gain: 0.35 })),
  { t: T.l2 + 0.6, type: 'whoosh', dur: 2.4, gain: 0.6, pan: -0.5 },
  ...Array.from({ length: 6 }, (_, i) => ({ t: T.l3 + 0.3 + i * 0.32, type: 'whoosh', dur: 0.25, gain: 0.3 })),
  { t: T.turns, type: 'creak', dur: 1.6, gain: 0.8 },
  ...Array.from({ length: 7 }, (_, i) => ({ t: T.glowW - 0.3 + i * 0.08, type: 'bell', f: 1600 + i * 120, gain: 0.25 })),
  { t: T.doll, type: 'bell', f: 1318, gain: 0.4 },
  ...stepsFx(T.E + 0.1, T.F, 6.5, 0.8),
  { t: T.gone, type: 'riser', dur: 1.0, gain: 0.4 },
  ...Array.from({ length: 13 }, (_, i) => ({ t: T.glowS - 1.2 + i * 0.12, type: 'tick', gain: 0.8, pan: -0.6 + i * 0.1 })),
  { t: T.glowS, type: 'impact', f: 60, gain: 0.6 },
  { t: T.creaked, type: 'creak', dur: 2.2, gain: 1.0 }, { t: T.standing, type: 'rumble', dur: 2.5, gain: 0.7 },
  { t: T.standing + 0.4, type: 'impact', f: 70, gain: 0.5 }, { t: T.standing + 1.3, type: 'impact', f: 65, gain: 0.5 },
  { t: T.s6 + 0.2, type: 'creak', dur: 2.0, gain: 0.9 }, { t: T.me, type: 'impact', f: 42, gain: 1.1 },
  { t: T.H, type: 'creak', dur: 1.2, gain: 1.0 },
  ...Array.from({ length: 6 }, (_, i) => ({ t: T.H + 1 + i * 0.6, type: 'heartbeat', gain: 0.5 + i * 0.06 })),
  { t: T.barking - 0.1, type: 'tick', gain: 0.5 },
  { t: T.barking + 0.8, type: 'whoosh', dur: 2.0, gain: 0.7, pan: 0.6 },
  ...stepsFx(T.s9, T.J, 7, 0.9),
  { t: T.second, type: 'riser', dur: 1.2, gain: 0.45 },
  { t: T.sweeping, type: 'impact', f: 45, gain: 0.9 },
  ...Array.from({ length: 4 }, (_, i) => ({ t: T.sweeping + 0.4 + i * 0.4, type: 'whoosh', dur: 0.3, gain: 0.25 })),
  { t: T.behind - 0.1, type: 'impact', f: 40, gain: 1.2 }, { t: T.behind - 0.1, type: 'rumble', dur: 2.0, gain: 0.6 },
];
window.SCORE = { bpm: 64, key: 'Dm', cues: [
  { t: 0, mood: 'dread' }, { t: T.knock, mood: 'sting', vel: 0.85 }, { t: T.knock + 0.1, mood: 'silence' },
  { t: T.B, mood: 'home' }, { t: T.C, mood: 'calm', offset: 2 }, { t: T.yagaW, mood: 'sting', vel: 0.7 }, { t: T.yagaW + 0.1, mood: 'silence' },
  { t: T.D, mood: 'legend' }, { t: T.l5, mood: 'dread' }, { t: T.l6, mood: 'legend', offset: 1 },
  { t: T.E, mood: 'tension' }, { t: T.F, mood: 'dread' }, { t: T.G, mood: 'tension' }, { t: T.me, mood: 'sting' }, { t: T.me + 0.1, mood: 'silence' },
  { t: T.H + 0.8, mood: 'dread' }, { t: T.I, mood: 'silence' }, { t: T.s9, mood: 'tension' },
  { t: T.J, mood: 'calm' }, { t: T.second, mood: 'dread' }, { t: T.sweeping, mood: 'sting', vel: 0.8 }, { t: T.sweeping + 0.1, mood: 'silence' },
  { t: T.K, mood: 'dread' }, { t: T.behind - 0.1, mood: 'sting' }, { t: T.behind, mood: 'silence' } ] };
window.AMB = [
  { t: 0, end: T.B, kind: 'wind', gain: 1 }, { t: 0, end: T.B, kind: 'night', gain: 0.5 },
  { t: T.B, end: T.D, kind: 'wind', gain: 0.6 },
  { t: T.D, end: T.E, kind: 'room', gain: 0.6 },
  { t: T.E, end: T.H, kind: 'wind', gain: 1.1 }, { t: T.E, end: T.H, kind: 'night', gain: 0.4 },
  { t: T.H, end: T.I, kind: 'fire', gain: 1.2 },
  { t: T.I, end: DURATION, kind: 'wind', gain: 1 },
];
window.renderAt(0);
window.sceneReady = true;
