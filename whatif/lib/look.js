// Shared "look" toolkit for SVG story scenes: helpers, lighting filters, gradients, grain,
// particles, parallax camera with handheld drift, and character life (blinks, breathing).
export const NS = 'http://www.w3.org/2000/svg';
export const $ = (id) => document.getElementById(id);
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
export const sub = (t, a, b) => clamp01((t - a) / (b - a));
export const backOut = (x, c = 1.8) => { x = clamp01(x); return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export function hash(...n) { let h = 2166136261 >>> 0; for (const x of n) { h ^= Math.imul(x | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 13), 16777619) >>> 0; } return (h >>> 0) / 4294967296; }
// smooth 1D value noise in [-1, 1]
export function noise1(t, seed = 0) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i, seed) * 2 - 1, hash(i + 1, seed) * 2 - 1, u); }
export const mixHex = (a, b, k) => { const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(',')})`; };

export function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
export const R = (p, x, y, w, h, fill, ex = {}) => el('rect', { x, y, width: w, height: h, fill, ...ex }, p);
export const C = (p, cx, cy, r, fill, ex = {}) => el('circle', { cx, cy, r, fill, ...ex }, p);
export const E = (p, cx, cy, rx, ry, fill, ex = {}) => el('ellipse', { cx, cy, rx, ry, fill, ...ex }, p);
export const P = (p, d, fill, ex = {}) => el('path', { d, fill, ...ex }, p);
export const S = (p, d, stroke, w, ex = {}) => el('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...ex }, p);
export const TX = (p, x, y, txt, size, fill, ex = {}) => { const e = el('text', { x, y, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 900, 'font-size': size, fill, ...ex }, p); e.textContent = txt; return e; };
export const vis = (e, on) => e.setAttribute('display', on ? 'inline' : 'none');

let DEFS = null, uid = 0;
export const defs = () => DEFS;
// linear (top->bottom) or radial gradient; returns url(#id)
export function grad(stops, { radial = false, x1 = 0, y1 = 0, x2 = 0, y2 = 1, cx = 0.35, cy = 0.3, r = 0.8 } = {}) {
  const id = `g${uid++}`;
  const g = radial ? el('radialGradient', { id, cx, cy, r }, DEFS) : el('linearGradient', { id, x1, y1, x2, y2 }, DEFS);
  stops.forEach(([o, c, a = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
  return `url(#${id})`;
}

// Installs filters (bloom, blur levels, soft shadow) and the grain + grade overlays.
export function setupLook(svg, { grade = 'rgba(30,60,120,.18)', warm = 'rgba(255,170,90,.10)', grain = 0.07 } = {}) {
  DEFS = svg.querySelector('defs') || el('defs', {}, svg);
  const f = (id, html) => { const x = el('filter', { id, x: '-60%', y: '-60%', width: '220%', height: '220%', 'color-interpolation-filters': 'sRGB' }, DEFS); x.innerHTML = html; };
  f('bloom', '<feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b1"/><feGaussianBlur in="SourceGraphic" stdDeviation="40" result="b2"/><feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge>');
  f('glow', '<feGaussianBlur stdDeviation="22"/>');
  f('glowS', '<feGaussianBlur stdDeviation="6"/>');
  for (const [id, s] of [['dof1', 2.5], ['dof2', 6], ['dof3', 12]]) f(id, `<feGaussianBlur stdDeviation="${s}"/>`);
  f('shadow', '<feGaussianBlur stdDeviation="10"/>');
  f('drop', '<feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".45"/>');
  // overlays
  const stage = svg.parentElement;
  const gradeEl = document.createElement('div');
  gradeEl.style.cssText = `position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light;background:linear-gradient(180deg,${grade},rgba(0,0,0,0) 45%,${warm});`;
  stage.insertBefore(gradeEl, svg.nextSibling);
  const vig = document.createElement('div');
  vig.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 80% 62% at 50% 44%,rgba(0,0,0,0) 52%,rgba(0,0,0,.6) 100%);';
  stage.insertBefore(vig, gradeEl.nextSibling);
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 640;
  cv.style.cssText = `position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:overlay;opacity:${grain};image-rendering:pixelated;`;
  stage.insertBefore(cv, vig.nextSibling);
  const g = cv.getContext('2d'), img = g.createImageData(360, 640);
  return {
    grainFrame(t) { // re-seeded each frame so the grain moves like film
      const s = Math.floor(t * 24);
      for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (hash(i, s) - 0.5) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0);
    },
  };
}

