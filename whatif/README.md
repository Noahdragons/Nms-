# What if… shorts

Vertical (1080×1920) shorts made entirely from code: a Three.js scene whose every
frame is a pure function of time, narrated with a local TTS voice, rendered frame by
frame in headless Chromium and encoded with ffmpeg.

```bash
npm install
pip install piper-tts kokoro-onnx soundfile
mkdir -p voices && curl -L https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-lessac-medium.tar.gz | tar xz -C voices
# Kokoro (default voice, more natural)
for f in kokoro-v1.0.onnx voices-v1.0.bin; do curl -L -o voices/$f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f; done

node render.cjs moon --stills 1,9,15   # quick check frames -> out/moon/still-*.jpg
node render.cjs moon                   # full video -> out/moon/moon.mp4
```

Needs Node, Python, ffmpeg and Playwright's Chromium.

## Layout

- `scenes/<name>/scene.html`, `scene.js`: the scene. It exposes `window.renderAt(t)`, `DURATION`, `SFX` and `MUSIC`.
- `scenes/<name>/script.json`: optional narration lines. Wrap words in `*stars*` to highlight them in captions.
- `lib/`: shared caption, overlay and style code.
- `render.cjs`: narration → timeline → frames → sound mix → MP4.
- `LESSONS.md`: what has and hasn't worked so far. Read it before making the next video.

## Videos

