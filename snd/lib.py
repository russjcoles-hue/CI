"""Sound design kit: Fluid R3 GM samples (CC BY 3.0) + modelled sounds, reverb and mastering. Mono, 44.1 kHz floats."""
import re, base64, subprocess, os, json, functools
import numpy as np
from scipy import signal
SR = 44100
rng = np.random.default_rng(7)
NOTES = {"C": 0, "Db": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "Gb": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}

def midi(n):  # "C4" -> 60, "Eb5" -> 75
    if isinstance(n, (int, np.integer)): return int(n)
    m = re.fullmatch(r"([A-G]b?)(-?\d)", n); return 12 * (int(m.group(2)) + 1) + NOTES[m.group(1)]

def name_of(m):
    inv = {v: k for k, v in NOTES.items()}; return f"{inv[m % 12]}{m // 12 - 1}"

@functools.lru_cache(maxsize=None)
def _js(inst):
    t = open(f"inst/{inst}-mp3.js", encoding="utf-8").read()
    return dict(re.findall(r'"([A-G]b?-?\d)":\s*"data:audio/mp3;base64,([^"]+)"', t))

@functools.lru_cache(maxsize=None)
def sample(inst, m):
    """the recorded note, decoded"""
    key = name_of(midi(m)); b64 = _js(inst)[key]
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-f", "f32le", "-ac", "1", "-ar", str(SR), "pipe:1"], input=base64.b64decode(b64), capture_output=True, check=True)
    x = np.frombuffer(p.stdout, dtype=np.float32).astype(np.float64)
    # trim the encoder's silent lead-in
    i = np.argmax(np.abs(x) > 1e-3 * np.max(np.abs(x))); return x[max(0, i - 20):]

def env_ar(n, a=.004, r=.08, hold=None):
    e = np.ones(n); A = max(1, int(a * SR)); e[:A] = np.linspace(0, 1, A)
    R = max(1, int(r * SR)); e[-R:] *= np.linspace(1, 0, R) ** 2; return e

def inst(name, note, dur, vel=1.0, rel=.12, cents=0):
    """a note from an instrument, cut to dur (seconds) with a natural release; cents bends it by resampling"""
    x = sample(name, note)
    if cents: x = resample_rate(x, 2 ** (cents / 1200))
    n = int((dur + rel) * SR)
    if len(x) < n:  # the recording is shorter than asked for: fade its own end so it doesn't click
        F = min(len(x) // 4, int(.05 * SR)); x = x.copy(); x[-F:] *= np.linspace(1, 0, F); x = np.pad(x, (0, n - len(x)))
    else: x = x[:n]
    e = np.ones(n); R = int(rel * SR); e[-R:] = np.linspace(1, 0, R) ** 2
    return x * e * vel

def resample_rate(x, ratio):  # play faster (ratio>1 = higher)
    n = int(len(x) / ratio); idx = np.arange(n) * ratio
    return np.interp(idx, np.arange(len(x)), x)

def _endfade(y, sec=.02):
    F = min(len(y) // 4, int(sec * SR))
    if F > 1: y = y.copy(); y[-F:] *= np.linspace(1, 0, F)
    return y

def glide(x, r0, r1, curve=1.0):
    """pitch slide from ratio r0 to r1 across the sound (a trombone slide, a tuba drop). Reads the whole recording."""
    n = len(x); m = n
    for _ in range(3):  # the output is longer or shorter than the input: find a length that uses all of it
        t = np.linspace(0, 1, m) ** curve; rate = r0 * (r1 / r0) ** t; m = max(16, int(n / rate.mean()))
    t = np.linspace(0, 1, m) ** curve; rate = r0 * (r1 / r0) ** t; pos = np.cumsum(rate); pos = pos[pos < n - 1]
    return _endfade(np.interp(pos, np.arange(n), x))

def vibrato(x, hz=5.5, depth_cents=25, delay=.15):
    n = len(x); t = np.arange(n) / SR; d = np.clip((t - delay) / .25, 0, 1)
    r = 2 ** (depth_cents * d * np.sin(2 * np.pi * hz * t) / 1200); r = np.r_[r, np.ones(n // 4)]; pos = np.cumsum(r); pos = pos[pos < n - 1]
    return _endfade(np.interp(pos, np.arange(n), x))

def place(buf, x, t, gain=1.0):
    i = int(t * SR); need = i + len(x)
    if need > len(buf): buf = np.pad(buf, (0, need - len(buf)))
    buf[i:i + len(x)] += x * gain; return buf

def silence(sec): return np.zeros(int(sec * SR))

# ---------- filters ----------
def lp(x, f, order=2): b, a = signal.butter(order, f / (SR / 2), "low"); return signal.lfilter(b, a, x)
def hp(x, f, order=2): b, a = signal.butter(order, f / (SR / 2), "high"); return signal.lfilter(b, a, x)
def bp(x, lo, hi, order=2): b, a = signal.butter(order, [lo / (SR / 2), hi / (SR / 2)], "band"); return signal.lfilter(b, a, x)
def sweep_bp(x, f0, f1, q=1.2, block=256):
    """a band-pass whose centre slides from f0 to f1 (whooshes, splashes)"""
    out = np.zeros_like(x); n = len(x); zi = None
    for s in range(0, n, block):
        k = s / max(1, n - 1); fc = f0 * (f1 / f0) ** k; bw = fc / q
        lo, hi = max(30, fc - bw / 2), min(SR / 2 - 100, fc + bw / 2)
        b, a = signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], "band")
        if zi is None or len(zi) != max(len(a), len(b)) - 1: zi = np.zeros(max(len(a), len(b)) - 1)
        y, zi = signal.lfilter(b, a, x[s:s + block], zi=zi); out[s:s + block] = y
    return out

def white(sec): return rng.standard_normal(int(sec * SR))
def pink(sec):
    w = white(sec); b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]; a = [1, -2.494956002, 2.017265875, -0.522189400]
    p = signal.lfilter(b, a, w); return p / (np.max(np.abs(p)) + 1e-9)
def expdecay(sec, tau, a=.002):
    t = np.arange(int(sec * SR)) / SR; e = np.exp(-t / tau); A = int(a * SR)
    if A > 1: e[:A] *= np.linspace(0, 1, A)
    return e

# ---------- modelled sounds ----------
def modal(freqs, decays, amps, sec, strike=.0015):
    """a struck object: a few decaying partials plus a tiny noise strike"""
    t = np.arange(int(sec * SR)) / SR; x = np.zeros_like(t)
    for f, d, a in zip(freqs, decays, amps):
        x += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t / d)
    n = int(strike * SR); x[:n] += rng.standard_normal(n) * .3 * np.linspace(1, 0, n)
    A = int(.0008 * SR); x[:A] *= np.linspace(0, 1, A)
    F = min(len(x) // 3, int(.06 * SR)); x[-F:] *= np.linspace(1, 0, F) ** 2  # never stop dead: that clicks
    return x

def coin(base=None):
    base = base or rng.uniform(2600, 4200)
    ratios = [1, 1.59, 2.14, 2.65, 3.41]; f = [base * r * rng.uniform(.99, 1.01) for r in ratios]
    return modal(f, [rng.uniform(.05, .16) for _ in f], [1, .55, .4, .25, .15], .35)

def thump(sec=.18, f0=150, f1=55, vol=1.0):
    t = np.arange(int(sec * SR)) / SR; ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / sec)) / SR
    return np.sin(ph) * np.exp(-t / (sec * .35)) * vol

