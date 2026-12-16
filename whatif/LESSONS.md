# What works / what doesn't

A running log, updated after every video. Read it before making the next one.

## Pipeline

| What | Status | Notes |
|---|---|---|
| Three.js scene, every frame a pure function of `t` | ✅ works | Frames render in any order; stills for checks are instant. |
| Headless Chromium + SwiftShader rendering | ✅ works | ~0.3–0.5 s per 1080×1920 frame with bloom on 4 CPU cores. |
| Bloom (UnrealBloomPass) | ✅ works | Makes sparks, lamps, the Moon and windows glow. Keep the threshold high (≥0.9) or everything washes out. |
| Piper TTS voice (`en-us-lessac-medium`) | ✅ works | Downloaded from GitHub releases (Hugging Face is blocked here). Claude can't hear it, so a person must judge the quality. |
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
