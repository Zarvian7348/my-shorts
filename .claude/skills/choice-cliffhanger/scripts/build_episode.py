#!/usr/bin/env python3
"""Turn a dialogue draft (draft.json) into a render-ready episode.json + audio for the
CartoonCliffhanger Remotion composition.

usage:
  build_episode.py shorts/<slug>/draft.json                 # Piper TTS, one voice per character
  build_episode.py shorts/<slug>/draft.json --voice my_voice.mp3   # user's own recording of the whole dialogue
  build_episode.py shorts/<slug>/draft.json --skip-tts      # reuse audio/lines/NN.wav (e.g. made with ElevenLabs)

Writes, next to draft.json:
  audio/lines/NN.wav, audio/vo.wav, audio/track_<speaker>.wav, audio/music.wav, audio/sfx/*.wav, episode.json
and copies everything the render needs into remotion/public/<slug>/.
"""
import argparse
import difflib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
SR = 48000
VOICES = os.path.expanduser("~/.cache/piper-voices")
MIN_DUR, MAX_DUR, FREEZE_LEN = 40.0, 50.0, 5.0
BEAT = 60 / 108  # the music loop's tempo (make_audio_assets.py)
LINE_LUFS = -16.0  # every line is levelled to this, so no character is quieter than another


def sh(*a, **k):
    return subprocess.run(a, check=True, **k)


def duration(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]))


