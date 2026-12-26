"""Render the court mix from the local Sound masters and the game's synthesizer."""
from pathlib import Path
from functools import lru_cache

import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from synth import SR, low, high, band, drive, env, noise, fit, room, save

MASTERS = Path(__file__).resolve().parents[2] / 'artifacts' / 'ashen-court'

def master(name):
    rate, data = wavfile.read(MASTERS / (name + '.wav'))
    return resample_poly(data.T.astype(np.float64) / 32768, SR, rate, axis=-1)

def overlap(x, duration, fade):
    # Start on the overlap's far side. The end then meets its own next sample.
    n, k = duration * SR, round(fade * SR)
    assert x.shape[1] >= n + k
    y = x[:, :n].copy()
    a = np.linspace(0, np.pi / 2, k)
    y[:, :k] = x[:, n:n+k] * np.cos(a) + x[:, :k] * np.sin(a)
    return np.roll(y, -k, axis=1)

def score(folder):
    # Distribution contains the mastered tracks. Only remix if the two
    # matching local takes are present. Never silently switch arrangements.
    if not all((MASTERS / (s+'.wav')).exists() for s in ('vigil','battle')):
        if all((Path(folder) / ('bgm-'+s+'.mp3')).exists() for s in ('field','battle','fury')):
            print('원본 부재, 기존 필드·전투·격노 음원 유지')
            return
        raise FileNotFoundError('필드와 전투 음원 원본 필요')
    field = overlap(master('vigil'), 48, 3.95)
    war = master('battle')
    first = overlap(war, 64, 1.0)
    fury = overlap(war[:, 68*SR:], 48, .36)
    for key, clip, peak in [('field', field, -3), ('battle', first, -2), ('fury', fury, -2)]:
        save('bgm-'+key, clip, folder, peak, '160k', .12)

def end_chord(won, Mix, strings, bell, drum):
    # Slow resolution and a long tail, leaving the outcome cue intelligible.
    m = Mix(10)
    tones = ('C2','G2','D3','Eb3','G3') if won else ('C2','G2','Db3','C3')
    for i, pitch in enumerate(tones):
        m.add(i*.31, strings(pitch, 6.4-i*.30, .45+i*.18, 1000), .33/(1+i*.21), (-1)**i*.39)
    m.add(0, drum('big'), .72, 0, 'drum')
    for at, pitch in ([(.18,'C3'),(1.5,'G3'),(2.7,'D4'),(4.25,'G4')] if won else [(.22,'C3'),(2.14,'Db3')]):
        m.add(at, bell(pitch, 5.4), .26, -.17)
    result = m.render(False, .58, 4.3)[:, :10*SR]
    result[:, -3*SR:] *= np.linspace(1, 0, 3*SR)**2
    return result

@lru_cache(None)
def foley():
    # Four-second takes. The third and fourth include debris; use the short
    # attack for lightning and the delayed crack for the stone impact.
    x = master('foley').mean(axis=0)
    parts = {}
    for name,start,end in [('steel',0,.68), ('rock',3.99,6.13), ('bolt',7.995,8.46),
                           ('grit',12.86,14.38), ('bronze',15.991,17.96)]:
        s = x[round(start*SR):round(end*SR)].copy()
        s[-3300:] *= np.linspace(1,0,3300)
        parts[name] = s / max(1e-7, np.max(abs(s)))
    return parts

def court_effect(name, raw):
    # The first few milliseconds stay dry. Two early reflections give small
    # hits a hard floor, prominent impacts get a much longer diffuse tail.
    x = raw / (np.max(abs(raw)) + 1e-8)
    if name.startswith('~'):
        # Warm the sustained sounds without introducing a filter transient
        # across the 2-second playback seam.
        n = len(x)
        y = low(np.tile(x,3), 3400)[n:2*n]
        t = np.arange(n)/SR
        if name in ('~charge','~barrier'):
            # Thin, irregular current over a quiet resonant bed. Integral
            # frequencies, including the tremolo, meet exactly at two seconds.
            fizz = band(np.tile(x,3), 1450, 5700)[n:2*n]
            f = 137 if name=='~charge' else 109
            glint = np.sin(2*np.pi*f*t)+.41*np.sin(2*np.pi*(2*f+1)*t)
            return .26*fizz+.09*glint*(.55+.36*np.sin(5*np.pi*t))+.024*y
        return drive(.80*y+.13*np.sin(2*np.pi*t*(48 if name=='~jet' else 73)),1.2)
    if name=='drink':
        # Close glass contact, a short slosh, then the stopper.
        glass = high(foley()['steel'], 2600)
        t = np.arange(len(x))/SR
        x = .16*x + .31*fit(glass,len(x)) + .43*band(x,150,430)
        x += .54*band(noise(len(t)/SR),270,1400)*np.exp(-((t-.34)/.17)**2)
        x += .38*fit(np.pad(foley()['rock'][:4400],(int(.71*SR),0)),len(x))
    elif name in ('heal','lock','burst'):
        x = .38*low(x,1650)+.53*fit(foley()['bronze'],len(x))
    layers = {
        'parry':('steel',1.65), 'clang':('steel',1.18), 'block':('steel',.43),
        'brace':('bronze',.72), 'warn':('bronze',1.32), 'stagger':('bronze',.69),
        'crush':('rock',.86), 'slam':('rock',1.18), 'surge':('grit',.85),
        'hit2':('rock',.44), 'cannon':('rock',.64), 'thunder':('bolt',1.03),
        'dash':('bolt',.56), 'zap2':('bolt',.63), 'shatter':('grit',.86),
        'topple':('rock',.8), 'enrage':('bronze',.51), 'fall':('bronze',.39),
    }
    if name in layers:
        layer, weight = layers[name]
        sample = foley()[layer]
        if name in ('block','hit2','cannon','dash'):
            sample = sample[:round(.32*SR)] * np.linspace(1,0,round(.32*SR))**2
        delay = round(1.15*SR) if name=='topple' else 0
        sample = np.pad(sample, (delay,0))
        n = max(len(sample),len(x))
        x = .81*fit(x,n) + weight*fit(sample,n)
    step = name.startswith('step') or name=='bstep'
    if step or name in ('roll','hop','thud','slam'):
        # Small chips and grit settle a little later than the foot itself.
        chips = np.zeros_like(x)
        for i in range(9):
            j = round(SR*(.012+.0008*i*i))
            k = min(int(.03*SR),len(x)-j)
            chips[j:j+k] += band(noise(k/SR),890+i*124,5800)*env(k,.0003,curve=5)
        x += chips*(.46 if step else .24)
    large = name in ('parry','warn','thunder','crush','slam','surge','stagger','enrage','topple','burst','fall')
    tail = 1.66 if large else .34 if step else .72
    amt = .21 if large else .085 if step else .12
    body = high(low(x, 12300 if name in ('parry','cue','shatter') else 8700), 34)
    body = drive(body + .18*low(body,320),1.38)
    echo = room(body,tail,amt,2900)
    for ms,k in [(37,.105),(83,.07)]:
        i = round(ms*.001*SR)
        echo[i:i+len(body)] += low(body,2600)*k
    return echo
