// "What if you moved at the speed of light for one second?" (pixel art style)
// Everything is drawn into a 180×320 canvas and scaled ×6 with nearest-neighbour, using a
// fixed 16-colour palette, Bayer dithering for shading and a game HUD.
import { makeCaptions } from '/lib/captions.js';

const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const W = 180, H = 320;
const cv = $('px'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const C = {
  bg: '#0b0e2a', navy: '#1a2050', blue: '#2a4bd7', sky: '#4fa3ff', cyan: '#7ff5ff', white: '#f4f4f4',
  yellow: '#ffd34a', orange: '#ff8a2a', red: '#e8344a', pink: '#ff7ab8', purple: '#7a3cc8', green: '#3cc85a',
  dkgreen: '#1f7a3a', brown: '#7a4a2a', gray: '#8a8fa8', dkgray: '#4a4e68', black: '#000000', skin: '#f2b88a',
};
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y, v) => v > (BAYER[y & 3][x & 3] + 0.5) / 16;
const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/light/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;

// ---------- crisp pixel text (font drawn small, alpha thresholded) ----------
await document.fonts.load('8px PS2P');
const textCache = new Map();
function ptext(s, x, y, color, { size = 8, align = 'left', shadow = C.black } = {}) {
  const key = s + color + size + shadow;
  let img = textCache.get(key);
  if (!img) {
    const o = document.createElement('canvas'); o.width = s.length * size + 4; o.height = size + 4;
    const c = o.getContext('2d');
    c.font = `${size}px PS2P`; c.textBaseline = 'top';
    if (shadow) { c.fillStyle = shadow; c.fillText(s, 2, 2); c.fillText(s, 1, 2); c.fillText(s, 2, 1); }
    c.fillStyle = color; c.fillText(s, 1, 1);
    const d = c.getImageData(0, 0, o.width, o.height);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
    c.putImageData(d, 0, 0);
    img = o; textCache.set(key, img);
  }
  const w = s.length * size;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.drawImage(img, Math.round(x0) - 1, Math.round(y) - 1);
}

// ---------- sprites ----------
const PAL = { h: C.brown, s: C.skin, k: C.black, b: C.blue, r: C.red, p: C.navy, o: C.white, w: C.white, y: C.yellow, g: C.gray, d: C.dkgray };
const HERO = [
  '..hhhh..',
  '.hhhhhh.',
  '.hsssss.',
  '.hsksks.',
  '..ssss..',
  'r.bybb.r',
  'rbbbbbbr',
  'r.bbbb.r',
  '..bbbb..',
  '..pppp..',
  '..p..p..',
  '.oo..oo.',
];
const HERO_PHONE = HERO.map((r, i) => (i === 5 ? 'r.bybbgr' : i === 4 ? '..ssssg.' : i === 3 ? '.hsksksg' : r));
function sprite(map, x, y, s = 1, flip = false) {
  map.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    rect(x + (flip ? row.length - 1 - i : i) * s, y + j * s, s, s, PAL[ch]);
  }));
}

