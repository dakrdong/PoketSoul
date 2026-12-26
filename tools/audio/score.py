"""Compose and render the music. Run: python3 tools/audio/score.py
The default arrangement uses local Sound masters and two scored endings.
Use --handheld or --orchestral for the older arrangements."""
import os, re
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
from synth import *
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'sounds')
os.makedirs(OUT, exist_ok=True)
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def hz(name):
    m = re.match(r'([A-G])([b#]?)(-?\d)', name)
    return 440 * 2 ** ((STEP[m[1]] + {'b': -1, '#': 1, '': 0}[m[2]] + 12 * (int(m[3]) + 1) - 69) / 12)
def vib(f, d, rate=5.2, depth=.0045, delay=.25):
    t = t_(d); return f * (1 + depth * np.clip((t - delay) / .5, 0, 1) * np.sin(2 * np.pi * rate * t + rng.random() * 6))

@lru_cache(None)
def strings(p, d, soft=.09, bright=2600):
    f = hz(p); x = sum(saw(vib(f, d), d, c) for c in (-9, -3, 4, 10))
    return low(x, min(bright, f * 11)) * adsr(len(x), soft, min(.35, d * .4)) * .35
@lru_cache(None)
def stab(p, d=.24):
    f = hz(p); x = saw(f, d, -6) + saw(f, d, 6) + .7 * saw(f / 2, d)
    return low(x, min(3000, 700 + f * 5)) * env(len(x), .008, curve=3.2) * .5
@lru_cache(None)
def horn(p, d):
    f = hz(p); g = vib(f, d, 4.7, .004, .4); x = saw(g, d, -4) + saw(g, d, 5)
    n = len(x); a = adsr(n, .11, min(.4, d * .4))
    return (low(x, min(1100, f * 4)) * (1 - .45 * a) + low(x, min(2600, f * 8)) * .45 * a) * a * .55
@lru_cache(None)
def choir(p, d, vowel='a', soft=.45):
    f = hz(p); x = sum(saw(vib(f, d, 4.6 + i * .37, .006, .1), d, c) for i, c in enumerate((-13, -5, 3, 12)))
    air = noise(d) * .12; y = 0
    for c, g in {'a': ((720, 1), (1150, .6), (2700, .22)), 'o': ((430, 1), (820, .5), (2500, .10))}[vowel]:
        y = y + g * band(x + air, c * .82, c * 1.2, 1)
    return y * adsr(len(x), min(soft, d * .45), min(.8, d * .5)) * .55
@lru_cache(None)
def bell(p, d=3.5):
    f = hz(p); t = t_(d)
    return sum(g * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, g, k in ((1, 1, 1.2), (2.0, .5, 1.9), (2.76, .4, 2.6), (5.4, .16, 5), (.5, .5, .9))) * env(len(t), .002, curve=1) * .5
@lru_cache(None)
def pluck(p, d=1.6):
    f = hz(p); t = t_(d); return sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.2 + k * 1.5)) / k ** 1.3 for k in range(1, 9)) * env(len(t), .003, curve=1) * .5
@lru_cache(None)
def drum(kind):
    if kind == 'big': return drive(sweep(104, 38, .9, .35) * env(round(.9 * SR), .001, curve=5), 1.7) + low(noise(.9), 420) * env(round(.9 * SR), .001, curve=16) * 2
    if kind == 'mid': return drive(sweep(190, 88, .42, .4) * env(round(.42 * SR), .001, curve=6), 1.5) * .8 + band(noise(.42), 200, 1400) * env(round(.42 * SR), .001, curve=18)
    if kind == 'rim': return band(noise(.12), 900, 4200) * env(round(.12 * SR), .0005, curve=9) * .9
    if kind == 'iron': return sum(np.sin(2 * np.pi * f * t_(.9)) * np.exp(-t_(.9) * k) for f, k in ((523, 7), (811, 9), (1333, 12), (2140, 15))) * .28 + band(noise(.9), 2500, 9000) * env(round(.9 * SR), .0005, curve=14) * .5
    if kind == 'swell': return band(noise(2.0), 2200, 11000) * np.linspace(0, 1, 2 * SR) ** 3 * .7
    return band(noise(1.8), 1800, 12000) * env(round(1.8 * SR), .002, curve=6) * .8  # wash

