// "What if you swallowed your gum?" — flat motion fact video.
// Flat shapes, no outlines, offset shadow shapes, springy squash & stretch, smooth 30 fps.
import { makeCaptions, show } from '/lib/captions.js';

const W = 1080, H = 1920, NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const sub = (t, a, b) => clamp01((t - a) / (b - a));
const spring = (dt, f = 14, d = 7) => (dt <= 0 ? 0 : 1 - Math.exp(-d * dt) * Math.cos(f * dt));
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
const G = (p, a = {}) => el('g', a, p);
const P = (p, d, fill, a = {}) => el('path', { d, fill, ...a }, p);
const setT = (g, s) => g.setAttribute('transform', s);
const vis = (g, on) => g.setAttribute('display', on ? 'inline' : 'none');

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/gum/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const DURATION = TL.duration;
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w'-]/g, '').toLowerCase().startsWith(txt)).s;
const T = {
  swallowed: wAt('hook', 'swallowed'), gum: wAt('hook', 'gum'),
  myth: L.myth.start - 0.08, seven: wAt('myth', 'seven'), years: wAt('myth', 'years'),
  nope: L.nope.start - 0.05,
  base: L.base.start - 0.08, sugar: wAt('base', 'sugar'), flavor: wAt('base', 'flavor'), rubbery: wAt('base', 'rubbery'), cant: wAt('base', "can't"),
  fine: L.fine.start - 0.08, corn: wAt('fine', 'corn'), seeds: wAt('fine', 'seeds'), fully: wAt('fine', 'fully'),
  ride: L.ride.start - 0.08, rides: wAt('ride', 'rides'), twenty: wAt('ride', 'twenty'),
  out: L.out.start - 0.08, leaves: wAt('out', 'leaves'), forty: wAt('out', 'forty'),
  risk: L.risk.start - 0.08, tons: wAt('risk', 'tons'), doctors: wAt('risk', 'doctors'), blockages: wAt('risk', 'blockages'),
  bonus: L.bonus.start - 0.08, birch: wAt('bonus', 'birch'), fifty: wAt('bonus', 'fifty'), entire: wAt('bonus', 'entire'),
  end: L.end.start - 0.08, passing: wAt('end', 'passing'),
  outro: L.outro.start - 0.08,
};

const PINK = '#ff7eb6', PINK_S = '#e0559a', PINK_H = '#ffc2dc', NAVY = '#2b2350';
const root = $('root');
const bg = el('rect', { x: 0, y: 0, width: W, height: H, fill: '#ffd76a' }, root);

