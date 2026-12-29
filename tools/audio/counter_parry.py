"""Short, non-musical counter cues. Use with SynthDive and a fresh output directory."""
import argparse
from pathlib import Path
from synthdive.sfx_styles import sound as f, tone
from dive_scores import arc
from water_parry import make


def cues():
    # The edge of the tail catches a gloved punch. Short enough for the two jabs.
    yield 'paw-snap', .216, -9, [
        f('door_latch', 0, .058, 1.3, start=.186, rate=1.63, highpass=460, release=.029),
        f('gunshot', .001, .048, .74, rate=1.47, highpass=185, lowpass=7500, release=.037),
        f('glass', .006, .087, .82, rate=1.42, highpass=1600, release=.084),
        f('paper', .008, .055, 1.27, start=.95, rate=1.6, highpass=700, release=.04),
        *arc(.001, .047, 4)
    ]
    # Glide across a moving shell. Split the scrape into the two stereo shoulders.
    yield 'rim-cut', .336, -9, [
        f('gunshot', 0, .051, .85, rate=1.11, highpass=260, release=.043),
        f('glass', .001, .118, .95, rate=1.09, highpass=940, release=.115),
        f('keys', .009, .109, .96, start=1.127, rate=.89, pan=-.31, release=.09),
        f('pink_noise', .004, .16, .99, highpass=910, lowpass=10700, lowpass_end=1420,
          attack=.018, pan=.38, release=.125),
        *arc(.003, .108, 6)
    ]
    yield 'plate-break', .402, -8.5, [
        f('gunshot', 0, .083, 1.04, rate=.89, highpass=145, release=.071),
        f('door_latch', .001, .091, 1.21, start=.183, rate=.86, release=.044),
        f('glass', .003, .151, 1.22, rate=.79, highpass=845, release=.127),
        f('pebble', .019, .126, .77, start=.058, rate=1.44, pan=.31, release=.1),
        f('keys', .012, .117, .8, start=1.119, rate=.76, pan=-.19, release=.094),
        *arc(.005, .092, 6)
    ]
    # A bullet skipping back out of the metallic rattle. No sustained bell.
    yield 'round-skip', .266, -9, [
        f('gunshot', 0, .058, .97, rate=1.18, highpass=300, release=.04),
        f('glass', .002, .135, 1.38, rate=1.39, highpass=1190, release=.129),
        f('keys', .012, .098, 1.31, start=1.133, rate=1.56, pan=-.27, release=.08),
        tone('sine', .012, 3150, .078, .068, end_pitch=970, attack=.002),
        *arc(.001, .076, 4)
    ]
    yield 'beam-split', .478, -8.5, [
        f('gunshot', 0, .067, .97, rate=.83, highpass=156, release=.052),
        f('glass', .001, .178, 1.07, rate=.77, highpass=860, release=.14),
        f('pink_noise', .013, .185, 1.59, highpass=590, lowpass=11500, lowpass_end=1060,
          attack=.022, pan=-.3, release=.176),
        f('match', .023, .131, .88, start=.15, rate=.95, pan=.34, release=.08),
        tone('sine', .006, 450, .12, .26, end_pitch=73, attack=.002),
        *arc(.003, .173, 12)
    ]
    # Two levels of recoil share a wooden, hollow resonance. The short one
    # leaves the next warning audible in the 375 ms hook-to-tail interval.
    yield 'shell-rap', .251, -10, [
        f('door_knock', 0, .119, 1.42, start=.207, rate=1.21, lowpass=2500, release=.06),
        f('footstep', .001, .086, 1.44, rate=1.27, lowpass=2900, release=.067),
        f('paper', .002, .073, 1.13, start=1.03, rate=.98, release=.035),
        tone('sine', .001, 173, .089, .59, end_pitch=68, attack=.002),
        f('pebble', .037, .113, .64, start=.06, rate=1.59, release=.1)
    ]
    yield 'shell-boom', .538, -9.5, [
        f('door_knock', 0, .145, 1.31, start=.21, rate=.78, lowpass=1850, release=.088),
        f('bomb', .002, .2, 1.48, start=.205, rate=1.19, lowpass=1240, release=.205),
        f('gunshot', .003, .065, .87, rate=.67, lowpass=3340, release=.05),
        tone('sine', .002, 136, .163, .63, end_pitch=44, attack=.002),
        f('pebble', .04, .171, .98, start=.079, rate=1.09, pan=.33, release=.167),
        f('door_latch', .068, .095, .77, start=.183, rate=.66, pan=-.28, release=.081)
    ]


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    make(parser.parse_args().output, cues, 722, {
        'paw-snap': (.051, .72), 'rim-cut': (.083, 1.1), 'plate-break': (.104, 1.19),
        'round-skip': (.069, .95), 'beam-split': (.127, 1.27)
    })
