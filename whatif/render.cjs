// Render a "What if" short.
//   node render.cjs <scene>                     -> out/<scene>/<scene>.mp4
//   node render.cjs <scene> --stills 1,4.5,9    -> out/<scene>/still-*.jpg (quick checks)
//   node render.cjs <scene> --narrate           -> only (re)build narration + timeline
//
// A scene lives in scenes/<scene>/ (scene.html + scene.js, optional script.json).
// If script.json exists, each line is spoken with Piper TTS; the resulting
// timeline (line + per-word times) is written to out/<scene>/timeline.json and the
// page drives shots, captions and events from it. Every frame is a pure function
// of time t: the page exposes window.renderAt(t), window.DURATION and window.SFX.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname;
const FPS = 30;
const VOICE = path.join(ROOT, 'voices', 'en-us-lessac-medium.onnx');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };

const sh = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
const ffLog = (args) => String(spawnSync('ffmpeg', args, { encoding: 'utf8' }).stderr);

function duration(file) {
  return parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));
}
// Speech segments inside a wav (silence gaps >= 0.1s split it).
function speechSegments(file) {
  const log = ffLog(['-i', file, '-af', 'silencedetect=n=-38dB:d=0.07', '-f', 'null', '-']);
  const total = duration(file);
  const sil = [];
  let s = null;
  for (const line of log.split('\n')) {
    const a = line.match(/silence_start: ([\d.]+)/); if (a) s = parseFloat(a[1]);
    const b = line.match(/silence_end: ([\d.]+)/); if (b && s !== null) { sil.push([s, parseFloat(b[1])]); s = null; }
  }
  if (s !== null) sil.push([s, total]);
  const segs = []; let cur = 0;
  for (const [a, b] of sil) { if (a - cur > 0.05) segs.push([cur, a]); cur = b; }
  if (total - cur > 0.05) segs.push([cur, total]);
  return { total, segs };
}