// ---------- world pieces ----------
const STARS = Array.from({ length: 140 }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * H, z: 0.2 + hash(i, 3) * 0.8, c: hash(i, 4) > 0.85 ? C.cyan : hash(i, 4) > 0.75 ? C.yellow : C.white }));
function stars(t, speed, streak = 0) {
  for (const s of STARS) {
    const x = ((s.x - t * speed * s.z) % W + W) % W;
    const len = Math.max(1, Math.round(streak * s.z));
    for (let k = 0; k < len; k++) px(x + k, s.y, k ? C.dkgray : s.c);
    if (!streak && hash(Math.floor(t * 3), s.x) > 0.97) px(x, s.y, C.dkgray);
  }
}
// value noise for continents
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (v) => v * v * (3 - 2 * v);
  const g = (a, b) => hash(((a % 12) + 12) % 12, b + 50);
  const a = lerp(g(xi, yi), g(xi + 1, yi), s(xf)), b = lerp(g(xi, yi + 1), g(xi + 1, yi + 1), s(xf));
  return lerp(a, b, s(yf));
}
function planet(cx, cy, R, rot, kind = 'earth') {
  cx = Math.round(cx); cy = Math.round(cy);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d2 = x * x + y * y; if (d2 > R * R) continue;
    const z = Math.sqrt(R * R - d2), lat = Math.asin(y / R), lon = Math.atan2(x, z) + rot;
    const light = clamp01((-x * 0.75 - y * 0.35 + z * 0.6) / R + 0.25);
    const X = cx + x, Y = cy + y;
    let c;
    if (kind === 'earth') {
      const n = vnoise((lon / (Math.PI * 2)) * 12, lat * 4 + 10) * 0.7 + vnoise((lon / (Math.PI * 2)) * 24, lat * 8) * 0.3;
      const land = n > 0.55, ice = Math.abs(lat) > 1.2;
      c = ice ? (dith(X, Y, light) ? C.white : C.gray) : land ? (dith(X, Y, light) ? C.green : C.dkgreen) : (dith(X, Y, light) ? C.blue : C.navy);
    } else if (kind === 'moon') {
      const cr = vnoise(lon * 3, lat * 3 + 7) > 0.68;
      c = dith(X, Y, light) ? (cr ? C.gray : C.white) : (cr ? C.dkgray : C.gray);
    } else if (kind === 'sun') {
      const n = vnoise(lon * 2 + rot * 3, lat * 3);
      c = dith(X, Y, 0.5 + n * 0.6) ? C.yellow : C.orange;
      if (d2 > (R - 2) * (R - 2) && dith(X, Y, 0.5)) c = C.orange;
    } else c = dith(X, Y, light) ? C.pink : C.red;
    px(X, Y, c);
  }
  if (kind === 'earth' && R > 12) for (let a = 0; a < Math.PI * 2; a += 0.6 / R) px(cx + Math.cos(a) * (R + 1), cy + Math.sin(a) * (R + 1), dith(Math.round(cx + Math.cos(a) * (R + 1)), Math.round(cy + Math.sin(a) * (R + 1)), clamp01(-Math.cos(a) * 0.8 + 0.3)) ? C.sky : C.bg);
}
const GAL = Array.from({ length: 900 }, (_, i) => {
  const arm = i % 2, r = Math.pow(hash(i, 1), 0.7), a = arm * Math.PI + r * 4.2 + (hash(i, 2) - 0.5) * 0.7;
  return { r, a, c: r < 0.18 ? (hash(i, 3) > 0.5 ? C.white : C.yellow) : hash(i, 3) > 0.7 ? C.pink : hash(i, 3) > 0.4 ? C.sky : C.purple };
});
function galaxy(cx, cy, R, rot) {
  for (const s of GAL) { const a = s.a + rot; px(cx + Math.cos(a) * s.r * R, cy + Math.sin(a) * s.r * R * 0.62, s.c); }
  for (let y = -4; y <= 4; y++) for (let x = -6; x <= 6; x++) if (x * x / 36 + y * y / 16 < 1 && dith(cx + x, cy + y, 1 - (x * x / 36 + y * y / 16))) px(cx + x, cy + y, C.white);
}
// a light-speed streak: a glowing head with a fading tail along a list of points
function streak(pts) {
  const n = pts.length;
  for (let i = 1; i < n; i++) {
    const k = i / (n - 1), col = k > 0.85 ? C.white : k > 0.5 ? C.cyan : k > 0.2 ? C.sky : C.blue;
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let j = 0; j <= m; j++) { const x = lerp(x0, x1, j / m), y = lerp(y0, y1, j / m); px(x, y, col); if (k > 0.4) px(x, y + 1, col); }
  }
  const [hx, hy] = pts[n - 1];
  rect(hx - 1, hy - 1, 3, 3, C.white); px(hx - 2, hy, C.cyan); px(hx + 2, hy, C.cyan); px(hx, hy - 2, C.cyan); px(hx, hy + 2, C.cyan);
}
function city(t, baseY, future = 0) {
  for (let i = 0; i < 16; i++) {
    const w = 8 + Math.floor(hash(i, 1) * 8), x = i * 12 - 4, h0 = 20 + hash(i, 2) * 40, h = h0 + future * (40 + hash(i, 6) * 70);
    const col = future > 0.5 ? (i % 2 ? C.purple : C.navy) : (i % 2 ? C.navy : C.dkgray);
    rect(x, baseY - h, w, h, col);
    if (future > 0.5 && i % 3 === 0) { rect(x + w / 2 - 1, baseY - h - 10, 2, 10, C.gray); px(x + w / 2, baseY - h - 11, Math.floor(t * 4 + i) % 2 ? C.red : C.cyan); }
    for (let yy = baseY - h + 4; yy < baseY - 3; yy += 5) for (let xx = x + 2; xx < x + w - 2; xx += 3) if (hash(i, xx, yy) > 0.45) px(xx, yy, future > 0.5 ? C.cyan : C.yellow);
  }
  rect(0, baseY, W, H - baseY, C.black);
}
function bar(x, y, w, k, col) { rect(x, y, w, 7, C.white); rect(x + 1, y + 1, w - 2, 5, C.black); rect(x + 1, y + 1, Math.max(0, (w - 2) * k), 5, col); }
function clockFace(cx, cy, R, ang) {
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = x * x + y * y; if (d <= R * R) px(cx + x, cy + y, d > (R - 2) * (R - 2) ? C.white : C.navy); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; px(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4), C.yellow); }
  for (let r = 0; r < R - 5; r++) px(cx + Math.cos(ang - Math.PI / 2) * r, cy + Math.sin(ang - Math.PI / 2) * r, C.red);
  for (let r = 0; r < R - 10; r++) px(cx + Math.cos(ang / 12 - Math.PI / 2) * r, cy + Math.sin(ang / 12 - Math.PI / 2) * r, C.white);
}
const blink = (t, hz = 2) => Math.floor(t * hz * 2) % 2 === 0;