// ---------- the gum hero ----------
function makeGum(parent) {
  const g = G(parent);
  const shadow = P(g, '', 'rgba(43,35,80,0.18)');
  const back = P(g, '', PINK_S);
  const body = P(g, '', PINK);
  const hl = el('ellipse', { cx: -40, cy: -52, rx: 34, ry: 20, fill: PINK_H, transform: 'rotate(-25 -40 -52)' }, g);
  const armL = P(g, '', 'none', { stroke: PINK, 'stroke-width': 24, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const armR = P(g, '', 'none', { stroke: PINK, 'stroke-width': 24, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const face = G(g);
  const eyes = [-1, 1].map((s) => {
    const e = G(face, { transform: `translate(${s * 36},-14)` });
    const white = el('ellipse', { cx: 0, cy: 0, rx: 21, ry: 25, fill: '#fff' }, e);
    const pupil = el('circle', { cx: 0, cy: 3, r: 11, fill: NAVY }, e);
    const glint = el('circle', { cx: -4, cy: -3, r: 4, fill: '#fff' }, e);
    const lid = P(e, 'M-22,-2 Q0,-30 22,-2 Q0,-12 -22,-2Z', PINK_S);
    return { e, white, pupil, glint, lid };
  });
  const mouths = {
    smile: P(face, 'M-22,24 Q0,44 22,24 Q0,34 -22,24Z', NAVY),
    grin: P(face, 'M-30,20 Q0,62 30,20Z', NAVY),
    o: el('ellipse', { cx: 0, cy: 32, rx: 14, ry: 17, fill: NAVY }, face),
    flat: P(face, 'M-16,30 L16,30', 'none', { stroke: NAVY, 'stroke-width': 7, 'stroke-linecap': 'round' }),
  };
  const tongue = el('ellipse', { cx: 0, cy: 44, rx: 12, ry: 6, fill: '#ff5f7a' }, face);
  const beard = G(face);
  P(beard, 'M-50,34 Q-56,90 -20,150 Q0,190 20,150 Q56,90 50,34 Q0,56 -50,34Z', '#f4f1ea');
  P(beard, 'M-30,40 Q-10,110 0,170 Q10,110 30,40Z', '#dcd6c8');
  const shades = G(face);
  P(shades, 'M-64,-26 L-8,-26 Q-8,4 -36,6 Q-62,4 -64,-26Z M8,-26 L64,-26 Q62,4 36,6 Q8,4 8,-26Z M-8,-22 L8,-22', NAVY, { stroke: NAVY, 'stroke-width': 6 });
  P(shades, 'M-54,-20 L-40,-20 L-52,-6Z M18,-20 L32,-20 L20,-6Z', '#7a6fb0');
  const sweat = P(g, 'M100,-80 Q112,-56 102,-44 Q88,-48 92,-66Z', '#bfefff');
  return { g, shadow, back, body, hl, armL, armR, face, eyes, mouths, tongue, beard, shades, sweat };
}
function blobD(r, sx, sy, t, seed, wob = 0.045, n = 28, ox = 0, oy = 0) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2;
    const rr = r * (1 + wob * Math.sin(3 * a + t * 3.1 + seed) + wob * 0.6 * Math.sin(5 * a - t * 2.3 + seed * 2));
    d += `${i ? 'L' : 'M'}${(ox + Math.cos(a) * rr * sx).toFixed(1)},${(oy + Math.sin(a) * rr * sy).toFixed(1)}`;
  }
  return d + 'Z';
}
// arms: [angle-ish targets] as hand offsets
function poseGum(Gm, o) {
  const { x, y, s = 1, t = 0, squash = 0, mouth = 'smile', look = [0, 0], blink = false, beard = 0, shades = false, sweat = false,
    arms = 'down', wave = 0, rot = 0, tongue = false } = o;
  const sx = 1 + squash * 0.18, sy = 1 - squash * 0.18;
  setT(Gm.g, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
  Gm.shadow.setAttribute('d', blobD(100, 1.1, 0.22, t, 3, 0.02, 20, 0, 118 * sy));
  Gm.back.setAttribute('d', blobD(110, sx, sy, t, 1, 0.045, 28, 8, 10));
  Gm.body.setAttribute('d', blobD(110, sx, sy, t, 1));
  setT(Gm.face, `translate(0,${-squash * 10}) scale(${sx},${sy})`);
  Gm.eyes.forEach((E) => {
    E.pupil.setAttribute('cx', look[0] * 8); E.pupil.setAttribute('cy', 3 + look[1] * 8);
    E.glint.setAttribute('cx', -4 + look[0] * 8); E.glint.setAttribute('cy', -3 + look[1] * 8);
    vis(E.lid, blink); vis(E.white, true);
  });
  for (const k in Gm.mouths) vis(Gm.mouths[k], k === mouth);
  vis(Gm.tongue, tongue);
  vis(Gm.beard, beard > 0.01); setT(Gm.beard, `translate(0,34) scale(${beard}) translate(0,-34)`);
  vis(Gm.shades, shades); vis(Gm.sweat, sweat);
  vis(Gm.hl, true);
  const sh = 100 * sx;
  const armPts = {
    down: [[-sh, 20, -sh - 30, 70, -sh - 20, 100], [sh, 20, sh + 30, 70, sh + 20, 100]],
    flex: [[-sh, 10, -sh - 60, 10, -sh - 60, -60], [sh, 10, sh + 60, 10, sh + 60, -60]],
    up: [[-sh, 0, -sh - 40, -60, -sh - 50, -130], [sh, 0, sh + 40, -60, sh + 50, -130]],
    wave: [[-sh, 20, -sh - 30, 70, -sh - 20, 100], [sh, 0, sh + 60 + wave * 10, -40, sh + 60 + wave * 40, -120]],
    chill: [[-sh, 10, -sh - 60, -20, -sh - 20, -80], [sh, 10, sh + 60, -20, sh + 20, -80]],
    five: [[-sh, 20, -sh - 30, 70, -sh - 20, 100], [sh, 0, sh + 70, -30, sh + 100, -70]],
  }[arms];
  [Gm.armL, Gm.armR].forEach((a, i) => { const p = armPts[i]; a.setAttribute('d', `M${p[0]},${p[1]} Q${p[2]},${p[3]} ${p[4]},${p[5]}`); });
}
const blinkAt = (t, seed) => ((t + hash(seed) * 3) % 3.1) < 0.12;

// ---------- buddies: corn kernel + sunflower seed ----------
function makeBuddy(parent, kind) {
  const g = G(parent);
  if (kind === 'corn') {
    P(g, 'M-70,-60 Q0,-110 70,-60 Q86,40 40,90 Q0,110 -40,90 Q-86,40 -70,-60Z', '#e8a91c', { transform: 'translate(8,10)' });
    P(g, 'M-70,-60 Q0,-110 70,-60 Q86,40 40,90 Q0,110 -40,90 Q-86,40 -70,-60Z', '#ffcf3a');
    P(g, 'M-30,60 Q0,80 30,60 Q20,96 0,98 Q-20,96 -30,60Z', '#fff3c4');
    P(g, 'M-40,-60 Q-20,-80 10,-80', 'none', { stroke: '#fff3c4', 'stroke-width': 12, 'stroke-linecap': 'round' });
  } else {
    P(g, 'M0,-120 Q70,-40 60,40 Q50,100 0,110 Q-50,100 -60,40 Q-70,-40 0,-120Z', '#1e1a2c', { transform: 'translate(8,10)' });
    P(g, 'M0,-120 Q70,-40 60,40 Q50,100 0,110 Q-50,100 -60,40 Q-70,-40 0,-120Z', '#3a3346');
    for (const x of [-30, 0, 30]) P(g, `M${x * 0.5},-100 Q${x * 1.6},0 ${x},100`, 'none', { stroke: '#d8d2e6', 'stroke-width': 9, 'stroke-linecap': 'round' });
  }
  const face = G(g, { transform: 'translate(0,0)' });
  for (const s of [-1, 1]) { el('ellipse', { cx: s * 24, cy: -6, rx: 13, ry: 16, fill: '#fff' }, face); el('circle', { cx: s * 24 + 2, cy: -3, r: 7, fill: NAVY }, face); }
  const m = P(face, 'M-16,22 Q0,38 16,22Z', NAVY);
  return { g, face };
}

// ---------- SHOT 1: Dave chewing ----------
const shot1 = G(root);
const dave = G(shot1, { transform: 'translate(540,820)' });
el('rect', { x: -330, y: 250, width: 660, height: 600, rx: 200, fill: '#3fa7ff' }, dave);
el('rect', { x: -330, y: 250, width: 330, height: 600, rx: 0, fill: '#2f8ee0', opacity: 0 }, dave);
el('rect', { x: -70, y: 170, width: 140, height: 120, fill: '#e8a77e' }, dave);
const daveHead = G(dave);
el('circle', { cx: 12, cy: 12, r: 270, fill: '#e8a77e' }, daveHead);
el('circle', { cx: 0, cy: 0, r: 270, fill: '#f6c49c' }, daveHead);
el('ellipse', { cx: -270, cy: 20, rx: 40, ry: 60, fill: '#e8a77e' }, daveHead);
el('ellipse', { cx: 270, cy: 20, rx: 40, ry: 60, fill: '#e8a77e' }, daveHead);
P(daveHead, 'M-280,-40 Q-300,-300 0,-300 Q300,-300 280,-40 Q240,-170 120,-190 Q60,-120 -40,-180 Q-140,-120 -200,-180 Q-260,-120 -280,-40Z', '#4a2f22');
const daveEyes = [-1, 1].map((s) => {
  const e = G(daveHead, { transform: `translate(${s * 100},-30)` });
  const w = el('ellipse', { cx: 0, cy: 0, rx: 44, ry: 52, fill: '#fff' }, e);
  const p = el('circle', { cx: 0, cy: 6, r: 22, fill: NAVY }, e);
  const lid = el('rect', { x: -48, y: -56, width: 96, height: 0, fill: '#f6c49c' }, e);
  return { e, w, p, lid };
});
el('ellipse', { cx: -150, cy: 80, rx: 40, ry: 18, fill: '#ff9aa0', opacity: 0.6 }, daveHead);
el('ellipse', { cx: 150, cy: 80, rx: 40, ry: 18, fill: '#ff9aa0', opacity: 0.6 }, daveHead);
const daveMouth = el('ellipse', { cx: 0, cy: 140, rx: 60, ry: 20, fill: '#7a2a3a' }, daveHead);
const bubble = G(daveHead);
const bubbleC = el('circle', { cx: 0, cy: 140, r: 0, fill: PINK }, bubble);
const bubbleH = el('ellipse', { cx: 0, cy: 140, rx: 0, ry: 0, fill: PINK_H }, bubble);
const splats = Array.from({ length: 10 }, () => el('circle', { cx: 0, cy: 0, r: 0, fill: PINK }, daveHead));
const flyGum = makeGum(shot1);

// ---------- SHOT 2: inside the stomach ----------
const shot2 = G(root);
const stom = G(shot2);
P(stom, 'M150,520 Q120,330 360,300 Q560,280 640,420 Q760,600 920,560 Q1040,540 1020,760 Q1000,1140 640,1200 Q240,1260 140,980 Q80,760 150,520Z', '#d9605a', { transform: 'translate(14,18)' });
P(stom, 'M150,520 Q120,330 360,300 Q560,280 640,420 Q760,600 920,560 Q1040,540 1020,760 Q1000,1140 640,1200 Q240,1260 140,980 Q80,760 150,520Z', '#ff9e80');
P(stom, 'M210,560 Q200,400 370,380 Q520,370 590,480 Q720,680 900,640 Q960,640 950,780 Q930,1080 630,1130 Q300,1170 220,960 Q170,780 210,560Z', '#ffc0a8');
const acid = P(stom, '', '#b8f06a');
const acidTop = P(stom, '', '#d8ff9a');
const bubbles = Array.from({ length: 14 }, () => el('circle', { cx: 0, cy: 0, r: 0, fill: '#e8ffc0' }, stom));
const cal = G(shot2, { transform: 'translate(800,500)' });
el('rect', { x: -96, y: -90, width: 200, height: 200, rx: 24, fill: '#c9c2e6' }, cal);
el('rect', { x: -100, y: -100, width: 200, height: 200, rx: 24, fill: '#fff' }, cal);
el('rect', { x: -100, y: -100, width: 200, height: 56, rx: 24, fill: '#ff4b4b' }, cal);
el('rect', { x: -100, y: -64, width: 200, height: 20, fill: '#ff4b4b' }, cal);
const calTxt = el('text', { x: 0, y: 66, 'text-anchor': 'middle', 'font-size': 110, 'font-weight': 900, fill: NAVY, 'font-family': 'Inter' }, cal);
const calLab = el('text', { x: 0, y: -60, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 900, fill: '#fff', 'font-family': 'Inter' }, cal);
calLab.textContent = 'YEAR';
const calPage = el('rect', { x: -100, y: -44, width: 200, height: 0, fill: '#eeeaf8' }, cal);
const sugars = Array.from({ length: 5 }, () => { const g = G(shot2); el('rect', { x: -22, y: -22, width: 44, height: 44, rx: 8, fill: '#fff' }, g); el('rect', { x: -22, y: -22, width: 22, height: 22, rx: 6, fill: '#eef', opacity: 0.8 }, g); return g; });
const flavors = Array.from({ length: 7 }, (_, i) => P(shot2, 'M0,-26 L7,-7 L26,0 L7,7 L0,26 L-7,7 L-26,0 L-7,-7Z', ['#ff5fa2', '#7ee07a', '#ffd23f', '#5fc8ff'][i % 4]));
const corn = makeBuddy(shot2, 'corn'), seed = makeBuddy(shot2, 'seed');
const stomGum = makeGum(shot2);

// ---------- SHOT 3: the intestine ride ----------
const shot3 = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#7fd6c8' }, shot3);
const ROWS = [560, 790, 1020];
let tubeD = `M-60,${ROWS[0]}`;
tubeD += ` L860,${ROWS[0]} A115,115 0 0 1 860,${ROWS[1]} L220,${ROWS[1]} A115,115 0 0 0 220,${ROWS[2]} L900,${ROWS[2]}`;
P(shot3, tubeD, 'none', { stroke: '#5ab0a2', 'stroke-width': 150, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(12,16)' });
P(shot3, tubeD, 'none', { stroke: '#ff9e80', 'stroke-width': 150, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
P(shot3, tubeD, 'none', { stroke: '#ffc0a8', 'stroke-width': 96, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const tubeFlow = P(shot3, tubeD, 'none', { stroke: '#ffe0d2', 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-dasharray': '30 60' });
const tubePath = P(shot3, tubeD, 'none');
const TUBE_LEN = tubePath.getTotalLength();
// exit door at the end of the tube
const door = G(shot3, { transform: 'translate(985,1020)' });
el('rect', { x: -58, y: -120, width: 128, height: 240, rx: 18, fill: '#1f6f62' }, door);
el('rect', { x: -64, y: -126, width: 128, height: 240, rx: 18, fill: '#2b8f7d' }, door);
const doorPanel = el('rect', { x: -50, y: -112, width: 100, height: 212, rx: 10, fill: '#ffd23f' }, door);
const exitSign = G(door, { transform: 'translate(0,-170)' });
el('rect', { x: -70, y: -34, width: 140, height: 60, rx: 14, fill: '#2b2350' }, exitSign);
const ex = el('text', { x: 0, y: 12, 'text-anchor': 'middle', 'font-size': 38, 'font-weight': 900, fill: '#7ee07a', 'font-family': 'Inter' }, exitSign); ex.textContent = 'EXIT';
const clock = G(shot3, { transform: 'translate(540,1020)' });
el('circle', { cx: 10, cy: 12, r: 120, fill: '#2a8f80' }, clock);
el('circle', { cx: 0, cy: 0, r: 120, fill: '#fff' }, clock);
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; el('circle', { cx: Math.sin(a) * 96, cy: -Math.cos(a) * 96, r: 8, fill: NAVY }, clock); }
const hHour = el('rect', { x: -8, y: -60, width: 16, height: 66, rx: 8, fill: NAVY }, clock);
const hMin = el('rect', { x: -6, y: -92, width: 12, height: 98, rx: 6, fill: '#ff5fa2' }, clock);
el('circle', { cx: 0, cy: 0, r: 12, fill: NAVY }, clock);
const rideGum = makeGum(shot3);

// ---------- SHOT 4: blockage ----------
const shot4 = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#ffb3c9' }, shot4);
P(shot4, 'M-50,760 L1130,760', 'none', { stroke: '#d9605a', 'stroke-width': 330, transform: 'translate(0,16)' });
P(shot4, 'M-50,760 L1130,760', 'none', { stroke: '#ff9e80', 'stroke-width': 330 });
P(shot4, 'M-50,760 L1130,760', 'none', { stroke: '#ffc0a8', 'stroke-width': 230 });
const wadG = G(shot4);
const WAD = Array.from({ length: 34 }, (_, i) => {
  const a = hash(i, 1) * Math.PI * 2, r = Math.sqrt(hash(i, 2)) * 1;
  return { x: 540 + Math.cos(a) * r * 190, y: 760 + Math.sin(a) * r * 95, r: 46 + hash(i, 3) * 30, c: [PINK, '#ff9fd0', '#ffd23f', '#7ee0c0', '#9fb8ff'][i % 5], e: el('circle', { cx: 0, cy: 0, r: 0, fill: PINK }, wadG), s: hash(i, 4) };
});
WAD.sort((a, b) => a.s - b.s).forEach((w) => w.e.setAttribute('fill', w.c));
const warn = G(shot4, { transform: 'translate(540,1080)' });
P(warn, 'M0,-110 L120,100 L-120,100Z', '#c99a00', { transform: 'translate(8,10)', 'stroke-linejoin': 'round' });
P(warn, 'M0,-110 L120,100 L-120,100Z', '#ffd23f', { stroke: '#ffd23f', 'stroke-width': 24, 'stroke-linejoin': 'round' });
el('rect', { x: -12, y: -46, width: 24, height: 90, rx: 12, fill: NAVY }, warn);
el('circle', { cx: 0, cy: 70, r: 14, fill: NAVY }, warn);
const jamGum = makeGum(shot4);

// ---------- SHOT 5: museum ----------
const shot5 = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#2b2350' }, shot5);
P(shot5, 'M440,0 L640,0 L860,1080 L220,1080Z', '#3a3170');
el('ellipse', { cx: 540, cy: 1080, rx: 330, ry: 60, fill: '#463c86' }, shot5);
el('rect', { x: 340, y: 860, width: 400, height: 240, fill: '#e9e3ff' }, shot5);
el('rect', { x: 560, y: 860, width: 180, height: 240, fill: '#c9c0f0' }, shot5);
el('rect', { x: 310, y: 830, width: 460, height: 50, rx: 12, fill: '#fff' }, shot5);
const tar = G(shot5, { transform: 'translate(540,770)' });
P(tar, 'M-110,40 Q-130,-40 -60,-70 Q0,-100 70,-70 Q130,-40 110,40 Q60,70 0,60 Q-60,70 -110,40Z', '#2a1810', { transform: 'translate(8,10)' });
P(tar, 'M-110,40 Q-130,-40 -60,-70 Q0,-100 70,-70 Q130,-40 110,40 Q60,70 0,60 Q-60,70 -110,40Z', '#5a3420');
for (const x of [-60, -20, 20, 60]) P(tar, `M${x - 14},-62 Q${x},-40 ${x + 14},-62`, '#3a2216');
el('ellipse', { cx: -50, cy: -40, rx: 26, ry: 10, fill: '#7a4a30' }, tar);
const helix = G(shot5);
const helixA = P(helix, '', 'none', { stroke: '#7ee07a', 'stroke-width': 16, 'stroke-linecap': 'round' });
const helixB = P(helix, '', 'none', { stroke: '#5fc8ff', 'stroke-width': 16, 'stroke-linecap': 'round' });
const rungs = Array.from({ length: 16 }, (_, i) => el('line', { stroke: ['#ff5fa2', '#ffd23f'][i % 2], 'stroke-width': 10, 'stroke-linecap': 'round' }, helix));
helix.insertBefore(rungs[0], helixA); rungs.forEach((r) => helix.insertBefore(r, helixA));
const museumGum = makeGum(shot5);

// ---------- SHOT 6: pool float ----------
const shot6 = G(root);
el('rect', { x: 0, y: 0, width: W, height: H, fill: '#8fd8ff' }, shot6);
const waves = Array.from({ length: 6 }, (_, i) => P(shot6, '', i % 2 ? '#a8e4ff' : '#7ccdf5'));
const floatG = G(shot6);
el('ellipse', { cx: 10, cy: 50, rx: 240, ry: 90, fill: '#4fb0e0' }, floatG);
el('ellipse', { cx: 0, cy: 30, rx: 240, ry: 90, fill: '#ff5f7a' }, floatG);
el('ellipse', { cx: 0, cy: 20, rx: 130, ry: 40, fill: '#8fd8ff' }, floatG);
for (const a of [0.6, 2.2, 3.8, 5.3]) P(floatG, `M${Math.cos(a) * 180},${30 + Math.sin(a) * 66} l30,-12 l14,28 l-30,12Z`, '#fff');
const poolGum = makeGum(floatG);
const sun = G(shot6, { transform: 'translate(860,660)' });
el('circle', { cx: 0, cy: 0, r: 90, fill: '#ffd23f' }, sun);
for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; el('rect', { x: -8, y: -150, width: 16, height: 40, rx: 8, fill: '#ffd23f', transform: `rotate(${a * 180 / Math.PI})` }, sun); }

const shots = [shot1, shot2, shot3, shot4, shot5, shot6];
const showShot = (s) => shots.forEach((x) => vis(x, x === s));

// ---------- overlays ----------
const captions = makeCaptions($('captions'), TL);
const pillEl = $('pill'), pillText = $('pillText');
const pills = [
  [0, 'WHAT IF… <span class="y">YOU SWALLOWED GUM</span>'],
  [T.base, 'INSIDE YOUR <span class="y">STOMACH</span>'],
  [T.ride, 'THE <span class="y">ROUTE</span>'],
  [T.risk, 'THE REAL <span class="y">RISK</span>'],
  [T.bonus, 'BONUS <span class="y">FACT</span>'],
];
const STAMPS = ['gulp', 'seven', 'myth', 'indig', 'club', 'ft', 'hrs', 'block', 'years', 'dna', 'relax', 'follow'];
function stamp(id, t, a, b, rot = -3) {
  const e = $(id);
  if (t < a || t > b) { e.style.opacity = 0; return; }
  const k = spring(t - a, 16, 8);
  e.style.opacity = Math.min(1, (t - a) / 0.05) * (1 - sub(t, b - 0.1, b));
  e.style.transform = `scale(${0.3 + 0.7 * k}) rotate(${rot * k}deg)`;
}
function lab(id, t, a, b, x, y, rot = -3) {
  const e = $(id);
  if (t < a || t > b) { e.style.opacity = 0; return; }
  e.style.opacity = Math.min(1, (t - a) / 0.08) * (1 - sub(t, b - 0.1, b));
  e.style.left = x + 'px'; e.style.top = y + 'px';
  e.style.transform = `translate(-50%,-50%) rotate(${rot}deg) scale(${0.4 + 0.6 * spring(t - a, 16, 8)})`;
}
const fmtN = (n) => Math.round(n).toLocaleString('en-US');

// ---------- render ----------
window.renderAt = (t) => {
  captions(t);
  STAMPS.forEach((id) => ($(id).style.opacity = 0));
  document.querySelectorAll('.lab').forEach((e) => (e.style.opacity = 0));
  let shake = 0;

  // ===== hook: chew, bubble, pop, gulp =====
  if (t < T.myth) {
    showShot(shot1); bg.setAttribute('fill', '#ffd76a');
    const chew = Math.abs(Math.sin(t * 9));
    const bk = sub(t, 0.15, T.swallowed + 0.2); // bubble grows
    const popT = T.swallowed + 0.25;
    const popped = t > popT;
    const pk = t - popT;
    bubbleC.setAttribute('r', popped ? 0 : 20 + 240 * ease(bk));
    bubbleC.setAttribute('cy', 150 + 90 * ease(bk));
    bubbleH.setAttribute('rx', popped ? 0 : 50 * ease(bk)); bubbleH.setAttribute('ry', popped ? 0 : 26 * ease(bk));
    bubbleH.setAttribute('cx', -90 * ease(bk)); bubbleH.setAttribute('cy', 150 - 40 * ease(bk));
    splats.forEach((s, i) => {
      const a = i / splats.length * Math.PI * 2 + 0.3, d = popped ? 120 + 160 * ease(pk / 0.25) : 0;
      s.setAttribute('cx', Math.cos(a) * d); s.setAttribute('cy', 240 + Math.sin(a) * d * 0.7);
      s.setAttribute('r', popped && pk < 0.45 ? 40 * (1 - pk / 0.45) : 0);
    });
    daveMouth.setAttribute('ry', popped ? (t > T.gum ? 10 + 30 * sub(t, T.gum, T.gum + 0.12) * (1 - sub(t, T.gum + 0.35, T.gum + 0.5)) : 30) : 14 + 10 * chew * (1 - bk));
    daveMouth.setAttribute('rx', popped ? 50 : 60);
    const wide = popped;
    daveEyes.forEach((E) => { E.w.setAttribute('ry', wide ? 62 : 52); E.p.setAttribute('r', wide ? 14 : 22); E.p.setAttribute('cy', wide && t > T.gum ? 30 : 6); E.lid.setAttribute('height', !wide && ((t % 2.2) < 0.1) ? 100 : 0); });
    setT(dave, `translate(540,${820 + (popped ? -16 * Math.exp(-pk * 8) * Math.sin(pk * 40) : 4 * chew)}) scale(${popped ? 1 + 0.04 * Math.exp(-pk * 6) : 1})`);
    // a wad of gum (our hero) flies down the throat on "gum"
    const gk = sub(t, T.gum - 0.08, T.gum + 0.35);
    vis(flyGum.g, gk > 0 && gk < 1);
    poseGum(flyGum, { x: 540 + 60 * Math.sin(gk * 6), y: lerp(900, 1500, ease(gk)), s: 0.45 * (1 - gk * 0.6), t, mouth: 'o', squash: -0.4, rot: gk * 200, sweat: true });
    stamp('gulp', t, T.gum, T.myth, -6);
    shake = popped && pk < 0.2 ? 10 : 0;
  }
  // ===== stomach: myth, nope, base, fine =====
  else if (t < T.ride) {
    showShot(shot2);
    // acid pool + bubbles
    let ad = 'M150,1000';
    for (let x = 150; x <= 1010; x += 20) ad += ` L${x},${1000 + 10 * Math.sin(x / 50 + t * 3)}`;
    acid.setAttribute('d', ad + ' L1000,1100 Q900,1180 640,1200 Q300,1220 170,1040Z');
    let at = 'M160,1000';
    for (let x = 160; x <= 1000; x += 20) at += ` L${x},${1000 + 10 * Math.sin(x / 50 + t * 3)}`;
    acidTop.setAttribute('d', at + ` L1000,1016 L160,1016Z`);
    bubbles.forEach((b, i) => { const ph = (t * 0.6 + hash(i, 1)) % 1; b.setAttribute('cx', 220 + hash(i, 2) * 700); b.setAttribute('cy', 1150 - ph * 170); b.setAttribute('r', 8 + 14 * hash(i, 3) * (1 - ph)); });
    const inBase = t >= T.base, inFine = t >= T.fine;
    const gx = inFine ? lerp(540, 540, 0) : 540;
    // myth: beard grows as the calendar flips
    const yk = sub(t, T.myth + 0.3, T.years + 0.4);
    const year = Math.max(1, Math.min(7, 1 + Math.floor(yk * 7)));
    const nopeK = t - T.nope;
    const beard = t < T.nope ? ease(yk) : Math.max(0, 1 - nopeK / 0.25);
    vis(cal, !inBase);
    calTxt.textContent = String(year);
    setT(cal, `translate(800,520) scale(${spring(t - T.myth, 14, 7) + 0.0001}) rotate(${t < T.nope ? 4 : 4 + 30 * sub(t, T.nope, T.nope + 0.3)})`);
    calPage.setAttribute('height', (yk * 7 % 1) < 0.3 && t < T.years + 0.4 ? 144 * (1 - (yk * 7 % 1) / 0.3) : 0);
    // sugar + flavor fly off
    sugars.forEach((s, i) => {
      const k = sub(t, T.sugar + i * 0.06, T.sugar + i * 0.06 + 1.2);
      vis(s, k > 0 && k < 1 && !inFine);
      const a = -Math.PI / 2 + (i - 2) * 0.45;
      setT(s, `translate(${540 + Math.cos(a) * 320 * ease(k)},${880 + Math.sin(a) * 320 * ease(k)}) rotate(${k * 200}) scale(${1 - k * 0.8})`);
    });
    flavors.forEach((f, i) => {
      const k = sub(t, T.flavor + i * 0.05, T.flavor + i * 0.05 + 1.1);
      vis(f, k > 0 && k < 1 && !inFine);
      const a = -Math.PI / 2 + (i - 3) * 0.38;
      setT(f, `translate(${540 + Math.cos(a) * 380 * ease(k)},${880 + Math.sin(a) * 380 * ease(k)}) rotate(${k * 300}) scale(${1.2 - k})`);
    });
    // buddies
    const ck = spring(t - T.corn, 12, 6), sk = spring(t - T.seeds, 12, 6);
    vis(corn.g, t > T.corn); vis(seed.g, t > T.seeds);
    const hop = (ph) => -24 * Math.abs(Math.sin(t * 6 + ph));
    setT(corn.g, `translate(${lerp(-150, 270, ck)},${900 + (t > T.fully ? hop(0) : 0)}) scale(0.85)`);
    setT(seed.g, `translate(${lerp(1230, 810, sk)},${890 + (t > T.fully ? hop(1) : 0)}) scale(0.8)`);
    // the gum
    const flex = t > T.rubbery && t < T.fine;
    const mouth = t < T.seven ? 'smile' : t < T.nope ? 'flat' : t < T.nope + 0.6 ? 'o' : flex ? 'grin' : inFine ? 'grin' : 'smile';
    const strip = t > T.sugar && t < T.rubbery;
    poseGum(stomGum, {
      x: gx, y: 880 + (strip ? 6 * Math.sin(t * 40) : 0) + (t > T.fully ? -20 * Math.abs(Math.sin(t * 6 + 2)) : 0), s: 1.25, t,
      squash: flex ? 0.25 * Math.sin((t - T.rubbery) * 10) : t < T.nope + 0.3 && t > T.nope ? -0.3 * Math.exp(-(t - T.nope) * 6) : 0,
      mouth, beard: t < T.nope + 0.25 ? beard * 1.0 : 0, arms: flex ? 'flex' : t > T.fully ? 'up' : t > T.nope && t < T.nope + 0.6 ? 'up' : 'down',
      look: inFine ? [t > T.seeds ? 1 : -1, 0] : strip ? [0, -1] : [0, 0], blink: blinkAt(t, 1), sweat: t > T.nope && t < T.base,
    });
    // acid bounces off on "can't digest"
    if (t > T.cant && t < T.fine) shake = 4 * Math.exp(-(t - T.cant) * 4);
    stamp('seven', t, T.seven, T.nope - 0.02, -3);
    stamp('myth', t, T.nope, T.base - 0.02, -6);
    stamp('indig', t, T.cant, T.fine - 0.05, -4);
    stamp('club', t, T.fully, T.ride - 0.05, -3);
    lab('labSugar', t, T.sugar, T.rubbery - 0.05, 280, 600, -6);
    lab('labFlavor', t, T.flavor, T.rubbery - 0.05, 800, 680, 5);
    lab('labBase', t, T.rubbery + 0.1, T.fine - 0.05, 540, 1090, -2);
    lab('labCorn', t, T.corn + 0.1, T.ride - 0.05, 270, 1060, -5);
    lab('labSeed', t, T.seeds + 0.1, T.ride - 0.05, 810, 1060, 5);
  }
  // ===== the ride + exit =====
  else if (t < T.risk) {
    showShot(shot3);
    const rk = sub(t, T.ride + 0.2, T.out + 0.9);
    const p = tubePath.getPointAtLength(ease(rk) * TUBE_LEN * 0.985);
    const p2 = tubePath.getPointAtLength(Math.min(TUBE_LEN, ease(rk) * TUBE_LEN * 0.985 + 4));
    const dir = Math.sign(p2.x - p.x) || 1;
    tubeFlow.setAttribute('stroke-dashoffset', -t * 220);
    const gone = t > T.out + 1.2;
    vis(rideGum.g, !gone);
    poseGum(rideGum, { x: p.x, y: p.y - 20, s: 0.55, t, rot: dir * 8, mouth: rk < 1 ? 'grin' : 'smile', arms: rk < 0.97 ? 'up' : 'wave', wave: Math.sin(t * 14), look: [dir, 0], blink: blinkAt(t, 2), squash: 0.12 * Math.sin(t * 12) });
    // door opens as the gum arrives
    const dk = sub(t, T.out + 0.6, T.out + 0.9) * (1 - sub(t, T.out + 1.2, T.out + 1.5));
    doorPanel.setAttribute('width', 100 * (1 - dk * 0.85));
    setT(exitSign, `translate(0,${-170 - 6 * Math.abs(Math.sin(t * 5))})`);
    // clock spins on "forty hours"
    const ck = spring(t - (T.forty - 0.2), 12, 6);
    vis(clock, t > T.forty - 0.2);
    setT(clock, `translate(540,1020) scale(${ck * 0.9 + 0.0001})`);
    const spin = sub(t, T.forty - 0.1, T.risk) * 40 * 360;
    setT(hMin, `rotate(${spin})`); setT(hHour, `rotate(${spin / 12})`);
    const ft = 20 * ease(sub(t, T.ride + 0.2, T.twenty + 0.3));
    $('ftN').textContent = fmtN(ft);
    stamp('ft', t, T.rides, T.out + 0.3, -3);
    stamp('hrs', t, T.forty, T.risk - 0.05, -3);
      }
  // ===== blockage =====
  else if (t < T.bonus) {
    showShot(shot4);
    WAD.forEach((w, i) => {
      const at = T.tons - 0.2 + w.s * 1.6;
      const k = spring(t - at, 12, 6);
      w.e.setAttribute('r', t > at ? w.r * k : 0);
      w.e.setAttribute('cx', w.x + (t > T.doctors ? 4 * Math.sin(t * 20 + i) : 0));
      w.e.setAttribute('cy', w.y - (1 - Math.min(1, k)) * 300);
    });
    poseGum(jamGum, { x: 540, y: 740, s: 0.75, t, mouth: t > T.tons ? 'o' : 'smile', sweat: t > T.tons, arms: t > T.tons ? 'up' : 'down', squash: t > T.blockages ? 0.2 + 0.05 * Math.sin(t * 20) : 0, blink: blinkAt(t, 4) });
    const wk = spring(t - T.doctors, 14, 7);
    vis(warn, t > T.doctors);
    setT(warn, `translate(540,1090) scale(${0.8 * wk + 0.0001}) rotate(${Math.sin(t * 9) * 5})`);
    shake = t > T.blockages && t < T.blockages + 0.3 ? 8 : 0;
    stamp('block', t, T.tons, T.bonus - 0.05, -4);
  }
  // ===== museum: 5,700-year-old gum =====
  else if (t < T.end) {
    showShot(shot5);
    const tk = spring(t - T.birch, 12, 6);
    setT(tar, `translate(540,${770 - 10 * Math.sin(t * 2)}) scale(${0.3 + 0.7 * Math.min(1.2, tk)})`);
    poseGum(museumGum, { x: 190, y: 1060, s: 0.6, t, mouth: t > T.fifty ? 'o' : 'smile', look: [1, -0.5], arms: t > T.entire ? 'up' : 'down', blink: blinkAt(t, 5), sweat: t > T.fifty && t < T.entire });
    // DNA helix rises out of the tar
    const hk = ease(sub(t, T.entire - 0.15, T.entire + 0.6));
    vis(helix, hk > 0);
    const top = 700 - 360 * hk;
    let da = '', db = '';
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, y = 700 - u * (700 - top), ph = u * Math.PI * 4 + t * 3;
      da += `${i ? 'L' : 'M'}${540 + Math.sin(ph) * 90},${y}`; db += `${i ? 'L' : 'M'}${540 + Math.sin(ph + Math.PI) * 90},${y}`;
    }
    helixA.setAttribute('d', da); helixB.setAttribute('d', db);
    rungs.forEach((r, i) => {
      const u = (i + 0.5) / rungs.length, y = 700 - u * (700 - top), ph = u * Math.PI * 4 + t * 3;
      r.setAttribute('x1', 540 + Math.sin(ph) * 90); r.setAttribute('x2', 540 + Math.sin(ph + Math.PI) * 90);
      r.setAttribute('y1', y); r.setAttribute('y2', y); r.setAttribute('opacity', hk > 0.05 ? 1 : 0);
    });
    stamp('years', t, T.fifty, T.entire - 0.1, -3);
    stamp('dna', t, T.entire, T.end - 0.05, -4);
    lab('labTar', t, T.birch, T.end - 0.05, 540, 940, 0);
  }
  // ===== relax on the pool float + outro =====
  else {
    showShot(shot6);
    waves.forEach((w, i) => {
      const y0 = 700 + i * 110; let d = `M-20,${y0}`;
      for (let x = -20; x <= 1100; x += 30) d += ` L${x},${y0 + 14 * Math.sin(x / 70 + t * 2 + i)}`;
      w.setAttribute('d', d + ` L1100,${H} L-20,${H}Z`);
    });
    const bob = 14 * Math.sin(t * 2.2);
    setT(floatG, `translate(540,${930 + bob}) rotate(${3 * Math.sin(t * 1.7)})`);
    poseGum(poolGum, { x: 0, y: -40, s: 0.8, t, mouth: t > T.outro ? 'grin' : 'smile', shades: true, arms: t > T.outro ? 'wave' : 'chill', wave: Math.sin(t * 12), squash: 0.15 });
    setT(sun, `translate(860,660) rotate(${t * 20})`);
    stamp('relax', t, T.passing, T.outro, -3);
    stamp('follow', t, T.outro + 0.1, DURATION, -3);
  }

  const sx = shake ? (hash(Math.floor(t * 30), 1) - 0.5) * shake * 2 : 0, sy = shake ? (hash(Math.floor(t * 30), 2) - 0.5) * shake * 2 : 0;
  setT(root, `translate(${sx},${sy})`);
  const pill = [...pills].reverse().find((p) => t >= p[0]);
  pillText.innerHTML = pill[1];
  show(pillEl, t, pill[0] + 0.05, (pills[pills.indexOf(pill) + 1]?.[0] ?? DURATION + 1) - 0.05, { pop: true });
  show($('srcMyth'), t, T.nope, T.ride - 0.1);
  show($('srcHrs'), t, T.forty, T.risk - 0.1);
  show($('srcBlock'), t, T.doctors, T.bonus - 0.1);
  show($('srcDna'), t, T.entire, T.end - 0.1);
};

window.DURATION = DURATION;
window.SFX = [
  { t: 0.15, type: 'swell', dur: T.swallowed + 0.1, gain: 0.35 },
  { t: T.swallowed + 0.25, type: 'thump', f: 180, gain: 0.9 },
  { t: T.swallowed + 0.25, type: 'blip', f: 900, slope: -600, dur: 0.12, gain: 0.5 },
  { t: T.gum, type: 'blip', f: 380, slope: -260, dur: 0.35, gain: 0.6 },
  { t: T.gum + 0.05, type: 'whoosh', dur: 0.4, gain: 0.5 },
  ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ t: T.myth + 0.3 + i * ((T.years + 0.4 - T.myth - 0.3) / 7), type: 'scrape', dur: 0.08, gain: 0.25 })),
  { t: T.nope, type: 'thump', f: 70, gain: 1.0 },
  { t: T.nope + 0.02, type: 'blip', f: 300, slope: -200, dur: 0.3, gain: 0.4 },
  ...[0, 1, 2, 3, 4].map((i) => ({ t: T.sugar + i * 0.06, type: 'blip', f: 900 + i * 90, dur: 0.06, gain: 0.25 })),
  ...[0, 1, 2, 3].map((i) => ({ t: T.flavor + i * 0.07, type: 'chime', f: 1200 + i * 150, gain: 0.15 })),
  { t: T.rubbery + 0.1, type: 'blip', f: 200, slope: 300, dur: 0.25, gain: 0.4 },
  { t: T.cant, type: 'thump', f: 90, gain: 0.8 },
  { t: T.corn, type: 'whoosh', dur: 0.3, gain: 0.5 },
  { t: T.seeds, type: 'whoosh', dur: 0.3, gain: 0.5 },
  { t: T.fully, type: 'chime', f: 880, gain: 0.4 },
  { t: T.ride + 0.2, type: 'whoosh', dur: 2.5, gain: 0.35 },
  { t: T.twenty, type: 'chime', f: 1046, gain: 0.35 },
  { t: T.out + 0.6, type: 'scrape', dur: 0.3, gain: 0.35 },
  { t: T.out + 1.25, type: 'thump', f: 120, gain: 0.6 },
  { t: T.forty - 0.1, type: 'blip', f: 1500, dur: 0.6, gain: 0.15 },
  ...Array.from({ length: 10 }, (_, i) => ({ t: T.tons - 0.2 + i * 0.16, type: 'thump', f: 150 + (i % 3) * 30, gain: 0.35 })),
  { t: T.doctors, type: 'blip', f: 880, dur: 0.5, gain: 0.3 },
  { t: T.blockages, type: 'thump', f: 60, gain: 0.9 },
  { t: T.birch, type: 'swell', dur: 1.2, gain: 0.35 },
  { t: T.fifty, type: 'chime', f: 660, gain: 0.4 },
  { t: T.entire - 0.15, type: 'swell', dur: 0.8, gain: 0.4 },
  { t: T.entire, type: 'chime', f: 990, gain: 0.45 },
  { t: T.end, type: 'whoosh', dur: 0.5, gain: 0.4 },
  { t: T.passing, type: 'chime', f: 784, gain: 0.4 },
  { t: T.outro + 0.1, type: 'chime', f: 1046, gain: 0.4 },
];
window.MUSIC = { style: 'beat', bpm: 112, roots: [49, 41.2, 43.65, 36.71], gain: 0.75 };
window.renderAt(0);
window.sceneReady = true;