export const contactShadow = (p, rx = 70, ry = 14, op = 0.45) => E(p, 0, 0, rx, ry, '#000', { opacity: op, filter: 'url(#shadow)' });

// Parallax camera: layers = [{ g, f }] where f is depth factor (1 = subject plane, <1 farther, >1 nearer)
export function camera(layers) {
  return function set(cx, cy, s = 1, { t = 0, shake = 0, drift = 1 } = {}) {
    const dx = noise1(t * 0.35, 11) * 10 * drift + (shake ? (hash(Math.floor(t * 30), 3) - 0.5) * shake : 0);
    const dy = noise1(t * 0.3, 12) * 8 * drift + (shake ? (hash(Math.floor(t * 30), 4) - 0.5) * shake : 0);
    const r = noise1(t * 0.25, 13) * 0.35 * drift;
    for (const { g, f, fy = f } of layers) {
      const sc = 1 + (s - 1) * f;
      g.setAttribute('transform', `translate(${540 + dx * f} ${960 + dy * f}) rotate(${r}) scale(${sc}) translate(${-(540 + (cx - 540) * f)} ${-(960 + (cy - 960) * fy)})`);
    }
  };
}

// Particles: snow / dust / embers / fireflies. Returns update(t, opts).
export function particles(parent, { n = 60, x0 = -200, x1 = 1300, y0 = -200, y1 = 2100, r = [2, 6], color = '#fff', kind = 'snow', blur = null, seed = 1, op = 0.85 }) {
  const g = el('g', blur ? { filter: `url(#${blur})` } : {}, parent);
  const ps = Array.from({ length: n }, (_, i) => ({ e: C(g, 0, 0, lerp(r[0], r[1], hash(i, seed, 1)), color), a: hash(i, seed, 2), b: hash(i, seed, 3), c: hash(i, seed, 4) }));
  return function update(t, { wind = 0, on = 1 } = {}) {
    g.setAttribute('opacity', on);
    if (!on) return;
    for (const p of ps) {
      let x, y, o = op;
      if (kind === 'snow') { const sp = 60 + p.c * 90; y = y0 + (((p.b * (y1 - y0)) + t * sp) % (y1 - y0)); x = x0 + p.a * (x1 - x0) + Math.sin(t * (0.6 + p.c) + p.a * 9) * 30 + wind * t * 40; x = x0 + ((x - x0) % (x1 - x0) + (x1 - x0)) % (x1 - x0); }
      else if (kind === 'embers') { const sp = 50 + p.c * 80; y = y1 - (((p.b * (y1 - y0)) + t * sp) % (y1 - y0)); x = x0 + p.a * (x1 - x0) + Math.sin(t * 2 + p.a * 9) * 20; o = op * (0.4 + 0.6 * Math.abs(Math.sin(t * 3 + p.a * 20))); }
      else { x = x0 + p.a * (x1 - x0) + noise1(t * 0.2 + p.a * 30, 5) * 60; y = y0 + p.b * (y1 - y0) + noise1(t * 0.2 + p.b * 30, 6) * 60; o = op * (0.3 + 0.7 * Math.abs(Math.sin(t * (0.5 + p.c) + p.a * 20))); }
      p.e.setAttribute('cx', x.toFixed(1)); p.e.setAttribute('cy', y.toFixed(1)); p.e.setAttribute('opacity', o.toFixed(2));
    }
  };
}

// Blinks: closed for ~0.13 s every 2.6–4.6 s, deterministic per seed.
export function blinking(t, seed = 0) {
  let at = hash(seed, 0) * 2;
  for (let i = 0; i < 200 && at < t + 1; i++) { if (t >= at && t < at + 0.13) return true; at += 2.6 + hash(seed, i) * 2; }
  return false;
}
export const breath = (t, seed = 0) => Math.sin(t * 2.2 + seed) * 0.5 + 0.5;
