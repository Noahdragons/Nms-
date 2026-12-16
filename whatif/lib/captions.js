// Word-by-word captions driven by a narration timeline.
// Words wrapped in *asterisks* in script.json are always highlighted.
export function makeCaptions(el, timeline, { maxWords = 3, maxChars = 16 } = {}) {
  const chunks = [];
  for (const line of timeline.lines) {
    let cur = [], inHl = false;
    const flush = () => { if (cur.length) chunks.push(cur); cur = []; };
    for (const w of line.words) {
      const opens = /^\*/.test(w.w), closes = /\*[^\w]*$/.test(w.w);
      const hl = inHl || opens;
      if (opens) inHl = true;
      if (closes) inHl = false;
      const word = { ...w, w: w.w.replace(/\*/g, ''), hl };
      const len = cur.reduce((a, x) => a + x.w.length + 1, 0) + word.w.length;
      if (cur.length >= maxWords || (cur.length && len > maxChars)) flush();
      cur.push(word);
      if (/[.,?!…—:;]$/.test(word.w)) flush();
    }
    flush();
  }
  chunks.forEach((c, i) => {
    c.s = c[0].s; c.e = c[c.length - 1].e;
    const next = chunks[i + 1];
    c.until = next ? Math.min(next[0].s, c.e + 0.5) : c.e + 0.6;
  });
  let shown = null;
  return function update(t) {
    const c = chunks.find((c) => t >= c.s - 0.04 && t < c.until);
    if (c !== shown) {
      el.innerHTML = c ? c.map((w) => `<span class="w${w.hl ? ' hl' : ''}">${w.w.replace(/[,;:]$/, '')}</span>`).join(' ') : '';
      shown = c;
    }
    if (!c) return;
    const spans = el.children;
    c.forEach((w, i) => {
      const on = t >= w.s - 0.03;
      const k = Math.min(1, Math.max(0, (t - w.s + 0.03) / 0.12));
      spans[i].classList.toggle('now', t >= w.s - 0.03 && t < w.e + 0.05 && !w.hl);
      spans[i].style.opacity = on ? 1 : 0.35;
      spans[i].style.transform = `scale(${on ? 1.12 - 0.12 * k * k : 0.92})`;
    });
    const k = Math.min(1, (t - c.s + 0.04) / 0.12);
    el.style.transform = `translateY(${(1 - k) * 18}px)`;
  };
}

// Fade an element in/out over [a, b] with a small pop. Returns visibility.
export function show(el, t, a, b, { fin = 0.18, fout = 0.18, pop = true } = {}) {
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const o = t < a || t > b ? 0 : Math.min(clamp01((t - a) / fin), clamp01((b - t) / fout));
  el.style.opacity = o;
  if (pop) { const k = clamp01((t - a) / 0.25); el.style.transform = `scale(${0.88 + 0.12 * (1 - (1 - k) ** 3) + 0.05 * Math.sin(k * Math.PI)})`; }
  return o > 0;
}
