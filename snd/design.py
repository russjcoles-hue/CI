"""All 39 game sounds. Run: python3 design.py [names...]"""
import sys, json
import numpy as np
from lib import *

def chord(name, notes, dur, vel=1.0, rel=.3, spread=0.0):
    out = silence(0)
    for i, n in enumerate(notes): out = place(out, inst(name, n, dur, vel / np.sqrt(len(notes)) * 1.4, rel), i * spread)
    return out

def wah(x, t_open=.06, f_closed=650, curve=1.0):
    """muted-to-open brass: the filter opens over t_open seconds"""
    n = len(x); w = np.clip((np.arange(n) / SR) / t_open, 0, 1) ** curve
    return lp(x, f_closed) * (1 - w) + x * w

def impacts(times, maker):
    out = silence(0)
    for t, g in times: out = place(out, maker(), t, g)
    return out

S = {}
def snd(rms, **kw):
    def deco(f): S[f.__name__] = (f, rms, kw); return f
    return deco

# ---------- quiet interface sounds ----------
@snd(-27)
def tick(): return room(place(inst("marimba", "E6", .14, .6, .08), inst("woodblock", "A5", .06, .5, .04), 0), wet=.08, size=.3)
@snd(-30)
def click(): return inst("woodblock", "C6", .045, .6, .03)
@snd(-29)
def step(): return place(inst("woodblock", "D5", .05, .7, .04), knock(780, .05, .35), 0)
@snd(-22)
def deal():
    n = pink(.16); x = sweep_bp(n, 1800, 4600, q=1.3) * expdecay(.16, .04, .004)
    return room(place(x, thump(.05, 320, 190, .18), .055), wet=.06, size=.25)
@snd(-22)
def card():
    a = sweep_bp(pink(.26), 1400, 5000, q=1.2) * expdecay(.26, .07, .01)
    return room(place(a, sweep_bp(pink(.12), 3000, 1800, q=1.5) * expdecay(.12, .03, .003) * .6, .12), wet=.08, size=.3)

# ---------- things happening on the table ----------
@snd(-20)
def dice():
    def clack(f):  # a plastic die on wood: a bright clack and a short body knock
        return place(modal([f, f * 1.47, f * 2.31, f * 3.2], [.014, .01, .007, .005], [1, .6, .4, .2], .07), knock(f * .28, .05, .5), 0)
    out = silence(.9); t = 0.0; gap = .085; amp = 1.0
    while t < .72:
        for d in range(2):
            if rng.random() < .85: out = place(out, clack(rng.uniform(1700, 3100)), t + rng.uniform(0, .025), amp * rng.uniform(.6, 1))
        t += gap * rng.uniform(.8, 1.25); gap *= 1.08; amp *= .86
    rumble = lp(white(.8), 380) * expdecay(.8, .3, .05) * .35
    return room(place(out, rumble, 0), wet=.1, size=.35)
@snd(-21)
def whoosh():
    n = pink(.5); e = np.minimum(1, np.arange(len(n)) / (.18 * SR)) * expdecay(.5, .16, .001)
    a = sweep_bp(n, 320, 2600, q=1.0) * e; b = sweep_bp(pink(.5), 500, 3800, q=1.6) * e * .4
    return room(a + b, wet=.12, size=.45)
@snd(-18)
def stamp():
    paper = bp(white(.07), 900, 4500) * expdecay(.07, .016, .001)
    x = place(thump(.2, 220, 90, .45), knock(420, .1, 1.0), 0); x = place(x, knock(780, .06, .45), .002); x = place(x, paper, 0, 1.1)
    return room(x, wet=.12, size=.35)