class Mix:
    def __init__(self, seconds): self.n = int(seconds * SR); self.bus = {}
    def add(self, at, x, gain=1.0, pan=0.0, bus='hall'):
        b = self.bus.setdefault(bus, np.zeros((2, self.n + 8 * SR))); i = int(at * SR); x = x[:b.shape[1] - i]
        b[0, i:i + len(x)] += x * gain * np.cos((pan + 1) * np.pi / 4); b[1, i:i + len(x)] += x * gain * np.sin((pan + 1) * np.pi / 4)
    def render(self, loop=True, wet=.34, size=2.6):
        out = 0
        for name, b in self.bus.items():
            k = {'hall': wet, 'drum': wet * .55, 'dry': .06}[name]; w = []
            for c in range(2):
                ir = low(noise(size), 4200 if name == 'hall' else 2400) * np.exp(-np.linspace(0, 6.5, int(size * SR)))
                ir[:int(.012 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2)); w.append(b[c] + k * fftconvolve(b[c], ir)[:b.shape[1]])
            out = out + np.array(w)
        if not loop: return out
        y = out[:, :self.n].copy(); tail = out[:, self.n:]; y[:, :tail.shape[1]] += tail[:, :self.n]; return y

def squeeze(x, threshold=.32, ratio=2.6):
    """Slow, linked compression, followed by a soft ceiling."""
    # Tilt towards the middle so the theme survives small speakers. An FFT
    # gain is circular, like the loop itself.
    f = np.fft.rfftfreq(x.shape[1], 1 / SR); g = np.where(f < 34, 0, .62 + .38 / (1 + (130 / np.maximum(f, 1)) ** 4)) * (1 + 1.5 / (1 + (1100 / np.maximum(f, 1)) ** 2))
    x = np.fft.irfft(np.fft.rfft(x) * g, x.shape[1])
    x = x / np.abs(x).max(); k = int(.05 * SR)
    # Wrap the detector so a loop keeps the same gain at its seam.
    e = np.sqrt(np.convolve(np.pad((x ** 2).mean(0), k, 'wrap'), np.hanning(2 * k + 1) / k, 'valid'))
    x = x * np.minimum(1, (e / threshold + 1e-9) ** (1 / ratio - 1)); x /= np.abs(x).max(); return np.tanh(1.5 * x)

BEAT = .5
CHORD = {'Dm': ('D', 'F', 'A'), 'Bb': ('Bb', 'D', 'F'), 'Gm': ('G', 'Bb', 'D'), 'Eb': ('Eb', 'G', 'Bb'), 'A': ('A', 'C#', 'E'), 'Cm': ('C', 'Eb', 'G'), 'F': ('F', 'A', 'C'), 'Asus': ('A', 'D', 'E')}
def octave(note, o): return note + str(o)
def pad(m, at, chord, d, kind=choir, gain=.3, base=3, **kw):
    for i, n in enumerate(CHORD[chord]):
        o = base + (1 if STEP[n[0]] < STEP[CHORD[chord][0][0]] else 0)
        m.add(at, kind(octave(n, o), d, **kw), gain, (-.55, .1, .6)[i])

