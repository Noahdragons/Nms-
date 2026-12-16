# What if… shorts

A vertical (1080×1920) short made entirely from code: a Three.js scene (`scene.js`)
whose every frame is a pure function of time, rendered frame by frame in headless
Chromium and encoded with ffmpeg (`render.cjs`).

```bash
npm install
node render.cjs --stills 1,4.5,9   # quick check frames -> out/still-*.jpg
node render.cjs                    # full video -> out/whatif-rubber.mp4
```

Needs Node, ffmpeg and Playwright's Chromium.

Fact on screen: a passenger tire is ~40% rubber by weight (natural ~14–19% + synthetic
~24–27%), per tire-composition figures cited in US patents (e.g. US 10626275, US 12281221).
