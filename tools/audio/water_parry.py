"""Render only the three water-parry cues with the project's SynthDive installation."""
import argparse
import json
from pathlib import Path

import numpy as np
from synthdive.engine import render
from synthdive.sfx_styles import sound as f, tone
from dive_scores import arc
from synthdive_mix import RATE, encode, filt, peak, read, window_level


def cues():
    # Static builds in the tip of the blade. Leave the low end to the cannon.
    yield 'tail-static', .158, -13, [
        f('match', 0, .033, .43, start=.15, rate=1.8, highpass=1200, release=.018),
        f('pink_noise', .002, .069, .47, highpass=950, lowpass=6700,
          lowpass_end=2100, attack=.015, release=.021),
        *arc(.002, .106, 7), *arc(.049, .041, 3),
        tone('sine', .003, 870, .018, .056, end_pitch=2920, attack=.001),
        tone('sine', .025, 2060, .019, .035, end_pitch=790, attack=.001)
    ]
    # A sharp leading edge, followed by a retreating sheet of pressurized water.
    yield 'jet-turn', .52, -9, [
        f('gunshot', 0, .06, .49, rate=1.33, highpass=190, lowpass=6800, release=.049),
        f('door_latch', .001, .065, 1.16, start=.185, rate=1.38, release=.035),
        f('glass', .006, .165, .92, rate=1.16, highpass=1570, pan=-.14, release=.132),
        f('keys', .013, .069, .75, start=1.131, rate=.95, pan=.23, release=.058),
        *arc(.007, .088, 5),
        tone('sine', 0, 275, .053, .33, end_pitch=88, attack=.001),
        f('shower', .012, .165, 1.15, rate=1.25, highpass=630, lowpass=9300, lowpass_end=1800, release=.15),
        f('pink_noise', .002, .198, 1.05, highpass=174, lowpass=6500, lowpass_end=495, attack=.024, release=.19)
    ]
    # Low, hollow shell resonance and two fans of falling spray.
    yield 'shell-surge', .86, -10.5, [
        f('door_knock', 0, .141, 1.24, start=.208, rate=.74, lowpass=1900, release=.096),
        f('bomb', .003, .155, 1.12, start=.23, rate=1.27, lowpass=850, release=.197),
        f('paper', .002, .104, 1.31, start=1, rate=.65, lowpass=3300, release=.045),
        tone('sine', .002, 145, .112, .79, end_pitch=49, attack=.003),
        f('stream', .015, .318, 1.27, start=.53, rate=1.32, highpass=440, pan=.32, release=.29),
        f('shower', .004, .267, 1.04, rate=.83, lowpass=5800, lowpass_end=1650, pan=-.35, release=.35),
        f('seashore', .009, .342, 1.46, start=.39, rate=1.43, lowpass=1720, release=.32),
        *[f('drip', .063+i*.058, .15, .6, rate=1.5-i*.18, pan=(-1)**i*.47) for i in range(5)]
    ]


def make(out, sequence=cues, seed=719, edges=None):
    out.mkdir(parents=True, exist_ok=True)
    for i, (name, duration, db, layers) in enumerate(sequence()):
        score = dict(kind='sfx', length=duration, seed=seed+i, events=layers, room=.014,
                     reverb_seconds=.28, peak_db=-3)
        wav = out / (name+'.wav')
        if wav.exists():
            raise FileExistsError(wav)
        wav.with_suffix('.json').write_text(json.dumps(score, indent=2)+'\n')
        render(score, str(wav), cc0_only=True)
        x = filt(read(wav), 680 if name=='tail-static' else 44, 'highpass')
        x *= min(.695/peak(x), 10**(db/20)/window_level(x))
        edge_mix = (edges or {'jet-turn': (.116, 1.18)}).get(name)
        if edge_mix:
            # Keep a sliver of the project parry's bright attack, short of its long bell tail.
            old = Path(__file__).resolve().parents[2] / 'sounds' / 'parry.mp3'
            edge = filt(read(old)[:len(x)], 1650, 'highpass')
            decay, gain = edge_mix
            x += edge * np.exp(-np.arange(len(x))[:, None]/(RATE*decay)) * gain
        x = np.tanh(1.44*x)
        x *= .69/peak(x)
        x[-960:] *= np.linspace(1, 0, 960)[:, None]
        mp3 = wav.with_suffix('.mp3')
        encode(x, mp3, 192)
        y = read(mp3)
        print(name, len(y)/RATE, 'dB peak / 40 ms', np.round(20*np.log10([peak(y),window_level(y)]), 2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    make(parser.parse_args().output)