def battle():
    """Phase one. 32 bars, patient and heavy."""
    bars = 'Dm Dm Bb Bb Gm Gm A A Dm Dm Eb Eb Bb Gm Asus A Gm Gm Dm Dm Eb Eb Bb A Dm Bb Gm Eb Cm Gm Asus A'.split(); m = Mix(len(bars) * 4 * BEAT)
    line = (0, 0, 7, 0, 3, 0, 8, 7)
    for b, c in enumerate(bars):
        at = b * 2.0; root = CHORD[c][0]; third, fifth = CHORD[c][1:]
        figure = [root, root, fifth, root, third, root, fifth, third]
        for i, n in enumerate(figure):
            m.add(at + i * .25, stab(octave(n, 2 if not (n != root and STEP[n[0]] < STEP[root[0]]) else 3)), (.52 if i in (0, 3, 6) else .30), -.35)
            if b >= 16 and i % 2: m.add(at + i * .25, stab(octave(fifth, 3)), .17, .45)
        m.add(at, strings(octave(root, 1), 2.0, .03, 700), .62, 0, 'dry')
        if b >= 8 or b % 2 == 0: pad(m, at, c, 2.0 if b >= 8 else 4.0, choir, .30 if b >= 16 else .22, 3, vowel='a' if b >= 16 else 'o')
        for i, k, g in ((0, 'big', 1.0), (1.5, 'big', .62), (3, 'big', .78)): m.add(at + i * BEAT, drum(k), g, 0, 'drum')
        for i, g in ((1, .34), (2, .5), (2.5, .28), (3.5, .44)):
            if b >= 4: m.add(at + i * BEAT, drum('mid'), g, .3 if i % 1 else -.3, 'drum')
        if b >= 16: [m.add(at + i * .25, drum('rim'), .20 if i % 2 else .10, .55, 'drum') for i in range(8)]
        if b % 8 == 7:
            for i in range(8): m.add(at + 1 + i * .125, drum('mid'), .22 + .07 * i, -.5 + i / 8, 'drum')
            m.add(at, drum('swell'), .45, 0, 'drum')
        if b % 8 == 0: m.add(at, drum('wash'), .5, .2, 'drum'); m.add(at, drum('iron'), .5, -.3, 'drum')
    # Theme: (beat, pitch, beats). It leans on the flat second and falls by step.
    theme = [(16, 'D3', 3), (19, 'F3', 1), (20, 'E3', 2), (22, 'A2', 2), (24, 'G3', 3), (27, 'F3', 1), (28, 'E3', 3.6),
             (32, 'A3', 3), (35, 'Bb3', 1), (36, 'F3', 2), (38, 'G3', 1), (39, 'A3', 1), (40, 'Bb3', 3), (43, 'G3', 1), (44, 'Eb3', 3.6), (48, 'D3', 2), (50, 'F3', 2), (52, 'Bb3', 2), (54, 'G3', 2), (56, 'A3', 4), (60, 'C#4', 3.6)]
    for at, p, d in theme: m.add(at * BEAT, horn(p, d * BEAT + .12), .60, .15); m.add(at * BEAT, horn(p, d * BEAT + .1), .28, -.4)
    high_line = [(64, 'D4', 3), (67, 'Bb3', 1), (68, 'G4', 4), (72, 'F4', 3), (75, 'E4', 1), (76, 'D4', 3.6), (80, 'Eb4', 3), (83, 'G4', 1), (84, 'Bb4', 4), (88, 'A4', 2), (90, 'F4', 2), (92, 'E4', 2), (94, 'C#4', 2),
                 (96, 'A4', 3), (99, 'F4', 1), (100, 'D5', 4), (104, 'Bb4', 3), (107, 'A4', 1), (108, 'G4', 4), (112, 'Eb4', 2), (114, 'G4', 2), (116, 'Bb4', 2), (118, 'D5', 2), (120, 'D5', 4), (124, 'C#5', 3.6)]
    for at, p, d in high_line:
        m.add(at * BEAT, strings(p, d * BEAT + .15), .42, .3); low_p = p[:-1] + str(int(p[-1]) - 1)
        m.add(at * BEAT, horn(low_p, d * BEAT + .1), .46, -.1)
    return squeeze(m.render())