def knock(f=900, sec=.08, vol=1.0):  # a hard little wooden tap
    return modal([f, f * 2.3, f * 3.9], [.012, .008, .005], [1, .5, .25], sec) * vol

# ---------- the room ----------
@functools.lru_cache(maxsize=None)
def ir(size=.55, damp=5200, early=True, seed=3):
    r = np.random.default_rng(seed); n = int(size * SR); t = np.arange(n) / SR
    tail = r.standard_normal(n) * np.exp(-t / (size / 6.5)); tail = lp(tail, damp)
    h = tail * .5
    if early:
        for d, g in [(.011, .5), (.017, .35), (.023, .3), (.031, .22), (.043, .16)]: h[int(d * SR)] += g
    h[0] = 1.0; return h / np.sqrt(np.sum(h ** 2))

def room(x, wet=.18, size=.55, damp=5200):
    w = signal.fftconvolve(x, ir(size, damp))[:len(x) + int(size * SR)]
    d = np.pad(x, (0, len(w) - len(x))); return d * (1 - wet) + w * wet * 1.6

def master(x, peak_db=-1.0, rms_db=-20.0, lo=90, hi=11000, tail=.002):
    """tidy up: no rumble, no fizz, a gentle limiter, consistent loudness, no clicks at the ends"""
    x = hp(x, lo); x = lp(x, hi, 2)
    # loudness on the part that's actually sounding
    a = np.abs(x); thr = .02 * a.max(); act = x[a > thr] if np.any(a > thr) else x
    rms = np.sqrt(np.mean(act ** 2)) + 1e-12; x = x * (10 ** (rms_db / 20) / rms)
    # soft-knee limiter
    lim = 10 ** (peak_db / 20); x = np.tanh(x / lim * .9) * lim / np.tanh(.9) if np.max(np.abs(x)) > lim * .7 else x
    x = np.clip(x, -lim, lim)
    # trim silence at the end, fade the last bit
    nz = np.where(np.abs(x) > 10 ** (-60 / 20))[0]; x = x[: (nz[-1] + 1) if len(nz) else len(x)]
    F = int(tail * SR) + int(.03 * SR); x[-F:] *= np.linspace(1, 0, F); return x

def save(name, x, kbps=80):
    p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", "-codec:a", "libmp3lame", "-b:a", f"{kbps}k", f"out/{name}.mp3"],
                       input=x.astype(np.float32).tobytes(), check=True)
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)))); fr = np.fft.rfftfreq(len(x), 1 / SR)
    cent = float(np.sum(fr * spec) / (np.sum(spec) + 1e-9))
    return {"name": name, "sec": round(len(x) / SR, 2), "peak_db": round(20 * np.log10(np.max(np.abs(x)) + 1e-12), 1), "centroid": int(cent), "kb": round(os.path.getsize(f"out/{name}.mp3") / 1024, 1)}