@snd(-20)
def siren():
    hi, lo, seg = 870, 650, .34; n = int(seg * 4 * SR); t = np.arange(n) / SR
    f = np.where((t // seg) % 2 == 0, hi, lo).astype(float); f = lp(np.r_[f], 30, 1)  # smooth the steps
    f *= 1 + .006 * np.sin(2 * np.pi * 6 * t); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + .32 * np.sin(3 * ph) + .12 * np.sin(5 * ph)
    x *= np.minimum(1, t / .05) * np.minimum(1, (t[-1] - t) / .25)
    return room(lp(x, 2800), wet=.25, size=.9)
@snd(-21)
def coins():
    out = silence(.7)
    for k in range(16):
        out = place(out, coin(rng.uniform(1900, 3300)), .035 * k + rng.uniform(0, .03), rng.uniform(.35, 1) * (1 - k / 22))
    out = place(out, lp(white(.25), 700) * expdecay(.25, .06) * .25, .08)
    return room(lp(out, 8000), wet=.15, size=.4)
@snd(-18)
def kaching():
    ka = place(knock(260, .1, 1.0), bp(white(.05), 2000, 7000) * expdecay(.05, .012, .001), 0, .7)
    drawer = sweep_bp(pink(.28), 900, 320, q=1.4) * expdecay(.28, .12, .02) * .5
    bell = modal([2093, 2093 * 2.76, 2093 * 5.4, 1047], [.7, .35, .15, .5], [1, .35, .12, .25], 1.1) * .7
    bell = place(bell, inst("glockenspiel", "C7", .6, .55, .4), 0)
    x = place(place(ka, drawer, .02), bell, .07)
    return room(x, wet=.18, size=.6)
@snd(-19)
def payday():
    x = S["kaching"][0]()
    for i, n in enumerate(["G5", "B5", "D6", "G6"]): x = place(x, inst("marimba", n, .3, .8, .25), .24 + i * .07)
    return room(x, wet=.12, size=.6)
@snd(-21)
def flash():
    t = np.arange(int(.36 * SR)) / SR; f = 1200 * (4.2 ** (t / .36)); whine = np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / .36) ** 2 * .18
    shutter = place(knock(1900, .05, .8), bp(white(.08), 1500, 8000) * expdecay(.08, .02), .015, .7)
    return room(place(lp(whine, 6000), shutter, .35), wet=.12, size=.4)
@snd(-21)
def splash():
    body = sweep_bp(pink(.65), 2200, 380, q=.9) * expdecay(.65, .2, .006)
    out = body
    for k in range(9):  # bubbles: little rising chirps
        d = rng.uniform(.025, .05); tt = np.arange(int(d * SR)) / SR; f0 = rng.uniform(380, 900)
        ch = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2.2 * tt / d)) / SR) * np.sin(np.pi * tt / d) * .35
        out = place(out, ch, rng.uniform(.05, .55))
    return room(out, wet=.16, size=.5)
@snd(-22)
def peel():
    n = pink(.34); crackle = (rng.random(len(n)) < .004).astype(float); crackle = bp(np.convolve(crackle, np.hanning(40), "same"), 1500, 6000) * 3
    x = sweep_bp(n, 1500, 3800, q=2.4) * np.minimum(1, np.arange(len(n)) / (.05 * SR)) * expdecay(.34, .2) + crackle * .5
    return room(place(x, knock(1500, .04, .4), .33), wet=.08, size=.3)
@snd(-21)
def sparkle():
    out = silence(0)
    for i, n in enumerate(["G5", "B5", "D6", "E6", "G6"]):
        out = place(out, inst("celesta", n, .45, .9, .35), i * .06); out = place(out, inst("glockenspiel", n, .3, .3, .3), i * .06 + .01)
    return room(out, wet=.3, size=1.2, damp=6500)
@snd(-22)
def fire():
    rumble = lp(pink(1.1), 650) * np.minimum(1, np.arange(int(1.1 * SR)) / (.15 * SR)) * expdecay(1.1, .45)
    out = rumble * .8
    for k in range(26):
        c = bp(white(.012), 1400, 5500) * expdecay(.012, .0025, .0003)
        out = place(out, c, rng.uniform(0, .95), rng.uniform(.4, 1.2))
    for k in range(4): out = place(out, knock(rng.uniform(180, 320), .06, .6), rng.uniform(.05, .8))
    return room(out, wet=.12, size=.5)
@snd(-20)
def boots():
    out = silence(0)
    for i, t in enumerate([0, .32, .64]):
        s = place(thump(.12, 200, 90, .4), bp(white(.07), 500, 3200) * expdecay(.07, .02), 0, .9); s = place(s, knock(620, .06, .8), .004); s = place(s, knock(1300, .03, .3), .008)
        out = place(out, s, t, [1, .9, 1][i])
    return room(out, wet=.18, size=.6)
