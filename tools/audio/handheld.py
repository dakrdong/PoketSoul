"""Original four-voice arrangements and stepped action patches for the field."""
from functools import lru_cache
import numpy as np
from synth import SR, adsr, low, high, env

# Each row is an original eight-bar phrase. Pulse 1 carries the call, pulse
# 2 answers on its rests, with a quantized bass table and noise percussion.
# Lengths are constrained by the game's loop points, in seconds.
CHART = {
    'field': (48, 24, (43, 47, 48, 45, 40, 48, 50, 43), (4,3,4,3,3,4,4,4)),
    'battle': (64, 32, (40, 40, 43, 38, 36, 45, 41, 35), (3,3,4,4,4,3,4,4)),
    'fury': (48, 32, (40, 41, 40, 43, 45, 36, 38, 35), (3,4,3,4,3,4,4,4)),
}
CALLS = {
    'field': ((0,3,2),(4,2,1),(6,1,3),(9,4,4),(14,1,2)),
    'battle': ((0,2,3),(3,1,2),(4,2,4),(7,2,1),(10,1,2),(11,2,3),(14,1,0)),
    'fury': ((0,1,1),(2,1,3),(3,2,4),(6,2,3),(9,1,5),(10,2,4),(13,1,0),(14,2,2)),
}
REPLY = ((1,2,2),(4,3,1),(8,1,0),(10,2,2),(12,3,3))
TURN = ((0,4,3),(6,2,4),(9,2,1),(12,2,2),(14,1,1),(15,1,0))


@lru_cache(maxsize=512)
def voice(note, n, part):
    t = np.arange(n) / SR
    freq = 440 * 2 ** ((note - 69) / 12)
    p = (t * freq + .084 * np.maximum(0, t-.14) * np.sin(t*32)) % 1
    if part == 2:
        wave = np.round((1 - 4 * abs(p-.5)) * 7) / 7
        return low(wave, 1400) * adsr(n, .003, .016) * np.exp(-t*1.7)
    duty = (.25, .5)[part]
    wave = ((p < duty).astype(float) - duty) * 1.45
    return low(wave, 4000 if part == 0 else 2300) * adsr(n, .004, .022) * (.39 + .61*np.exp(-t*10))


