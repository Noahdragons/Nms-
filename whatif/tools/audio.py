"""Audio engine v2: orchestral score (MIDI -> FluidSynth GM soundfont), synthesized foley,
ambience beds, voice processing, convolution reverb and voice ducking.

Usage: python3 tools/audio.py <outDir>
Reads <outDir>/cues.json (written by render.cjs) and <outDir>/voice.wav; writes <outDir>/mix.wav.

cues.json: { "D": seconds, "sfx": [...], "score": {...} | null, "amb": [...] }
Scene-side API (window.SCORE / window.AMB / window.SFX) is documented in LESSONS.md.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt, sosfiltfilt

SR = 44100
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
rng = np.random.default_rng(7)


# ---------------------------------------------------------------- helpers
def t_(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def brown(d):
    x = np.cumsum(noise(d)); x -= lp(x, 20, 1); return x / (np.abs(x).max() + 1e-9)
def env_ad(n, a, d): # attack seconds, decay time-constant seconds
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)
def norm(x, peak=1.0): m = np.abs(x).max(); return x * (peak / m) if m > 0 else x
def pan(x, p):  # p in [-1, 1] -> stereo (constant power)
    a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)


# ---------------------------------------------------------------- foley
def s_impact(f=55, big=1.0):
    d = 2.8; t = t_(d)
    f0 = f * 1.8; fr = f + (f0 - f) * np.exp(-t * 18)
    sub = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / (0.55 * big))
    crack = lp(noise(d), 2500) * np.exp(-t / 0.05)
    body = lp(noise(d), 300) * np.exp(-t / 0.4)
    return norm(sub * 0.7 + crack * 0.45 + body * 0.55) * 0.75

def s_whoosh(d=0.6):
    d = max(0.2, d); n = int(d * SR); t = np.arange(n) / SR
    x = noise(d); out = np.zeros(n); seg = 512
    for i in range(0, n, seg):  # moving band-pass
        u = i / n; c = 300 + 2200 * np.sin(np.pi * u) ** 2
        out[i:i + seg] = bp(x[max(0, i - 2048):i + seg], c * 0.6, c * 1.6)[-len(out[i:i + seg]):]
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2.2
    return norm(out * e) * 0.8

def s_riser(d=1.5):  # rising swell that lands at its end
    d = max(0.3, d); t = t_(d); u = t / d
    nz = bp(noise(d), 200, 6000) * u ** 3
    f = 120 * 2 ** (u * 3)
    tone = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR)) * u ** 2.5
    return norm(nz * 0.7 + tone * 0.35) * 0.8

def s_rumble(d=2.0):
    t = t_(d); x = bp(brown(d), 45, 220, 2) * np.sin(np.pi * np.clip(t / d, 0, 1)) * (0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * t))
    return norm(x) * 0.9

def s_buzz(d=0.7):  # electric lamp flicker: 120 Hz hum + crackle
    t = t_(d); hum = sum(np.sin(2 * np.pi * 120 * k * t) / k for k in range(1, 8))
    gate = (rng.random(len(t)) < 0.002).astype(float); gate = np.convolve(gate, np.ones(400), 'same')
    cr = hp(noise(d), 2000) * np.clip(gate, 0, 1)
    flick = (np.sin(2 * np.pi * 9 * t + rng.random() * 6) > -0.2)
    return norm((hum * 0.4 + cr * 0.8) * flick * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.3) * 0.6

def s_bell(f=1318):
    d = 3.0; t = t_(d); x = np.zeros_like(t)
    for r, a, dec in [(1, 1, 1.4), (2.76, 0.5, 0.6), (5.4, 0.25, 0.3), (8.93, 0.12, 0.15)]:
        x += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / dec)
    return norm(x * np.minimum(1, t / 0.002)) * 0.5

def s_drip(f=None):
    f = f or rng.uniform(700, 1300); d = 0.25; t = t_(d)
    fr = f * (1 + 1.5 * (1 - np.exp(-t / 0.012)))
    x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.03)
    return norm(x) * 0.5

def s_splash(d=1.2):
    t = t_(d); x = hp(noise(d), 600) * np.exp(-t / 0.18) * 0.7 + lp(noise(d), 500) * np.exp(-t / 0.3) * 0.6
    for _ in range(14):
        k = int(rng.uniform(0.02, d * 0.8) * SR); s = s_drip(rng.uniform(500, 1600)) * rng.uniform(0.2, 0.6)
        x[k:k + len(s)] += s[:len(x) - k]
    return norm(x) * 0.85

def s_step(kind='dirt'):
    d = 0.22; t = t_(d)
    if kind == 'wood':
        x = lp(noise(d), 900) * np.exp(-t / 0.03) + 0.6 * np.sin(2 * np.pi * 110 * t) * np.exp(-t / 0.05)
    elif kind == 'gravel':
        x = np.zeros_like(t)
        for _ in range(40):
            k = int(rng.uniform(0, 0.12) * SR); g = hp(noise(0.01), 1500) * np.exp(-np.arange(441) / 60)
            x[k:k + 441] += g[:len(x) - k] * rng.uniform(0.3, 1)
        x += lp(noise(d), 300) * np.exp(-t / 0.04) * 0.6
    else:
        x = bp(noise(d), 150, 2500) * np.exp(-t / 0.045) + 0.4 * lp(noise(d), 200) * np.exp(-t / 0.06)
    return norm(x) * 0.5

def s_heartbeat():
    d = 0.8; t = t_(d); x = np.zeros_like(t)
    for off, a in [(0, 1), (0.22, 0.7)]:
        tt = np.clip(t - off, 0, None); x += a * np.sin(2 * np.pi * 48 * tt) * np.exp(-tt / 0.07) * (t >= off)
    return norm(lp(x, 200)) * 0.9

def s_creak(d=1.0):
    t = t_(d); f = 180 + 120 * np.sin(2 * np.pi * 0.7 * t) + 40 * rng.standard_normal(len(t)).cumsum() / np.sqrt(len(t)) * 3
    ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1
    stick = (np.sin(2 * np.pi * 23 * t) > 0.3).astype(float)
    x = bp(saw * (0.6 + 0.4 * stick), 300, 2200)
    return norm(x * np.sin(np.pi * np.clip(t / d, 0, 1))) * 0.5

def s_tick(): t = t_(0.05); return norm(hp(noise(0.05), 3000) * np.exp(-t / 0.004)) * 0.4
def s_blip(f=880, slope=1.5, d=0.12):
    t = t_(d); fr = f * slope ** (t / d); return norm(np.sign(np.sin(2 * np.pi * np.cumsum(fr) / SR)) * np.exp(-t / (d / 2))) * 0.25


def foley(fx):
    ty = fx['type']
    if ty in ('thump', 'impact'): return s_impact(fx.get('f', 55), fx.get('big', 1.0)), 0.9
    if ty == 'whoosh': return s_whoosh(fx.get('dur', 0.6)), 0.8
    if ty in ('swell', 'riser'): return s_riser(fx.get('dur', 1.5)), 0.6
    if ty == 'rumble': return s_rumble(fx.get('dur', 2.0)), 0.9
    if ty in ('crackle', 'buzz'): return s_buzz(fx.get('dur', 0.7)), 0.5
    if ty in ('chime', 'bell'): return s_bell(fx.get('f', 1318)), 0.5
    if ty == 'drip': return s_drip(fx.get('f')), 0.5
    if ty == 'splash': return s_splash(fx.get('dur', 1.2)), 0.9
    if ty in ('scrape', 'step'): return s_step(fx.get('kind', 'dirt')), 0.6
    if ty == 'heartbeat': return s_heartbeat(), 0.9
    if ty == 'creak': return s_creak(fx.get('dur', 1.0)), 0.6
    if ty == 'tick': return s_tick(), 0.4
    if ty == 'blip': return s_blip(fx.get('f', 880), fx.get('slope', 1.5), fx.get('dur', 0.12)), 0.4
    raise ValueError('unknown sfx ' + ty)


# ---------------------------------------------------------------- ambience beds
def amb(kind, d):
    t = t_(d)
    if kind == 'wind':
        g = 0.5 + 0.5 * np.sin(2 * np.pi * 0.09 * t + 1) * np.sin(2 * np.pi * 0.031 * t)
        x = np.stack([bp(noise(d), 200, 1400) * g, bp(noise(d), 220, 1500) * g[::-1]], 1) * 0.5
        return x
    if kind == 'water':
        x = lp(brown(d), 600) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * t)) * 0.5
        x = np.stack([x, np.roll(x, 900)], 1)
        for _ in range(int(d * 1.5)):
            k = int(rng.uniform(0, d - 0.3) * SR); s = pan(s_drip() * rng.uniform(0.1, 0.35), rng.uniform(-0.8, 0.8)); x[k:k + len(s)] += s[:len(x) - k]
        return x
    if kind == 'night':
        x = np.zeros((len(t), 2))
        for c in range(3):
            f = rng.uniform(3800, 5200); rate = rng.uniform(2.5, 4); p = rng.uniform(-0.8, 0.8)
            chirp = np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * rate * t) > 0.6) * (np.sin(2 * np.pi * 40 * t) > 0) * 0.05
            x += pan(chirp, p)
        return x + amb('wind', d) * 0.4
    if kind == 'fire':
        x = lp(brown(d), 400) * 0.3
        for _ in range(int(d * 12)):
            k = int(rng.uniform(0, d - 0.05) * SR); s = hp(noise(0.02), 1500) * np.exp(-np.arange(882) / 80) * rng.uniform(0.1, 0.6); x[k:k + 882] += s[:len(x) - k]
        return np.stack([x, np.roll(x, 300)], 1)
    if kind == 'room':
        x = lp(brown(d), 250) * 0.15; return np.stack([x, x], 1)
    if kind == 'rain':
        x = np.stack([hp(noise(d), 1200) * 0.3, hp(noise(d), 1200) * 0.3], 1)
        return x
    raise ValueError('unknown amb ' + kind)


# ---------------------------------------------------------------- score (MIDI)
import pretty_midi as pm

KEYS = {'Am': 57, 'Dm': 62, 'Em': 52, 'Cm': 60, 'Gm': 55, 'C': 60, 'G': 55, 'D': 62, 'F': 53}
PROG_MINOR = [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [7, 11, 14]]       # i VI iv V
PROG_MAJOR = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]]       # I vi IV V
MINOR = [0, 2, 3, 5, 7, 8, 10]; MAJOR = [0, 2, 4, 5, 7, 9, 11]

def compose(score, D):
    bpm = score.get('bpm', 70); beat = 60 / bpm; bar = beat * 4
    key = score.get('key', 'Am'); root = KEYS[key]; major = not key.endswith('m')
    prog = PROG_MAJOR if major else PROG_MINOR; scale = MAJOR if major else MINOR
    m = pm.PrettyMIDI(initial_tempo=bpm)
    ins = {}
    def I(name, prog_no, drum=False):
        if name not in ins: ins[name] = pm.Instrument(program=prog_no, is_drum=drum, name=name); m.instruments.append(ins[name])
        return ins[name]
    def note(name, prog_no, pitch, s, e, v):
        if e <= s or s >= D: return
        I(name, prog_no).notes.append(pm.Note(velocity=int(max(1, min(127, v))), pitch=int(pitch), start=float(s), end=float(min(e, D))))
    cues = sorted(score['cues'], key=lambda c: c['t'])
    for ci, c in enumerate(cues):
        a = c['t']; b = cues[ci + 1]['t'] if ci + 1 < len(cues) else D
        mood = c['mood']; vel = c.get('vel', 1.0)
        if mood == 'sting':
            note('hit', 55, root - 12, a, a + 1.5, 120 * vel); note('hit', 55, root, a, a + 1.5, 120 * vel)
            note('timp', 47, root - 24, a, a + 2.5, 127 * vel)
            for p in [root - 24, root - 23, root - 18, root - 13]: note('pno', 0, p, a, a + 3.5, 115 * vel)
            for p in [root + 12, root + 13, root + 18]: note('trem', 44, p, a, a + 2.5, 90 * vel)
            continue
        if mood == 'silence': continue
        nb = max(1, int(np.ceil((b - a) / bar)))
        for k in range(nb):
            s = a + k * bar; e = min(b, s + bar)
            if s >= b - 0.05: break
            ch = [root + x for x in prog[(k + c.get('offset', 0)) % 4]]
            if mood in ('calm', 'warm', 'legend', 'home'):
                for p in ch: note('str', 48, p - 12, s, e + 0.2, 52 * vel)
                note('bass', 43 if mood == 'legend' else 32, ch[0] - 24, s, e, 60 * vel)
                if mood == 'legend':
                    for p in ch: note('choir', 52, p, s, e, 48 * vel)
                    for j in range(8): note('harp', 46, ch[j % 3] + 12 * (j // 3), s + j * beat / 2, s + j * beat / 2 + beat * 2, 64 * vel)
                if mood in ('calm', 'home'):
                    for j in range(4):
                        if rng.random() < 0.7:
                            p = root + 12 + scale[int(rng.integers(0, 7))] + (0 if j % 2 else 12 * (rng.random() < 0.3))
                            note('box', 10, p, s + j * beat, s + j * beat + beat * 1.5, 70 * vel)
                if mood == 'warm':
                    for j, p in enumerate(ch): note('pno', 0, p, s + j * beat * 0.5, e, 58 * vel)
                    note('cel', 8, ch[2] + 12, s + beat * 2, s + beat * 3.5, 50 * vel)
            elif mood in ('dread', 'tension'):
                rise = (s - a) / max(1, b - a)
                pedal = root - 24
                note('bass', 43, pedal, s, e, 70 * vel); note('trem', 44, pedal + 12, s, e, (55 + 30 * rise) * vel)
                if mood == 'tension':
                    for p in [root, root + 1]: note('trem', 44, p + int(rise * 5), s, e, (60 + 40 * rise) * vel)
                    hb = 4 if rise < 0.5 else 8
                    for j in range(hb): note('timp', 47, root - 24, s + j * bar / hb, s + j * bar / hb + 0.3, (55 + 40 * rise) * vel)
                else:
                    note('pad', 89, root - 12, s, e, 50 * vel); note('pad', 89, root - 9, s, e, 40 * vel)
                    if k % 2 == 0: note('box', 10, root + 24 + scale[int(rng.integers(0, 7))], s + beat, s + beat * 3, 55 * vel)
            elif mood == 'upbeat':
                for j in range(4): note('pno', 0, ch[j % 3] + 12, s + j * beat, s + j * beat + beat * 0.9, 80 * vel)
                note('bass', 33, ch[0] - 24, s, s + beat * 2, 90 * vel); note('bass', 33, ch[0] - 24, s + beat * 2, s + beat * 4, 85 * vel)
                for p in ch: note('str', 48, p, s, e, 55 * vel)
                drum = I('drums', 0, True)
                for j in range(8):
                    if j % 4 == 0: drum.notes.append(pm.Note(100, 36, s + j * beat / 2, s + j * beat / 2 + 0.1))
                    if j % 4 == 2: drum.notes.append(pm.Note(90, 38, s + j * beat / 2, s + j * beat / 2 + 0.1))
                    drum.notes.append(pm.Note(60, 42, s + j * beat / 2, s + j * beat / 2 + 0.05))
    tmp = tempfile.mkdtemp()
    mid = os.path.join(tmp, 'score.mid'); wav = os.path.join(tmp, 'score.wav')
    m.write(mid)
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.7', '-R', '0', '-C', '0', '-F', wav, '-r', str(SR), SF2, mid], check=True, stdout=subprocess.DEVNULL)
    x, sr = sf.read(wav, always_2d=True)
    out = np.zeros((int(D * SR), 2)); n = min(len(out), len(x)); out[:n] = x[:n]
    fade = int(2.0 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return out


# ---------------------------------------------------------------- reverb / dynamics
def make_ir(decay=2.2, pre=0.012, damp=6000):
    n = int(decay * SR)
    t = np.arange(n) / SR
    ir = np.stack([noise(decay), noise(decay)], 1) * np.exp(-t / (decay / 6.9))[:, None]
    ir = np.stack([lp(ir[:, 0], damp), lp(ir[:, 1], damp)], 1)
    ir = np.concatenate([np.zeros((int(pre * SR), 2)), ir])
    return ir / np.sqrt((ir ** 2).sum())

def reverb(x, ir, wet):
    y = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1)
    return x + wet * y

def envelope(x, att=0.03, rel=0.4):
    a = np.abs(x).mean(1) if x.ndim == 2 else np.abs(x)
    hop = 256; frames = a[: len(a) // hop * hop].reshape(-1, hop).max(1)
    e = np.zeros_like(frames); ca, cr = np.exp(-hop / SR / att), np.exp(-hop / SR / rel)
    for i in range(1, len(frames)):
        c = ca if frames[i] > e[i - 1] else cr; e[i] = c * e[i - 1] + (1 - c) * frames[i]
    e = np.repeat(e, hop); e = np.pad(e, (0, len(a) - len(e)), 'edge')
    return e / (e.max() + 1e-9)

def ffmpeg_filter(x, chain):
    tmp = tempfile.mkdtemp(); i = os.path.join(tmp, 'i.wav'); o = os.path.join(tmp, 'o.wav')
    sf.write(i, x, SR, subtype='FLOAT')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', i, '-af', chain, '-ar', str(SR), o], check=True)
    y, _ = sf.read(o, always_2d=True); return y


# ---------------------------------------------------------------- main
def main(outDir):
    cues = json.load(open(os.path.join(outDir, 'cues.json')))
    D = cues['D']; N = int(D * SR)
    sfxbus = np.zeros((N, 2)); ambbus = np.zeros((N, 2)); mus = np.zeros((N, 2)); vo = np.zeros((N, 2))
    for i, fx in enumerate(cues.get('sfx', [])):
        s, base = foley(fx)
        g = base * fx.get('gain', 1.0) * cues.get('sfxGain', 1.0)
        st = pan(s * g, fx.get('pan', rng.uniform(-0.25, 0.25)))
        k = int(fx['t'] * SR)
        if fx['type'] in ('swell', 'riser'): k -= len(s)  # risers land on t
        if k < 0: st = st[-k:]; k = 0
        n = min(len(st), N - k)
        if n > 0: sfxbus[k:k + n] += st[:n]
    for a in cues.get('amb', []):
        s0, e0 = int(a['t'] * SR), int(min(D, a.get('end', D)) * SR)
        if e0 <= s0: continue
        x = amb(a['kind'], (e0 - s0) / SR) * a.get('gain', 1.0) * 0.5
        f = min(int(a.get('fade', 1.0) * SR), len(x) // 2)
        if f > 0: x[:f] *= np.linspace(0, 1, f)[:, None]; x[-f:] *= np.linspace(1, 0, f)[:, None]
        ambbus[s0:s0 + len(x)] += x[:N - s0]
    if cues.get('score'):
        mus = compose(cues['score'], D) * cues['score'].get('gain', 1.0)
    vpath = os.path.join(outDir, 'voice.wav')
    if os.path.exists(vpath) and cues.get('voice', True):
        v, sr = sf.read(vpath, always_2d=True)
        if sr != SR: v = ffmpeg_filter(v, f'aresample={SR}')
        v = v[:, :1].repeat(2, 1) if v.shape[1] == 1 else v
        v = ffmpeg_filter(v, 'highpass=f=85,equalizer=f=250:t=q:w=1:g=-2.5,equalizer=f=3200:t=q:w=1.2:g=2.5,equalizer=f=9000:t=h:w=1:g=1.5,'
                             'acompressor=threshold=-20dB:ratio=3:attack=4:release=90:makeup=3,deesser=i=0.4')
        n = min(N, len(v)); vo[:n] = v[:n]
    ir = make_ir(cues.get('room', 2.4))
    mus = reverb(mus, ir, 0.35)
    sfxbus = reverb(sfxbus, ir, 0.28)
    vo = reverb(vo, make_ir(0.6, 0.005, 7000), 0.08)
    duck = 1 - 0.6 * envelope(vo)
    duck = np.clip(duck, 0.35, 1)[:, None]
    def rms(x): return np.sqrt((x ** 2).mean()) + 1e-9
    if vo.any():
        ref = rms(vo[np.abs(vo).sum(1) > 1e-3])
        mus *= (ref * 0.42) / rms(mus) if mus.any() else 1
        ambbus *= (ref * 0.2) / rms(ambbus) if ambbus.any() else 1
    def hp2(x, f): return np.stack([hp(x[:, 0], f, 4), hp(x[:, 1], f, 4)], 1)
    mus = hp2(mus, 60); sfxbus = hp2(sfxbus, 38); ambbus = hp2(ambbus, 50)
    for nm, x in [('voice', vo), ('music', mus * duck), ('amb', ambbus * duck), ('sfx', sfxbus)]:
        print(f'  {nm:6s} rms {20 * np.log10(rms(x)):6.1f} dB   peak {np.abs(x).max():.2f}')
    mix = vo + mus * duck * cues.get('musicGain', 1.0) + ambbus * duck * cues.get('ambGain', 1.0) + sfxbus
    mix = ffmpeg_filter(mix, 'alimiter=limit=0.95:attack=3:release=60,loudnorm=I=-14:TP=-1.5:LRA=11')
    sf.write(os.path.join(outDir, 'mix.wav'), mix[:N], SR, subtype='PCM_16')
    print('wrote', os.path.join(outDir, 'mix.wav'))

if __name__ == '__main__':
    main(sys.argv[1])