@snd(-19)
def slap():
    x = place(bp(white(.09), 700, 5200) * expdecay(.09, .02, .0005), thump(.1, 260, 120, .3), 0)
    return room(place(x, knock(700, .05, .35), 0), wet=.14, size=.45)
@snd(-20)
def crack():
    out = silence(0)
    for i, t in enumerate([0, .075, .16]):
        c = place(hp(white(.05), 1800) * expdecay(.05, .007, .0003), modal([1700 + i * 300, 2650 + i * 200], [.02, .012], [.5, .3], .06), 0)
        out = place(out, c, t, 1 - i * .15)
    return room(out, wet=.18, size=.6)
@snd(-19)
def smash():
    burst = sweep_bp(white(.5), 5000, 1100, q=.8) * expdecay(.5, .09, .001)
    out = place(burst, thump(.2, 120, 55, .7), 0)
    for k in range(22):
        f = rng.uniform(2600, 6800)
        out = place(out, modal([f, f * 1.38, f * 2.1], [rng.uniform(.02, .07)] * 3, [1, .5, .3], .12), rng.uniform(.03, .6), rng.uniform(.1, .4))
    return room(out, wet=.2, size=.7)
@snd(-22)
def zoom():
    t = np.arange(int(.55 * SR)) / SR; f = 170 * (7.5 ** (t / .55)); ph = 2 * np.pi * np.cumsum(f) / SR
    tone = sum(np.sin(k * ph) / k for k in range(1, 7)); tone = lp(tone, 2400) * np.minimum(1, t / .08) * np.minimum(1, (.55 - t) / .12) * .25
    air = sweep_bp(pink(.55), 400, 3200, q=1.2) * np.minimum(1, t / .2) * expdecay(.55, .3)
    return room(tone + air * .8, wet=.15, size=.5)
@snd(-20)
def clang():
    x = modal([520, 1130, 1550, 2140, 2890], [.9, .55, .4, .25, .15], [1, .7, .5, .35, .2], 1.6)
    return room(place(x, knock(420, .06, .7), 0), wet=.2, size=.8)

# ---------- musical moments (real instruments) ----------
@snd(-17)
def tada():
    x = inst("brass_section", "G4", .1, .8, .06)
    x = place(x, chord("brass_section", ["C5", "E5", "G5"], .85, 1.0, .4), .14)
    x = place(x, inst("timpani", "C3", .9, .9, .5), .14)
    return room(x, wet=.22, size=1.1)
@snd(-17)
def fanfare():
    x = silence(0)
    for i, n in enumerate(["C5", "E5", "G5"]): x = place(x, inst("trumpet", n, .11, .9, .06), i * .12)
    x = place(x, inst("trumpet", "C6", .26, .9, .1), .36)
    x = place(x, chord("brass_section", ["C5", "E5", "G5", "C6"], .9, 1.0, .45), .64)
    x = place(x, inst("timpani", "C3", .9, 1.0, .5), .64); x = place(x, inst("timpani", "G2", .3, .7, .2), .5)
    return room(x, wet=.24, size=1.2)
@snd(-17)
def jackpot():
    x = silence(0)
    for i, n in enumerate(["C5", "E5", "G5", "C6", "E6", "G6"]): x = place(x, inst("glockenspiel", n, .25, .7, .25), i * .055)
    x = place(x, chord("brass_section", ["C5", "E5", "G5"], 1.0, 1.0, .5), .34)
    x = place(x, inst("timpani", "C3", 1.0, .9, .5), .34)
    for k in range(8): x = place(x, coin(), .4 + k * .06 + rng.uniform(0, .03), .25)
    return room(x, wet=.24, size=1.2)
@snd(-18)
def trombone():
    x = silence(0)
    for i, (n, d) in enumerate([("G3", .27), ("Gb3", .27), ("F3", .27), ("E3", 1.0)]):
        nt = wah(inst("trombone", n, d, .9, .12 if i < 3 else .4), .09, 500)
        if i == 3: nt = vibrato(glide(nt, 1, .985), 5.2, 35, .2)
        x = place(x, nt, i * .3)
    return room(lp(x, 4000), wet=.16, size=.7)
