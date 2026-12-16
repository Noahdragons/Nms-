// "What if Earth stopped spinning?" (neon / synthwave style)
// Everything is drawn as bright lines and dots on near-black, then a half-resolution blurred copy
// is added on top with 'lighter' for the glow. A retro striped sun and a scrolling grid floor
// fill the bottom of the frame under the captions.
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
const W = 1080, H = 1920;
const main = $('cv').getContext('2d');
const scC = document.createElement('canvas'); scC.width = W; scC.height = H; const c = scC.getContext('2d');
const halfC = document.createElement('canvas'); halfC.width = W / 2; halfC.height = H / 2; const half = halfC.getContext('2d');
const tmpC = document.createElement('canvas'); tmpC.width = W; tmpC.height = H; const tmp = tmpC.getContext('2d');
const PINK = '#ff3df2', CYAN = '#29f3ff', YEL = '#ffe95c', ORG = '#ff8a00', PURP = '#8b3dff', WHITE = '#ffffff';

// ---------- timeline ----------
const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/spin/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
await document.fonts.load('900 60px Orbitron'); await document.fonts.load('700 60px Orbitron');
const T = {
  hookStop: wAt('hook', 'stopped'), spinAgain: L.speed.start, stop: wAt('stop', 'stops'), fly: wAt('stop', 'you'),
  wind: L.wind.start - 0.1, ocean: L.ocean.start - 0.1, real: L.real.start - 0.1, end: L.end.start - 0.1,
};