// ---------- narration ----------
function narrate(scene, outDir) {
  const scriptFile = path.join(ROOT, 'scenes', scene, 'script.json');
  if (!fs.existsSync(scriptFile)) return null;
  const script = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
  const voDir = path.join(outDir, 'vo'); fs.mkdirSync(voDir, { recursive: true });
  // voice: { engine: 'kokoro', name: 'af_heart', speed: 1.1 } or the default Piper voice
  const tts = script.voice ?? { engine: 'piper' };
  const ls = String(script.lengthScale ?? 0.95);
  const tag = tts.engine === 'kokoro' ? `kokoro-${tts.name}-${tts.speed ?? 1}` : `piper-${ls}`;
  const wavFor = (L) => {
    const spoken = (L.say ?? L.text).replace(/\*/g, '');
    const id = crypto.createHash('sha1').update(spoken + tag).digest('hex').slice(0, 10);
    return { spoken, wav: path.join(voDir, `${L.id}-${id}.wav`) };
  };
  const missing = script.lines.map(wavFor).filter((x) => !fs.existsSync(x.wav));
  if (missing.length && tts.engine === 'kokoro') {
    execFileSync('python3', ['-I', path.join(ROOT, 'tts', 'kokoro_tts.py'), tts.name, String(tts.speed ?? 1)],
      { input: JSON.stringify(missing.map((m) => ({ text: m.spoken, out: m.wav }))), stdio: ['pipe', 'pipe', 'inherit'] });
  } else for (const m of missing) {
    execFileSync('python3', ['-m', 'piper', '-m', VOICE, '-f', m.wav, '--length-scale', ls, '--sentence-silence', '0.15'], { input: m.spoken, stdio: ['pipe', 'pipe', 'pipe'] });
  }
  let t = script.lead ?? 0.4;
  const lines = [];
  for (const L of script.lines) {
    const { wav } = wavFor(L);
    const { total, segs } = speechSegments(wav);
    const speechStart = segs.length ? segs[0][0] : 0;
    const speechEnd = segs.length ? segs[segs.length - 1][1] : total;
    t += L.pauseBefore ?? 0;
    const offset = t - speechStart; // place the wav so speech begins at t

    // Word timing: split text into phrases at punctuation, snap each phrase
    // boundary to the nearest real pause in the audio, interpolate the rest.
    const words = L.text.split(/\s+/).filter(Boolean);
    const clean = (w) => w.replace(/[^\w']/g, '');
    const weight = (w) => clean(w).length + 2;
    const phrases = []; let curP = [];
    for (const w of words) { curP.push(w); if (/[.,?!…—:;]\**$/.test(w)) { phrases.push(curP); curP = []; } }
    if (curP.length) phrases.push(curP);
    const gaps = []; for (let i = 1; i < segs.length; i++) gaps.push([segs[i - 1][1], segs[i][0]]);
    const pw = phrases.map((p) => p.reduce((x, w) => x + weight(w), 0));
    const totalW = pw.reduce((x, y) => x + y, 0);
    const bounds = []; let accW = 0;
    for (let k = 0; k < phrases.length - 1; k++) { accW += pw[k]; bounds.push({ exp: speechStart + (speechEnd - speechStart) * accW / totalW, gap: null }); }
    const used = new Set();
    for (const g of [...gaps].sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))) {
      let best = -1, bd = 0.7;
      bounds.forEach((bnd, k) => { const d = Math.abs((g[0] + g[1]) / 2 - bnd.exp); if (!used.has(k) && d < bd) { bd = d; best = k; } });
      if (best >= 0) { used.add(best); bounds[best].gap = g; }
    }
    // keep anchors monotonic
    let last = speechStart;
    for (const bnd of bounds) { if (bnd.gap && bnd.gap[0] < last) bnd.gap = null; if (bnd.gap) last = bnd.gap[1]; }
    // interpolate unanchored boundaries between anchors
    const anchors = [{ k: -1, t: speechStart, w: 0 }]; accW = 0;
    bounds.forEach((bnd, k) => { accW += pw[k]; if (bnd.gap) anchors.push({ k, t0: bnd.gap[0], t: bnd.gap[1], w: accW }); });
    anchors.push({ k: phrases.length - 1, t0: speechEnd, t: speechEnd, w: totalW });
    const spans = []; let ai = 0; accW = 0;
    for (let k = 0; k < phrases.length; k++) {
      while (anchors[ai + 1].k < k) ai++;
      const A = anchors[ai], B = anchors[ai + 1];
      const at = (w) => A.t + (B.t0 - A.t) * (w - A.w) / Math.max(1e-6, B.w - A.w);
      const startT = k === 0 ? speechStart : (bounds[k - 1].gap ? bounds[k - 1].gap[1] : at(accW));
      accW += pw[k];
      const endT = k === phrases.length - 1 ? speechEnd : (bounds[k].gap ? bounds[k].gap[0] : at(accW));
      spans.push([startT, endT]);
    }
    const outWords = [];
    phrases.forEach((g, gi) => {
      const [a, b] = spans[gi];
      const sum = g.reduce((x, w) => x + weight(w), 0);
      let acc = a;
      g.forEach((w) => { const d = (b - a) * weight(w) / sum; outWords.push({ w, s: +(acc + offset).toFixed(3), e: +(acc + d + offset).toFixed(3) }); acc += d; });
    });
    const anchored = bounds.filter((b) => b.gap).length;
    lines.push({ id: L.id, text: L.text, wav, offset: +offset.toFixed(3), start: +(speechStart + offset).toFixed(3), end: +(speechEnd + offset).toFixed(3), words: outWords, anchored: `${anchored}/${bounds.length}` });
    t = speechEnd + offset + (L.pauseAfter ?? script.gap ?? 0.25);
  }
  const total = +(lines[lines.length - 1].end + (script.tail ?? 1.5)).toFixed(3);
  const timeline = { duration: total, lines: lines.map(({ wav, offset, ...rest }) => rest) };
  fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify(timeline, null, 1));

  // Voice track: every line placed at its offset.
  const voice = path.join(outDir, 'voice.wav');
  const ins = [], fl = [];
  lines.forEach((L, i) => { ins.push('-i', L.wav); fl.push(`[${i}:a]aresample=44100,adelay=${Math.round(L.offset * 1000)}:all=1[v${i}]`); });
  fl.push(`${lines.map((_, i) => `[v${i}]`).join('')}amix=inputs=${lines.length}:normalize=0,apad,atrim=0:${total}[out]`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...ins, '-filter_complex', fl.join(';'), '-map', '[out]', voice]);
  for (const L of lines) console.log(`  ${L.id.padEnd(8)} ${L.start.toFixed(2)}–${L.end.toFixed(2)}s pauses ${L.anchored.padEnd(4)}  ${L.text}`);
  return { timeline, voice };
}

