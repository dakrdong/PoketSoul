"""Small synthesis toolkit shared by the score and the sound effects.
Everything is generated from oscillators and noise. No samples are used."""
import subprocess, tempfile, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
rng = np.random.default_rng(20261222)

def t_(d): return np.arange(int(round(d * SR))) / SR
def noise(d): return rng.uniform(-1, 1, int(round(d * SR)))
def db(v): return 10 ** (v / 20)
def filt(x, f, kind='low', order=2):
    f = np.clip(np.asarray(f, float), 15, SR * .47)
    return sosfilt(butter(order, f / (SR / 2), kind, output='sos'), x)
def low(x, f, o=2): return filt(x, f, 'low', o)
def high(x, f, o=2): return filt(x, f, 'high', o)
def band(x, a, b, o=2): return filt(x, [a, b], 'band', o)

def env(n, a=.005, d=None, curve=4.0):
    """Fast attack, exponential decay that reaches silence at the end."""
    n = int(n); e = np.exp(-curve * np.linspace(0, 1, n)) if d is None else np.exp(-np.arange(n) / SR / d)
    e *= np.linspace(1, 0, n) ** .35
    k = max(1, min(n, int(a * SR))); e[:k] *= np.linspace(0, 1, k) ** 1.5
    return e
def adsr(n, a, r, sus=1.0):
    n = int(n); e = np.full(n, sus); k = min(n, max(1, int(a * SR))); m = min(n, max(1, int(r * SR)))
    e[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2; e[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return e
def sweep(f0, f1, d, curve=1.0):
    u = np.linspace(0, 1, int(round(d * SR))) ** curve
    return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** u) / SR)
def moving_band(x, freqs, width=.5, block=512):
    """Band-pass whose centre follows freqs, by overlapped short blocks."""
    n = len(x); out = np.zeros(n + block * 2); win = np.hanning(block * 2)
    pad = np.concatenate([x, np.zeros(block * 2)])
    axis = np.fft.rfftfreq(block * 2, 1 / SR)
    for i in range(0, n, block):
        c = freqs[min(i, len(freqs) - 1)]
        gain = np.exp(-.5 * (np.log(np.maximum(axis, 1) / c) / width) ** 2)
        out[i:i + block * 2] += np.fft.irfft(np.fft.rfft(pad[i:i + block * 2] * win) * gain, block * 2)
    return out[:n]
def drive(x, g=2.0): return np.tanh(x * g) / np.tanh(g)
def fit(x, n):
    x = x[:n]; return np.pad(x, (0, n - len(x)))
def layer(d, *parts):
    """parts: (start seconds, gain, signal)."""
    n = int(round(d * SR)); out = np.zeros(n)
    for at, g, x in parts:
        i = int(at * SR)
        if i < n: out[i:i + len(x)] += g * x[:n - i]
    return out
def room(x, size=.5, wet=.2, bright=5000):
    ir = noise(size) * np.exp(-np.linspace(0, 6.2, int(round(size * SR))))
    ir = low(ir, bright); ir /= np.sqrt(np.sum(ir ** 2))
    tail = fftconvolve(x, ir)
    return np.pad(x, (0, len(tail) - len(x))) + wet * tail
def saw(f, d, detune=0.0, phase=None):
    """Additive, band-limited saw. f may be a scalar or an array."""
    n = int(round(d * SR)); f = np.broadcast_to(np.asarray(f, float), (n,)) * 2 ** (detune / 1200)
    ph = 2 * np.pi * (np.cumsum(f) / SR + (rng.random() if phase is None else phase))
    out = np.zeros(n); top = float(f.max())
    for k in range(1, max(2, min(28, int(9500 / top)) + 1)): out += np.sin(k * ph) / k
    return out * .6

def save(name, x, folder, peak=-1.5, rate='112k', loop=0.0):
    """Write mono or stereo mp3. loop: seconds of periodic padding on both ends,
    so any codec delay still lands on matching audio."""
    x = np.atleast_2d(np.asarray(x, float))
    if x.shape[0] > 2: x = x.T
    if loop:
        k = int(loop * SR); x = np.concatenate([x[:, -k:], x, x[:, :k]], axis=1)
    else:
        k = min(x.shape[1], int(.006 * SR)); x[:, -k:] *= np.linspace(1, 0, k)
    x = x - x.mean(axis=1, keepdims=True); x = x / (np.abs(x).max() + 1e-9) * db(peak)
    pcm = (np.clip(x.T, -1, 1) * 32767).astype('<i2')
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'a.wav')
        with wave.open(wav, 'wb') as w:
            w.setnchannels(x.shape[0]); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', rate,
                        os.path.join(folder, name + '.mp3')], check=True)