// ---------- drawing helpers ----------
function ntext(s, x, y, size, color, { align = 'center', weight = 900, a = 1 } = {}) {
  c.save(); c.globalAlpha = a; c.font = `${weight} ${size}px Orbitron`; c.textAlign = align; c.textBaseline = 'middle';
  c.lineWidth = Math.max(3, size / 14); c.strokeStyle = color; c.strokeText(s, x, y);
  c.fillStyle = '#fff'; c.globalAlpha = a * 0.9; c.fillText(s, x, y); c.restore();
}
function poly(pts, color, w = 5, close = false, a = 1) {
  c.save(); c.globalAlpha = a; c.strokeStyle = color; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); c.stroke(); c.restore();
}
function ring(x, y, r, color, w = 5, a = 1, ry = r) { c.save(); c.globalAlpha = a; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
// transform a list of local points: translate, rotate, scale
const xf = (pts, x, y, r = 0, s = 1) => pts.map(([px, py]) => [x + (px * Math.cos(r) - py * Math.sin(r)) * s, y + (px * Math.sin(r) + py * Math.cos(r)) * s]);
function stickman(x, y, s, r, color) {
  const parts = [[[0, -70], [0, -25]], [[0, -60], [-22, -40]], [[0, -60], [22, -40]], [[0, -25], [-16, 0]], [[0, -25], [16, 0]]];
  parts.forEach((p) => poly(xf(p, x, y, r, s), color, 6));
  const [hx, hy] = xf([[0, -84]], x, y, r, s)[0]; ring(hx, hy, 13 * s, color, 6);
}
const arrowPts = (x1, y1, x2, y2, h = 26) => { const a = Math.atan2(y2 - y1, x2 - x1); return [[[x1, y1], [x2, y2]], [[x2 - Math.cos(a - 0.5) * h, y2 - Math.sin(a - 0.5) * h], [x2, y2], [x2 - Math.cos(a + 0.5) * h, y2 - Math.sin(a + 0.5) * h]]]; };
const arrow = (x1, y1, x2, y2, col, w = 6) => arrowPts(x1, y1, x2, y2).forEach((p) => poly(p, col, w));

// ---------- synthwave backdrop ----------
const HZ = 1730;
const STARS = Array.from({ length: 160 }, (_, i) => [hash(i, 1) * W, hash(i, 2) * HZ * 0.95, 1 + hash(i, 3) * 2.2]);
const MTN = Array.from({ length: 23 }, (_, i) => [i * 50 - 25, HZ - (i % 2 ? 40 + hash(i) * 120 : 10 + hash(i, 4) * 50)]);
function backdrop(t, sunY = HZ, sunR = 250) {
  const g = c.createLinearGradient(0, 0, 0, HZ);
  g.addColorStop(0, '#07020f'); g.addColorStop(0.6, '#1a0633'); g.addColorStop(1, '#3a0a4a');
  c.fillStyle = g; c.fillRect(0, 0, W, HZ);
  for (const [x, y, r] of STARS) { c.fillStyle = `rgba(255,255,255,${0.35 + 0.35 * Math.sin(t * 2 + x)})`; c.fillRect(x, y, r, r); }
  // striped retro sun
  c.save(); c.beginPath(); c.rect(0, 0, W, HZ); c.clip();
  const sg = c.createLinearGradient(0, sunY - sunR, 0, sunY + sunR * 0.2);
  sg.addColorStop(0, YEL); sg.addColorStop(0.55, ORG); sg.addColorStop(1, PINK);
  c.fillStyle = sg; c.beginPath(); c.arc(540, sunY, sunR, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#2a0840';
  for (let i = 0; i < 7; i++) { const y = sunY - sunR * 0.45 + i * sunR * 0.12 + ((t * 30) % (sunR * 0.12)); c.fillRect(0, y, W, 4 + i * 2.2); }
  c.restore();
  c.fillStyle = '#12021f'; c.beginPath(); c.moveTo(0, HZ); MTN.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(W, HZ); c.fill();
  poly(MTN, PURP, 3, false, 0.9);
  // grid floor
  c.fillStyle = '#0b0216'; c.fillRect(0, HZ, W, H - HZ);
  poly([[0, HZ], [W, HZ]], PINK, 4);
  for (let i = -14; i <= 14; i++) poly([[540 + i * 18, HZ], [540 + i * 260, H]], PINK, 2.5, false, 0.75);
  const sp = (t * 0.9) % 1;
  for (let k = 0; k < 14; k++) { const z = k + 1 - sp; const y = HZ + (H - HZ) * (1 / z) * 1.1; if (y < H + 10 && y > HZ) poly([[0, y], [W, y]], PINK, 2.5, false, clamp01(1.3 / z + 0.15)); }
}

// ---------- the dot globe ----------
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf2 = x - xi, yf = y - yi, s = (v) => v * v * (3 - 2 * v);
  const g = (a, b) => hash(((a % 12) + 12) % 12, b + 50);
  return lerp(lerp(g(xi, yi), g(xi + 1, yi), s(xf2)), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), s(xf2)), s(yf));
}
const N = 2200, GA = Math.PI * (3 - Math.sqrt(5));
const DOTS = Array.from({ length: N }, (_, i) => {
  const y = 1 - (i / (N - 1)) * 2, lat = Math.asin(y), lon = (i * GA) % (Math.PI * 2);
  const n = vnoise((lon / (Math.PI * 2)) * 12, lat * 4 + 10) * 0.7 + vnoise((lon / (Math.PI * 2)) * 24, lat * 8) * 0.3;
  const land0 = n > 0.55 && Math.abs(lat) < 1.3;
  const land1 = Math.abs(lat) < 0.62 + (n - 0.5) * 0.5;
  return { lat, lon, land0, land1, d: hash(i, 9) };
});
// rotation angle = integral of angular speed
function omega(t) {
  if (t < T.hookStop) return 1.1;
  if (t < T.hookStop + 0.15) return 1.1 * (1 - (t - T.hookStop) / 0.15);
  if (t < T.spinAgain) return 0;
  if (t < T.stop) return 0.75;
  if (t < T.stop + 0.12) return 0.75 * (1 - (t - T.stop) / 0.12);
  return 0;
}
function rotAt(t) { let a = 0; const dt = 1 / 60; for (let u = 0; u < t; u += dt) a += omega(u) * Math.min(dt, t - u); return a; }
function globe(t, { cx = 540, cy = 690, R = 370, tilt = 0.32, mix = 0, sun = null, a = 1 } = {}) {
  const rot = rotAt(t), ct = Math.cos(tilt), st = Math.sin(tilt);
  c.save(); c.globalAlpha = a;
  const g = c.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.05);
  g.addColorStop(0, 'rgba(41,243,255,0.06)'); g.addColorStop(1, 'rgba(255,61,242,0.12)');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
  for (const d of DOTS) {
    const lo = d.lon + rot, x = Math.cos(d.lat) * Math.sin(lo), y = Math.sin(d.lat), z = Math.cos(d.lat) * Math.cos(lo);
    const y2 = y * ct - z * st, z2 = z * ct + y * st;
    if (z2 < 0) continue;
    const sw = clamp01((mix - d.d * 0.35 - (1 - Math.abs(d.lat) / 1.57) * 0.25) / 0.4);
    const land = sw > 0.5 ? d.land1 : d.land0;
    let lit = 1;
    if (sun) lit = clamp01((x * sun[0] + y2 * sun[1] + z2 * sun[2]) * 3 + 0.5) * 0.85 + 0.15;
    c.globalAlpha = a * (0.55 + 0.45 * z2) * lit;
    c.fillStyle = land ? PINK : CYAN;
    const r = (land ? 10 : 6.5) * (0.55 + 0.45 * z2);
    c.fillRect(cx + x * R - r / 2, cy - y2 * R - r / 2, r, r);
  }
  c.globalAlpha = a; ring(cx, cy, R, CYAN, 4, a * 0.9);
  c.restore();
  return { rot, eqY: cy + R * st, cx, cy, R };
}

