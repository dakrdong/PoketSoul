"""Render every sound effect. Run: python3 tools/audio/sfx.py"""
import os
from synth import *
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'sounds')
os.makedirs(OUT, exist_ok=True)

def whoosh(d, f0, f1, f2, width=.42, air=.3):
    n = int(round(d * SR)); u = np.linspace(0, 1, n)
    f = np.where(u < .45, f0 * (f1 / f0) ** (u / .45), f1 * (f2 / f1) ** ((u - .45) / .55))
    body = moving_band(noise(d), f, width) * np.sin(np.pi * u ** .72) ** 2
    return body / np.abs(body).max() + air * high(noise(d), 5200) * np.sin(np.pi * u ** .6) ** 4 * .5
def crackle(d, rate=70, tone=2600, decay=5):
    n = int(round(d * SR)); out = np.zeros(n + 2000)
    for _ in range(int(rate * d)):
        i = int(rng.random() ** 1.5 * n); k = int(rng.uniform(40, 420))
        out[i:i + k] += rng.uniform(-1, 1, k) * np.exp(-np.linspace(0, 6, k)) * rng.uniform(.3, 1)
    out = out[:n]
    buzz = np.sign(np.sin(2 * np.pi * np.cumsum(110 + 60 * low(noise(d), 40) * 8) / SR)) * noise(d)
    return (band(out, tone * .45, min(15000, tone * 3.4)) * 1.6 + band(buzz, 900, 6500) * .35) * np.exp(-decay * np.linspace(0, 1, n))
def thump(f0=130, f1=42, d=.3, click=.4):
    x = sweep(f0, f1, d, .45) * env(round(d * SR), .001, curve=5)
    k = int(.018 * SR); x[:k] += click * noise(.018)[:k] * np.linspace(1, 0, k)
    return drive(x, 1.8)
def metal(d, base, ratios, decay=6, soft=0):
    x = sum(np.sin(2 * np.pi * base * r * t_(d) + i) * np.exp(-t_(d) * decay * (1 + .35 * i)) / (1 + .45 * i) for i, r in enumerate(ratios))
    return x * env(round(d * SR), .0008 + soft, curve=1.5)
def flesh(d=.22, tone=900):
    return band(noise(d), 180, tone) * env(round(d * SR), .001, curve=8)
def water(d, f0=500, f1=2600, bubbles=40):
    n = int(round(d * SR)); u = np.linspace(0, 1, n)
    x = moving_band(noise(d), f0 * (f1 / f0) ** np.sin(np.pi * u ** .5), .75) * 2.4
    for _ in range(int(bubbles * d)):
        i = int(rng.random() * n * .85); k = min(n - i, int(rng.uniform(.015, .06) * SR)); f = rng.uniform(380, 1500)
        x[i:i + k] += .30 * np.sin(2 * np.pi * np.cumsum(np.linspace(f, f * 1.7, k)) / SR) * np.hanning(k)
    return x
def growl(d, f=62, wob=17, bright=900):
    """A heavy, breathy animal rumble. Not modelled on any voice."""
    n = int(round(d * SR)); u = np.linspace(0, 1, n)
    pitch = f * (1 + .22 * np.sin(np.pi * u) + .05 * low(noise(d), 9) * 6)
    x = saw(pitch, d) + .6 * saw(pitch * .503, d)
    x *= 1 + .55 * np.sin(2 * np.pi * wob * t_(d) + 2 * low(noise(d), 6) * 6)
    x = band(x, 60, bright) + .5 * band(x, 330, 620) + .30 * band(noise(d), 200, 1500)
    return drive(x * np.sin(np.pi * u ** .55) ** 1.2, 2.2)
def loopable(x, fade=.25):
    k = int(fade * SR); y = x[:-k].copy(); r = np.linspace(0, 1, k)
    y[:k] = y[:k] * np.sqrt(r) + x[-k:] * np.sqrt(1 - r); return y

