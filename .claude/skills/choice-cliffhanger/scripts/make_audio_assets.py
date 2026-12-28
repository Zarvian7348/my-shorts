#!/usr/bin/env python3
"""Synthesise cartoon SFX + a light background music loop (no downloads, no licensing issues).

usage: make_audio_assets.py OUT_DIR [--seconds 50] [--bpm 108] [--seed 1]
writes OUT_DIR/sfx/*.wav and OUT_DIR/music.wav (48 kHz, 16-bit)
"""
import argparse
import os
import wave

import numpy as np

SR = 48000


def write(path, x, stereo=False):
    x = np.asarray(x, dtype=np.float64)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * 0.89
    if stereo and x.ndim == 1:
        x = np.stack([x, x], axis=1)
    data = (x * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2 if data.ndim == 2 else 1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def t_(d):
    return np.arange(int(SR * d)) / SR


def env(n, a=0.005, r=None):
    e = np.ones(n)
    na = max(1, int(SR * a))
    e[:na] = np.linspace(0, 1, na)
    if r:
        nr = min(n, int(SR * r))
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def sweep(f0, f1, d, shape="exp"):
    t = t_(d)
    f = f0 * (f1 / f0) ** (t / d) if shape == "exp" else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def sfx(out, rng):
    os.makedirs(out, exist_ok=True)
    # boing: spring wobble
    t = t_(0.7)
    f = 180 + 120 * np.exp(-5 * t) * np.sin(2 * np.pi * 9 * t) + 60 * np.exp(-3 * t)
    write(f"{out}/boing.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-4 * t) * env(len(t)))
    # pop: fast down-chirp + click
    p = sweep(1400, 180, 0.07) * np.exp(-t_(0.07) * 40)
    p[:60] += np.linspace(1, 0, 60)
    write(f"{out}/pop.wav", p)
    # whoosh: band-limited noise swell
    n = rng.standard_normal(int(SR * 0.45))
    n = lowpass(n, 3500) - lowpass(n, 400)
    e = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 2
    write(f"{out}/whoosh.wav", n * e)
    # slide whistle up / down with vibrato
    for name, a, b in (("slide_up", 500, 1800), ("slide_down", 1600, 380)):
        t = t_(0.6)
        f = a * (b / a) ** (t / 0.6) * (1 + 0.012 * np.sin(2 * np.pi * 7 * t))
        write(f"{out}/{name}.wav", (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.15 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * env(len(t), 0.02, 0.12))
    # record scratch
    t = t_(0.55)
    rate = np.where(t < 0.25, 1.0, -1.4)
    f = 300 + 900 * np.abs(np.sin(2 * np.pi * 2 * t)) * rate
    sc = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.6 + lowpass(rng.standard_normal(len(t)), 2500) * 0.8
    write(f"{out}/scratch.wav", sc * env(len(t), 0.003, 0.1))
    # ding (bell)
    t = t_(1.4)
    bell = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((1320, 1, 3), (2640, 0.5, 5), (3960, 0.25, 7), (1890, 0.3, 4)))
    write(f"{out}/ding.wav", bell * env(len(t), 0.002))
    # sparkle: random high blips
    sp = np.zeros(int(SR * 0.8))
    for i in range(9):
        st = int(SR * (i * 0.07 + rng.uniform(0, 0.02)))
        d = t_(0.12)
        blip = np.sin(2 * np.pi * rng.uniform(2500, 4500) * d) * np.exp(-d * 30)
        sp[st : st + len(blip)] += blip[: len(sp) - st]
    write(f"{out}/sparkle.wav", sp)
    # thud
    t = t_(0.35)
    write(f"{out}/thud.wav", sweep(120, 45, 0.35) * np.exp(-t * 12) + lowpass(rng.standard_normal(len(t)), 300) * np.exp(-t * 30) * 0.6)
    # phone buzz
    t = t_(0.6)
    write(f"{out}/buzz.wav", np.sin(2 * np.pi * 170 * t) * (np.sin(2 * np.pi * 24 * t) > 0) * (t % 0.3 < 0.22))
    # bass drop: deep sub dive + distortion tail
    t = t_(2.6)
    bd = np.sin(2 * np.pi * np.cumsum(70 - 36 * t / 2.6) / SR) * np.exp(-1.0 * t)
    bd = np.tanh(bd * 2.5)
    bd[: int(SR * 0.04)] += lowpass(rng.standard_normal(int(SR * 0.04)), 800) * 0.8
    write(f"{out}/bassdrop.wav", bd)
    # crash: smash + clatter + glass tinkles
    cr = np.zeros(int(SR * 1.4))
    nz = rng.standard_normal(int(SR * 0.5))
    cr[: len(nz)] += (nz - lowpass(nz, 600)) * np.exp(-t_(0.5) * 7) * 0.9
    cr[: int(SR * 0.3)] += sweep(140, 50, 0.3) * np.exp(-t_(0.3) * 14)
    for i in range(14):
        st0 = int(SR * (0.12 + rng.uniform(0, 0.9)))
        d = t_(0.15)
        tink = np.sin(2 * np.pi * rng.uniform(2800, 6200) * d) * np.exp(-d * 40) * rng.uniform(0.2, 0.6)
        cr[st0 : st0 + len(d)] += tink[: len(cr) - st0]
    for i in range(4):
        st0 = int(SR * (0.2 + i * 0.18 + rng.uniform(0, 0.05)))
        d = t_(0.12)
        clank = sum(np.sin(2 * np.pi * f * d) for f in (rng.uniform(300, 700), rng.uniform(900, 1500))) * np.exp(-d * 25) * 0.5
        cr[st0 : st0 + len(d)] += clank[: len(cr) - st0]
    write(f"{out}/crash.wav", cr)
    # ship horn: two low reedy notes, slow attack, long tail
    t = t_(2.0)
    hn = sum(np.sin(2 * np.pi * fr * h * t + h) / h ** 0.8 for fr in (98.0, 98.7, 123.5) for h in range(1, 13))
    hn = lowpass(np.tanh(hn * 0.45), 1500)
    write(f"{out}/horn.wav", hn * np.minimum(1, t / 0.14) * np.where(t > 0.85, np.exp(-(t - 0.85) * 4.6), 1))
    # cha-ching: drawer clunk, two bells, a spill of coins
    cc = np.zeros(int(SR * 1.3))

    def drop(sig, at, vol=1.0):
        s0 = int(SR * at)
        cc[s0 : s0 + len(sig)] += sig[: len(cc) - s0] * vol

    d = t_(0.09)
    drop((lowpass(rng.standard_normal(len(d)), 2600) * 2 + np.sin(2 * np.pi * 150 * d)) * np.exp(-d * 45), 0, 0.9)
    for at, fr in ((0.07, 2093.0), (0.17, 2793.8)):
        d = t_(0.9)
        drop(sum(a_ * np.sin(2 * np.pi * fr * r * d) * np.exp(-d * k) for r, a_, k in ((1, 1, 6), (2.01, 0.5, 9), (2.76, 0.35, 12))), at, 0.8)
    for i in range(16):
        d = t_(0.09)
        drop(np.sin(2 * np.pi * rng.uniform(3200, 6800) * d) * np.exp(-d * 55), 0.28 + i * 0.045 + rng.uniform(0, 0.03), rng.uniform(0.15, 0.4))
    write(f"{out}/chaching.wav", cc)
    # splat: wet slap plus a falling squelch
    t = t_(0.45)
    wet = lowpass(rng.standard_normal(len(t)), 1800) * np.exp(-t * 22) * 2.2
    f_ = 420 * np.exp(-t * 7) + 70 + 45 * np.sin(2 * np.pi * 31 * t) * np.exp(-t * 6)
    write(f"{out}/splat.wav", wet + np.sin(2 * np.pi * np.cumsum(f_) / SR) * np.exp(-t * 9) * 0.8)
    # sea wash: slow swells of filtered noise, for harbour scenes
    t = t_(9.0)
    nz = rng.standard_normal(len(t))
    sea = lowpass(nz, 700) * 2.2 + (lowpass(nz, 3000) - lowpass(nz, 700)) * 0.5
    write(f"{out}/waves.wav", sea * (0.45 + 0.55 * np.sin(np.pi * t / 3.1) ** 2) * env(len(t), 0.5, 0.8))
    # gull: two falling cries
    gl = np.zeros(int(SR * 1.2))
    for i, (at, ln) in enumerate(((0.0, 0.42), (0.5, 0.55))):
        d = t_(ln)
        x_ = d / ln
        fr = 1050 + 1150 * np.sin(np.pi * np.minimum(1, x_ * 1.25)) ** 0.7 * (1 - 0.35 * x_) + 55 * np.sin(2 * np.pi * 33 * d)
        ph = 2 * np.pi * np.cumsum(fr) / SR
        cry = (np.sin(ph) + 0.55 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * np.sin(np.pi * x_) ** 0.6
        s0 = int(SR * at)
        gl[s0 : s0 + len(d)] += cry * (0.8 if i == 0 else 1.0)
    write(f"{out}/gull.wav", gl)
    # spray can: three hissy bursts
    sp = np.zeros(int(SR * 1.1))
    for i in range(3):
        d = t_(0.24)
        nz = rng.standard_normal(len(d))
        hiss = (nz - lowpass(nz, 2500)) * env(len(d), 0.01, 0.08)
        s0 = int(SR * i * 0.32)
        sp[s0 : s0 + len(d)] += hiss
    write(f"{out}/spray.wav", sp)
    # drill / car buffer: buzzy sawtooth with a wobbling motor pitch
    t = t_(1.6)
    f = 190 + 25 * np.sin(2 * np.pi * 6 * t) + 40 * np.sin(2 * np.pi * 0.7 * t)
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    write(f"{out}/drill.wav", (saw * 0.6 + lowpass(rng.standard_normal(len(t)), 3000) * 0.25) * env(len(t), 0.05, 0.2))
    # angelic choir "aah" (major chord, soft vibrato)
    t = t_(1.8)
    ch = sum(np.sin(2 * np.pi * fr * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t + k)) * t) * (0.6 if k else 1) for k, fr in enumerate((523.25, 659.25, 783.99, 1046.5)))
    ch += 0.3 * sum(np.sin(2 * np.pi * fr * 2 * t) for fr in (523.25, 783.99))
    write(f"{out}/choir.wav", ch * env(len(t), 0.25, 0.6))
    # gasp-ish "dun dun" sting (two low brass-like hits)
    st = np.zeros(int(SR * 1.6))
    for i, fr in enumerate((110, 98)):
        d = t_(0.6 if i == 0 else 0.9)
        hit = sum(np.sin(2 * np.pi * fr * h * d) / h for h in range(1, 7)) * np.exp(-d * 2.2)
        s0 = int(SR * 0.45 * i)
        st[s0 : s0 + len(hit)] += hit
    write(f"{out}/sting.wav", st)


def ks_pluck(freq, dur, rng, bright=0.5):
    """Karplus-Strong plucked string (ukulele / guitar-ish)."""
    n = int(SR * dur)
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p) * bright + rng.uniform(-1, 1, p) * (1 - bright) * 0.3
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.996 * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out