| Scene | Facts and sources |
|---|---|
| `rubber` | A passenger tire is ~40% rubber by weight (natural ~14–19% + synthetic ~24–27%), per US patents citing industry data (US 10626275, US 12281221). Brake hoses and caliper seals are rubber too. |
| `moon` | The Sun's tidal pull is about half the Moon's (NOAA Ocean Service). A full Moon gives ~0.05–0.3 lux vs ~0.002 lux of starlight (reference illuminance tables). Without the Moon, the axial tilt could swing chaotically (Laskar et al., Nature 1993; debated since). |
| `gold` | ~219,900 t of gold mined in history (World Gold Council). Density 19.32 t/m³ → ~22.5 m cube. Eiffel Tower 10,100 t (toureiffel.paris). ~3,660 t mined in 2024 (World Gold Council) → ~12.5 cm/year of growth. |
| `ants` | ~20 quadrillion ants weighing ~12 Mt of carbon, more than all wild birds and mammals combined and ~20% of human biomass (Schultheiss et al., PNAS 2022). Humans ≈ 60 Mt of carbon (Bar-On et al., PNAS 2018). 20 quadrillion ÷ 8.1 billion people ≈ 2.5 million ants per person. |
| `tunnel` | Falling through a pole-to-pole tunnel takes 38 min 11 s through the real, layered Earth (42 min 12 s if density were uniform); top speed over 8 km/s (Klotz, Am. J. Phys. 83, 231, 2015). Inner core ≈ 5,200–6,000 °C (National Geographic; Live Science). |
| `billion` | Arithmetic: 10⁶ s = 11.6 days, 10⁹ s = 31.7 years, 10¹² s ≈ 31,700 years (365.25-day years). Woolly mammoths survived until ~4,000 years ago on Wrangel Island. |
| `water` | All of Earth's water ≈ 1.386 billion km³ → a ball ~1,385 km wide (USGS Water Science School). Moon diameter 3,474 km. Lakes and rivers ≈ 93,113 km³ → a ball ~56 km wide (USGS sphere graphic; diameter = ∛(6V/π)). |
| `crowd` | 8.2 billion people (UN World Population Prospects 2024) × ¼ m² each (4 people/m², G. Keith Still's crowd-density scale) ≈ 2,050 km² → a square ~45 km wide. Tokyo Metropolis: 2,194 km² (Tokyo Metropolitan Government). |
| `shrimp` | Mantis shrimp strike ~23 m/s with ~10,000 g acceleration; the collapsing cavitation bubble hits the target a second time (Patek, Korff & Caldwell, *Nature* 2004; Patek & Caldwell, *J. Exp. Biol.* 2005). Elite boxer max punch ~9 m/s (Piorkowski et al. 2011). "Big Tony" is fictional. |
| `tardigrade` | Unprotected humans in vacuum stay conscious ~10–15 s (NASA 1965 vacuum-chamber suit leak). Tardigrade *M. tardigradum* LD50 ≈ 5,000 Gy gamma vs ~4–5 Gy for humans (Horikawa et al. 2006). Tuns survive a few minutes near −272 °C (Becquerel 1950). Dried tardigrades flew outside ESA's FOTON-M3 capsule in Sept 2007 and some survived vacuum + UV (Jönsson et al., *Current Biology* 2008). "Commander Dave" is fictional. |
| `light` | Speed of light 299,792 km/s; Earth's circumference ~40,075 km → ~7.5 laps per second. Moon ~384,400 km (~1.3 light-seconds). Sun ~8 min 20 s. Proxima Centauri ~4.2 light-years. Milky Way ~100,000 light-years across. Time dilation: near light speed a traveller's clock runs slow, so a galaxy crossing can take only years of their own time. |
| `blackhole` | A stellar-mass black hole's event horizon is tens of km across (~3 km radius per solar mass), and its tidal forces cause spaghettification before you reach it. Sagittarius A* is ~4 million solar masses (Event Horizon Telescope 2022); at its horizon the tidal stretch across a person is ~0.001 m/s², so you feel nothing. A distant observer sees an infalling object slow, freeze and redshift/fade at the horizon. Inside, the singularity lies in every future direction. |
| `spin` | Earth's surface at the equator moves ~1,670 km/h; an airliner cruises ~900 km/h; the speed of sound is ~1,235 km/h at sea level (→ Mach ~1.35). Without spin the oceans would migrate to the poles and an equatorial megacontinent would emerge (Witold Fraczek, Esri ArcUser 2010). A non-spinning Earth's solar day equals one year. Day length grows ~1.7–2.3 ms per century from tidal braking (observed ~1.8 ms). The Sun has ~5 billion years left. |
| `elevator` | Geostationary orbit 35,786 km up (orbital period = one sidereal day). Obayashi Corp.'s concept: 96,000 km carbon-nanotube cable, counterweight, 200 km/h climbers, ~7.5 days to the GEO station, target 2050 (Obayashi; Japan Times 2012). Tsiolkovsky proposed a tower to geostationary height in 1895 after seeing the Eiffel Tower. Steel's self-supporting length is far too short; no material has yet been made long and strong enough. |
| `tiny` | J.B.S. Haldane, "On Being the Right Size" (Harper's, 1926): a mouse dropped down a thousand-yard mine shaft "gets a slight shock and walks away"; surface tension is as dangerous to an insect as gravity to a mammal. At ant scale (~1/500 of a person, ~0.5 mg) a 2 mm raindrop (~4 mg) outweighs you; mosquitoes survive drops much heavier than themselves (Dickerson et al., PNAS 2012). Small mammals lose heat fast; pygmy shrews eat roughly their body weight or more daily (Open University; NWF). |
| `jupiter` | Jupiter radius 69,911 km vs Moon 1,737 km (~40×); at the Moon's 384,400 km it would span ~20.6° of sky, about an outstretched hand. Brightness ≈ area ratio (~1,620) × albedo ratio (0.538/0.12) ≈ 7,000× a full Moon → ~1,000–1,800 lux, like an overcast day. Mass 1.898×10²⁷ kg vs Moon 7.34×10²² kg (~25,800×); tidal force ∝ M/d³ at the same distance. Earth (Roche limit ~106,000 km here) would survive, but orbit Jupiter in ~1.5 days (Kepler's 3rd law). Io orbits at ~421,700 km and has 400+ active volcanoes from tidal heating (NASA fact sheets; NASA Solar System Exploration). |
| `beetle` | The strongest *Onthophagus taurus* dung beetle pulled 1,141× its body weight, and poorly fed beetles were much weaker (Knell & Simmons, Proc. R. Soc. B 2010; Queen Mary University of London press release). Big Tony is fictional: 250 lb ≈ 113 kg × 1,141 ≈ 129 tonnes, in the range of an adult blue whale (~100–150 t). |
| `olympics` | Surface gravity relative to Earth: Moon 0.165, Mars 0.38, Jupiter 2.53 (at the 1-bar cloud level; Jupiter has no solid surface) (NASA planetary fact sheets). With the same take-off speed (~3.1 m/s for a 0.5 m standing jump), jump height scales as 1/g: Moon ~3 m, Mars ~1.3 m, Jupiter ~0.2 m. 250 lb × 2.53 ≈ 633 lb. Comet 67P's escape speed is ~0.5 m/s. ESA's Philae lander (12 Nov 2014) rebounded at ~0.38 m/s, rose ~1 km and touched down again ~2 h later (ESA; Space.com; NPR). |
| `rings` | Ring proportions follow Saturn's main rings: C ring from ~1.24, B ring ~1.53–1.95, Cassini Division, A ring to ~2.27 planet radii; the main rings are ~270,000 km across and typically ~10 m thick (NASA Science, "Saturn: Facts"). Sky views are computed geometry (ring in the equatorial plane, real latitude, season and hour angle), so the equator line, the 30°N arch, Earth's shadow on the ring at night and the winter ring shadow fall where they would. Earth's possible ring ~466 million years ago: Tomkins, Martin & Cawood, *Earth and Planetary Science Letters* (2024). All 21 known impact craters from that time lie within 30° of the equator of the time. It's a hypothesis that other scientists still debate (Eos; Smithsonian). |
| `hummingbird` | A hummingbird's energy use scaled to a person is ~150,000+ calories a day (Johns Hopkins Medicine; Audubon gives ~155,000; estimates range ~120,000–200,000). At ~550 calories per fast-food burger that's ~270 burgers. Daytime heart rate ~1,200 beats/min, falling to ~40 in torpor (Andes hummingbird study, Smithsonian). ~250 breaths/min at rest. Male ruby-throated hummingbirds drink nectar every 15–20 min in breeding season. Torpor slows metabolism by up to 95%, and rewarming can take up to 30 min (University of Toronto). |
| `sunout` | Sunlight takes ~8 min 20 s to reach Earth (NASA). Changes in gravity also travel at light speed (LIGO/Virgo 2017: gravitational waves and light from one neutron-star merger arrived ~2 s apart after 130 million years), so Earth keeps orbiting for ~8 min 20 s, then flies off along a tangent at ~30 km/s (NASA). Average surface below 0°F within a week and ~−100°F after a year; photosynthesis stops, most plants die in weeks, and big trees could last decades (Popular Science; Caltech). The ocean surface freezes, but the ice insulates the water below, and deep water near hydrothermal vents could stay liquid a long time (Live Science). |
| `fold` | Paper ≈ 0.1 mm; each fold doubles it: 0.1 mm × 2ⁿ gives 15 folds ≈ 3.3 m, 20 ≈ 105 m, 23 ≈ 839 m (tallest skyscraper 828 m), 30 ≈ 107 km (space ≈ 100 km), 32 ≈ 429 km (ISS ≈ 400–420 km, NASA), 42 ≈ 440,000 km (Moon averages 384,400 km, NASA). Single-direction folding needs length L = πt/6·(2ⁿ+4)(2ⁿ−1) (Gallivan, 2002): ~1×10²¹ m ≈ 107,000 light-years for n = 42 (Milky Way ≈ 100,000 ly across). Record: 12 folds of one piece of paper, 27 Jan 2002, Pomona CA, ~4,000 ft (1.2 km) long (Guinness World Records). |
| `trex` | A 2017 multibody model (Sellers et al., PeerJ; University of Manchester) found running gaits would overload an adult T. rex's leg bones, limiting it to walking speeds of ~5 m/s (~11 mph, 18 km/h; CBC/Reuters). Forward-facing eyes, ~55° binocular field like birds of prey, acuity possibly up to 13× human as a best case (K. Stevens, J. Vertebrate Paleontology 2006). Bite 35,000–57,000 N at the back teeth, ~10× a modern alligator, likely the strongest of any land animal (Bates & Falkingham, Biology Letters 2012). |