def fury():
    """Phase two. 24 bars; the same pulse, twice the motion."""
    bars = 'Dm Dm Eb Eb Dm Dm Bb A Dm Eb Gm A Gm Gm Eb Eb Bb Bb Cm A Dm Eb Dm A'.split(); m = Mix(len(bars) * 4 * BEAT)
    for b, c in enumerate(bars):
        at = b * 2.0; r, t, f = CHORD[c]
        run = [r, r, f, r, t, r, f, r, r, t, r, f, r, t, f, t]
        for i, n in enumerate(run):
            up = 3 if n != r and STEP[n[0]] < STEP[r[0]] else 2
            m.add(at + i * .125, stab(octave(n, up), .16), .48 if i in (0, 3, 6, 10, 12) else .24, -.4)
            if b >= 8: m.add(at + i * .125, stab(octave(n, up + 1), .14), .20 if i % 2 == 0 else .11, .45)
        m.add(at, strings(octave(r, 1), 2.0, .02, 900), .62, 0, 'dry')
        for i in ((0, 1.5, 3) if b % 2 == 0 else (0, 1, 2, 3)):
            pad(m, at + i * BEAT, c, .42 if b % 2 else .62, choir, .42, 3, vowel='a', soft=.04); m.add(at + i * BEAT, horn(octave(r, 2), .45), .38, .1)
        for i, g in ((0, 1.1), (.75, .55), (1.5, .85), (2, .7), (3, 1.0), (3.5, .5)): m.add(at + i * BEAT, drum('big'), g, 0, 'drum')
        for i in range(8): m.add(at + i * .25 + .125, drum('mid'), .18 + .16 * (i % 3 == 0), -.45 if i % 2 else .45, 'drum')
        for i in (1, 3): m.add(at + i * BEAT, drum('iron'), .34, .25, 'drum')
        if b % 4 == 0: m.add(at, drum('wash'), .6, -.2, 'drum')
        if b % 8 == 7:
            m.add(at, drum('swell'), .6, 0, 'drum'); [m.add(at + 1 + i * .0833, drum('mid'), .24 + .05 * i, i / 6 - 1, 'drum') for i in range(12)]
    lead = [(0, 'A4', 3), (3, 'Bb4', 1), (4, 'A4', 2), (6, 'F4', 2), (8, 'G4', 3), (11, 'Eb4', 1), (12, 'Bb4', 4), (16, 'D5', 3), (19, 'C5', 1), (20, 'A4', 2), (22, 'F4', 2), (24, 'Bb4', 2), (26, 'D5', 2), (28, 'C#5', 3.7),
            (32, 'D5', 2), (34, 'A4', 2), (36, 'Eb5', 3), (39, 'D5', 1), (40, 'Bb4', 2), (42, 'G4', 2), (44, 'A4', 2), (46, 'C#5', 2), (48, 'D5', 4), (52, 'Bb4', 3), (55, 'A4', 1), (56, 'G4', 2), (58, 'Bb4', 2), (60, 'Eb5', 4),
            (64, 'D5', 3), (67, 'F5', 1), (68, 'Bb4', 4), (72, 'C5', 2), (74, 'Eb5', 2), (76, 'E5', 2), (78, 'C#5', 2), (80, 'D5', 3), (83, 'F5', 1), (84, 'Eb5', 2), (86, 'G5', 2), (88, 'F5', 3), (91, 'D5', 1), (92, 'C#5', 3.7)]
    for at, p, d in lead:
        m.add(at * BEAT, strings(p, d * BEAT + .12, .05, 3400), .44, .25); low_p = p[:-1] + str(int(p[-1]) - 1)
        m.add(at * BEAT, strings(low_p, d * BEAT + .12, .05), .36, -.3); m.add(at * BEAT, horn(low_p, d * BEAT + .1), .52, 0)
    return squeeze(m.render(size=2.2), .34, 3)

def field():
    """Before the fight: wind, insects, a held fifth and a few plucked notes."""
    d = 48.0; m = Mix(d)
    for i in range(6):
        at = i * 8.0
        for p, g in (('D2', .5), ('A2', .34), (('D3', 'F3', 'E3', 'D3', 'C3', 'E3')[i], .24)): m.add(at, strings(p, 9.5, 2.6, 900), g, (-.4, .4, 0)[int(g * 10) % 3])
    for at, p in ((2, 'A4'), (3.5, 'D5'), (6, 'F4'), (12, 'E4'), (13, 'A4'), (17.5, 'C5'), (21, 'D4'), (22, 'F4'), (23.5, 'A4'), (29, 'G4'), (30.5, 'Bb4'), (34, 'D5'), (38, 'E4'), (39.5, 'A4'), (43, 'D4')): m.add(at, pluck(p, 2.4), .34, np.sin(at) * .6)
    for at, p in ((10, 'D3'), (26.5, 'Bb2'), (41, 'A2')): m.add(at, bell(p, 5), .16, -.2)
    x = m.render(size=3.6, wet=.6); x /= np.abs(x).max(); n = x.shape[1]; t = np.arange(n) / SR; q = 2 * np.pi / d
    for c in range(2):
        # Integer cycles over the loop keep the seam inaudible.
        air = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * np.exp(-.5 * (np.log(np.maximum(np.fft.rfftfreq(n, 1 / SR), 1) / 420) / .7) ** 2), n)
        x[c] = x[c] * .8 + air / np.abs(air).max() * .22 * (.55 + .3 * np.sin(5 * q * t + c) + .15 * np.sin(11 * q * t + 2 * c))
        chirp = np.sin(2 * np.pi * (4180 + 260 * c) * t) * np.clip(np.sin(2 * np.pi * (17 + c) * t), 0, 1) ** 2 * np.clip(np.sin((26 + 5 * c) * q * t + c), 0, 1) ** 1.5
        x[c] += chirp * .018
    return x

