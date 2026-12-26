# What works / what doesn't

A running log, updated after every video. Read it before making the next one.

## Pipeline

| What | Status | Notes |
|---|---|---|
| Three.js scene, every frame a pure function of `t` | ✅ works | Frames render in any order; stills for checks are instant. |
| Headless Chromium + SwiftShader rendering | ✅ works | ~0.3–0.5 s per 1080×1920 frame with bloom on 4 CPU cores. |
| Bloom (UnrealBloomPass) | ✅ works | Makes sparks, lamps, the Moon and windows glow. Keep the threshold high (≥0.9) or everything washes out. |
| Piper TTS voice (`en-us-lessac-medium`) | ❌ rejected | First approved, but after a full video the owner called it "really bad": flat and robotic over 25 s. Kept only as a fallback (`script.json` without a `voice` field). |
| Kokoro TTS (`af_heart`, speed 1.12) | 🧪 current | Far more natural intonation, and it reacts to `!` and `?`. Set it with `"voice": {"engine":"kokoro","name":"af_heart","speed":1.12}` in script.json. Models come from the GitHub release of thewh1teagle/kokoro-onnx. Six voice samples are in out/voice-samples/. |
| Voice-driven timeline | ✅ works | `script.json` → one WAV per line → `timeline.json`. Shots and events key off spoken words, so changing the script re-times the whole video. |
| Word timing | ✅ works | Phrase boundaries snap to real pauses in the audio (silencedetect), and the words in between are interpolated. Piper pauses where it wants, not always at commas: never assume one pause per punctuation mark. |
| Karaoke captions (3 words max, current word yellow) | ✅ works | `*word*` in the script = always highlighted. |
| Music bed ducked under the voice, synthesized SFX, loudnorm −14 LUFS | ✅ works | All generated with ffmpeg, so no licensing issues. |
| Checking frames before the full render | ✅ essential | Every video so far had 4–6 framing bugs that were only visible in stills. Always render ~10 stills across the timeline first. |

## Visual lessons

- **Vertical 9:16 framing wastes the bottom half** if the camera is low and level. Raise the camera and put the horizon around 55–60%, or fill the foreground with something.
- **Put the action in the middle third.** Captions sit at ~64% and cards at the top, so the subject must not hide under either.
- **Small effects disappear.** Sparks and smoke need to be 2–3× bigger than "realistic" to read on a phone.
- **Cube smoke looks like rubble.** Keep it small, light, semi-transparent and short-lived.
- **Big transparent shapes near the camera** (lighthouse beams, "ghost" water planes) read as solid junk. Avoid them, or keep them far away.
- **A "darker" scene still needs something to look at.** A black screen is boring; show what darkness *reveals* (the Milky Way).
- **Show the before/after on one object** (tide markers on a gauge pole) instead of asking the viewer to compare two scenes.
- **The camera can end up inside things** (cars, lamps). Check the camera path against object positions.
- **Lamps near the camera bloom into huge blobs.** Remove or dim them along the camera path.

- **Bloom + a glow sprite blow out close-ups.** A bright object filling the frame needs its own lower brightness and exposure, and no glow sprite.
- **Faces matter.** Blocky heads without eyes read as backs of heads; two eye boxes and a mouth that drops make a reaction shot work.
- **Small light sources in the dark** (a phone screen with a point light) give a dark scene a focal point.
- **3D-to-screen labels must refresh the camera matrix** before projecting (`cam.updateMatrixWorld()`), or they land in the previous frame's position, which is wildly wrong right after a cut.

## Pacing lessons (moon remake)