// ---------- the game clock shown in the HUD ----------
const S = { go: wAt('go', 'go'), lap0: wAt('earth', 'one'), lap1: wAt('earth', 'times') + 0.35, moon: wAt('moon', 'moon'), sun: wAt('sun', 'sun') };
function gameTime(t) {
  if (t < S.go) return null;
  if (t < S.lap1) return { s: clamp01((t - S.lap0) / (S.lap1 - S.lap0)) };
  if (t < L.sun.start - 0.1) return { s: t < S.moon ? lerp(1, 1.28, clamp01((t - L.moon.start) / (S.moon - L.moon.start))) : lerp(1.28, 2, clamp01((t - S.moon) / 0.4)) };
  if (t < L.bad.start - 0.1) return { s: lerp(2, 500, ease((t - L.sun.start) / (S.sun - L.sun.start))) };
  return null;
}
function fmtTime(g) {
  if (g.s < 60) return `T ${g.s.toFixed(3)}S`;
  const m = Math.floor(g.s / 60), s = Math.floor(g.s % 60);
  return `T ${m}:${String(s).padStart(2, '0')} MIN`;
}
function hud(t, world) {
  rect(0, 0, W, 26, C.black);
  rect(0, 26, W, 1, C.white);
  ptext('SPEED 299,792KM/S', 4, 4, C.cyan);
  const g = gameTime(t);
  ptext(g ? fmtTime(g) : t < S.go ? 'T 0.000S' : '', 4, 15, C.yellow);
  // world bar below the captions
  rect(0, 236, W, 14, C.black); rect(0, 236, W, 1, C.white); rect(0, 249, W, 1, C.white);
  ptext(world, W / 2, 239, C.white, { align: 'center' });
}