// ---------- sound design ----------
// Each effect is a generated source shaped by a volume envelope in absolute time.
function sfxChain(fx, i, D) {
  const t0 = fx.t, d = fx.dur ?? 1, g = fx.gain ?? 1;
  const env = (expr) => `volume='${expr}':eval=frame`;
  switch (fx.type) {
    case 'thump': return { src: `sine=f=${fx.f ?? 55}:d=${D}:r=44100`, chain: env(`if(between(t,${t0},${t0 + 0.8}),${1.6 * g}*exp(-(t-${t0})*7),0)`) };
    case 'scrape': return { src: `anoisesrc=d=${D}:c=pink:a=0.5:r=44100:seed=${i + 1}`, chain: `highpass=f=1800,lowpass=f=7000,${env(`if(between(t,${t0},${t0 + d}),${0.9 * g}*exp(-(t-${t0})/(${d}/3)),0)`)},tremolo=f=23:d=0.5` };
    case 'whoosh': return { src: `anoisesrc=d=${D}:c=pink:a=0.6:r=44100:seed=${i + 1}`, chain: `bandpass=f=900:width_type=o:w=2,${env(`if(between(t,${t0},${t0 + d}),${0.9 * g}*pow(sin(PI*(t-${t0})/${d}),2),0)`)}` };
    case 'swell': return { src: `anoisesrc=d=${D}:c=brown:a=0.7:r=44100:seed=${i + 1}`, chain: `lowpass=f=600,${env(`if(between(t,${t0 - d},${t0}),${0.9 * g}*pow((t-${t0 - d})/${d},3),0)`)}` };
    case 'rumble': return { src: `anoisesrc=d=${D}:c=brown:a=0.8:r=44100:seed=${i + 1}`, chain: `lowpass=f=160,${env(`if(between(t,${t0},${t0 + d}),${1.2 * g}*sin(PI*(t-${t0})/${d}),0)`)}` };
    case 'crackle': return { src: `anoisesrc=d=${D}:c=white:a=0.6:r=44100:seed=${i + 1}`, chain: `highpass=f=2500,${env(`if(between(t,${t0},${t0 + d}),${0.6 * g}*(0.3+0.7*(t-${t0})/${d})*gt(sin(t*173)*sin(t*61+1),0.5),0)`)}` };
    case 'chime': return { src: `sine=f=${fx.f ?? 1318}:d=${D}:r=44100`, chain: env(`if(between(t,${t0},${t0 + 1.5}),${0.25 * g}*exp(-(t-${t0})*3),0)`) };
    case 'blip': { // chiptune square-wave blip with a pitch sweep (coin / jump / power-up)
      const f = fx.f ?? 660, sl = fx.slope ?? 1800, u = `(t-${t0})`;
      return { src: `aevalsrc='2*gt(sin(2*PI*(${f}*${u}+0.5*${sl}*${u}*${u})),0)-1':s=44100:d=${D}`, chain: `lowpass=f=6000,${env(`if(between(t,${t0},${t0 + d}),${0.14 * g}*(1-(t-${t0})/${d}),0)`)}` };
    }
    default: throw new Error('unknown sfx ' + fx.type);
  }
}
// Soft synth pad; `chord` is a list of frequencies.
function musicSrc(m, D) {
  if (m.style === 'beat') {
    // Upbeat loop: kick on every beat, off-beat open hats, 16th ticks, plucked bass following `roots` per bar.
    const B = (60 / (m.bpm ?? 112)).toFixed(4);
    const roots = m.roots ?? [55, 43.65, 65.41, 49];
    const n = `mod(floor(t/(4*${B})),${roots.length})`;
    const F = roots.reduceRight((acc, f, i) => (i === roots.length - 1 ? `${f}` : `if(eq(${n},${i}),${f},${acc})`), '');
    const kick = `0.9*sin(2*PI*(45*mod(t,${B})+2.2*(1-exp(-mod(t,${B})*35))))*exp(-mod(t,${B})*9)`;
    const hat = `0.16*(2*random(0)-1)*exp(-mod(t+${B}/2,${B})*40)`;
    const tick = `0.05*(2*random(1)-1)*exp(-mod(t,${B}/4)*90)`;
    const bass = `0.32*sin(2*PI*(${F})*t)*exp(-mod(t,${B}/2)*5)`;
    const stab = `0.06*(sin(2*PI*4*(${F})*t)+0.6*sin(2*PI*5.04*(${F})*t)+0.5*sin(2*PI*6*(${F})*t))*exp(-mod(t+${B}/2,${B})*7)`;
    return { src: `aevalsrc='0.5*(${kick}+${hat}+${tick}+${bass}+${stab})':s=44100:d=${D}`, chain: `afade=t=in:d=0.3,afade=t=out:st=${D - 1.2}:d=1.2,volume=${m.gain ?? 1}` };
  }
  if (m.style === 'chip') {
    // 8-bit loop: square-wave arpeggio (root, 3rd, 5th, octave in 16ths), triangle bass, noise hats, kick.
    const B = (60 / (m.bpm ?? 120)).toFixed(4);
    const roots = m.roots ?? [110, 87.31, 130.81, 98];
    const n = `mod(floor(t/(4*${B})),${roots.length})`;
    const F = roots.reduceRight((acc, f, i) => (i === roots.length - 1 ? `${f}` : `if(eq(${n},${i}),${f},${acc})`), '');
    const st = `mod(floor(t/(${B}/4)),4)`;
    const mult = `if(eq(${st},0),2,if(eq(${st},1),2.52,if(eq(${st},2),3,4)))`;
    const lead = `0.06*(2*gt(sin(2*PI*(${F})*${mult}*t),0)-1)*exp(-mod(t,${B}/4)*9)`;
    const bass = `0.3*asin(sin(2*PI*(${F})/2*t))*0.6366*exp(-mod(t,${B}/2)*3)`;
    const kick = `0.8*sin(2*PI*(45*mod(t,${B})+2.2*(1-exp(-mod(t,${B})*35))))*exp(-mod(t,${B})*9)`;
    const hat = `0.08*(2*random(0)-1)*exp(-mod(t+${B}/2,${B})*50)`;
    return { src: `aevalsrc='0.5*(${lead}+${bass}+${kick}+${hat})':s=44100:d=${D}`, chain: `lowpass=f=7000,afade=t=in:d=0.3,afade=t=out:st=${D - 1.2}:d=1.2,volume=${m.gain ?? 1}` };
  }
  if (m.style === 'wave') {
    // Synthwave loop: pulsing saw bass in 8ths, detuned saw pad, four-on-the-floor kick, noise clap on 2 and 4.
    const B = (60 / (m.bpm ?? 100)).toFixed(4);
    const roots = m.roots ?? [55, 43.65, 65.41, 49];
    const n = `mod(floor(t/(4*${B})),${roots.length})`;
    const F = roots.reduceRight((acc, f, i) => (i === roots.length - 1 ? `${f}` : `if(eq(${n},${i}),${f},${acc})`), '');
    const saw = (f) => `(2*(t*${f}-floor(t*${f}+0.5)))`;
    const bass = `0.22*${saw(F)}*exp(-mod(t,${B}/2)*6)`;
    const pad = `0.035*(${saw(`${F}*4`)}+${saw(`${F}*4.02`)}+0.8*${saw(`${F}*5.04`)}+0.7*${saw(`${F}*6`)})`;
    const kick = `0.9*sin(2*PI*(45*mod(t,${B})+2.2*(1-exp(-mod(t,${B})*35))))*exp(-mod(t,${B})*9)`;
    const clap = `0.22*(2*random(0)-1)*exp(-mod(t+${B},2*${B})*22)`;
    return { src: `aevalsrc='0.5*(${bass}+${pad}+${kick}+${clap})':s=44100:d=${D}`, chain: `lowpass=f=3200,afade=t=in:d=0.3,afade=t=out:st=${D - 1.2}:d=1.2,volume=${m.gain ?? 1}` };
  }
  if (m.style === 'dread') {
    // Horror bed: detuned minor drone with slow beating, a sparse out-of-tune music box, and a faint wind hiss.
    const S = (m.step ?? 0.9).toFixed(3);
    const notes = m.notes ?? [587.33, 698.46, 880, 698.46, 659.25, 587.33, 554.37, 0, 587.33, 698.46, 932.33, 880, 698.46, 659.25, 0, 0];
    const n = `mod(floor(t/${S}),${notes.length})`;
    const F = notes.reduceRight((acc, f, i) => (i === notes.length - 1 ? `${f}` : `if(eq(${n},${i}),${f},${acc})`), '');
    const ph = `mod(t,${S})`;
    const box = `0.09*(sin(2*PI*(${F})*1.003*t)+0.35*sin(2*PI*(${F})*3.01*t))*exp(-${ph}*4.5)*gt(${F},1)`;
    const drone = `0.06*(sin(2*PI*73.42*t)+sin(2*PI*73.9*t)+0.7*sin(2*PI*110.3*t)+0.5*sin(2*PI*174.6*t+1))*(0.7+0.3*sin(2*PI*0.07*t))`;
    const wind = `0.025*(2*random(0)-1)*(0.5+0.5*sin(2*PI*0.11*t))`;
    return { src: `aevalsrc='${box}+${drone}+${wind}':s=44100:d=${D}`, chain: `lowpass=f=2600,aecho=0.8:0.6:420:0.35,afade=t=in:d=2,afade=t=out:st=${D - 2.5}:d=2.5,volume=${m.gain ?? 1}` };
  }
  const chord = m.chord ?? [110, 164.81, 220, 261.63];
  const sum = chord.map((f, k) => `${(1 / (k + 1)).toFixed(2)}*sin(2*PI*${f}*t+${k})`).join('+');
  return { src: `aevalsrc='0.045*(${sum})*(0.65+0.35*sin(2*PI*0.08*t))':s=44100:d=${D}`, chain: `lowpass=f=1400,afade=t=in:d=1.5,afade=t=out:st=${D - 1.5}:d=1.5,volume=${m.gain ?? 1}` };
}