def music(path, seconds, bpm, rng):
    beat = 60 / bpm
    n = int(SR * seconds)
    L = np.zeros(n)
    R = np.zeros(n)
    midi = lambda m: 440 * 2 ** ((m - 69) / 12)
    # C - G - Am - F, one chord per bar
    prog = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
    bass = [36, 43, 45, 41]
    melody = [76, 74, 72, 74, 76, 76, 76, None, 74, 74, 74, None, 76, 79, 79, None]
    cache = {}

    def add(sig, start, pan=0.0, vol=1.0):
        s = int(start * SR)
        if s >= n:
            return
        e = min(n, s + len(sig))
        L[s:e] += sig[: e - s] * vol * (1 - pan) * 0.5
        R[s:e] += sig[: e - s] * vol * (1 + pan) * 0.5

    bars = int(seconds / (beat * 4)) + 1
    for b in range(bars):
        ch = prog[b % 4]
        t0 = b * beat * 4
        # strum pattern: down on 1, up on &2, down on 3, up on &3, down on 4
        for k, off in enumerate((0, 1.5, 2, 2.5, 3)):
            for j, m in enumerate(ch if k % 2 == 0 else ch[::-1]):
                key = (m, round(0.9 * beat, 2))
                if key not in cache:
                    cache[key] = ks_pluck(midi(m), 0.9 * beat * 2, rng, 0.6)
                add(cache[key], t0 + off * beat + j * 0.012, pan=-0.3, vol=0.33 if k % 2 == 0 else 0.22)
        # soft round bass on 1 and 3
        for off in (0, 2):
            d = t_(beat * 1.6)
            add(np.sin(2 * np.pi * midi(bass[b % 4]) * d) * np.exp(-d * 2.2), t0 + off * beat, vol=0.5)
        # shaker on off-beats
        for k in range(8):
            d = t_(0.05)
            nz = rng.standard_normal(len(d)) * np.exp(-d * 90)
            add(nz - lowpass(nz, 4000), t0 + (k + 0.5) * beat / 2, pan=0.4, vol=0.06)
        # glockenspiel melody every other 2 bars
        if (b // 2) % 2 == 1:
            for k, m in enumerate(melody[(b % 2) * 8 : (b % 2) * 8 + 8]):
                if m is None:
                    continue
                d = t_(0.6)
                g = (np.sin(2 * np.pi * midi(m) * d) + 0.3 * np.sin(2 * np.pi * midi(m) * 2.76 * d)) * np.exp(-d * 6)
                add(g, t0 + k * beat / 2, pan=0.35, vol=0.18)
    mix = np.stack([L, R], axis=1)
    fade = int(SR * 1.0)
    mix[:fade] *= np.linspace(0, 1, fade)[:, None]
    write(path, mix)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--seconds", type=float, default=50)
    ap.add_argument("--bpm", type=float, default=108)
    ap.add_argument("--seed", type=int, default=1)
    a = ap.parse_args()
    rng = np.random.default_rng(a.seed)
    sfx(os.path.join(a.out, "sfx"), rng)
    music(os.path.join(a.out, "music.wav"), a.seconds, a.bpm, rng)
    print("wrote", os.path.join(a.out, "sfx"), "and music.wav")
