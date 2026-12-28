#!/usr/bin/env python3
"""Check a finished episode.   usage: check_episode.py <slug>

Listens to every line in the final mix, looks for frames that jump without a cut and for exposed set edges,
and writes contact sheets to shorts/<slug>/out/checks/. The sheets still need a human-style look.
"""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from build_episode import FPS, clarity, load16k  # noqa: E402

ep = os.path.abspath(os.path.join(HERE, "../../../../shorts", sys.argv[1]))
video = f"{ep}/final_short.mp4"
E = json.load(open(f"{ep}/episode.json"))


def ff(*a):
    return subprocess.check_output(["ffmpeg", "-v", "error", *a])


def speech():
    from faster_whisper import WhisperModel

    m = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=2)
    x = load16k(video)
    out = []
    for l in E["lines"]:
        segs, _ = m.transcribe(x[int(max(0, l["start"] - 0.15) * 16000) : int((l["end"] + 0.2) * 16000)], word_timestamps=True, language="en")
        heard = [(w.word, 0, 0) for s in segs for w in s.words]
        c = clarity(l["text"].split(), heard)
        out.append(f"  {'ok' if c >= 0.75 else 'UNCLEAR'} {c:.2f} {l['speaker']}: {l['text']}" + ("" if c >= 0.75 else f"   (heard:{''.join(h[0] for h in heard)})"))
    return "speech in the final mix:\n" + "\n".join(out)


def motion():
    w, h = 108, 192
    f = np.frombuffer(ff("-i", video, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "gray", "-"), np.uint8).reshape(-1, h, w).astype(np.int16)
    d = np.abs(np.diff(f, axis=0)).mean((1, 2))
    planned = {s["from"] for s in E["scenes"]} | {round(l["start"] * FPS) - 3 for l in E["lines"] if l.get("cut")} | {E["freezeFrame"]} | set(E.get("flashes", [])) | {s["f"] for s in E.get("stamps", [])}
    # a glitch is one frame that changes far more than the frames on both sides of it
    bad = [i + 1 for i in range(1, len(d) - 1) if d[i] > 8 and d[i] > 2.2 * max(d[i - 1], d[i + 1], 1) and not any(-3 <= i + 1 - p <= 3 for p in planned)]
    still = f[E["freezeFrame"] + 60 :]
    return f"single-frame jumps without a cut: {bad or 'none'}\nfreeze drift: {np.abs(np.diff(still, axis=0)).mean():.2f} (0 = perfectly still)"


def edges():
    bad = []
    for name, crop, axis in (("left", "12:1920:0:0", 1), ("right", "12:1920:1068:0", 1), ("top", "1080:12:0:0", 2), ("bottom", "1080:12:0:1908", 2)):
        w, h = map(int, crop.split(":")[:2])
        f = np.frombuffer(ff("-i", video, "-vf", f"select='not(mod(n,3))',crop={crop}", "-vsync", "0", "-f", "rawvideo", "-pix_fmt", "gray", "-"), np.uint8).reshape(-1, h, w)
        line = f.astype(float).mean(axis)
        if name in ("right", "bottom"):
            line = line[:, ::-1]
        bad += [(name, i * 3) for i, l in enumerate(line) if l[0] < 30 and l[8] - l[0] > 25]
    return f"exposed set edges: {sorted(bad)[:8] or 'none'}"


def sheets():
    os.makedirs(f"{ep}/out/checks", exist_ok=True)
    # two looks at every line (as it lands, and near its end), plus the freeze
    fr = sorted({round(l["start"] * FPS) + 6 for l in E["lines"]} | {round(l["end"] * FPS) - 2 for l in E["lines"]} | {E["freezeFrame"] - 1, E["freezeFrame"] + 45, E["durationInFrames"] - 5})
    paths = []
    for k in range(0, len(fr), 8):
        part = fr[k : k + 8]
        sel = "+".join(f"eq(n,{n})" for n in part)
        p = f"{ep}/out/checks/sheet_{k // 8 + 1}.png"
        ff("-y", "-i", video, "-vf", f"select='{sel}',scale=270:-1,tile={len(part)}x1", "-frames:v", "1", "-vsync", "0", p)
        paths.append(p)
    return "contact sheets:\n" + "\n".join(f"  {p}" for p in paths)


if __name__ == "__main__":
    with ThreadPoolExecutor(4) as pool:
        for r in pool.map(lambda fn: fn(), (speech, motion, edges, sheets)):
            print(r)
