// Shared character rigs for the story series (v2: gradient shading, blinks, breathing, hair lag, contact shadows).
import { el, R, C, E, P, S, vis, grad, hash, lerp, blinking, breath, contactShadow } from './look.js';

const SKIN = ['#f6d6b8', '#e9b48e'];

// Hana — recurring narrator. outfit: 'hoodie' | 'winter'
export function makeHana(parent, { outfit = 'hoodie', seed = 1 } = {}) {
  const skin = grad([[0, SKIN[0]], [1, SKIN[1]]], { radial: true, cx: 0.38, cy: 0.32, r: 0.85 });
  const top = outfit === 'winter' ? grad([[0, '#d0473c'], [1, '#9a2a26']]) : grad([[0, '#49a07a'], [1, '#2f7458']]);
  const topD = outfit === 'winter' ? '#86231f' : '#2a654d';
  const hair = grad([[0, '#2a2230'], [1, '#151018']]);
  const g = el('g', {}, parent);
  const sh = contactShadow(g, 74, 13);
  const flip = el('g', {}, g);
  const legs = [-1, 1].map((s) => {
    const l = el('g', {}, flip);
    if (outfit === 'winter') { R(l, -13, 0, 26, 66, '#2b3556', { rx: 6 }); P(l, 'M-17 54 h34 v14 a8 8 0 0 1 -8 8 h-30 a6 6 0 0 1 -6 -6z', '#5a3a2a'); P(l, 'M-17 54 h34 v8 h-34z', '#7a5440'); }
    else { R(l, -11, 0, 22, 62, skin); R(l, -12, 44, 24, 22, '#fff'); P(l, 'M-14 64 h30 a8 8 0 0 1 0 16 h-30z', '#3a2b4a'); }
    return { l, s };
  });
  P(flip, 'M-48 -114 L48 -114 L58 -76 L-58 -76 Z', outfit === 'winter' ? '#2b3556' : '#2c3557');
  const bag = R(flip, -58, -208, 116, 98, grad([[0, '#d04a3c'], [1, '#9a2a22']]), { rx: 18 });
  const arms = [-1, 1].map((s) => { const a = el('g', {}, flip); R(a, -13, -4, 26, 86, top, { rx: 11 }); C(a, 0, 88, 13, outfit === 'winter' ? '#c8b088' : SKIN[0]); return { a, s }; });
  const torso = el('g', {}, flip);
  P(torso, outfit === 'winter' ? 'M-54 -200 Q-56 -214 -32 -216 L32 -216 Q56 -214 54 -200 L62 -96 L-62 -96 Z' : 'M-50 -198 Q-52 -212 -30 -214 L30 -214 Q52 -212 50 -198 L52 -104 L-52 -104 Z', top);
  if (outfit === 'winter') { R(torso, -4, -210, 8, 110, topD); for (const y of [-180, -150, -120]) C(torso, 12, y, 5, '#e8d8b0'); P(torso, 'M-46 -214 Q0 -190 46 -214 L40 -196 Q0 -174 -40 -196Z', '#e8c34a'); P(torso, 'M18 -200 L34 -130 L14 -134 Z', '#e8c34a'); }
  else { R(torso, -34, -150, 68, 26, topD, { rx: 10 }); for (const s of [-1, 1]) R(torso, s * 34 - 6, -212, 12, 70, '#c0392b', { rx: 5 }); }
  P(torso, 'M-50 -200 Q0 -182 50 -200 L50 -188 Q0 -170 -50 -188Z', '#000', { opacity: 0.18 });
  const head = el('g', {}, flip);
  const backHair = R(head, -90, -88, 180, 156, hair, { rx: 54 });
  C(head, 0, 0, 72, skin);
  E(head, 0, 70, 50, 12, '#000', { opacity: 0.12 });
  P(head, 'M-76 -2 Q-78 -82 0 -84 Q78 -82 76 -2 L66 -30 L40 -26 L20 -34 L-4 -26 L-28 -34 L-50 -26 L-66 -30 Z', hair);
  P(head, 'M-50 -62 Q-20 -78 20 -74', 'none', { stroke: '#4a3e58', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.6 });
  if (outfit === 'winter') { for (const s of [-1, 1]) C(head, s * 74, -6, 24, '#f2efe8', { stroke: '#d8d2c6', 'stroke-width': 4 }); S(head, 'M-74 -26 Q0 -120 74 -26', '#d04a3c', 10); }
  else R(head, 34, -62, 30, 14, '#e8a13a', { rx: 6, transform: 'rotate(-20 49 -55)' });
  const eyes = el('g', {}, head);
  const calm = el('g', {}, eyes); for (const s of [-1, 1]) { E(calm, s * 26, 6, 8, 11, '#1b1622'); C(calm, s * 26 + 3, 2, 3, '#fff'); }
  const scared = el('g', {}, eyes); for (const s of [-1, 1]) { C(scared, s * 27, 4, 19, '#fff', { stroke: '#1b1622', 'stroke-width': 3 }); C(scared, s * 27 + 2, 6, 6, '#1b1622'); }
  const shut = el('g', {}, head); for (const s of [-1, 1]) S(shut, `M${s * 26 - 10} 6 Q${s * 26} 14 ${s * 26 + 10} 6`, '#1b1622', 5);
  const happy = el('g', {}, head); for (const s of [-1, 1]) S(happy, `M${s * 26 - 10} 10 Q${s * 26} -2 ${s * 26 + 10} 10`, '#1b1622', 5);
  const brows = [-1, 1].map((s) => R(head, s * 26 - 12, -22, 24, 6, '#2a2230', { rx: 3 }));
  for (const s of [-1, 1]) E(head, s * 44, 30, 13, 8, '#f29a9a', { opacity: 0.55 });
  const mSmile = S(head, 'M-12 36 Q0 46 12 36', '#7a3a2a', 5), mO = E(head, 0, 42, 9, 12, '#5a2020'), mFlat = S(head, 'M-10 40 L10 40', '#7a3a2a', 5), mFrown = S(head, 'M-12 44 Q0 34 12 44', '#7a3a2a', 5);
  const sweat = P(head, 'M58 -40 Q70 -20 58 -10 Q46 -20 58 -40Z', '#bfe6ff');
  const breathFog = el('g', { opacity: 0 }, head); for (let k = 0; k < 3; k++) C(breathFog, 30 + k * 20, 44 - k * 6, 10 + k * 6, '#fff', { opacity: 0.35 - k * 0.08 });
  let lastX = null;
  function pose(o) {
    const s = o.s ?? 1, run = o.walk ?? 0, p = o.p ?? 0, t = o.t ?? 0;
    const bob = -Math.abs(Math.sin(p)) * 10 * run;
    const br = breath(t, seed) * (1 - run);
    const shake = o.shake ? (hash(Math.floor(t * 30), 3) - 0.5) * o.shake : 0;
    g.setAttribute('transform', `translate(${o.x + shake} ${(o.y ?? 0)}) scale(${s})`);
    sh.setAttribute('rx', 74 - Math.abs(Math.sin(p)) * 10 * run);
    flip.setAttribute('transform', `translate(0 ${bob}) scale(${o.flip ? -1 : 1} 1)`);
    legs.forEach(({ l, s: sd }) => l.setAttribute('transform', `translate(${sd * 20} -80) rotate(${sd * Math.sin(p) * 30 * run})`));
    arms.forEach(({ a, s: sd }, i) => a.setAttribute('transform', `translate(${sd * 52} -202) rotate(${o.arms ? o.arms[i] : -sd * Math.sin(p) * 40 * run + sd * (8 + br * 2)})`));
    torso.setAttribute('transform', `translate(0 ${-br * 2}) scale(1 ${1 + br * 0.012})`);
    const lean = o.lean ?? 0;
    head.setAttribute('transform', `translate(${lean * 0.3} ${-282 - br * 3}) rotate(${(o.tilt ?? 0) + Math.sin(p) * 2 * run})`);
    backHair.setAttribute('transform', `rotate(${-Math.sin(p - 0.6) * 3 * run + lean * -0.05} 0 -40)`);
    const eye = o.eye ?? 'calm';
    const blink = (eye === 'calm' || eye === 'scared') && blinking(t, seed) && !o.noBlink;
    vis(calm, eye === 'calm' && !blink); vis(scared, eye === 'scared' && !blink); vis(shut, eye === 'shut' || blink); vis(happy, eye === 'happy');
    brows.forEach((b, i) => b.setAttribute('transform', eye === 'scared' ? `translate(0 -10) rotate(${i ? 14 : -14} ${i ? 26 : -26} -20)` : eye === 'angry' ? `rotate(${i ? -14 : 14} ${i ? 26 : -26} -20)` : ''));
    const m = o.mouth ?? 'smile';
    vis(mSmile, m === 'smile'); vis(mO, m === 'o'); vis(mFlat, m === 'flat'); vis(mFrown, m === 'frown');
    mO.setAttribute('ry', 12 + (o.talk ? Math.abs(Math.sin(t * 18)) * 4 : 0));
    vis(sweat, !!o.sweat);
    vis(bag, !o.noBag);
    breathFog.setAttribute('opacity', o.cold ? Math.max(0, Math.sin(t * 1.4 + seed)) * 0.9 : 0);
    breathFog.setAttribute('transform', `translate(${(t * 20) % 20} 0)`);
    vis(sh, o.shadow !== false);
  }
  return { g, pose };
}