def compose(name):
    ending = name in ('victory','defeat')
    duration, bars, roots, thirds = CHART.get(name, (11 if name == 'victory' else 9.5, 0, (), ()))
    mix = np.zeros((2, round(SR * duration)))
    rng = np.random.default_rng(541)
    def put(at, samples, amp, pan=0):
        i = round(SR*at)
        x = samples[:mix.shape[1]-i] * amp
        mix[:, i:i+len(x)] += np.array([[1-pan], [1+pan]]) * x
    def note(start, length, pitch, part, amp):
        put(start, voice(pitch, round(length*SR), part), amp, (-.105,.18,0)[part])
    if ending:
        win = name == 'victory'
        roots = (43,48,45,50,43) if win else (40,36,35,40)
        top = (74,76,81,78,79) if win else (71,67,66,64)
        for j, (base, melody) in enumerate(zip(roots,top)):
            start = j*(.48 if win else .88)
            last = j == len(roots)-1
            length = 2.7 if last else .42 if win else .77
            note(start, length, base, 2, .58)
            note(start, length, melody, 0, .39)
            note(start+.05, length, melody-(4 if win else 7), 1, .20)
            if last:
                for i,d in enumerate((0,7,12,16,19,24) if win else (12,7,3,0)):
                    note(start+1.1+i*.18, .16, base+d+12, 1, .18)
        # A decaying answer trails the result banner.
        for delay, level in ((.22,.21),(.53,.14),(1.07,.06)):
            k = round(SR*delay)
            mix[:, k:] += level*mix[::-1,:-k].copy()
        return mix * np.exp(-np.maximum(0, np.arange(mix.shape[1])/SR-3)*.78)
    field = name == 'field'
    tick = duration / bars / 16
    for bar in range(bars):
        idx = bar % 8
        zone = bar//8
        root, third = roots[idx], thirds[idx]
        if zone == 2 and idx < 6:
            root, third = roots[(idx+4)%8], thirds[(idx+4)%8]
        chord = (0, third, 7, 12, 12+third, 19)
        at = lambda j: (16*bar+j)*tick
        phrase = TURN if idx in (3,7) else REPLY if (idx+zone)%2 else CALLS[name]
        for j, width, step in phrase:
            if field and zone == 0 and idx in (1,5): continue
            if zone == 2: step = 5-step
            if idx == 7 and j >= 12: step = max(0,step-1)
            note(at(j), tick*width*.91, root+24+chord[step], 0, .27 if field else .32)
        for j in range(0,16,2 if field else 1):
            if (field and j in (4,12)) or (zone == 1 and j%4 == 0): continue
            step = (0,2,1,3,1,2,4,2)[(j+(idx%2)*2)%8]
            note(at(j), tick*(1.68 if field else .86), root+12+chord[step], 1, .14 if j%4 else .19)
        bass = (0,6,10) if field else (0,3,6,8,10,14) if name=='battle' else (0,2,3,6,8,11,14)
        for j in bass:
            note(at(j),tick*(3.8 if field else .92 if j in (2,3) else 1.77),root+(7 if j in (6,11) else 12 if j==14 else 0),2,.53)
        for j in range(0,16,2):
            if j in (0,8,10) and not (field and j==10):
                t=np.arange(round(.115*SR))/SR
                put(at(j),np.sin(2*np.pi*(53*t+2.3*(1-np.exp(-50*t))))*env(len(t),.001),.57)
            else:
                snare = j%8==4
                n=round(SR*(.14 if snare else .048))
                h=7 if snare else 3
                raw=np.repeat(rng.choice([-1.,1.], n//h+1),h)[:n]
                put(at(j),high(low(raw,5100),550 if snare else 2900)*env(n,.001),
                    (.22 if snare else .095)*(.50 if field else 1),.07)
    return np.tanh(mix*1.3)


# Pitches in Hz, keyed by the combat event. The source envelope preserves
# the exact warning, wind-up, impact and foot contact times of the old mix.
TONES = {
    'cue': (530,795), 'warn': (934,675,934), 'lock': (555,832),
    'heal': (440,664,880,1108), 'drink': (230,326,452), 'guard': (196,392),
    'parry': (780,1170,1560,1950), 'block': (343,210), 'brace': (275,414,275),
    'clang': (680,1007,642), 'shatter': (1120,870,354,765,241), 'tired': (259,178,133),
    'zap1': (1080,495,845,285), 'zap2': (1212,305,995,220,663,160),
    'enrage': (131,196,155,245,311), 'hop': (184,256,356), 'bstep': (375,218,145),
    'hurt': (332,232,137), 'fall': (164,132,101,76), 'dash': (180,302,511,680),
}
SWEEPS = {
    'step1':(142,63), 'step2':(124,54), 'step3':(158,70), 'roll':(183,66),
    'swing1':(481,127), 'swing2':(394,96), 'tail':(244,64), 'claw':(717,194),
    'jab':(332,106), 'swipe':(433,76), 'hit1':(188,51), 'hit2':(215,45),
    'lob':(143,517), 'cannon':(271,54), 'splash':(498,134), 'surge':(123,55),
    'wave':(82,187), 'topple':(101,34), 'stagger':(140,51), 'slam':(134,36),
    'thud':(116,45), 'crush':(163,37), 'burst':(300,83), 'thunder':(188,38),
    'growl':(123,54)
}


def chip_effect(name, source):
    n=len(source)
    t=np.arange(n)/SR
    loop=name.startswith('~')
    wet=name.strip('~') in ('wave','surge','jet','splash','cannon','lob')
    x=source/(np.max(abs(source))+1e-9)
    shape=low(abs(x),58)
    shape=np.sqrt(np.maximum(0,shape)/max(.001,shape.max()))
    step=6 if wet else 4
    grain=np.repeat(low(x, 4700)[::step],step)[:n]
    grain=np.rint(14*np.tanh(grain*2.35))/14
    if loop:
        # Integral cycles in two seconds, circular filter padding at the seam.
        base, rate={'~spin':(85,4),'~jet':(94,7),'~charge':(160,8),'~barrier':(123,6)}[name]
        ph=(t*base+.16*np.sin(2*np.pi*rate*t))%1
        carrier=(1-4*abs(ph-.5))*(.68+.19*np.cos(2*np.pi*rate*t))
        y=(.37 if wet else .72)*carrier + .67*grain+.24*x
        return low(np.r_[y[-2048:],y],3800)[2048:]
    if name in TONES:
        seq=TONES[name]
        speed=.032 if name.startswith('zap') else .047 if name in ('cue','warn','parry') else .061
        freq=np.asarray(seq)[np.minimum((t/speed).astype(int),len(seq)-1)]
        shape=adsr(n,.002,.016)*np.exp(-np.maximum(0,t-speed*(len(seq)-1))*18)
        strength=.41
    else:
        start,end=SWEEPS[name]
        freq=end+(start-end)*np.exp(-np.floor(t*90)/90*(22 if n<SR*.55 else 6))
        strength=.22 if wet or name.startswith(('swing','step')) else .43
    p=(np.cumsum(freq)/SR)%1
    carrier=(p<.25).astype(float)-.25 if name in TONES else 1-4*abs(p-.5)
    return high(low(.18*x+.68*grain+strength*carrier*shape,4900),30)