// ---------- shots ----------
const captions = makeCaptions($('captions'), TL, { maxWords: 3, maxChars: 14 });
let flash = 0;
window.renderAt = (t) => {
  rect(0, 0, W, H, C.bg);
  ctx.save();
  // screen shake on GO and on arrivals
  const shk = [S.go, S.moon, S.sun].map((a) => (t > a && t < a + 0.3 ? (1 - (t - a) / 0.3) * 3 : 0)).reduce((a, b) => a + b, 0);
  if (shk) ctx.translate(Math.round(Math.sin(t * 90) * shk), Math.round(Math.cos(t * 70) * shk));
  let world = 'WORLD 1-1  CITY';

  if (t < L.earth.start - 0.1) {
    // title screen → READY → GO
    stars(t, 2);
    city(t, 200);
    const goK = clamp01((t - S.go) / 0.25);
    if (t < S.go) sprite(HERO, 86, 120 + (t > L.ready.start ? -Math.abs(Math.sin(t * 12)) * 2 : 0), 3);
    else {
      const pts = []; for (let i = 0; i < 40; i++) pts.push([lerp(98, 260, goK) - (39 - i) * 3, 138 - (39 - i) * 0.6 * goK]);
      streak(pts);
    }
    if (t < L.ready.start) {
      const k = clamp01((t - 0.15) / 0.3);
      const y = lerp(-20, 46, 1 - Math.pow(1 - k, 3));
      ptext('SPEED OF', W / 2, y, C.yellow, { size: 16, align: 'center' });
      ptext('LIGHT', W / 2, y + 20, C.cyan, { size: 16, align: 'center' });
      if (t > wAt('hook', 'one') - 0.05) ptext('FOR 1 SECOND', W / 2, y + 44, C.white, { align: 'center' });
      if (blink(t)) ptext('PRESS START', W / 2, 106, C.pink, { align: 'center' });
    } else if (t < S.go) ptext('READY?', W / 2, 60, C.white, { size: 16, align: 'center' });
    else ptext('GO!', W / 2, 60, C.yellow, { size: 16, align: 'center' });
  } else if (t < L.moon.start - 0.1) {
    // laps around Earth
    world = 'WORLD 1-2  EARTH';
    stars(t, 3);
    const u = clamp01((t - S.lap0) / (S.lap1 - S.lap0)), laps = 7.5 * u;
    const cx = 90, cy = 120, R = 46, rot = t * 0.4;
    const pos = (th) => [cx + Math.cos(th) * (R + 12), cy + Math.sin(th) * (R + 12) * 0.32 - Math.cos(th) * 6];
    const th = laps * Math.PI * 2 + Math.PI / 2;
    const trail = []; for (let i = 0; i < 50; i++) trail.push(pos(th - (49 - i) * 0.05));
    const behind = Math.sin(th) < 0;
    if (behind && u > 0) streak(trail);
    planet(cx, cy, R, rot);
    if (!behind && u > 0) streak(trail);
    if (u <= 0) sprite(HERO, cx - 4, cy - R - 16, 1);
    ptext(`LAP ${Math.min(7.5, Math.floor(laps * 2) / 2).toFixed(1)}`, W / 2, 34, C.white, { size: 16, align: 'center' });
    if (t > wAt('earth', 'seven')) ptext('7.5 LAPS!', W / 2, 186, C.yellow, { align: 'center' });
  } else if (t < L.sun.start - 0.1) {
    // Earth → Moon
    world = 'WORLD 1-3  MOON';
    stars(t, 30, 3);
    planet(26, 176, 16, t * 0.4);
    planet(140, 64, 9, 0.5, 'moon');
    const k = ease((t - L.moon.start) / (S.moon + 0.5 - L.moon.start));
    const P = (q) => [lerp(40, 200, q), lerp(166, 36, q)];
    const trail = []; for (let i = 0; i < 40; i++) trail.push(P(Math.max(0, k - (39 - i) * 0.012)));
    streak(trail);
    ptext('384,400 KM', 128, 80, C.gray, { align: 'center' });
    if (t > S.moon - 0.05) ptext('MOON CLEARED!', W / 2, 120, blink(t, 4) ? C.yellow : C.white, { align: 'center' });
  } else if (t < L.bad.start - 0.1) {
    // → the Sun
    world = 'WORLD 1-4  SUN';
    stars(t, 60, 6);
    planet(150, 112, 64, t * 0.6, 'sun');
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + t; const r = 68 + ((t * 20 + i * 5) % 10); px(150 + Math.cos(a) * r, 112 + Math.sin(a) * r, C.orange); }
    const k = ease((t - L.sun.start) / (S.sun - L.sun.start));
    const trail = []; for (let i = 0; i < 40; i++) trail.push([lerp(-10, 80, k) - (39 - i) * 2, 112]);
    streak(trail);
    planet(lerp(110, -10, k), 60, 3, 0, 'mars'); planet(lerp(150, 0, k), 170, 4, 0, 'moon');
    if (t > S.sun - 0.05) ptext('8 MIN 20 SEC', 60, 150, C.white, { align: 'center' });
  } else if (t < L.real.start - 0.1) {
    const galaxyT = wAt('bad', 'crossing') - 0.1;
    stars(t, 1);
    if (t < galaxyT) {
      world = 'WORLD 2-1  ???';
      ptext('BAD NEWS', W / 2, 36, C.red, { size: 16, align: 'center' });
      planet(24, 110, 6, 0, 'sun');
      planet(156, 110, 4, 0, 'mars');
      ptext('SUN', 24, 122, C.yellow, { align: 'center' });
      ptext('NEAREST', 150, 122, C.pink, { align: 'center' });
      ptext('STAR', 150, 132, C.pink, { align: 'center' });
      for (let x = 34; x < 150; x += 4) px(x, 110, C.dkgray);
      const k = clamp01((t - wAt('bad', 'four')) / 2) * 0.02;
      sprite(HERO, 30 + k * 116, 96, 1);
      if (t > wAt('bad', 'four') - 0.05) { ptext('4.2 YEARS', W / 2, 150, C.white, { size: 16, align: 'center' }); bar(20, 172, 140, k + 0.01, C.cyan); ptext('0.04%', W / 2, 184, C.gray, { align: 'center' }); }
    } else {
      world = 'WORLD 9-9  GALAXY';
      galaxy(90, 110, 78, t * 0.05);
      const a = 0.8 + t * 0.05, sx = 90 + Math.cos(a) * 0.62 * 78, sy = 110 + Math.sin(a) * 0.62 * 78 * 0.62;
      if (blink(t, 3)) { rect(sx - 1, sy - 1, 3, 3, C.red); }
      ptext('YOU', sx + 4, sy - 12, C.red);
      ptext('100,000 LIGHT-YEARS', W / 2, 36, C.white, { align: 'center' });
      if (t > wAt('bad', 'hundred') - 0.05) {
        ptext('100,000 YEARS', W / 2, 168, C.yellow, { align: 'center' });
        bar(20, 180, 140, 0.004, C.cyan);
        ptext(blink(t, 1.5) ? 'LOADING...' : 'LOADING', 20, 192, C.gray);
      }
    }
  } else if (t < L.mom.start - 0.1) {
    // the twist: your clock vs Earth's calendar
    world = 'BONUS STAGE';
    stars(t, 1);
    const slowT = wAt('real', 'slows');
    // Earth (drawn first so its future towers stay under the top panel)
    const yk = ease((t - wAt('real', 'back')) / (wAt('real', 'passed') - wAt('real', 'back')));
    rect(4, 116, W - 8, 82, C.bg);
    city(t, 196, yk);
    rect(4, 116, W - 8, 1, C.cyan);
    ptext('BACK HOME', 10, 120, C.pink);
    const year = Math.round(2026 + 100000 * yk);
    ptext(`YEAR ${year.toLocaleString('en-US')}`, W / 2, 134, C.yellow, { size: year > 99999 ? 8 : 8, align: 'center' });
    if (yk > 0 && yk < 1) ptext('>>>>', W / 2, 146, C.white, { align: 'center' });
    rect(4, 30, W - 8, 82, C.navy); rect(4, 30, W - 8, 1, C.cyan); rect(4, 111, W - 8, 1, C.cyan);
    ptext('YOUR CLOCK', 10, 35, C.cyan);
    const rate = t < slowT ? 6 : lerp(6, 0.15, clamp01((t - slowT) / 0.6));
    // integrate the hand angle so it never jumps
    const ang = t < slowT ? (t - L.real.start) * 6 : (slowT - L.real.start) * 6 + (t - slowT) * (6 + rate) / 2 * Math.min(1, (t - slowT) / 0.6) + Math.max(0, t - slowT - 0.6) * 0.15;
    clockFace(44, 76, 26, ang);
    sprite(HERO, 108, 58, 3);
    if (t > slowT) ptext('SLOW-MO', 140, 35, blink(t, 2) ? C.yellow : C.orange, { align: 'center' });
    if (t > wAt('real', 'few') - 0.05) ptext('YOU: +A FEW YRS', W / 2, 100, C.white, { align: 'center' });
  } else if (t < L.outro.start - 0.1) {
    world = 'SIDE QUEST';
    stars(t, 1);
    sprite(HERO_PHONE, 66, 92, 6);
    const ring = (t * 3) % 1;
    for (let a = -0.8; a < 0.8; a += 0.08) for (const r of [10 + ring * 10, 20 + ring * 10]) px(126 + Math.cos(a) * r, 104 + Math.sin(a) * r, C.yellow);
    ptext('CALLING MOM...', W / 2, 46, blink(t, 2) ? C.white : C.yellow, { align: 'center' });
    ptext('(RECOMMENDED)', W / 2, 60, C.gray, { align: 'center' });
  } else {
    world = 'GAME OVER?';
    stars(t, 1);
    const n = Math.max(0, 9 - Math.floor((t - L.outro.start) * 2.5));
    ptext('CONTINUE?', W / 2, 50, C.white, { size: 16, align: 'center' });
    ptext(String(n), W / 2, 80, C.yellow, { size: 16, align: 'center' });
    ptext('FOLLOW FOR MORE', W / 2, 120, blink(t, 2) ? C.cyan : C.white, { align: 'center' });
    ptext('WHAT IFS!', W / 2, 132, blink(t, 2) ? C.cyan : C.white, { align: 'center' });
    sprite(HERO, 78, 150, 3);
  }
  ctx.restore();
  hud(t, world);
  // white flash on GO and arrivals
  flash = [S.go, S.moon, S.sun].reduce((m, a) => Math.max(m, t > a && t < a + 0.12 ? 1 - (t - a) / 0.12 : 0), 0);
  if (flash) { ctx.globalAlpha = flash * 0.8; rect(0, 0, W, H, C.white); ctx.globalAlpha = 1; }
  captions(t);
};
window.DURATION = DURATION;
window.SFX = [
  { t: 0.2, type: 'blip', f: 520, slope: 2400, dur: 0.25, gain: 1 },
  { t: L.ready.start, type: 'blip', f: 440, slope: 0, dur: 0.18, gain: 1 },
  { t: S.go, type: 'blip', f: 880, slope: 0, dur: 0.3, gain: 1.2 },
  { t: S.go, type: 'whoosh', dur: 0.6, gain: 0.8 }, { t: S.go, type: 'thump', f: 60, gain: 1.2 },
  ...Array.from({ length: 8 }, (_, i) => ({ t: S.lap0 + (S.lap1 - S.lap0) * ((i + 0.5) / 7.5), type: 'blip', f: 600 + i * 60, slope: 1500, dur: 0.12, gain: 0.7 })),
  { t: S.moon, type: 'blip', f: 784, slope: 3000, dur: 0.35, gain: 1 }, { t: S.moon, type: 'thump', f: 70, gain: 0.8 },
  { t: S.sun, type: 'blip', f: 988, slope: 3000, dur: 0.4, gain: 1 }, { t: S.sun, type: 'thump', f: 50, gain: 1 },
  { t: wAt('bad', 'bad'), type: 'blip', f: 300, slope: -400, dur: 0.6, gain: 1 },
  { t: wAt('real', 'slows'), type: 'blip', f: 500, slope: -600, dur: 0.6, gain: 0.9 },
  { t: wAt('real', 'back'), type: 'rumble', dur: 2.2, gain: 0.6 },
  { t: wAt('mom', 'call'), type: 'blip', f: 1200, slope: 0, dur: 0.15, gain: 0.6 }, { t: wAt('mom', 'call') + 0.25, type: 'blip', f: 1200, slope: 0, dur: 0.15, gain: 0.6 },
  ...[0, 1, 2].map((i) => ({ t: L.outro.start + i * 0.4, type: 'blip', f: 660, slope: 0, dur: 0.1, gain: 0.5 })),
];
window.MUSIC = { style: 'chip', bpm: 128, roots: [110, 87.31, 130.81, 98], gain: 0.7 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