// Elder woman with headscarf (babushka). scarf colours configurable.
export function makeElder(parent, { scarf = '#b8322a', dress = '#3e4a7a', seed = 2 } = {}) {
  const skin = grad([[0, SKIN[0]], [1, '#d9a07a']], { radial: true, cx: 0.4, cy: 0.3, r: 0.85 });
  const g = el('g', {}, parent);
  const sh = contactShadow(g, 80, 14);
  const flip = el('g', {}, g);
  for (const s of [-1, 1]) P(flip, `M${s * 18 - 13} -6 h30 a9 9 0 0 1 0 16 h-30z`, '#2a1e16');
  P(flip, 'M-60 -170 L60 -170 L82 -4 L-82 -4 Z', grad([[0, dress], [1, '#28305a']]));
  for (let k = 0; k < 3; k++) S(flip, `M-78 ${-30 - k * 18} L78 ${-30 - k * 18}`, '#e8c34a', 5, { opacity: 0.8 });
  R(flip, -56, -168, 112, 120, '#e8e0cc', { rx: 8, opacity: 0.9 });
  const arms = [-1, 1].map((s) => { const a = el('g', {}, flip); R(a, -14, -4, 28, 98, grad([[0, dress], [1, '#28305a']]), { rx: 12 }); C(a, 0, 98, 14, SKIN[0]); return { a, s }; });
  P(flip, 'M-56 -262 Q-58 -276 -34 -278 L34 -278 Q58 -276 56 -262 L60 -160 L-60 -160 Z', grad([[0, dress], [1, '#28305a']]));
  const head = el('g', {}, flip);
  C(head, 0, 0, 66, skin);
  P(head, 'M-84 20 Q-92 -96 0 -96 Q92 -96 84 20 Q70 -46 0 -50 Q-70 -46 -84 20Z', scarf);
  P(head, 'M-84 20 Q-60 70 -10 96 L-30 120 Q-80 90 -96 30Z', scarf); P(head, 'M-10 96 L10 140 L-30 132Z', scarf);
  for (let k = 0; k < 7; k++) C(head, -60 + k * 20, -60 + Math.abs(k - 3) * 8, 5, '#f2e6c0', { opacity: 0.8 });
  const eyesO = el('g', {}, head); for (const s of [-1, 1]) { C(eyesO, s * 24, 2, 6, '#2a1a10'); S(eyesO, `M${s * 24 - 12} 14 Q${s * 24} 20 ${s * 24 + 12} 14`, '#c08a6a', 3); }
  const eyesC = el('g', {}, head); for (const s of [-1, 1]) S(eyesC, `M${s * 24 - 9} 4 Q${s * 24} 10 ${s * 24 + 9} 4`, '#2a1a10', 4);
  const eyesW = el('g', {}, head); for (const s of [-1, 1]) { C(eyesW, s * 24, 2, 13, '#fff', { stroke: '#2a1a10', 'stroke-width': 3 }); C(eyesW, s * 24, 3, 5, '#2a1a10'); }
  E(head, 0, 18, 11, 9, '#e0a080');
  for (const s of [-1, 1]) E(head, s * 40, 28, 11, 6, '#f29a9a', { opacity: 0.5 });
  const mSmile = S(head, 'M-14 40 Q0 50 14 40', '#7a3a2a', 5), mFlat = S(head, 'M-12 44 L12 44', '#7a3a2a', 5), mO = E(head, 0, 46, 10, 13, '#5a2020');
  function pose(o) {
    const t = o.t ?? 0, br = breath(t, seed);
    g.setAttribute('transform', `translate(${o.x} ${o.y ?? 0}) scale(${o.s ?? 1})`);
    flip.setAttribute('transform', `scale(${o.flip ? -1 : 1} 1)`);
    arms.forEach(({ a, s: sd }, i) => a.setAttribute('transform', `translate(${sd * 54} -268) rotate(${o.arms ? o.arms[i] : sd * (8 + br * 2)})`));
    head.setAttribute('transform', `translate(0 ${-330 - br * 3}) rotate(${o.tilt ?? 0})`);
    const blink = blinking(t, seed) && o.eye !== 'wide';
    vis(eyesO, (o.eye ?? 'open') === 'open' && !blink); vis(eyesC, o.eye === 'smile' || blink); vis(eyesW, o.eye === 'wide');
    const m = o.mouth ?? 'smile'; vis(mSmile, m === 'smile'); vis(mFlat, m === 'flat'); vis(mO, m === 'o');
  }
  return { g, pose };
}

