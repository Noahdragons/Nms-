# What works / what doesn't

A running log, updated after every video. Read it before making the next one.

## Pipeline

| What | Status | Notes |
|---|---|---|
| Three.js scene, every frame a pure function of `t` | ✅ works | Frames render in any order; stills for checks are instant. |
| Headless Chromium + SwiftShader rendering | ✅ works | ~0.3–0.5 s per 1080×1920 frame with bloom on 4 CPU cores. |
| Bloom (UnrealBloomPass) | ✅ works | Makes sparks, lamps, the Moon and windows glow. Keep the threshold high (≥0.9) or everything washes out. |
| Piper TTS voice (`en-us-lessac-medium`) | ✅ approved | The owner listened and likes it, so keep this voice. Downloaded from GitHub releases (Hugging Face is blocked here). |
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

## Content lessons

- **Verify every on-screen number and cite where it came from.** Popular figures are often misattributed (the "46%" sun/moon tide figure is AccuWeather's, not NOAA's; NOAA says "about half").
- **Say when science is contested** (the Moon/axial-tilt chaos result is from 1993, and later work softened it).
- **Round honestly:** "~40%" when sources say 41–43%, "~100×" when the ratio ranges 25–150×.

## Ideas not yet tried

- A hook in the first second (a visual question or a surprising number) before the title.
- Sound sync: whooshes on shot cuts, a riser before each fact card.
- Variety of voices; a faster speaking rate for the hook.
- Recurring mascot characters like the reference video's.
- Per-word pop effects on key numbers.
