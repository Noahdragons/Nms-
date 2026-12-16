// "What if you counted to a billion?" — kinetic type: every spoken word slams in,
// hard cuts and color flips between sentences. Every frame is a pure function of t.
import { show } from '/lib/captions.js';

const W = 1080;
const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const outBack = (x) => { x = clamp01(x); const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
function hash(...n) {
  let h = 2166136261 >>> 0;
  for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const tlUrl = new URLSearchParams(location.search).get('timeline') || '/out/billion/timeline.json';
const TL = await (await fetch(tlUrl)).json();
const L = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const wAt = (id, txt) => L[id].words.find((w) => w.w.replace(/[^\w']/g, '').toLowerCase().startsWith(txt)).s;
const DURATION = TL.duration;
await document.fonts.load('100px Anton');
await document.fonts.ready;

// spoken word -> what goes on screen ('' = merged into the previous display word)
const DISPLAY = { eleven: '11', 'thirty-one': '31', twenty: '2058', 'fifty-eight': '', thousand: '' };
const PALETTES = [
  ['#2430d9', '#ffffff', '#ffd60a'], ['#ffd60a', '#111111', '#e3261b'], ['#111111', '#ffffff', '#ff3b30'],
  ['#ff3b30', '#ffffff', '#111111'], ['#f4f1ea', '#111111', '#2430d9'],
];

// ---------- build pages: break after . ? ! … ----------
const pages = [];
{
  let cur = null;
  for (const line of TL.lines) {
    let inHl = false;
    for (const w of line.words) {
      const raw = w.w, opens = raw.startsWith('*'), closes = /\*[^\w]*$/.test(raw);
      const hl = inHl || opens; if (opens) inHl = true; if (closes) inHl = false;
      const clean = raw.replace(/\*/g, '');
      const key = clean.replace(/[^\w'-]/g, '').toLowerCase();
      let disp = line.id === 'trillion' && key === 'thirty-one' ? '31,000' : key in DISPLAY ? DISPLAY[key] : clean;
      if (!cur) { cur = { words: [], s: w.s, line: line.id }; pages.push(cur); }
      if (disp !== '') cur.words.push({ text: disp.replace(/[,;:]$/, ''), s: w.s, hl, num: /^\d/.test(disp) });
      if (/[.?!…]$/.test(clean) || clean.endsWith('...')) cur = null;
    }
    cur = null;
  }
  pages.forEach((p, i) => { p.e = pages[i + 1]?.s ?? DURATION + 1; p.pal = PALETTES[i % PALETTES.length]; });
}

// ---------- layout each page into rows that fill the width ----------
const ctx = document.createElement('canvas').getContext('2d');
ctx.font = '100px Anton';
const meas = (s) => ctx.measureText(s.toUpperCase()).width / 100; // width per px of font size
const MAXW = 960;
for (const p of pages) {
  const rows = []; let row = [];
  const flush = () => { if (row.length) rows.push(row); row = []; };
  for (const w of p.words) {
    if (w.hl || w.num) { flush(); rows.push([w]); continue; }
    const txt = [...row, w].map((x) => x.text).join(' ');
    if (row.length && (txt.length > 11 || row.length >= 3)) flush();
    row.push(w);
  }
  flush();
  // size each row to fit the width; numbers and highlights get bigger
  let rs = rows.map((r) => {
    const txt = r.map((x) => x.text).join(' ');
    const big = r[0].hl || r[0].num;
    return Math.min(big ? 420 : 230, MAXW / meas(txt));
  });
  const total = rs.reduce((a, b) => a + b * 1.02, 0);
  const k = Math.min(1, 1050 / total); rs = rs.map((x) => x * k);
  let y = 760 - (total * k) / 2;
  p.rows = rows.map((r, ri) => {
    const fs = rs[ri], words = r.map((x) => x.text);
    const widths = words.map((s) => meas(s) * fs), gap = meas(' ') * fs;
    const rowW = widths.reduce((a, b) => a + b, 0) + gap * (r.length - 1);
    let x = (W - rowW) / 2;
    const out = r.map((w, i) => { const o = { ...w, x, y, fs, wpx: widths[i] }; x += widths[i] + gap; return o; });
    y += fs * 1.02;
    return out;
  });
}
const stack = $('stack');
for (const p of pages) for (const r of p.rows) for (const w of r) {
  w.el = document.createElement('div'); w.el.className = 'wd'; w.el.textContent = w.text;
  Object.assign(w.el.style, { left: `${w.x}px`, top: `${w.y}px`, fontSize: `${w.fs}px`, opacity: 0 });
  stack.appendChild(w.el);
}

// ---------- counters + footnotes per section ----------
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const COUNTERS = [
  { a: wAt('hook', 'one'), b: L.hook.end, from: 0, to: 1e6, lab: 'SECONDS COUNTED', eq: '= 11.6 DAYS', eqAt: wAt('hook', 'eleven') },
  { a: wAt('reveal', 'thirty'), b: L.reveal.end, from: 1e6, to: 1e9, lab: 'SECONDS COUNTED', eq: '= 31.7 YEARS', eqAt: wAt('reveal', 'thirty') + 0.3 },
  { a: wAt('trillion', 'trillion'), b: wAt('trillion', 'when') - 0.1, from: 1e9, to: 1e12, lab: 'SECONDS COUNTED', eq: '= 31,700 YEARS', eqAt: wAt('trillion', 'thirty') },
];
const FOOT = [
  [L.hook.start, '1,000,000 s ÷ 86,400 s per day = 11.6 days'],
  [L.reveal.start, '1,000,000,000 s ÷ 31,557,600 s per year = 31.7 years'],
  [L.finish.start, 'Starting December 2026 + 31.7 years → 2058'],
  [L.trillion.start, '10¹² s = 31,700 years. Woolly mammoths survived until ~4,000 years ago (Wrangel Island).'],
  [L.outro.start, ''],
];

window.renderAt = (t) => {
  const page = [...pages].reverse().find((p) => t >= p.s - 0.03) ?? pages[0];
  const [bg, fg, acc] = page.pal;
  $('bg').style.background = bg;
  // page shake on big words
  let shake = 0;
  for (const p of pages) {
    const on = p === page;
    for (const r of p.rows) for (const w of r) {
      if (!on || t < w.s - 0.03) { w.el.style.opacity = 0; continue; }
      const k = clamp01((t - w.s + 0.03) / 0.13);
      const rot = (hash(w.s * 1000 | 0, 1) - 0.5) * 10 * (1 - k);
      const sc = lerp(w.hl || w.num ? 2.4 : 1.7, 1, outBack(k));
      w.el.style.opacity = 1;
      w.el.style.color = w.hl || w.num ? acc : fg;
      w.el.style.transform = `rotate(${rot}deg) scale(${sc})`;
      if ((w.hl || w.num) && t - w.s < 0.25) shake = Math.max(shake, 1 - (t - w.s) / 0.25);
    }
  }
  stack.style.transform = shake ? `translate(${Math.sin(t * 95) * 12 * shake}px, ${Math.cos(t * 83) * 8 * shake}px)` : '';

  // counter strip
  const c = COUNTERS.find((c) => t >= c.a - 0.05 && t < c.b + 0.35);
  const cEl = $('counter');
  cEl.style.opacity = c ? 1 : 0; cEl.style.color = fg;
  if (c) {
    const k = clamp01((t - c.a) / (c.b - c.a));
    const v = c.year ? Math.round(lerp(c.from, c.to, ease(k))) : c.from * Math.pow(c.to / c.from || 1, 0) + (c.to - c.from) * Math.pow(k, 2.2);
    $('cLab').textContent = c.lab;
    $('cNum').textContent = c.year ? String(v) : fmt(v);
    $('cEq').textContent = t >= c.eqAt ? c.eq : '';
    $('cEq').style.color = acc;
  }
  // mammoth slams in
  const mam = $('mammoth'), mt = wAt('trillion', 'woolly');
  if (t >= mt - 0.03 && t < L.outro.start - 0.03) {
    const k = clamp01((t - mt + 0.03) / 0.15);
    mam.style.opacity = 1; mam.style.transform = `scale(${lerp(1.8, 1, outBack(k))}) translateX(${Math.sin(t * 7) * 6}px)`;
    $('mamG').setAttribute('fill', fg); $('tail').setAttribute('stroke', fg);
  } else mam.style.opacity = 0;

  // footnote
  const f = [...FOOT].reverse().find(([a]) => t >= a);
  $('foot').textContent = f ? f[1] : ''; $('foot').style.color = fg; $('foot').style.opacity = f && f[1] ? 0.7 : 0;
};
window.DURATION = DURATION;
const slams = pages.flatMap((p) => p.words.filter((w) => w.hl || w.num).map((w) => ({ t: w.s, type: 'thump', f: 60, gain: 1.2 })));
window.SFX = [
  ...pages.slice(1).map((p) => ({ t: p.s - 0.12, type: 'whoosh', dur: 0.25, gain: 0.3 })),
  ...slams,
  { t: COUNTERS[0].a, type: 'crackle', dur: COUNTERS[0].b - COUNTERS[0].a, gain: 0.4 },
  { t: COUNTERS[1].a, type: 'crackle', dur: COUNTERS[1].b - COUNTERS[1].a, gain: 0.5 },
  { t: COUNTERS[2].a, type: 'crackle', dur: COUNTERS[2].b - COUNTERS[2].a, gain: 0.5 },
  { t: wAt('reveal', 'thirty'), type: 'chime', f: 1568, gain: 0.8 },
];
window.MUSIC = { style: 'beat', bpm: 124, roots: [55, 43.65, 49, 41.2], gain: 0.85 };
window.renderAt(0);
window.sceneReady = true;
