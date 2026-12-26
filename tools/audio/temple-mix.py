"""Cut the two original Sound reels. Run with a fresh output directory."""
import sys
from pathlib import Path
import subprocess
import wave

import numpy as np

src, out = map(Path, sys.argv[1:])
out.mkdir(exist_ok=False)


def read(stem):
    with wave.open(str(src / (stem + '.wav')), 'rb') as f:
        assert f.getsampwidth() == 2 and f.getnchannels() == 2 and f.getframerate() == 48000
        return np.frombuffer(f.readframes(f.getnframes()), '<i2').reshape(-1, 2) / 32768


def samples(t):
    return round(t * 48000)


def cut(take, name, start, seconds, loop=0, peak=-2):
    i, n = samples(start), samples(seconds)
    y = take[i:i+n].copy()
    if loop:
        # Equal power overlap with the actual recording just before the in point.
        k = samples(loop)
        phase = np.linspace(0, np.pi/2, k)[:, None]
        y[-k:] = np.cos(phase)*y[-k:] + np.sin(phase)*take[i-k:i]
        pad = samples(.12)
        y = np.concatenate((y[-pad:], y, y[:pad]))
    else:
        y[:120] *= np.linspace(0, 1, 120)[:, None]
        y[-4800:] *= np.linspace(1, 0, 4800)[:, None]
    y *= 10**(peak/20)/np.abs(y).max()
    subprocess.run(['ffmpeg', '-n', '-v', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '2',
                    '-i', '-', '-b:a', '192k', str(out / (name + '.mp3'))],
                   input=y.astype('<f4').tobytes(), check=True)


score = read('temple')
water = read('surgeSave')
cut(score, 'vigil', .8, 13.8, .56)
cut(score, 'salt', 14.994, 22.5, .35)
cut(score, 'gale', 37.494, 17.5, .42)
cut(score, 'last-tide', 54.81, 3.19)
cut(score, 'dusk', 4.68, 6.9)
cut(water, 'maelstrom', .47, 4.14)
cut(water, 'pressure', 4.996, 3.8)
cut(water, 'breakwater', 8.987, 2.39)
cut(water, 'sea-foam', 12.48, 2.08)
