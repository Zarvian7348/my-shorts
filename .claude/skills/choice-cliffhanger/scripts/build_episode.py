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

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
SR = 48000
VOICES = os.path.expanduser("~/.cache/piper-voices")
MIN_DUR, MAX_DUR, FREEZE_LEN = 40.0, 50.0, 5.0


def sh(*a, **k):
    return subprocess.run(a, check=True, **k)


def duration(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]))


def load16k(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"])
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("é", "e").replace("’", "'"))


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


def piper(text, voice, length_scale, out):
    model = os.path.join(VOICES, voice + ".onnx")
    if not os.path.exists(model):
        sys.exit(f"missing Piper voice {model}: download {voice}.onnx and .onnx.json from huggingface.co/rhasspy/piper-voices")
    sh(sys.executable, "-m", "piper", "-m", model, "--length-scale", str(length_scale), "--sentence-silence", "0.08", "-f", out, input=text.encode(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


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
    flt.append("".join(f"[a{i}]" for i in range(len(files_starts))) + f"amix=inputs={len(files_starts)}:normalize=0,apad=whole_dur={total}[o]")
    sh("ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(flt), "-map", "[o]", "-t", str(total), "-ac", "2", "-ar", str(SR), out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("draft")
    ap.add_argument("--voice", help="user recording of the whole dialogue (my_voice.mp3)")
    ap.add_argument("--skip-tts", action="store_true")
    ap.add_argument("--repo", default=os.path.abspath(os.path.join(HERE, "../../../..")))
    a = ap.parse_args()

    D = json.load(open(a.draft))
    work = os.path.dirname(os.path.abspath(a.draft))
    os.makedirs(f"{work}/audio/lines", exist_ok=True)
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
        for i, l in enumerate(lines):
            f = f"{work}/audio/lines/{i:02d}.wav"
            if not a.skip_tts:
                c = cast[l["speaker"]]
                piper(l["text"], c.get("voice", "en_US-ryan-high"), l.get("lengthScale", c.get("lengthScale", 0.95)), f)
            elif not os.path.exists(f):
                sys.exit(f"--skip-tts but {f} is missing")
            l["_file"] = f
            l["_dur"] = duration(f)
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
            heard = whisper_words(l["_file"])
            toks = l["text"].split()
            tm = align(toks, heard, l["_dur"])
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
        place([(l["_file"], l["start"]) for l in lines], total, f"{work}/audio/vo.wav")
        for spk in speakers:
            place([(l["_file"], l["start"]) for l in lines if l["speaker"] == spk], total, f"{work}/audio/track_{spk}.wav")

    # ---------- 3. SFX + music ----------
    if not os.path.exists(f"{work}/audio/sfx/bassdrop.wav") or not os.path.exists(f"{work}/audio/music.wav"):
        sh(sys.executable, os.path.join(HERE, "make_audio_assets.py"), f"{work}/audio", "--seconds", str(math.ceil(total) + 1), "--seed", str(D.get("seed", 1)))

    # ---------- 4. scenes ----------
    scenes = []
    for si, s in enumerate(D["scenes"]):
        first = next(l for l in lines if l.get("scene") == s["id"])
        start_f = 0 if si == 0 else round((first["start"] - 0.35) * FPS)
        sc = {"id": s["id"], "from": start_f, "background": s["background"], "actors": s["actors"], "shot": s.get("shot", {"type": "wide"})}
        if s.get("variant"):
            sc["variant"] = s["variant"]
        scenes.append(sc)
    for i, s in enumerate(scenes):
        s["to"] = scenes[i + 1]["from"] if i + 1 < len(scenes) else n_frames

    # ---------- 5. keys ----------
    keys = {c: [{"f": 0, "expr": cast[c].get("expr", "neutral"), "pose": cast[c].get("pose", "idle")}] for c in cast}
    sfx = []
    stamps = []
    flashes = []
    punches = []
    words = []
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
        for who, r in (l.get("react") or {}).items():
            rf = f0 + round(r.get("delay", 0.25) * FPS)
            rk = {"f": rf, "expr": r.get("expr"), "pose": r.get("pose"), "jump": r.get("jump"), "look": r.get("look"), "turn": r.get("turn")}
            keys[who].append({kk: v for kk, v in rk.items() if v is not None})
            if r.get("pose") and not r.get("hold"):
                keys[who].append({"f": f1 + 10, "pose": "idle", "_revert": True, "_owner": rf})
        for s in l.get("sfx") or []:
            at = s.get("at", "start")
            ff = f0 if at == "start" else f1 if at == "end" else f0 + round(float(at) * FPS)
            sfx.append({"f": max(0, ff), "name": s["name"], "vol": s.get("vol", 0.6)})
        if l.get("flash"):
            at = l["flash"] if isinstance(l["flash"], (int, float)) and not isinstance(l["flash"], bool) else 0.15
            flashes.append(f0 + round(float(at) * FPS))
            sfx.append({"f": f0 + round(float(at) * FPS), "name": "choir", "vol": 0.55})
        if l.get("stamp"):
            st = l["stamp"]
            at = st.get("at", "start")
            ff = f0 if at == "start" else f1 if at == "end" else f0 + round(float(at) * FPS)
            stamps.append({"f": max(0, ff), "text": st["text"], **{k: st[k] for k in ("color", "dur", "y") if k in st}})
            sfx.append({"f": max(0, ff), "name": st.get("sfx", "thud"), "vol": 0.6})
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
    for s in scenes[1:]:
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