export function makeDog(parent, { seed = 3 } = {}) {
  const fur = grad([[0, '#c8894a'], [1, '#9a6230']]);
  const g = el('g', {}, parent); const sh = contactShadow(g, 70, 10); const flip = el('g', {}, g);
  const tail = el('g', {}, flip); P(tail, 'M0 0 Q30 -40 20 -70 Q36 -40 14 4Z', fur);
  const legs = [[-46, 0], [-26, 1], [40, 0], [58, 1]].map(([x, far]) => { const l = el('g', {}, flip); R(l, -7, 0, 14, 44, far ? '#8a5428' : '#b87a40', { rx: 6 }); return { l, x }; });
  E(flip, 6, -60, 74, 34, fur); E(flip, -10, -46, 40, 18, '#f2e2c8');
  const head = el('g', {}, flip);
  C(head, 0, 0, 34, fur); E(head, -30, 12, 22, 15, '#f2e2c8'); C(head, -48, 6, 7, '#1a1010');
  P(head, 'M6 -24 Q30 -40 28 10 Q16 -4 6 -24Z', '#7a4a22'); C(head, -10, -6, 5, '#1a1010');
  const mouth = P(head, 'M-50 18 Q-36 32 -20 22 Q-34 26 -50 18Z', '#5a2020');
  function pose(o) {
    const p = o.p ?? 0, run = o.walk ?? 0, t = o.t ?? 0;
    g.setAttribute('transform', `translate(${o.x} ${(o.y ?? 0) - Math.abs(Math.sin(p)) * 8 * run}) scale(${o.s ?? 1})`);
    flip.setAttribute('transform', `scale(${o.flip ? -1 : 1} 1)`);
    legs.forEach(({ l, x }, i) => l.setAttribute('transform', `translate(${x} -44) rotate(${Math.sin(p + i * 1.7) * 32 * run})`));
    tail.setAttribute('transform', `translate(74 -76) rotate(${Math.sin(t * 14) * 20})`);
    head.setAttribute('transform', `translate(-70 ${-88 + (o.bark ? -Math.abs(Math.sin(t * 12)) * 8 : 0)})`);
    mouth.setAttribute('transform', o.bark && Math.sin(t * 12) > 0 ? 'translate(0 4) scale(1 1.6)' : '');
  }
  return { g, pose };
}