function mixAndEncode({ framesDir, outFile, D, voice, sfx, music }) {
  const ins = ['-framerate', String(FPS), '-i', path.join(framesDir, 'f%04d.jpg')];
  const fl = []; const mixIn = [];
  let n = 1;
  if (voice) { ins.push('-i', voice); fl.push(`[${n}:a]aresample=44100,asplit=2[vo][vokey]`); mixIn.push('[vo]'); n++; }
  if (music) {
    const m = musicSrc(music, D); ins.push('-f', 'lavfi', '-i', m.src);
    fl.push(`[${n}:a]${m.chain}[mus0]`);
    if (voice) fl.push(`[mus0][vokey]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[mus]`); else fl.push(`[mus0]anull[mus]`);
    mixIn.push('[mus]'); n++;
  } else if (voice) fl.push('[vokey]anullsink');
  sfx.forEach((fx, i) => { const s = sfxChain(fx, i, D); ins.push('-f', 'lavfi', '-i', s.src); fl.push(`[${n}:a]${s.chain}[s${i}]`); mixIn.push(`[s${i}]`); n++; });
  fl.push(`${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0,atrim=0:${D},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...ins, '-filter_complex', fl.join(';'), '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', '-t', String(D), '-movflags', '+faststart', outFile], { stdio: 'inherit' });
}

function serve() {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

(async () => {
  const scene = process.argv[2];
  if (!scene || !fs.existsSync(path.join(ROOT, 'scenes', scene))) {
    console.error('usage: node render.cjs <scene> [--stills t1,t2] [--narrate]\nscenes:', fs.readdirSync(path.join(ROOT, 'scenes')).join(', '));
    process.exit(1);
  }
  const outDir = path.join(ROOT, 'out', scene); fs.mkdirSync(outDir, { recursive: true });
  const stillsArg = process.argv.indexOf('--stills');
  const stills = stillsArg > 0 ? process.argv[stillsArg + 1].split(',').map(Number) : null;

  const narration = narrate(scene, outDir);
  if (process.argv.includes('--narrate')) return;

  const server = await serve();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  const q = narration ? `?timeline=/out/${scene}/timeline.json` : '';
  await page.goto(`http://127.0.0.1:${server.address().port}/scenes/${scene}/scene.html${q}`);
  try { await page.waitForFunction(() => window.sceneReady === true, null, { timeout: 60000 }); }
  catch (e) { console.error(errors.join('\n')); throw e; }
  const { D, sfx, music, score, amb, audio } = await page.evaluate(() => ({ D: window.DURATION, sfx: window.SFX || [], music: window.MUSIC || null, score: window.SCORE || null, amb: window.AMB || [], audio: window.AUDIO || {} }));
  const v2 = !!(score || amb.length || audio.v2);
  const stage = await page.$('#stage');

  if (stills) {
    for (const t of stills) {
      await page.evaluate((t) => window.renderAt(t), t);
      await stage.screenshot({ path: path.join(outDir, `still-${t}.jpg`), type: 'jpeg', quality: 88 });
    }
    console.log(`wrote ${stills.length} stills to ${outDir}`);
  } else {
    const dir = path.join(outDir, 'frames');
    const audioOnly = process.argv.includes('--audio') && fs.existsSync(dir);
    if (!audioOnly) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); }
    const n = audioOnly ? 0 : Math.round(D * FPS);
    const start = Date.now();
    for (let i = 0; i < n; i++) {
      await page.evaluate((t) => window.renderAt(t), i / FPS);
      await stage.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
      if (i % 60 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - start) / 1000).toFixed(0)}s`);
    }
    const mp4 = path.join(outDir, `${scene}.mp4`);
    if (v2) {
      fs.writeFileSync(path.join(outDir, 'cues.json'), JSON.stringify({ D, sfx, score, amb, ...audio }));
      execFileSync('python3', [path.join(ROOT, 'tools', 'audio.py'), outDir], { stdio: 'inherit' });
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'), '-i', path.join(outDir, 'mix.wav'),
        '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-b:a', '256k', '-t', String(D), '-movflags', '+faststart', mp4], { stdio: 'inherit' });
    } else mixAndEncode({ framesDir: dir, outFile: mp4, D, voice: narration?.voice, sfx, music });
    console.log('wrote', mp4, `in ${((Date.now() - start) / 1000).toFixed(0)}s`);
  }
  if (errors.length) console.error('page errors:\n' + errors.join('\n'));
  await browser.close();
  server.close();
})();