def load16k(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"])
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split()


def norm(w):
    w = re.sub(r"[^a-z0-9']", "", w.lower().replace("é", "e").replace("’", "'"))
    if w.isdigit() and int(w) < 100:  # whisper writes "40" for "forty"
        n = int(w)
        return ONES[n] if n < 20 else TENS[n // 10 - 2] + (ONES[n % 10] if n % 10 else "")
    return w


def spoken(words):
    """Words as a listener hears them: "she's" is "she is", and "headlight's" sounds just like "headlights"."""
    out = []
    for w in map(norm, words):
        m = re.fullmatch(r"(\w+)'(s|re|ll|ve|m)", w)
        if m and (m[2] != "s" or m[1] in ("she", "he", "it", "that", "there", "what", "where", "who", "here")):
            out += [m[1], {"s": "is", "re": "are", "ll": "will", "ve": "have", "m": "am"}[m[2]]]
        else:
            out.append(w.replace("'", ""))
    return [w for w in out if w]


def clarity(tokens, heard):
    """How much of the line speech recognition understood, 0..1."""
    a, b = spoken(tokens), spoken(w[0] for w in heard)
    return difflib.SequenceMatcher(a=a, b=b, autojunk=False).ratio()


_model = None


def whisper_words(path):
    global _model
    from faster_whisper import WhisperModel

    if _model is None:
        _model = WhisperModel("base.en", device="cpu", compute_type="int8")
    segs, _ = _model.transcribe(load16k(path), word_timestamps=True, language="en")
    return [(w.word, w.start, w.end) for s in segs for w in s.words]


def align(tokens, heard, dur):
    """Give every script token a (start, end) using whisper's words; interpolate any gaps."""
    a = [norm(t) for t in tokens]
    b = [norm(w[0]) for w in heard]
    times = [None] * len(tokens)
    for blk in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (heard[blk.b + k][1], heard[blk.b + k][2])
    i = 0
    while i < len(tokens):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(tokens) and times[j] is None:
            j += 1
        lo = times[i - 1][1] if i > 0 else 0.0
        hi = times[j][0] if j < len(tokens) else dur
        step = max(0.05, (hi - lo) / (j - i))
        for q in range(i, j):
            times[q] = (lo + (q - i) * step, lo + (q - i + 1) * step)
        i = j
    return times


def tighten(src, dst, max_pause=0.2, sr=22050):
    """Copy a spoken line without its dead air: no silence before/after, and pauses inside capped at max_pause."""
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", src, "-f", "s16le", "-ac", "1", "-ar", str(sr), "-"])
    x = np.frombuffer(raw, np.int16).astype(np.float32)
    h = sr // 100
    e = np.array([np.sqrt((x[i : i + h] ** 2).mean()) for i in range(0, max(1, len(x) - h), h)])
    on = np.flatnonzero(e > max(e.max() * 0.03, 90))
    if len(on) == 0:
        shutil.copy(src, dst)
        return
    # keep 50 ms before and 80 ms after each voiced run, so soft consonants and word tails aren't clipped
    runs = []
    for i in on:
        a, b = max(0, i - 5), min(len(e), i + 9)
        if runs and a - runs[-1][1] <= max_pause * 100:
            runs[-1][1] = max(runs[-1][1], b)
        else:
            runs.append([a, b])
    fade = np.linspace(0, 1, sr // 200)
    out = []
    for k, (a, b) in enumerate(runs):
        seg = x[a * h : b * h].copy()
        seg[: len(fade)] *= fade
        seg[-len(fade) :] *= fade[::-1]
        if k:
            out.append(np.zeros(int(max_pause * sr), np.float32))
        out.append(seg)
    with wave.open(dst, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(np.concatenate(out).astype(np.int16).tobytes())


def line_gain(path):
    """Linear gain that brings one spoken line to LINE_LUFS (falls back to RMS for clips too short to gate)."""
    t = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", t)
    lufs = float(m[-1]) if m else -70.0
    if lufs <= -60:
        x = load16k(path)
        lufs = 20 * math.log10(max(1e-6, float(np.sqrt((x[np.abs(x) > 0.02] ** 2).mean() if (np.abs(x) > 0.02).any() else 1e-6))))
    return 10 ** (max(-10.0, min(10.0, LINE_LUFS - lufs)) / 20)


def piper(text, voice, length_scale, out, speaker=None, pitch=0.0):
    model = os.path.join(VOICES, voice + ".onnx")
    if not os.path.exists(model):
        sys.exit(f"missing Piper voice {model}: download {voice}.onnx and .onnx.json from huggingface.co/rhasspy/piper-voices")
    extra = []
    if speaker is not None:  # multi-speaker voices such as en_GB-vctk-medium: name ("p226") or number
        ids = json.load(open(model + ".json")).get("speaker_id_map", {})
        extra = ["--speaker", str(ids.get(str(speaker), speaker))]
    raw = out + ".raw.wav" if pitch else out
    sh(sys.executable, "-m", "piper", "-m", model, "--length-scale", str(length_scale), "--sentence-silence", "0.08", *extra, "-f", raw, input=text.encode(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={**os.environ, "OMP_NUM_THREADS": "1"})
    if pitch:  # semitones; tempo is kept
        sh("ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"rubberband=pitch={2 ** (pitch / 12):.5f}:formant=preserved,highpass=f=80,equalizer=f=2800:t=q:w=1:g=3", out)  # presence keeps low voices clear
        os.remove(raw)


def blinks(seed, until):
    """Frames where a character with this seed has their eyes shut (a port of blinkAt in rig/library.ts)."""

    def h(n, sd):
        x = math.sin(n * 127.1 + sd * 311.7) * 43758.5453
        return x - math.floor(x)

    out, t, i = set(), 0, 0
    while t < until + 10:
        t += math.floor(FPS * (2 + 2.5 * h(i, seed)) + 0.5)
        out |= set(range(t, t + 5))
        if h(i, seed + 9) > 0.8:
            out |= set(range(t + 8, t + 13))
        i += 1
    return out


def wide_eyed(keys, a, b):
    """Frames in [a, b) where this character looks shocked or panicked."""
    out, cur, at = set(), None, 0
    for k in [*sorted((k for k in keys if k.get("expr")), key=lambda k: k["f"]), {"f": b, "expr": None}]:
        if cur in ("shocked", "panicked"):
            out |= set(range(max(a, at), min(b, k["f"])))
        cur, at = k["expr"], k["f"]
    return out


def place(files_starts, total, out, gains=None):
    """Mix line files at start times into one stereo 48 kHz track of `total` seconds."""
    if not files_starts:
        sh("ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=stereo", "-t", str(total), out)
        return
    inputs, flt = [], []
    for i, (f, st) in enumerate(files_starts):
        inputs += ["-i", f]
        g = 1.0 if gains is None else gains[i]
        flt.append(f"[{i}:a]aresample={SR},volume={g},adelay={int(st * 1000)}:all=1[a{i}]")
    flt.append("".join(f"[a{i}]" for i in range(len(files_starts))) + f"amix=inputs={len(files_starts)}:normalize=0,alimiter=limit=0.95:level=disabled,apad=whole_dur={total}[o]")
    sh("ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(flt), "-map", "[o]", "-t", str(total), "-ac", "2", "-ar", str(SR), out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("draft")
    ap.add_argument("--voice", help="user recording of the whole dialogue (my_voice.mp3)")
    ap.add_argument("--skip-tts", action="store_true")
    ap.add_argument("--retake", help="re-voice only these line numbers (from 0), e.g. 7,12; keep every other take")
    ap.add_argument("--repo", default=os.path.abspath(os.path.join(HERE, "../../../..")))
    a = ap.parse_args()

    D = json.load(open(a.draft))
    work = os.path.dirname(os.path.abspath(a.draft))
    os.makedirs(f"{work}/audio/lines", exist_ok=True)
    os.makedirs(f"{work}/audio/tight", exist_ok=True)
    lines = D["lines"]
    cast = D["cast"]
    if not a.voice:
        for cand in (f"{work}/my_voice.mp3", f"{a.repo}/my_voice.mp3"):
            if os.path.exists(cand):
                a.voice = cand
                print("using override voice", cand)
                break

    # ---------- 1. audio per line + timing ----------
    if a.voice:
        src = f"{work}/audio/vo_user.wav"
        sh("ffmpeg", "-v", "error", "-y", "-i", a.voice, "-ar", str(SR), "-ac", "2", src)
        dur = duration(src)
        heard = whisper_words(src)
        toks, owner = [], []
        for li, l in enumerate(lines):
            for t in l["text"].split():
                toks.append(t)
                owner.append(li)
        times = align(toks, heard, dur)
        for li, l in enumerate(lines):
            idx = [k for k, o in enumerate(owner) if o == li]
            l["start"], l["end"] = times[idx[0]][0], times[idx[-1]][1]
            l["_words"] = [(toks[k], times[k][0] - l["start"], times[k][1] - l["start"]) for k in idx]
            l["_dur"] = l["end"] - l["start"]
        story_end = lines[-1]["end"]
    else:
        only = {int(n) for n in a.retake.split(",")} if a.retake else None
        for i, l in enumerate(lines):
            l["_file"] = f"{work}/audio/lines/{i:02d}.wav"
            l["_new"] = not a.skip_tts and (only is None or i in only)
            if not l["_new"] and not os.path.exists(l["_file"]):
                sys.exit(f"{l['_file']} is missing; run without --skip-tts / --retake")

        def record(l, dst):
            c = cast[l["speaker"]]
            # "tts" lets the spoken text differ from the subtitle (pronunciation, a comma for timing)
            piper(l.get("tts", l["text"]), c.get("voice", "en_US-ryan-high"), l.get("lengthScale", c.get("lengthScale", 0.95)), dst, c.get("speaker"), c.get("pitch", 0.0))

        def trim(l, src):
            if not D.get("tighten", True):
                return src
            tight = f"{work}/audio/tight/{os.path.basename(src)}"
            tighten(src, tight, l.get("maxPause", D.get("maxPause", 0.2)))
            return tight

        with ThreadPoolExecutor(max(1, (os.cpu_count() or 2) - 1)) as pool:
            list(pool.map(lambda l: record(l, l["_file"]), [l for l in lines if l["_new"]]))
            for l in lines:
                l["_src"] = l["_file"]
            # listen back: a line speech recognition can't follow gets three more takes, and the clearest one wins
            for l, f in zip(lines, pool.map(lambda l: trim(l, l["_src"]), lines)):
                l["_file"], l["_heard"] = f, whisper_words(f)
                l["_clear"] = clarity(l["text"].split(), l["_heard"])
            unclear = [l for l in lines if l["_new"] and l["_clear"] < 0.92]
            jobs = [(l, l["_src"].replace(".wav", f".take{k}.wav")) for l in unclear for k in (2, 3, 4)]
            list(pool.map(lambda j: record(*j), jobs))
            for l, take in jobs:
                heard = whisper_words(trim(l, take))
                c = clarity(l["text"].split(), heard)
                if c > l["_clear"] + 0.01:
                    shutil.copy(take, l["_src"])
                    trim(l, l["_src"])
                    l["_clear"], l["_heard"] = c, heard
                os.remove(take)
            for l in unclear:
                print(f"  retook {l['speaker']}: {l['text']!r} -> clarity {l['_clear']:.2f}")
        for l in lines:
            l["_dur"] = duration(l["_file"])
            l["_gain"] = line_gain(l["_file"])
        # gaps: pauseBefore, or 0.28 s (0.55 s on a scene change); stretch to reach the 40 s minimum
        gaps = []
        for i, l in enumerate(lines):
            base = l.get("pauseBefore", 0.55 if i and l.get("scene") != lines[i - 1].get("scene") else 0.28)
            gaps.append(0.15 if i == 0 else base)
        speech = sum(l["_dur"] for l in lines)
        target_end = MIN_DUR - FREEZE_LEN - 0.3
        story = speech + sum(gaps)
        if story < target_end:
            extra = target_end - story
            w = [g for g in gaps[1:]]
            tot = sum(w) or 1
            gaps = [gaps[0]] + [g + extra * g / tot for g in gaps[1:]]
        if speech + sum(gaps) > MAX_DUR - FREEZE_LEN - 0.3:
            sys.exit(f"dialogue runs {speech + sum(gaps):.1f}s; it must end by {MAX_DUR - FREEZE_LEN - 0.3:.1f}s. Cut words or lower lengthScale.")
        t = 0.0
        for g, l in zip(gaps, lines):
            t += g
            l["start"] = t
            t += l["_dur"]
            l["end"] = t
        story_end = t
        for l in lines:
            toks = l["text"].split()
            tm = align(toks, l["_heard"], l["_dur"])
            l["_words"] = [(tok, s, e) for tok, (s, e) in zip(toks, tm)]

    total = max(MIN_DUR, math.ceil((story_end + 0.35 + FREEZE_LEN) * FPS) / FPS)
    if total > MAX_DUR + 0.01:
        sys.exit(f"episode would be {total:.1f}s (> {MAX_DUR}s). Cut words.")
    freeze_frame = round((total - FREEZE_LEN) * FPS)
    n_frames = round(total * FPS)

    # ---------- 2. tracks ----------
    speakers = sorted(set(l["speaker"] for l in lines))
    if a.voice:
        # gate the user's recording per speaker (lip-sync source), full mix = the recording
        place([(src, 0)], total, f"{work}/audio/vo.wav")
        for spk in speakers:
            spans = [(l["start"] - 0.05, l["end"] + 0.05) for l in lines if l["speaker"] == spk]
            expr = "+".join(f"between(t,{s:.3f},{e:.3f})" for s, e in spans) or "0"
            sh("ffmpeg", "-v", "error", "-y", "-i", src, "-af", f"volume='if({expr},1,0)':eval=frame", "-t", str(total), f"{work}/audio/track_{spk}.wav")
    else:
        place([(l["_file"], l["start"]) for l in lines], total, f"{work}/audio/vo.wav", [l["_gain"] for l in lines])
        for spk in speakers:
            mine = [l for l in lines if l["speaker"] == spk]
            place([(l["_file"], l["start"]) for l in mine], total, f"{work}/audio/track_{spk}.wav", [l["_gain"] for l in mine])

    # ---------- 3. SFX + music ----------
    if not os.path.exists(f"{work}/audio/sfx/bassdrop.wav") or not os.path.exists(f"{work}/audio/music.wav"):
        sh(sys.executable, os.path.join(HERE, "make_audio_assets.py"), f"{work}/audio", "--seconds", str(math.ceil(total) + 1), "--seed", str(D.get("seed", 1)))

    # ---------- 4. scenes ----------
    # A scene starts "lead" seconds (0.35) before its first line. A scene with no lines is a silent beat: it takes
    # the "hold" seconds right before the next scene, so leave room for it with pauseBefore on that scene's line.
    scenes = []
    next_from = n_frames
    for si, s in reversed(list(enumerate(D["scenes"]))):
        first = next((l for l in lines if l.get("scene") == s["id"]), None)
        if si == 0:
            start_f = 0
        elif first:
            start_f = round((first["start"] - s.get("lead", 0.35)) * FPS)
        else:
            start_f = next_from - round(s["hold"] * FPS)
        next_from = start_f
        sc = {"id": s["id"], "from": start_f, "background": s["background"], "actors": s["actors"], "shot": s.get("shot", {"type": "wide"})}
        for k in ("variant", "props", "quiet", "subY", "player"):
            if s.get(k):
                sc[k] = s[k]
        scenes.insert(0, sc)
    for x, y in zip(scenes, scenes[1:]):
        if y["from"] <= x["from"]:
            sys.exit(f"scene {y['id']} starts before {x['id']}: give its first line a longer pauseBefore")
    for i, s in enumerate(scenes):
        s["to"] = scenes[i + 1]["from"] if i + 1 < len(scenes) else n_frames

    # ---------- 5. keys ----------
    keys = {c: [{"f": 0, "expr": cast[c].get("expr", "neutral"), "pose": cast[c].get("pose", "idle")}] for c in cast}
    sfx = []
    stamps = []
    flashes = []
    prop_keys = []
    shakes = []
    punches = []
    words = []

    def many(v):
        return v if isinstance(v, list) else [v] if v else []

    def cue(l, at, offset=0.0):
        """Frame for a cue: "start", "end", seconds into the line, or the word it should land on, plus an offset in seconds."""
        if offset:
            return cue(l, at) + round(offset * FPS)
        f0 = round(l["start"] * FPS)
        if at == "start":
            return f0
        if at == "end":
            return round(l["end"] * FPS)
        if isinstance(at, str):
            hit = next((s for tok, s, _ in l["_words"] if norm(tok) == norm(at)), None)
            if hit is None:
                sys.exit(f"cue word {at!r} is not in the line {l['text']!r}")
            return round((l["start"] + hit) * FPS)
        return f0 + round(float(at) * FPS)

    for l in lines:
        f0 = round(l["start"] * FPS)
        f1 = round(l["end"] * FPS)
        spk = l["speaker"]
        k = {"f": max(0, f0 - 4), "expr": l.get("expr"), "pose": l.get("pose", "talk")}
        if l.get("jump"):
            k["jump"] = True
        if l.get("look"):
            k["look"] = l["look"]
        if l.get("turn") is not None:
            k["turn"] = l["turn"]
        keys[spk].append({kk: v for kk, v in k.items() if v is not None})
        if not l.get("hold"):
            keys[spk].append({"f": f1 + 8, "pose": l.get("after", "idle"), "_revert": True, "_owner": max(0, f0 - 4)})
        for who, r in [(who, r) for who, rs in (l.get("react") or {}).items() for r in many(rs)]:
            rf = f0 + round(r.get("delay", 0.25) * FPS)
            rk = {"f": rf, "expr": r.get("expr"), "pose": r.get("pose"), "jump": r.get("jump"), "look": r.get("look"), "turn": r.get("turn")}
            keys[who].append({kk: v for kk, v in rk.items() if v is not None})
            if r.get("pose") and not r.get("hold"):
                keys[who].append({"f": f1 + 10, "pose": "idle", "_revert": True, "_owner": rf})
        for s in l.get("sfx") or []:
            ff = cue(l, s.get("at", "start"), s.get("offset", 0.0))
            if s.get("snap"):  # onto the nearest beat of the music, for drum loops
                ff = round(round(ff / FPS / BEAT) * BEAT * FPS)
            sfx.append({"f": max(0, ff), "name": s["name"], "vol": s.get("vol", 0.6), **({"dur": s["dur"]} if "dur" in s else {})})
        if l.get("flash"):
            at = l["flash"] if isinstance(l["flash"], (int, float)) and not isinstance(l["flash"], bool) else 0.15
            flashes.append(f0 + round(float(at) * FPS))
            sfx.append({"f": f0 + round(float(at) * FPS), "name": "choir", "vol": 0.55})
        for pk in many(l.get("prop")):  # change a prop on cue: {"id": "car", "at": "flames", "set": {"flames": true}}
            prop_keys.append({"f": max(0, cue(l, pk.get("at", "start"), pk.get("offset", 0.0))), "id": pk["id"], "set": pk["set"]})
        for sh_ in many(l.get("shake")):
            shakes.append({"f": max(0, cue(l, sh_.get("at", "start"), sh_.get("offset", 0.0))), "dur": sh_.get("dur", 0.3), "amp": sh_.get("amp", 12), **({"flat": True} if sh_.get("flat") else {})})
        for st in many(l.get("stamp")):
            ff = cue(l, st.get("at", "start"), st.get("offset", 0.0))
            stamps.append({"f": max(0, ff), "text": st["text"], **{k: st[k] for k in ("color", "dur", "x", "y", "size", "soft") if k in st}})
            if st.get("sfx", "thud"):
                sfx.append({"f": max(0, ff), "name": st.get("sfx", "thud"), "vol": st.get("vol", 0.6)})
        for tok, s, e in l["_words"]:
            words.append({"word": tok, "start": round(l["start"] + s, 3), "end": round(l["start"] + e, 3), "speaker": spk})
        if l.get("punch"):
            punches.append(round((l["start"] + l["_words"][-1][1]) * FPS))
    for c, fk in (D.get("freeze") or {}).items():
        keys[c].append({"f": freeze_frame - 10, **fk})
    # a "back to idle" reset must never land on top of the character's next action
    for c in keys:
        keys[c].sort(key=lambda k: k["f"])
        kept = []
        for i, k in enumerate(keys[c]):
            if k.get("_revert"):
                # skip it if a newer pose started after the key it resets (or starts right after it)
                if any(not n.get("_revert") and "pose" in n and k["_owner"] < n["f"] <= k["f"] + 6 for n in keys[c]):
                    continue
                k = {kk: v for kk, v in k.items() if kk not in ("_revert", "_owner")}
            kept.append(k)
        keys[c] = kept
    # nobody blinks through a wide-eyed moment, or into the freeze: pick each actor a blink seed that avoids those frames
    prev = {}
    for s in scenes:
        for i, p in enumerate(s["actors"]):
            if "seed" in p:
                continue
            wide = wide_eyed(keys[p["id"]], s["from"], min(s["to"], freeze_frame))
            if s["to"] >= freeze_frame:
                wide |= set(range(freeze_frame - 24, freeze_frame))
            tries = [round(i * 3.7 + 1, 2), *([prev[p["id"]]] if p["id"] in prev else []), *(round(1.3 + 0.61 * k, 2) for k in range(60))]
            best = min(tries, key=lambda sd: len(wide & blinks(sd, s["to"])))  # ties: the first one wins
            if best != tries[0]:
                p["seed"] = best
            prev[p["id"]] = best
    for s in scenes[1:]:
        if s.get("quiet"):
            continue
        sfx.append({"f": max(0, s["from"] - 4), "name": "whoosh", "vol": 0.45})
    sfx += [
        {"f": freeze_frame, "name": "bassdrop", "vol": 1.0},
        {"f": freeze_frame + 8, "name": "pop", "vol": 0.7},
        {"f": freeze_frame + 16, "name": "pop", "vol": 0.7},
        {"f": freeze_frame + 24, "name": "ding", "vol": 0.5},
    ]

    slug = D["slug"]
    ep = {
        "slug": slug,
        "series": D["series"],
        "part": D["part"],
        "nextPart": D.get("nextPart", "PART 2"),
        "hero": D.get("heroName", cast[D["hero"]].get("name", D["hero"].title())),
        "fps": FPS,
        "durationInFrames": n_frames,
        "freezeFrame": freeze_frame,
        "cast": {c: {"design": v.get("design", c), "track": f"track_{c}.wav" if c in speakers else None} for c, v in cast.items()},
        "scenes": scenes,
        "lines": [{"speaker": l["speaker"], "text": l["text"], "start": round(l["start"], 3), "end": round(l["end"], 3), **({"shot": l["shot"]} if l.get("shot") else {}), **({"cut": True} if l.get("cut") else {})} for l in lines],
        "keys": keys,
        "words": words,
        "sfx": sorted(sfx, key=lambda s: s["f"]),
        "punches": punches,
        "stamps": stamps,
        "flashes": flashes,
        "propKeys": sorted(prop_keys, key=lambda k: k["f"]),
        "shakes": shakes,
        "music": "music.wav",
        "musicVolume": D.get("musicVolume", 0.1),
        "vo": "vo.wav",
        "optionA": D["optionA"],
        "optionB": D["optionB"],
        "cta": D.get("cta", f"COMMENT WHAT {D.get('heroName', 'MIKE').upper()} SHOULD DO FOR PART 2"),
    }
    for c in ep["cast"].values():
        if c["track"] is None:
            del c["track"]
    json.dump(ep, open(f"{work}/episode.json", "w"), indent=1, ensure_ascii=False)

    # ---------- 6. copy assets for Remotion ----------
    pub = os.path.join(a.repo, "remotion", "public", slug)
    os.makedirs(f"{pub}/sfx", exist_ok=True)
    for f in ["vo.wav", "music.wav"] + [f"track_{s}.wav" for s in speakers]:
        shutil.copy(f"{work}/audio/{f}", f"{pub}/{f}")
    for f in os.listdir(f"{work}/audio/sfx"):
        shutil.copy(f"{work}/audio/sfx/{f}", f"{pub}/sfx/{f}")

    words_n = sum(len(l["text"].split()) for l in lines)
    print(f"episode.json: {total:.2f}s ({n_frames} frames), freeze at {freeze_frame} ({freeze_frame / FPS:.2f}s), {words_n} words, {len(lines)} lines")
    for l in lines:
        print(f"  {l['start']:6.2f}-{l['end']:6.2f} {l['speaker']:>6}: {l['text']}")


if __name__ == "__main__":
    main()