S = {}
# Hero: light, quick, dry.
S['swing1'] = whoosh(.20, 700, 2700, 1100)
S['swing2'] = whoosh(.23, 560, 2200, 800)
S['tail'] = layer(.42, (0, 1, whoosh(.40, 260, 1300, 380, .5)), (.05, .30, whoosh(.3, 900, 3600, 1300)))
S['claw'] = layer(.30, (0, .9, whoosh(.2, 900, 3900, 1800, .3)), (.03, .5, crackle(.24, 90, 3300)))
S['dash'] = room(layer(.75, (0, 1, whoosh(.62, 240, 2600, 300, .6)), (0, .8, crackle(.6, 110, 2700, 3)), (.02, .7, thump(170, 48, .3))), .5, .16)
S['zap1'] = room(layer(.38, (0, 1, crackle(.34, 120, 2900)), (0, .45, sweep(1900, 260, .16, .6) * env(round(.16 * SR), .001))), .35, .14)
S['zap2'] = room(layer(.62, (0, 1, crackle(.55, 150, 2400, 4)), (0, .7, thump(210, 55, .28)), (.01, .35, sweep(2600, 180, .24, .5) * env(round(.24 * SR), .001))), .6, .2)
boom = low(noise(1.7), 260) * env(round(1.7 * SR), .004, curve=4) * 6
S['thunder'] = room(layer(1.8, (0, 1.1, crackle(.5, 260, 3200, 6)), (0, 1.0, thump(150, 34, .8, .9)), (.02, 1.1, boom), (.14, .5, crackle(.7, 60, 1500, 4))), 1.6, .42, 3200)
S['hit1'] = layer(.24, (0, 1, thump(230, 72, .15, .8)), (0, .8, flesh(.13, 1600)), (0, .25, high(noise(.03), 3500) * env(round(.03 * SR), .0005)))
S['hit2'] = room(layer(.5, (0, 1.2, thump(170, 44, .34, 1)), (0, .9, flesh(.2, 1300)), (.012, .5, crackle(.2, 150, 2600, 7))), .45, .16)
S['clang'] = room(layer(.9, (0, 1, metal(.8, 610, [1, 1.51, 2.32, 3.18, 4.7], 7)), (0, .8, thump(260, 90, .12, 1))), .7, .22)
S['block'] = room(layer(.5, (0, 1, thump(200, 66, .22, .9)), (0, .45, metal(.42, 420, [1, 1.7, 2.6, 3.9], 13)), (0, .5, crackle(.22, 90, 1900, 6))), .4, .15)
S['parry'] = room(layer(1.3, (0, .9, metal(1.25, 1180, [1, 1.498, 2.01, 2.99, 4.21], 4.2)), (0, .7, metal(.5, 2650, [1, 1.33, 1.9], 11)), (0, .9, thump(320, 80, .16, 1.1)), (.005, .35, crackle(.25, 90, 3600, 7))), 1.1, .34, 9000)
S['shatter'] = room(layer(1.1, (0, 1.1, thump(180, 40, .4, 1)), *[(.004 + rng.random() * .22, .22, metal(.35, rng.uniform(1500, 4600), [1, 1.41, 2.2], 15)) for _ in range(16)], (0, .8, crackle(.5, 180, 2800, 5))), .8, .25, 7000)
S['guard'] = room(layer(.42, (0, .7, sweep(240, 880, .2, .7) * env(round(.2 * SR), .02, curve=3)), (0, .8, crackle(.34, 80, 2600, 3))), .3, .14)
S['roll'] = layer(.46, (0, .8, whoosh(.36, 260, 900, 240, .6, .1)), (.12, .8, low(noise(.24), 900) * env(round(.24 * SR), .02, curve=5) * 2.6), (.26, .5, thump(110, 55, .12, .3)))
S['hop'] = layer(.28, (0, .8, whoosh(.2, 420, 1200, 420, .5, .1)), (.17, .6, thump(120, 60, .1, .4)))
for i, f in enumerate((1500, 1200, 1800)):
    S[f'step{i + 1}'] = layer(.13, (0, .7, band(noise(.09), 260, f) * env(round(.09 * SR), .006, curve=6) * 2), (.004, .4, thump(150, 78, .06, .2)))