@snd(-17)
def dundun():
    x = silence(0)
    for t, n, d in [(0, "D3", .18), (.25, "D3", .18), (.52, "Bb2", 1.0)]:
        x = place(x, chord("brass_section", [n, name_of(midi(n) + 12)], d, 1.0, .5 if d > .5 else .12), t)
        x = place(x, inst("string_ensemble_1", name_of(midi(n) - 12), d, .7, .5 if d > .5 else .1), t)
        x = place(x, inst("timpani", n if midi(n) <= midi("D3") else "D3", d + .2, .9, .3), t)
    return room(x, wet=.25, size=1.3)
@snd(-18)
def bwomp():
    def horn(n, d, r):  # tuba for the weight, trombone so a phone speaker can hear it
        return place(inst("tuba", n, d, .8, r), inst("trombone", n, d, .7, r), 0)
    a = glide(horn("E3", .38, .1), 1, .84, .7); b = vibrato(glide(horn("C3", .75, .3), 1, .75, .8), 4.5, 30, .1)
    return room(lp(place(a, b, .38), 2600), wet=.14, size=.6)
@snd(-19)
def meh():
    x = place(inst("muted_trumpet", "G4", .22, .85, .08), vibrato(inst("muted_trumpet", "F4", .55, .85, .25), 5, 30, .15), .27)
    return room(x, wet=.16, size=.6)
@snd(-20)
def gain():
    x = place(inst("marimba", "E5", .2, 1, .2), inst("marimba", "B5", .35, 1, .3), .09)
    return room(place(x, inst("vibraphone", "B5", .5, .35, .4), .09), wet=.16, size=.6)
@snd(-20)
def loss():
    x = place(inst("marimba", "G4", .2, 1, .15), inst("marimba", "C4", .4, 1, .3), .11)
    x = place(x, inst("vibraphone", "C5", .4, .35, .3), .11)
    return room(place(x, inst("pizzicato_strings", "C4", .4, .45, .2), .11), wet=.14, size=.6)
@snd(-20)
def pass_():
    x = silence(0)
    for i, n in enumerate(["C5", "E5", "G5"]): x = place(x, inst("marimba", n, .3, 1, .25), i * .09)
    return room(place(x, inst("vibraphone", "C6", .6, .35, .5), .2), wet=.16, size=.6)
@snd(-20)
def slip():
    x = silence(0)
    for i, n in enumerate(["E5", "Eb5", "D5", "C5"]):
        x = place(x, inst("vibraphone", n, .2 if i < 3 else .7, .8, .2 if i < 3 else .5), i * .17); x = place(x, inst("marimba", n, .15, .45, .12), i * .17)
    return room(x, wet=.2, size=.8)
@snd(-21)
def pause():
    x = place(inst("tubular_bells", "G5", .5, .8, .6), inst("tubular_bells", "D5", .9, .8, .8), .32)
    return room(lp(x, 6000), wet=.24, size=1.1)
@snd(-19)
def waste():
    x = chord("trombone", ["A2", "Ab2"], .42, 1.0, .18)
    return room(lp(wah(x, .12, 420), 1800), wet=.14, size=.6)
@snd(-19)
def audit():
    x = place(inst("pizzicato_strings", "D5", .25, 1, .2), inst("pizzicato_strings", "A4", .5, 1, .35), .22)
    x = place(x, inst("pizzicato_strings", "D4", .25, .45, .2), 0); x = place(x, inst("pizzicato_strings", "A3", .5, .45, .35), .22)
    x = place(x, inst("timpani", "A2", .5, .2, .3), .22)
    return room(x, wet=.18, size=.7)
@snd(-20)
def right():
    x = place(inst("marimba", "G5", .2, 1, .15), inst("marimba", "C6", .35, 1, .3), .08)
    return room(place(x, inst("glockenspiel", "C7", .4, .25, .35), .08), wet=.16, size=.6)
@snd(-21)
def wrong():
    x = place(inst("marimba", "Bb4", .16, 1, .1), inst("marimba", "A4", .35, 1, .25), .12)
    return room(lp(place(x, knock(300, .06, .4), 0), 3000), wet=.1, size=.4)

if __name__ == "__main__":
    want = sys.argv[1:] or list(S); report = []
    for k in want:
        f, rms, kw = S[k]; name = k.rstrip("_")
        x = master(f(), rms_db=rms, **kw); report.append(save(name, x))
    for r in report: print(r)
    json.dump(report, open("out/report.json", "w"))