def victory():
    m = Mix(9)
    for i, (c, at, d) in enumerate((('Bb', 0, 2.0), ('Cm', 1.6, 1.8))): pad(m, at, c, d + .4, choir, .36, 3, vowel='a', soft=.2); pad(m, at, c, d + .4, strings, .3, 3); m.add(at, strings(octave(CHORD[c][0], 2), d + .4), .5)
    for p, pan in (('D2', 0), ('A2', -.3), ('D3', .3), ('F#3', -.5), ('A3', .5), ('D4', 0)): m.add(3.2, choir(p, 5.2, 'a', .5) if p[-1] > '2' else strings(p, 5.2), .4, pan); m.add(3.2, horn(p, 4.6), .3, -pan)
    for at, p in ((3.2, 'D4'), (3.9, 'A4'), (4.6, 'D5')): m.add(at, bell(p, 4), .3, .2)
    m.add(0, drum('big'), .8, 0, 'drum'); m.add(1.2, drum('swell'), .7, 0, 'drum'); m.add(3.2, drum('big'), 1.2, 0, 'drum'); m.add(3.2, drum('wash'), .7, 0, 'drum')
    return squeeze(m.render(False, .5, 3.2)[:, :int(11 * SR)]) * np.linspace(1, 0, int(11 * SR)) ** .5
def defeat():
    m = Mix(8)
    for at, p, d in ((0, 'F3', 1.6), (1.4, 'E3', 1.6), (2.8, 'D3', 4.6)): m.add(at, choir(p, d, 'o', .3), .5, -.2); m.add(at, strings(p[0] + '2', d, .3, 900), .5, .2)
    for p, pan in (('D2', 0), ('A2', .3), ('Eb3', -.4)): m.add(2.8, strings(p, 4.8, .8, 800), .36, pan)
    m.add(0, drum('big'), 1.0, 0, 'drum'); m.add(2.8, drum('big'), .8, 0, 'drum'); m.add(2.8, bell('D3', 5), .4)
    return squeeze(m.render(False, .6, 3.6)[:, :int(9.5 * SR)]) * np.linspace(1, 0, int(9.5 * SR)) ** .6

if __name__ == '__main__':
    import sys, handheld
    if not {'--handheld', '--orchestral'}.intersection(sys.argv):
        from sanctuary import score, end_chord
        score(OUT)
        for key in ('victory', 'defeat'):
            save('bgm-'+key, end_chord(key=='victory', Mix, strings, bell, drum), OUT, -3.2, '144k')
        sys.exit(0)
    parts = {'bgm-field': (field, .12, '112k'), 'bgm-battle': (battle, .12, '128k'), 'bgm-fury': (fury, .12, '128k'), 'bgm-victory': (victory, 0, '112k'), 'bgm-defeat': (defeat, 0, '112k')}
    def make(item):
        name, (compose, loop, rate) = item
        classic = '--orchestral' in sys.argv
        x = compose() if classic else handheld.compose(name[4:])
        save(name, x, OUT, -1.2 if classic else -3, rate, loop)
        return name, round(x.shape[1] / SR, 2)
    with ThreadPoolExecutor(5) as pool: print(dict(pool.map(make, parts.items())))
