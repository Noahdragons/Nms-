// Renders scene.html frame by frame in headless Chromium, then encodes an MP4.
//   node render.cjs                 -> out/whatif-rubber.mp4
//   node render.cjs --stills 1,3.5  -> out/still-1.jpg, out/still-3.5.jpg (quick checks)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'out');
const FPS = 30;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };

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
  const stillsArg = process.argv.indexOf('--stills');
  const stills = stillsArg > 0 ? process.argv[stillsArg + 1].split(',').map(Number) : null;
  fs.mkdirSync(OUT, { recursive: true });

  const server = await serve();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('console', (m) => m.type() === 'error' && console.error('[page]', m.text()));
  page.on('pageerror', (e) => console.error('[page]', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/scene.html`);
  await page.waitForFunction(() => window.sceneReady === true, null, { timeout: 60000 });
  const duration = await page.evaluate(() => window.DURATION);

  const stage = await page.$('#stage');
  if (stills) {
    for (const t of stills) {
      await page.evaluate((t) => window.renderAt(t), t);
      await stage.screenshot({ path: path.join(OUT, `still-${t}.jpg`), type: 'jpeg', quality: 90 });
      console.log('still', t);
    }
  } else {
    const dir = path.join(OUT, 'frames');
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    const n = Math.round(duration * FPS);
    const start = Date.now();
    for (let i = 0; i < n; i++) {
      await page.evaluate((t) => window.renderAt(t), i / FPS);
      await stage.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
      if (i % 30 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - start) / 1000).toFixed(0)}s`);
    }
    // Simple synthesized sound: a low "thump" when the tires vanish, then a fading metal scrape.
    const T0 = 3.0;
    const audio = [
      '-f', 'lavfi', '-i', `anoisesrc=d=${duration}:c=pink:a=0.5:r=44100`,
      '-f', 'lavfi', '-i', `sine=f=55:d=${duration}:r=44100`,
    ];
    const filter = [
      `[1:a]highpass=f=1800,lowpass=f=7000,volume='if(lt(t,${T0}),0,0.9*exp(-(t-${T0})/1.6))':eval=frame,tremolo=f=23:d=0.5[scrape]`,
      `[2:a]volume='if(between(t,${T0},${T0 + 0.5}),1.6*exp(-(t-${T0})*9),0)':eval=frame[thump]`,
      `[scrape][thump]amix=inputs=2:normalize=0,alimiter=limit=0.9[a]`,
    ].join(';');
    const mp4 = path.join(OUT, 'whatif-rubber.mp4');
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'), ...audio,
      '-filter_complex', filter, '-map', '0:v', '-map', '[a]',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', '-shortest', mp4], { stdio: 'inherit' });
    console.log('wrote', mp4, `in ${((Date.now() - start) / 1000).toFixed(0)}s`);
  }
  await browser.close();
  server.close();
})();