S['tired'] = layer(.7, (0, .7, band(noise(.3), 500, 1700) * np.sin(np.linspace(0, np.pi, int(.3 * SR))) ** 2 * 1.5), (.36, .5, band(noise(.3), 380, 1200) * np.sin(np.linspace(0, np.pi, int(.3 * SR))) ** 2 * 1.5))
S['hurt'] = layer(.36, (0, 1.1, thump(190, 58, .2, 1)), (0, .8, flesh(.18, 1100)), (.02, .4, whoosh(.26, 1200, 500, 220)))
S['crush'] = room(layer(.8, (0, 1.3, thump(140, 32, .5, 1.1)), (0, .9, flesh(.3, 900)), (.02, .6, low(noise(.6), 300) * env(round(.6 * SR), .003, curve=6) * 4)), .7, .24, 2500)
S['drink'] = layer(1.0, *[(.10 + i * .17, .8, sweep(230 + 45 * i, 420 + 60 * i, .09) * np.hanning(int(.09 * SR))) for i in range(3)], (0, .28, metal(.12, 2900, [1, 1.6], 30)))
chime = sum(fit(np.pad(metal(1.5, f, [1, 2.0, 3.01], 3.2, .004), (int(i * .075 * SR), 0)), int(1.8 * SR)) for i, f in enumerate((587.3, 880, 1174.7, 1760)))
S['heal'] = room(chime * .7 + fit(whoosh(1.1, 700, 3000, 5200, .4, .1) * .18, int(1.8 * SR)), 1.2, .35, 8000)
S['burst'] = room(layer(1.8, (0, .7, sweep(90, 1500, .34, 1.6) * np.linspace(0, 1, int(.34 * SR)) ** 2), (.32, 1.2, crackle(.9, 220, 2800, 4)), (.32, 1.2, thump(170, 36, .7, 1)), (.33, .6, metal(1.2, 740, [1, 1.5, 2, 3], 4))), 1.3, .3)
S['lock'] = layer(.13, (0, .8, metal(.12, 1500, [1, 2.0], 26)), (.035, .5, metal(.09, 2250, [1], 34)))
S['fall'] = room(layer(2.4, (0, 1, thump(110, 30, .8, .5)), (.45, .8, low(noise(.4), 700) * env(round(.4 * SR), .02, curve=5) * 2.4), (.5, .5, metal(1.9, 146.8, [1, 1.19, 1.5, 2.38], 2.2, .02))), 1.8, .5, 2600)
# Warnings: the two cues a player must be able to hear without looking.
S['warn'] = room(layer(.9, (0, .8, metal(.8, 311, [1, 1.414, 2.09, 2.83], 5, .003)), (0, .6, sweep(70, 46, .5) * env(round(.5 * SR), .01)), (.10, .5, metal(.7, 293.7, [1, 1.414, 2.09], 5, .003))), .9, .3, 4500)
S['cue'] = room(layer(.36, (0, .7, metal(.33, 2349, [1, 1.5, 2.67], 10)), (0, .3, high(noise(.05), 6000) * env(round(.05 * SR), .001))), .35, .2, 11000)
# Boss: low, wet and slow.
S['bstep'] = room(layer(.5, (0, 1.2, thump(88, 30, .36, .35)), (.01, .6, low(noise(.24), 420) * env(round(.24 * SR), .004, curve=6) * 3)), .4, .16, 1500)
S['growl'] = room(growl(1.25), .9, .25, 2500)
S['enrage'] = room(layer(2.6, (0, 1.2, growl(2.2, 74, 21, 1500)), (0, .8, growl(2.0, 111, 26, 1900)), (.1, .7, water(1.9, 260, 1500, 30) * np.sin(np.linspace(0, np.pi, int(1.9 * SR)))), (0, .9, thump(90, 26, 1.2, .5))), 1.9, .45, 3500)
S['cannon'] = room(layer(.9, (0, 1.3, thump(150, 36, .42, 1.2)), (0, .9, water(.7, 1400, 420, 25) * env(round(.7 * SR), .004, curve=5)), (0, .5, low(noise(.4), 500) * env(round(.4 * SR), .002, curve=6) * 3)), .8, .24, 3500)
S['lob'] = room(layer(.6, (0, 1.2, thump(210, 58, .26, 1.1)), (.01, .6, water(.42, 1300, 500, 20) * env(round(.42 * SR), .003, curve=5))), .6, .2, 3500)
S['splash'] = room(layer(1.0, (0, .9, thump(130, 40, .3, .7)), (0, 1.1, water(.9, 420, 2400, 60) * env(round(.9 * SR), .004, curve=4.6)), (.06, .5, high(noise(.6), 2500) * env(round(.6 * SR), .03, curve=6))), .6, .18, 6000)
S['slam'] = room(layer(1.5, (0, 1.6, thump(105, 24, .9, 1.4)), (0, 1.2, low(noise(1.1), 240) * env(round(1.1 * SR), .002, curve=5) * 6), (.02, .6, band(noise(.5), 300, 1500) * env(round(.5 * SR), .002, curve=7)), (.09, .35, crackle(.7, 40, 800, 4))), 1.2, .32, 2200)
S['jab'] = layer(.30, (0, 1, whoosh(.24, 180, 820, 220, .55, .15)))
S['swipe'] = layer(.55, (0, 1.1, whoosh(.5, 110, 620, 130, .6, .12)), (.1, .4, whoosh(.35, 500, 1500, 400, .5, .1)))
S['wave'] = room(water(1.9, 220, 1900, 50) * np.sin(np.linspace(0, np.pi, int(1.9 * SR)) ** .8) ** 1.3, .9, .22, 5000)
S['surge'] = room(layer(2.1, (0, 1.5, thump(110, 26, .9, 1.2)), (0, 1.3, water(1.9, 700, 2600, 80) * env(round(1.9 * SR), .006, curve=3.8)), (0, 1, low(noise(1.4), 260) * env(round(1.4 * SR), .004, curve=5) * 5)), 1.4, .32, 4500)
S['brace'] = room(layer(.9, (0, .9, metal(.8, 233, [1, 1.51, 2.4, 3.3, 4.9], 5, .004)), (0, .7, thump(150, 60, .2, .8)), (.06, .4, metal(.6, 1870, [1, 1.3], 9))), .7, .25, 6000)
S['stagger'] = room(layer(1.9, (0, 1.2, thump(120, 28, .8, 1)), (0, .9, crackle(1.4, 130, 2500, 2.4)), (.04, .8, growl(1.2, 88, 12, 1300)), (0, .5, metal(1.1, 520, [1, 1.5, 2.25], 5))), 1.2, .32, 5000)
S['topple'] = room(layer(3.4, (0, 1, growl(2.0, 82, 9, 1200)), (1.15, 1.7, thump(84, 22, 1.1, 1)), (1.15, 1.2, low(noise(1.3), 260) * env(round(1.3 * SR), .003, curve=5) * 5), (1.7, .6, thump(70, 24, .6, .3))), 2.0, .42, 2600)
S['thud'] = room(layer(.6, (0, 1.2, thump(100, 32, .4, .7)), (0, .6, low(noise(.3), 500) * env(round(.3 * SR), .003, curve=6) * 3)), .5, .18, 2000)
# Loops
hum = t_(2.25)
S['~charge'] = loopable(band(crackle(2.25, 90, 2600, 0), 500, 9000) * .8 + .5 * drive(np.sin(2 * np.pi * 96 * hum) + .6 * np.sin(2 * np.pi * 144.5 * hum), 1.6) * (1 + .3 * np.sin(2 * np.pi * 8 * hum)))
S['~barrier'] = loopable(.45 * drive(np.sin(2 * np.pi * 120 * hum) + .5 * np.sin(2 * np.pi * 240.6 * hum) + .3 * np.sin(2 * np.pi * 481 * hum), 1.4) * (1 + .22 * np.sin(2 * np.pi * 12 * hum)) + .35 * band(crackle(2.25, 40, 2600, 0), 900, 8000))
S['~jet'] = loopable(low(noise(2.25), 1500, 1) * 1.2 + band(noise(2.25), 900, 5200) * .8 + low(noise(2.25), 120) * 5)
S['~spin'] = loopable((band(noise(2.25), 180, 1300) * 1.6 + low(noise(2.25), 150) * 4) * (1 + .6 * np.sin(2 * np.pi * 4 * hum)) + .5 * band(noise(2.25), 1500, 6000) * (1 + .7 * np.sin(2 * np.pi * 4 * hum + 1)))

if __name__ == '__main__':
    from concurrent.futures import ThreadPoolExecutor
    import sys
    from handheld import chip_effect
    from sanctuary import court_effect, foley
    handheld = '--handheld' in sys.argv
    if not handheld:
        foley()
        # Synthesize in cue order to keep the random reflections repeatable.
        S = {key:court_effect(key,x) for key,x in S.items()}
    def out(item):
        name, x = item; loop = name[0] == '~'
        save(name.strip('~'), chip_effect(name,x) if handheld else x, OUT, -2.7, '80k' if handheld else '112k', .12 if loop else 0)
    with ThreadPoolExecutor(6) as pool: list(pool.map(out, S.items()))
    print(len(S), 'effects', round(sum(len(x) for x in S.values()) / SR, 1), 's')