// ---------- flying debris for the wind shot ----------
const SHAPES = {
  house: [[[-60, 0], [-60, -70], [0, -120], [60, -70], [60, 0], [-60, 0]], [[-15, 0], [-15, -40], [15, -40], [15, 0]]],
  tree: [[[0, 0], [0, -60]], [[-45, -60], [0, -150], [45, -60], [-45, -60]]],
  car: [[[-80, -20], [-80, -50], [-40, -55], [-20, -85], [40, -85], [60, -55], [80, -50], [80, -20], [-80, -20]]],
  sign: [[[0, 0], [0, -110]], [[-40, -110], [40, -110], [40, -160], [-40, -160], [-40, -110]]],
};
const DEBRIS = [['house', 0.0, 820, PINK], ['tree', 0.35, 1000, CYAN], ['car', 0.7, 760, YEL], ['sign', 1.1, 940, PINK], ['tree', 1.5, 700, CYAN], ['car', 1.9, 1040, ORG], ['house', 2.4, 880, CYAN], ['tree', 2.9, 760, PINK]];

// ---------- frame ----------
const captions = makeCaptions($('captions'), TL, { maxWords: 2, maxChars: 13 });
window.renderAt = (t) => {
  c.setTransform(1, 0, 0, 1, 0, 0);
  const shake = [T.hookStop, T.stop].reduce((m, a) => Math.max(m, t > a && t < a + 0.35 ? (1 - (t - a) / 0.35) * 22 : 0), 0);
  backdrop(t);
  c.save();
  if (shake) c.translate(Math.sin(t * 97) * shake, Math.cos(t * 83) * shake);

  if (t < T.wind) {
    const G = globe(t);
    if (t < L.speed.start - 0.1) {
      ntext('EARTH', 540, 230, 64, CYAN, { a: clamp01((t - 0.1) / 0.3) });
      if (t > T.hookStop) ntext('STOPPED?!', 540, 1180, 96, PINK);
    } else {
      // you, standing on the equator
      const eq = wAt('speed', 'equator');
      if (t > eq - 0.1) {
        c.save(); c.globalAlpha = clamp01((t - eq + 0.1) / 0.3);
        ring(G.cx, G.cy, G.R * 1.01, YEL, 6, 1, G.R * Math.sin(0.32) * 1.01);
        c.restore();
        ntext('EQUATOR', 540, 230, 58, YEL);
      }
      const flyK = Math.max(0, t - T.fly);
      const px = G.cx + flyK * 1100, py = G.eqY - Math.sin(Math.min(flyK * 2, Math.PI)) * 120;
      if (t > eq) stickman(px, py, 1.3, flyK * 7, WHITE);
      if (t > eq && t < T.stop) for (let i = 1; i < 5; i++) poly([[px - 40 - i * 34, py - 50], [px - 60 - i * 34, py - 50]], WHITE, 4, false, 0.6 - i * 0.1);
      if (t > T.fly) for (let i = 0; i < 6; i++) poly([[px - 80 - i * 50, py - 60 + i * 12], [px - 200 - i * 50, py - 60 + i * 12]], CYAN, 4, false, 0.7);
      const sp = wAt('speed', 'seventeen');
      if (t > sp - 0.1 && t < L.stop.start) {
        const v = Math.round(1670 * ease((t - sp + 0.1) / 1.1));
        ntext(`${v.toLocaleString('en-US')} KM/H`, 540, 340, 96, PINK);
        if (t > wAt('speed', 'feel') - 0.1) ntext("(CAN'T FEEL IT)", 540, 430, 44, CYAN, { weight: 700 });
      }
      if (t > T.stop) ntext('EARTH: STOP', 540, 340, 84, PINK);
      if (t > T.fly + 0.1) ntext('YOU: NOPE', 540, 440, 70, CYAN);
      if (t > wAt('stop', 'air') - 0.05) {
        for (let i = 0; i < 16; i++) { const y = 200 + hash(i, 3) * 900, x = ((t - wAt('stop', 'air')) * 1600 + hash(i, 4) * 1400) % 1600 - 300; poly([[x, y], [x + 160 + hash(i) * 200, y]], i % 2 ? CYAN : WHITE, 3, false, 0.75); }
        ntext('+ THE AIR', 540, 1140, 64, YEL);
      }
    }
  } else if (t < T.ocean) {
    // ground-level hurricane: everything blowing east
    for (let i = 0; i < 40; i++) {
      const y = 260 + hash(i, 3) * 1100, x = ((t * (1800 + hash(i, 5) * 1400) + hash(i, 4) * 1700) % 1700) - 400, len = 120 + hash(i) * 300;
      poly([[x, y], [x + len, y]], i % 3 ? CYAN : i % 2 ? WHITE : PINK, 3, false, 0.6);
    }
    DEBRIS.forEach(([k, d, y, col], i) => {
      const u = (t - T.wind - d) * 0.9;
      if (u < 0 || u > 1.4) return;
      const x = -200 + u * 1500, yy = y - Math.sin(u * 3 + i) * 60;
      SHAPES[k].forEach((p) => poly(xf(p, x, yy, u * (4 + i), 2.2), col, 8));
    });
    const jet = wAt('wind', 'jet');
    if (t > jet - 0.15) { ntext('JET  ~900 KM/H', 540, 260, 62, CYAN, { a: clamp01((t - jet + 0.15) / 0.2) }); }
    if (t > jet + 0.3) ntext('WIND  1,670 KM/H', 540, 360, 62, PINK);
    if (t > wAt('wind', 'speed') - 0.1) { ntext('MACH 1.3', 540, 560, 150, YEL); ntext('> SPEED OF SOUND', 540, 690, 50, ORG, { weight: 700 }); }
  } else if (t < T.real) {
    // oceans to the poles, then a day that lasts a year
    const mix = ease((t - wAt('ocean', 'slide')) / (wAt('ocean', 'middle') - wAt('ocean', 'slide') + 0.3)) * 1.6;
    const dayT = L.day.start - 0.1;
    let sun = null;
    if (t > dayT) {
      const nk = ease((t - wAt('day', 'then')) / 1.0);
      const a = lerp(-0.9, -2.6, nk);
      sun = [Math.sin(a) * -1, 0.1, Math.cos(a) * -1];
      sun = [-Math.cos(a + Math.PI / 2) , 0.1, Math.sin(a + Math.PI / 2)];
      sun = [lerp(-0.85, 0.1, nk), 0.1, lerp(0.5, -1, nk)];
    }
    const G = globe(t, { tilt: 0.42, mix, sun });
    if (t < dayT) {
      if (t > wAt('ocean', 'poles') - 0.3) {
        arrow(540, G.cy - 40, 540, G.cy - G.R + 70, CYAN, 7); arrow(540, G.cy + 60, 540, G.cy + G.R - 50, CYAN, 7);
        ntext('OCEANS → POLES', 540, 230, 60, CYAN);
      }
      if (t > wAt('ocean', 'giant') - 0.1) ntext('NEW SUPERCONTINENT', 540, 1130, 56, PINK);
    } else {
      const sx = lerp(120, 540, ease((t - wAt('day', 'then')) / 1.0)), sy = lerp(690, 1500, ease((t - wAt('day', 'then')) / 1.0));
      ring(sx, sy, 48, YEL, 7); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + t; poly([[sx + Math.cos(a) * 62, sy + Math.sin(a) * 62], [sx + Math.cos(a) * 84, sy + Math.sin(a) * 84]], YEL, 5); }
      if (t > wAt('day', 'whole') - 0.1) ntext('1 DAY = 1 YEAR', 540, 230, 76, YEL);
      if (t > wAt('day', 'six') - 0.05 && t < wAt('day', 'then')) ntext('6 MONTHS: DAY', 540, 1140, 66, YEL);
      if (t > wAt('day', 'night') - 0.1) ntext('6 MONTHS: NIGHT', 540, 1140, 66, PURP);
    }
  } else if (t < T.end) {
    // the real part: the day is getting longer
    globe(t, { cx: 860, cy: 330, R: 120, tilt: 0.3, a: 0.9 });
    ntext('EARTH IS', 330, 270, 66, CYAN); ntext('SLOWING ✓', 330, 360, 66, CYAN, { a: t > wAt('real', 'is') - 0.1 ? 1 : 0 });
    const gk = ease((t - wAt('real', 'every')) / 3.2);
    poly([[140, 520], [140, 1080], [960, 1080]], WHITE, 4, false, 0.8);
    ntext('DAY LENGTH', 150, 490, 36, WHITE, { align: 'left', weight: 700 });
    ntext('CENTURIES →', 960, 1130, 34, WHITE, { align: 'right', weight: 700 });
    const pts = []; for (let i = 0; i <= 40 * gk; i++) { const x = 160 + i * 19.5, y = 1010 - i * 9 - Math.sin(i * 0.9) * 10; pts.push([x, y]); }
    if (pts.length > 1) poly(pts, PINK, 6);
    for (let i = 1; i <= 4; i++) if (gk > i / 4.2) { const x = 160 + i * 195; poly([[x, 1070], [x, 1090]], WHITE, 3); }
    if (t > wAt('real', 'two') - 0.1) { ntext('+0.002 S', 560, 640, 120, YEL); ntext('PER CENTURY', 560, 760, 56, ORG, { weight: 700 }); }
  } else {
    // relax / outro
    const on = (a) => t > a && (Math.floor((t - a) * 18) % 3 !== 0 || t > a + 0.4);
    if (t < L.outro.start - 0.1) {
      if (on(wAt('end', 'relax') - 0.05)) ntext('RELAX', 540, 520, 190, CYAN);
      if (t > wAt('end', 'sun') - 0.1) { ntext('THE SUN HAS', 540, 760, 62, YEL); ntext('~5 BILLION YRS LEFT', 540, 850, 62, YEL); }
    } else {
      if (on(L.outro.start)) { ntext('FOLLOW', 540, 480, 130, PINK); ntext('FOR MORE', 540, 620, 100, PINK); }
      if (on(wAt('outro', 'what') - 0.05)) ntext('WHAT IFS', 540, 820, 140, CYAN);
    }
  }
  c.restore();

  // glow: add a blurred half-resolution copy on top
  main.globalCompositeOperation = 'source-over'; main.filter = 'none';
  main.drawImage(scC, 0, 0);
  half.clearRect(0, 0, W / 2, H / 2); half.drawImage(scC, 0, 0, W / 2, H / 2);
  main.globalCompositeOperation = 'lighter'; main.globalAlpha = 0.85; main.filter = 'blur(9px)';
  main.drawImage(halfC, 0, 0, W, H);
  main.filter = 'none'; main.globalAlpha = 1; main.globalCompositeOperation = 'source-over';
  // glitch slices on the two stops
  const gl = [T.hookStop, T.stop].find((a) => t > a && t < a + 0.3);
  if (gl !== undefined) {
    tmp.clearRect(0, 0, W, H); tmp.drawImage($('cv'), 0, 0);
    for (let i = 0; i < 14; i++) { const y = hash(i, Math.floor(t * 30)) * H, h = 20 + hash(i, 5) * 90, dx = (hash(i, Math.floor(t * 30), 2) - 0.5) * 120; main.drawImage(tmpC, 0, y, W, h, dx, y, W, h); }
    main.globalCompositeOperation = 'lighter'; main.globalAlpha = 0.35; main.drawImage(tmpC, 12, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over';
  }
  captions(t);
};
window.DURATION = DURATION;
window.SFX = [
  { t: T.hookStop, type: 'thump', f: 45, gain: 1.5 }, { t: T.hookStop, type: 'crackle', dur: 0.3, gain: 0.8 },
  { t: wAt('speed', 'seventeen'), type: 'swell', dur: 0.6, gain: 0.6 },
  { t: T.stop, type: 'thump', f: 40, gain: 1.6 }, { t: T.stop, type: 'crackle', dur: 0.3, gain: 0.8 }, { t: T.stop, type: 'scrape', dur: 0.6, gain: 0.5 },
  { t: T.fly, type: 'whoosh', dur: 0.8, gain: 0.8 },
  { t: wAt('stop', 'air'), type: 'whoosh', dur: 1.5, gain: 0.6 },
  { t: T.wind, type: 'rumble', dur: 4.2, gain: 1.0 }, { t: T.wind, type: 'whoosh', dur: 4.0, gain: 0.9 },
  { t: wAt('wind', 'speed'), type: 'thump', f: 50, gain: 1.4 },
  { t: wAt('ocean', 'slide'), type: 'rumble', dur: 3.5, gain: 0.6 },
  { t: wAt('day', 'whole'), type: 'chime', f: 1046, gain: 0.7 },
  { t: wAt('real', 'two'), type: 'chime', f: 1318, gain: 0.7 },
  { t: wAt('end', 'relax'), type: 'chime', f: 784, gain: 0.6 },
  ...[T.wind, T.ocean, T.real, T.end].map((a) => ({ t: a - 0.2, type: 'whoosh', dur: 0.4, gain: 0.4 })),
];
window.MUSIC = { style: 'wave', bpm: 100, roots: [55, 43.65, 65.41, 49], gain: 0.75 };
await document.fonts.ready;
window.renderAt(0);
window.sceneReady = true;