- **Hook in the first second:** open on the subject in close-up, already doing something wrong (the Moon flickering), with a line that states the stakes ("In three seconds, the Moon disappears").
- **Cut on spoken words:** one shot per countdown number, and the key event (the vanishing) in close-up. 12 cuts in 27 s instead of 4 felt far more alive in the frames.
- **A whoosh on every cut and a crackle under the hook** tie the sound to the edit.
- **Reaction shots** (people's faces) between effect shots make it feel like a story, not a slideshow.

## Lessons from the gold video

- **City scenes need open space for cameras.** Building blocks around a small plaza put most cameras inside walls. Leave a big open square (3 blocks wide), keep aerials above the tallest roof, and check every camera path against building positions.
- **Polished metal reflects the sun as a full-frame glare** when the camera crosses the mirror angle. Orbit on the side away from the sun's reflection and use roughness ≥ 0.35.
- **Side-by-side size comparisons need both objects in frame** in 9:16. Put them close together (≈20 m gap) and use a wider lens (fov ~74).
- **Show growth, don't just state it:** a glowing new layer each "year" plus a ruler made a 12 cm change visible.
- **"Smaller than you think" twists** are cheap to stage and easy to verify (a volume from a mass and a density).
- **Rendering cost:** shadows + an environment map + 3 instanced meshes ≈ 0.8 s per frame (about 9 min for 22 s).

## Content lessons

- **Verify every on-screen number and cite where it came from.** Popular figures are often misattributed (the "46%" sun/moon tide figure is AccuWeather's, not NOAA's; NOAA says "about half").
- **Say when science is contested** (the Moon/axial-tilt chaos result is from 1993, and later work softened it).
- **Round honestly:** "~40%" when sources say 41–43%, "~100×" when the ratio ranges 25–150×.

## Ideas not yet tried

- A hook in the first second (a visual question or a surprising number) before the title.
- Sound sync: whooshes on shot cuts, a riser before each fact card.
- Variety of voices; a faster speaking rate for the hook.

## Script style (gold v2: "sound entertaining, draw the viewer in")
- Open with an action, not a question: "We took every piece of gold ever mined… and melted it into one cube."
- Talk to the viewer: "Quick! Guess how big it is." Then the answer the viewer would give ("A skyscraper? A mountain?") gets its own fast cuts.
- Use a reveal word ("Nope!"), a twist ("But good luck lifting it"), and a deadpan ending ("…grow by a whopping… twelve centimeters").
- Use `...` for dramatic pauses; Kokoro honours them.
- A beat-based music bed (`MUSIC.style:'beat'`) is more energetic than the soft pad.
- Recurring mascot characters like the reference video's.
- Per-word pop effects on key numbers.

## Re-voicing moon + rubber (Kokoro)
- Kokoro rushes "Three. Two. One." into under a second, even with "...". Give each count its own script line with `pauseAfter` ≈ 0.45 s.
- Rubber is now voice-driven too: the vanish moment `T0` is the start of the spoken "Gone!", and every shot is keyed to words.
- A dolly along parked cars mostly catches the gaps between them. A held shot on one car with a clear visual (the red car on bare rims) reads better.
- Check where the subject sits against the fact card (top 25–50 %) and the captions (about 63 %). The subject belongs in the band between them.

## Ants vs humans (and the "9 animation styles" reference video)
- The owner sent a second reference: one tiny story rendered in 9 styles, each from a one-line style prompt (paper cutout, chalkboard, claymation, isometric, collage, low-poly 3D, anime, flat motion, kinetic type). It ends with "Which one would you post? Comment the number."
- Used from it: **kinetic type** in the hook ("EVERY HUMAN · VS · EVERY ANT" slams in word by word) and a **comment prompt** before the reveal ("Comment your guess").
- Still to try: a different art style per video, so the channel isn't always blocky 3D.
- The best premises bust a myth: "ants outweigh humans" is a popular claim, and the data says the opposite (ants ≈ ⅕ of human biomass). A second twist (ants beat all wild birds and mammals) gives the video a final payoff.
- Wide objects like a balance scale don't fit a 9:16 frame head-on. Shoot at a ~40° diagonal so the width foreshortens and the camera can come closer.
- Piles of things landing: sort heap points by height and give each a landing time, so the mound fills bottom-up. A pure-function fall (½gΔt²) keeps frames renderable in any order.

## Tunnel through Earth (first non-3D style: paper cutout)
- Paper cutout is done in SVG, not Three.js: hand-cut polygons (jittered vertices), one `feDropShadow` per paper sheet applied in screen space (filter on an untransformed outer `<g>`, world transform on the inner `<g>`), and a paper-grain canvas with `mix-blend-mode: multiply` on top.
- Scene motion steps at 12 fps (`tq = floor(t*12)/12`) for a stop-motion feel; captions and cards stay smooth at 30 fps.
- SVG renders ~2× faster than the bloom-heavy 3D scenes (about 4 min for 24 s).
- The paper puppet is jointed groups (arms and legs rotate at the shoulder and hip), and it tumbles 180° through the core so it comes out head-up on the other side, where the camera turns the world upside down.
- Match on-screen numbers to the words: the speed counter has to peak when the voice says "eight kilometers per second". Retime the motion curve (here phase = π·u^1.35) instead of the narration.
- Keep the HUD below the captions (top 1400 px) when cards need the top of the frame.

## Style test: kinetic type, anime and isometric
- **Kinetic type** (`billion`): no 3D at all. The DOM words are laid out per page, with a page break after . ? ! …. Each row is sized to fill the width, and numbers and highlights get their own giant rows. A spoken word can map to a display word ("thirty-one" → "31", "thousand" merged). Rendered in 73 s.
- **Anime / cel-shaded** (`water`): a custom toon shader (3 hard light bands, hard specular dot, rim light), back-face ink outlines, an SVG radial speed-line burst on impact words. The procedural Earth texture needs a land threshold around 0.565 or it reads as a desert planet. Fade the rim light near the surface or close-ups go white.
- **Isometric diorama** (`crowd`): an orthographic camera along (1,1,1), pastel cut-away slabs with soil layers, and a CSS gradient behind a transparent canvas. Each tile drops in with a bounce on cuts. A dot texture needs dots of about 5+ px on screen to read as people.
- USGS pages are blocked from this sandbox. I verified the facts through search results instead.
- The comparison plan and metrics sheet are in `STYLE_TEST.md`.

## Comedy format in flat motion (`shrimp`)
- The format comes from the "Helen Keller vs LeBron" reference: a deadpan narrator, corner intros, stacking ✓/✗ sticker pills, rubber stamps (K.O., UNDER REVIEW), then a "real part" science twist and a final record. Rules: use fictional characters, not real celebrities, and the joke is the real science, never a person's disability.
- Flat motion style: SVG shapes with no outlines, springy overshoot (`1 - e^(-d·t)·cos(f·t)`) on stickers and stamps, and a world-group camera with hard cuts between wide and close-up shots.
- Wide framing: put the ring floor right above the captions (`cy = FLOOR - 220/s`) and fill the space below with a foreground crowd silhouette. Otherwise the bottom half is empty mat.
- Stickers go top-left, so the characters on the right stay clear.

## Comic book style (`tardigrade`)
- Two panels stacked (top and bottom, 1000×770) suit a versus format: one character per panel, each reacting to the same round. Full-height splash panels work for the hook and the "real life" beat.
- The narration sits in a yellow caption box in the gutter between the panels (Bangers font, black text, red highlights). It reads as part of the comic and never covers a character.
- The look: 6–10 px ink strokes, flat fills, halftone dot patterns (SVG `<pattern>` rotated 45°) for shading, ray-burst backgrounds, a multiply paper-grain canvas, and panels that slam in (scale 1.18→1, rotate −4°→0, white flash).
- Best gag: a stat bar that breaks out of its panel (the tardigrade's 5,000 Gy bar shoots up through the top panel). Draw it in an unclipped overlay group.

## Pixel art (`light`)
- Draw into a 180×320 canvas and scale it ×6 with CSS `image-rendering: pixelated`. Everything snaps to the 6 px grid automatically. Use a fixed 16-colour palette, and shade with 4×4 Bayer dithering rather than gradients.
- Pixel font text (Press Start 2P at 8 or 16 px): render it to an offscreen canvas, then threshold the alpha so there are no antialiased edges.
- Planets are per-pixel spheres: value-noise continents and a dithered light term.
- The game framing does the "spicing up": a HUD with a running timer, "WORLD 1-2 EARTH" level names, "PRESS START", "MOON CLEARED!", a LOADING bar for 100,000 years, and "CONTINUE? 9…" as the follow prompt.
- New audio in render.cjs: a `chip` music style (square arpeggio, triangle bass) and a `blip` SFX (square wave with a pitch sweep).
- Draw layers in order. In split screens, draw the lower panel first, so things growing in it (future towers) stay under the upper panel.

## Whiteboard doodle (`blackhole`)
- Strokes are SVG paths revealed with `stroke-dasharray = length` and an animated `stroke-dashoffset`. Multi-subpath paths (arrows, stick figures) draw in order automatically.
- Wobble: Catmull-Rom curves through jittered points, and circles that overshoot their start by ~0.35 rad, like a real marker.
- Text is written on by widening a clipPath rect from left to right.
- The hand follows the pen: `getPointAtLength()` mapped through `getCTM()`, which includes camera pans. Between strokes it glides to the next start. For gaps over 1.4 s it leaves the frame.
- One long board with the camera panning sideways per section reads better than erasing.
- Captions: black handwriting font, with a yellow highlighter swipe on the current word.

## Neon / synthwave (`spin`)
- Glow pass: draw the frame to an offscreen canvas, copy it to the screen, then add a half-resolution copy with `filter: blur(9px)` and `'lighter'` compositing. One blur per frame is cheap enough (~0.19 s/frame).
- The backdrop (striped retro sun, mountains, scrolling perspective grid) goes at the very bottom (horizon 1730 px). Captions must stay over dark sky: white neon text on the yellow sun was unreadable.
- Dot globe: fibonacci-sphere points (land dots bigger and pink, water dots cyan). The oceans migrate by switching each dot's state with a per-dot delay. Day/night is a per-dot light factor.
- Glitch on the big beats: copy the frame and redraw random horizontal slices shifted sideways, plus a faint offset copy.
- New `wave` music style in render.cjs: saw bass in 8ths, detuned saw pad, kick and noise clap.

## Blueprint (`elevator`)
- It reuses the whiteboard stroke and write-on engine. The hand is swapped for a CAD crosshair (full-width thin lines, a yellow box and live X/Y coordinates), and there's a fixed drawing frame and title block that updates per sheet ("SHEET 2 OF 6", "SCALE: TRUE").
- Draw one sheet to true scale (Earth R = 55 px → GEO at 6.6 R, counterweight at 16 R) and say so in the title block. That's a credibility hook.
- Blueprint paper: a radial blue gradient plus two SVG grid patterns (24 px and 120 px). Use the hand-lettered Architects Daughter font for notes, Share Tech Mono for dimensions, and yellow for key numbers.
- Keep the title-block fields short: a long sheet title ran into the sheet-number cell.

## Clay / stop-motion (`tiny`)
- Three.js with matte MeshStandardMaterial (roughness 0.82), a procedural fingerprint `bumpMap` (concentric partial ellipses plus noise), warm hemisphere light and a soft-shadow key light.
- Stop-motion feel: every motion uses `tq = floor(t*12)/12`, plus a per-frame "boil" (±1–2% scale and a tiny roll, seeded by the frame number). Captions and labels stay smooth.
- All sets live in one scene, 100 units apart, and the camera hard-cuts between them. Hide every dynamic prop each frame by default: before that, the mouse and umbrella (still at the origin) showed up in the hook set.
- Use `scene.background` per set rather than a backdrop mesh, or looking upward shows black.
- Characters are built from primitives (capsule limbs, sphere head, googly eyes) and read as clay instantly.
- Rendering is slower (~0.45 s/frame with shadows); a 36 s short takes about 9 min.

## Flagship blocky 3D (`jupiter`)
- Hook frame: an over-the-shoulder shot of a recurring character (Dave, red hoodie) facing the giant object. Then a cut to the "normal" version (the small Moon), then a swap with a back-out scale pop, a white flash, camera shake and layered thump + swell + rumble + chime.
- Keep the sightline clear. Tall procedural buildings hid Jupiter until buildings in front of the camera were capped low (an "old town" corridor). Check every camera for occluders in the first stills.
- Real-scale sky objects: put the planet far away (2600 units) with radius = d·tan(angle/2) so on-screen size is true. A first-person blocky hand parented to the camera at a fixed distance, spread to the same angle, shows the size.
- Procedural Jupiter: latitude band table plus fbm turbulence, a swirl around the Great Red Spot, and a ShaderMaterial with terminator and limb darkening. Desaturate the belts, or it reads as candy stripes.
- Tsunami: one displaced plane covers sea and city. Below land, clamp the water to -3 when it's lower than the street, or chop pokes through the roads. Model the crest as a logistic plateau plus a Gaussian bump, with per-vertex foam colours (values >1 so the shadowed face still reads). The wave is lit from behind (Jupiter), so the face is dark: that reads as a wall of water, which is good.
- Underwater beat: when the water height at the camera is above the camera, switch to tight blue fog, a DoubleSide water surface seen from below, and a blue vignette div. Reset that overlay every frame, or it tints later scenes.
- Io's plumes: point-cloud umbrella fountains placed on the limb as seen from the camera (basis built from the view direction), so they silhouette against space. Large additive sprites looked like blurry blobs.
- Orbit diagrams: in portrait the horizontal FOV is narrow (~25° at fov 50), so pull the camera far back for any full-orbit view.

## Comedy #2 in flat motion (`beetle`)
- Reuses the shrimp format (corners, stickers, stamps, the real part, the final record) with Big Tony as the recurring loser. Separate sets (stadium, parking lot, whale field) sit thousands of units apart in one SVG world, and the camera hard-cuts between them.
- The best gag beat is a silent one: a 0.7 s `pauseAfter` on "Tony asks what it eats," then an "IT'S POOP." stamp lands in the silence. Put punchlines in pauses, not over words.
- A rope that tracks the hand: compute the hand's local position from the arm angle, then scale and rotate it by Tony's transform into world space. Do this every frame.
- For a scale gag (Tony vs a blue whale), shrink the character (scale 0.55) and zoom the camera out so the big object fits. At normal scale the whale looked only ~1.4× Tony.
- Define every timing constant used by `window.SFX` at the top level. One defined inside `renderAt` threw a ReferenceError and the page never got ready (60 s timeout).

## Comedy #3, non-animal (`olympics`)
- The same comedy format works for physics. Each planet is a "round" with its own set 4000 px apart, the same high-jump kit, and a ruler. A live "x.x m" tag rides above Tony's head during the jump.
- Physically honest motion: one take-off speed everywhere, and 1 m = 300 px, so the Moon jump really is 6× the Earth jump. Hang time is stretched only where the voice needs it.
- Escalate by breaking the rules of the format: Jupiter has no ground, so Tony sinks behind a foreground cloud layer drawn after him. On the comet the jump never ends: the camera follows for ~2.6 s, then lets him go.
- Stamps sit at top 560 px so they never cover the sticker stack (300–450 px). Hide final-scene props (the podium) until their scene, or they leak into earlier shots at the same coordinates.


## Fact "what if" in blocky 3D (`rings`)
- Draw the ring in the sky shader, not as a mesh. The observer stands on a unit Earth (centre (0,-1,0), north = -z). Ray-plane intersection with the equatorial plane gives a radius, which looks up a band-density function (C/B/A rings, Cassini Division, Encke Gap). Use fwidth to fade fine detail near the horizon. One function and one sun vector (latitude, hour angle, declination) give correct arches, the Earth-shadow notch at night and the sun hidden behind the ring in winter.
- At the equator the plane passes through the eye, so the ring is a line (a Gaussian in dot(dir, axis)). Every plane through the camera projects to a straight line, so the "thin line overhead" reads cleanly.
- Ring gain must stay below ~0.85. At 1.1+ ACES and bloom flatten the whole band into a white smear and the Cassini gap disappears.
- Check the geometry numerically before picking shots: a tiny node script found the hour angles where the winter sun sits behind the B ring (not the Cassini gap) and where the night shadow lands in frame.
- Stars are Points, so they draw over the sky. Dim each star's vertex colour by the ring density along its direction, recomputed only when latitude or ring amount changes.
- Space shots in portrait need distance ~110–135 for a ring that's 2.3× the planet's radius (horizontal FOV is only ~23° at fov 40). The first pass at distance 60 showed just the planet.
- Time travel without a new model: two Earth textures mixed in the shader during a fast backwards spin, a year counter, then an asteroid that breaks into debris points that spread into the ring mesh.

## Comedy #4 in flat motion (`hummingbird`)
- A "what if you had X's body" premise fits the comedy format: each fact becomes a household gag (heart bursting out of his shirt, curtains flapping from panting, a racing wall clock with a snack every quarter turn, frost and icicles in bed for torpor, a shivering timer).
- Counters sell big numbers: 270 burgers drop into 9 stacks while a "BURGERS TODAY" meter counts with them, then the camera zooms out. A BPM meter ramps from 70 to 1,200. Put meters top-right so they never collide with the sticker stack top-left.
- Above ~400 bpm a sine pulse aliases at 30 fps, so switch to a per-frame random scale jitter.
- Props that must sit in front of Tony (couch front, bed blanket, the feeder flower at his mouth) are separate groups appended after him in the SVG. A "drinking" pose needs a visible tube into the mouth. A feeder behind the head didn't read.
- When numbers vary between sources (human-equivalent calories range ~120k–200k), say "around" in the voice-over and name the sources and the spread on the card.

## Flagship fact in blocky 3D (`sunout`)
- A live counter carries a "delay" story: an 8:20 clock (story time mapped onto ~17 s of video) runs from the vanishing to the blackout, so the "nothing happens" stretch still feels tense.
- Show an invisible process with a top-down diagram: an additive plane shader with sunlight glow outside a growing dark radius, a bright edge ring for the last sunlight, and a dashed cyan ring for the gravity change. Earth stays lit until the front reaches it, then leaves on the tangent.
- Portrait diagram framing: the camera tilts from +z, so screen-up is -z. Start Earth's orbit near angle -π/2 so it sits in the upper half, clear of the captions (~64% down).
- Put the sun in the same compass direction as a three-quarter camera behind the character. A camera straight behind a lounge chair only showed the backrest. A camera ~7 m away and 2 m up, with the sun at ~21° elevation, frames both Dave and the sun.
- A body tilted back by -1.05 rad needs its legs at about -0.5 rad (not +1.05) to lie along the chair. Positive values hang the legs straight down through it.
- Moon glow sprites easily read as "the sun is still there" in night shots. Keep the glow small (4× the disc) and away from where the sun was.
- Underwater cutaways need fog (FogExp2) plus a mostly transparent water box with depthWrite off. An opaque water box hid the vent completely.

## Silly blocky 3D (`fold`)
- Escalating-scale gags need separate scenes per scale: millimetres (macro), metres (city), kilometres (space), plus the galaxy. Each gets its own near/far. One scene in metres can't render a 0.1 mm sheet and the Moon.
- A fold schedule (a list of tick times → fold count) drives the meter, the column height (eased in log space between ticks) and a rising blip pitch per fold, all at once.
- Cartoon faces on blocky heads: white eye boxes plus small pupils, brows and a mouth box, set by a `face(P, mode)` helper (neutral, shocked, smug, straining, dizzy). Keep eye whites at ~0xe2e2e2 or bloom makes them glow.
- Position HTML tags only after the camera is set for the frame. Tags placed earlier used the previous frame's camera, so in stills they landed off screen. Queue them and flush after `cam.lookAt`.
- In portrait the horizontal FOV is ~0.56× the vertical one, so a long object (the galaxy strip) must run along the screen's vertical axis.
- Two objects side by side in depth (the column and the skyscraper) overlap unless the camera looks perpendicular to the line between them.
- Drop a world-space tag when a HUD meter already shows the same number. They collided top-right.

## Paper cutout comedy (`trex`)
- Paper cutout suits the comedy format: hand-cut polygons (jittered vertices), Catmull-Rom blobs sampled into cut polygons, layer drop shadows, a grain overlay and a 12 fps stop-motion clock.
- One rig, two looks: `makeRex(parent, bone)` builds the paper T. rex or an X-ray skeleton on the same joint tree. The same `poseRex` drives both, so the "computer model" board reuses the walk cycle, then cracks the shins.
- Plant the feet automatically: compute each leg's vertical reach from its joint angles and lift the body so the lower foot touches the floor. That replaces IK for walk cycles.
- Portrait chase framing: a long predator only fits if the gap is small (head ~250 px behind Tony) and the body runs off-screen left. Keep the ground ~1180 px down so both characters sit above the captions.
- Green alligator icons over a green T. rex disappear. Put icon grids on a cream paper card.
- Parallax: each layer group gets translate(-cX*f), with clouds 0.12, hills 0.35, far trees 0.65, world 1 and foreground tufts 1.25. Hide them all when a screen-space board is up.

## 2D anime (`bolt`)
- Anime in flat SVG beats the earlier 3D toon shader for character work: flat base colour plus a hard shadow shape on one side, a thick ink outline (redraw the outline after the shadow so the edge stays crisp), huge eyes with two white highlights, and blush.
- One head builder serves every shot: expressions are pre-built groups (normal, wide, closed, happy, dizzy, star eyes; smile, o, scream, grin, cough) toggled by `display`, plus a "zapped" spiky hair set. A chibi pose is just body ×0.62 and head ×1.6.
- Impact frames are free: for 2–3 frames set the SVG's CSS filter to `grayscale(1) contrast(3) invert(1)`. Add radial speed lines (thin triangles regenerated with a per-frame seed) and a camera shake.
- Bolts: midpoint displacement (6 levels, displacement ×0.55 per level) plus a few branches, drawn three times (blurred cyan glow, light-blue mid, white core). Reseed every 1/24 s so they flicker.
- "Current flows over the skin" reads instantly as a glowing outline path with a scrolling `stroke-dashoffset` over an X-ray tinted copy of the hero (an `feColorMatrix` filter on the same rig).
- A Lichtenberg figure is a recursive branching tree. Order the segments by distance from the root and reveal them with `stroke-dashoffset` to make it grow.
- Big stamp text over the top of the frame hides whatever sits there (the umbrella the bolt hits). Check what's under each stamp in the stills.

## Flat motion fact journey (`gum`)
- Make the object the hero: a pink gum blob with eyes, arms and props (beard, shades) carries a whole "journey through the body" video and keeps a gross topic cute.
- The blob body is a closed path whose radius wobbles with two sine terms, redrawn each frame. Squash multiplies x and y in opposite directions, and a darker copy offset by (8, 10) gives the flat-motion depth without outlines.
- Moving a character along a winding route: draw the tube as one SVG path, call `getPointAtLength` on a hidden copy, and flip the facing from the direction to a point 4 px ahead.
- Don't put a DOM label on top of an SVG sign that already says the same thing (EXIT showed twice).

## Blocky 3D cross-section (`hole`)
- A voxel cut-away of the crust is one `InstancedMesh` of 1 km cubes (about 2,600 instances) coloured by depth band plus noise. It reads as blocky and renders fast.
- Keep the two scales in separate scenes (metres for Dave and the rig, kilometres for the cross-section) and cut between them. Don't try to zoom from one to the other.
- With strong hemisphere light and ACES, pastel rock goes grey. Drop the hemisphere to ~0.8 and push the band saturation to 0.3–0.4.
- Additive sky features (the aurora) blow out to white under bloom. Keep their added colour under ~0.4.
- A DOM tag anchored just right of a feature clips at the right edge when the camera is off-centre. Shorten the text, drop the font to 34 px, or centre the camera on the feature.
- A "fact versus myth" ending (the "screams from hell" hoax) gives the video a second hook after the science.

## Paper cutout comedy, round two (`banana`)
- Reusing a rig across videos is cheap: Big Tony's helpers and `poseTony` were lifted from `trex` by line ranges. Cut the slice cleanly; a stray tail of the source file (its board setup) redeclared `boardBg` and the page timed out.
- `poseTony` takes `y` and `lean`, so the same puppet can lie on a CT bed (lean 90) without a new rig.
- A "how many bananas" ladder works best as three different pictures (one banana in hand, a pile by a CT scanner, a banana mountain dwarfing a tiny Tony) under one HUD counter, not as a single chart.
- A Geiger counter sells radiation instantly: needle wobble plus "click!" text bursts and a dense run of 2.4 kHz 20 ms blips in the SFX.

## Long-form folk-horror story (`mask`)
- Format studied from reference uploads: a creepy "rule" on the monster in the first 8 s, then a first-person "when I was a kid, at grandma's…" story, an old-paper "legend" section, a real encounter, and a twist sting. Slow pushes and fades instead of hard cuts.
- `render.cjs` gained a `dread` music style: detuned minor drone, sparse out-of-tune music box, faint wind, with echo.
- Flipped rigs: a rotation inside a `scale(-1 1)` group runs the other way, so the woman's forward bend is positive when she faces left.
- A tint rect with `mix-blend-mode:multiply` over the scene turns one street into dusk or night; lamp light drawn after the tint stays bright.
- Lamp-flicker teleport: move the monster only while the lights are out (blackout rect at 0.55 + lamp glows hidden), with a thump when they come back on.
- Scroll panels: keep camera cy at 960 so the paper (y 250-1230) clears the captions; clip close-ups to the paper with a clipPath.

## Folk-horror #2 (`kelpie`)
- Hana is now a recurring narrator; her rig and the grandparent rig are lifted from `mask` by string slicing (helpers, makeGirl, drawCandy).
- Animal rig: a horse with near/far legs (far legs darker and drawn first), a neck group pivoting at the shoulder, and a head group nested in the neck. Lowering the head rotates the neck, so check where the muzzle lands against the other character in stills; it took three passes.
- Water: a reflection via `<use href>` with `scale(1 -1)` about the waterline, then a semi-opaque water rect over the lower legs. The water rect must span the whole width, or its edge reads as a stone block.
- Fog: big ellipses with a 40 px Gaussian blur, drifting at two speeds in front of and behind the actors.

## Quality pass v2 (`yaga`, kelpie remaster)
Self-review against the reference channel, everything was about 6/10:
- Audio: aevalsrc sine drones and noise bursts sounded synthetic; no ambience; the voice was dry; no reverb.
- Look: flat fills, no lighting or depth, a white void ground, static characters.

Fixes, all reusable:
- **Audio engine v2** (`tools/audio.py`, used automatically when a scene sets `window.SCORE` or `window.AMB`):
  - `SCORE = {bpm, key, cues:[{t, mood}]}` is composed to MIDI and rendered with FluidSynth through the FluidR3 GM soundfont. Moods: home, calm, warm, legend, dread, tension, sting, silence, upbeat.
  - `AMB = [{t, end, kind}]` beds: wind, water, night, fire, room, rain.
  - SFX are synthesized foley: impact, whoosh, riser, rumble, buzz, bell, drip, splash, step (dirt/gravel/wood), heartbeat, creak, tick, blip. Old type names still map.
  - Voice: EQ, compression and de-ess. Music and ambience duck under the voice. Synthetic convolution reverb.
  - Highpass on the music and SFX buses (phones can't play sub-bass, and it eats loudness). Target stems: voice −18, music −29, sfx −26, amb −40 dB RMS. Final loudness −14 LUFS.
  - `node render.cjs <scene> --audio` remixes with the existing frames in about 1 minute.
  - Needs `apt-get install fluidsynth fluid-soundfont-gm` and `pip install numpy scipy soundfile pretty_midi`.
- **lib/look.js**:
  - `setupLook` adds bloom, glow, depth-of-field blurs, soft shadows, a soft-light colour grade, a vignette, and moving film grain (call `grainFrame(t)`).
  - `camera(layers)` is a parallax camera with handheld drift and shake.
  - `particles` for snow, embers and dust. `blinking` and `breath` drive character life. `grad()` creates gradients.
- **lib/rigs.js**:
  - `makeHana` (hoodie or winter outfit): gradient shading, blinks, breathing, hair lag, a contact shadow, and cold-breath puffs.
  - Also `makeElder` (babushka) and `makeDog`.
- **Scene craft:**
  - Night snow must be blue-grey, not white; white snow kills contrast under the captions.
  - Never put a hard-edged dark rect behind props; use a blurred ellipse.
  - Captions now use `-webkit-text-stroke` with `paint-order: stroke fill`, like the references.
