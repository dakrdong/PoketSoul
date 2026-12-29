"""Rebuild the fortress stems with SynthDive in a new directory. CC0 foley only."""
import argparse
from pathlib import Path
from synthdive.sfx_styles import sound as f, tone
from dive_scores import arc
from water_parry import make


def cues():
    # Compression pulse. No metallic leading click that could be mistaken for a parry.
    yield 'bore-breath', .322, -11, [
        f('wood_creak', .003, .152, 1.1, start=.352, rate=.69, lowpass=1700, release=.08),
        f('door_knock', .004, .158, 1.4, start=.21, rate=.64, release=.117),
        tone('sine', .012, 209, .198, .39, end_pitch=86, attack=.005),
        f('pink_noise', 0, .269, .78, attack=.028, highpass=565, lowpass=4400,
          lowpass_end=730, release=.21),
        f('stream', .014, .226, .7, start=.28, rate=.67, highpass=400, pan=-.28, release=.19)
    ]
    yield 'ram-jet', .284, -10, [
        f('match', .001, .133, 1.12, start=.142, rate=.68, highpass=1800, release=.071),
        f('gunshot', .003, .106, .83, rate=.72, highpass=115, lowpass=4300, release=.089),
        f('pink_noise', .005, .241, 1.42, attack=.012, highpass=219, lowpass=8300,
          lowpass_end=550, pan=.23, release=.215),
        f('bomb', .003, .2, 1.33, start=.18, rate=1.87, lowpass=620, release=.16),
        tone('sine', .004, 175, .118, .41, end_pitch=51, attack=.003)
    ]
    yield 'slate-stomp', .397, -9, [
        f('footstep', 0, .168, 1.22, rate=.63, lowpass=2340, release=.111),
        f('door_knock', .002, .162, 1.33, start=.209, rate=.58, release=.114),
        f('gunshot', 0, .058, .79, rate=.63, lowpass=3300, release=.05),
        tone('sine', .002, 143, .159, .79, end_pitch=47, attack=.003),
        f('pebble', .018, .153, .94, start=.062, rate=.93, pan=.37, release=.12),
        f('paper', .048, .115, .72, start=.997, rate=.67, highpass=1140, pan=-.41, release=.09),
        f('thunder', .022, .329, .92, start=.46, rate=1.07, lowpass=368, release=.274)
    ]
    yield 'stone-shear', .438, -10, [
        f('wood_creak', .003, .154, 1.27, start=.345, rate=.68, release=.072),
        f('paper', .004, .09, 1.19, start=.989, rate=.58, highpass=790, release=.073),
        f('pebble', .002, .222, 1.85, start=.061, rate=.75, pan=-.35, release=.174),
        f('pebble', .088, .228, 1.32, start=.075, rate=1.13, pan=.48, release=.132),
        f('bomb', .005, .333, 1.68, start=.196, rate=1.29, lowpass=1100, release=.227),
        tone('sine', .009, 116, .169, .52, end_pitch=49, attack=.004)
    ]
    yield 'orb-wake', .453, -11, [
        f('shower', .001, .322, 1.32, rate=.8, highpass=900, lowpass=5400, release=.25),
        f('pink_noise', 0, .373, 1.7, attack=.024, highpass=161, lowpass=810,
          lowpass_end=6700, release=.181),
        f('gunshot', .001, .149, .72, rate=.58, highpass=160, lowpass=3200, release=.134),
        tone('sine', .008, 106, .272, .32, end_pitch=292, attack=.03),
        *arc(.021,.22,7)
    ]
    yield 'orb-return', .321, -9, [
        f('door_latch', 0, .069, 1.24, start=.18, rate=1.37, release=.06),
        f('glass', .001, .155, 1.24, rate=1.18, highpass=1350, release=.131),
        f('gunshot', 0, .096, 1.09, rate=.94, lowpass=7400, release=.077),
        f('stream', .006, .198, .98, start=.44, rate=1.65, highpass=580, release=.173),
        tone('sine', .009, 370, .108, .43, end_pitch=72, attack=.002),
        *arc(.002,.112,10)
    ]
    yield 'citadel-break', 1.248, -9, [
        f('gunshot', .001, .177, 1.02, rate=.58, release=.15),
        f('wood_creak', .008, .244, 1.26, start=.341, rate=.53, release=.106),
        f('bomb', .025, .708, 1.43, start=.196, rate=.83, release=.48),
        f('thunder', .049, 1.114, 1.26, start=.68, rate=.88, release=.92),
        tone('sine', .026, 127, .299, .81, end_pitch=41, attack=.009),
        f('glass', .039, .274, 1.17, rate=.75, pan=-.42, release=.22),
        f('paper', .172, .219, 1.08, start=.964, rate=.65, pan=.25, release=.16),
        *[f('pebble', .09+j*.116, .27, .97-.08*j, start=.05, rate=.77+.083*j,
            pan=.59*(-1)**j, release=.208) for j in range(7)],
        *arc(.021,.18,7)
    ]


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    make(parser.parse_args().output,cues,946,{'orb-return':(.092,1.22)})
