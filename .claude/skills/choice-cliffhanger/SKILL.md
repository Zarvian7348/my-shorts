---
name: choice-cliffhanger
description: Make a 2D vector cutout cartoon web-series episode as a vertical short (1080x1920, 9:16, 40–50 s) with Remotion, reusable React SVG character rigs and FFmpeg. Characters have outfits, expressions, blinking, lip-sync and IK-jointed gesturing arms. Soft-shaded cartoon backgrounds, a top-right series badge (charcoal title block over a yellow PART block), bold rounded lower-third subtitles, per-character voices (or the user's my_voice.mp3), light music and cartoon SFX. Ends on a 5 s freeze with a bass drop, OPTION A / OPTION B choice cards and "COMMENT WHAT <HERO> SHOULD DO FOR PART N". Output is final_short.mp4. Use whenever the user triggers choice-cliffhanger, or asks for a cartoon series episode, a "part 2" of a series, or a "comment your choice" short.
---

# Choice-Cliffhanger: 2D Cutout Cartoon Series Shorts

Every run makes **one episode** of a 2D animated web series: `final_short.mp4`, 1080x1920, 30 fps, H.264 + AAC, **40–50 s**, about **110 words** of dialogue. It ends with **5 frozen seconds** on a cliffhanger choice.

It's built from layered SVG characters animated in Remotion. Don't use AI image generation or stock footage for this format: every pixel is vector art drawn by the components below.

If the user gives a premise, characters, names or options, use them. Otherwise continue the current series (see "Series continuity"), or invent a premise that fits the formula in Rule 3.

---

## What already exists (reuse it, don't rebuild it)

```
remotion/src/cartoon/
  rig/library.ts       expressions, poses, blending math, 2-bone IK, deterministic blinks
  rig/limbs.ts         tapered muscle limbs for the muscular body
  rig/designs.ts       character designs (data): mike → mikeJaw → mikeGym → mikeFit → mikeTeeth → mikeEyes → mikeBuff → mikeBuffTee / mikeBurger / mikeLight → mikeRich → mikeCool (sunglasses) / mikeCrash (sooty, seeing stars) → mikeBuilder (hard hat, tool belt) / mikeZap (x-ray) / mikeFried → mikeGlowUp (glow-up stages), chloe, dev, devCoach, doc, tony, barb, captain, hank
  rig/Character.tsx    the layered SVG rig: body, IK arms, hands, head, eyes/lids, brows, mouth, hair, props
  rig/Actor.tsx        timeline keys → per-frame rig state; lip sync from the character's own audio track
  scenes/Backgrounds.tsx   bedroom | bathroom | cafe | street | airport | clinic (+ variants "trashed", "hiring") | gym | garage | burger | harbor | lot | bay | nightDrive | yard | workshop | fusebox; variants: airport "delayed" / "landed", bay "show", bedroom "crashed", yard "timelapse" / "evening", fusebox "zap" / "burnt"
  scenes/HouseSets.tsx     yard, workshop, fusebox (used by Backgrounds.tsx)
  scenes/Props.tsx     skateboard, cashRain, suitcase, speedLines, plus everything in Car.tsx and House.tsx (a scene's "props" list)
  scenes/Car.tsx       Mike's car: `car` (side view, every part is a switch), `carFront` (it has a face), `wallHole`, `rubble`
  scenes/House.tsx     Mike's house: `shack` (before), `buildCloud`, `poof`, `mansion` (can stand upside down and be flipped by rockets), `zap`
  ui/Overlays.tsx      SeriesBadge, Subtitles, Stamps, ChoiceEndCard
  ui/Player.tsx        a tablet playing a video: the scene's world runs inside the video box
  CartoonCliffhanger.tsx   the episode composition, driven entirely by episode.json
  RigPreview.tsx       RigPreview: turntable of every pose. RigLineup: any characters and poses side by side, at any size
remotion/public/fonts/   Fredoka (rounded subtitles), Anton (badge and card tags): bundled locally
.claude/skills/choice-cliffhanger/scripts/
  build_episode.py     draft.json → voices, timing, word alignment, keys, SFX cues → episode.json + assets
  render_episode.sh    <slug>: render, finish to −14 LUFS, measure loudness and the bass drop
  stills.cjs           look at any frames, characters or sets in seconds, without rendering the video
  check_episode.py     <slug>: is every line understandable, any glitch frames or exposed edges, contact sheets
  make_audio_assets.py synthesised cartoon SFX + a light music loop (numpy, no downloads)
```

Compositions in `remotion/src/Root.tsx`: `CartoonCliffhanger` (this format), `RigPreview`, and the older `ChoiceCliffhanger` (the first-person POV format, kept for the 2026-12-20 Mike short).

New characters, backgrounds, poses or expressions are **additions** to these files. Keep everything data-driven, so one episode never needs its own React code.

---

## Pipeline

```
1. shorts/<YYYY-MM-DD>-<series-slug>-part-<n>/draft.json   ← you write this (script + staging)
2. python3 -I .claude/skills/choice-cliffhanger/scripts/build_episode.py shorts/<slug>/draft.json
      → audio/lines/NN.wav (Piper, one voice per character)  or  my_voice.mp3 override
      → audio/vo.wav, audio/track_<char>.wav (lip-sync sources), audio/music.wav, audio/sfx/*.wav
      → episode.json (timings, words, keys, shots, SFX cues), assets copied to remotion/public/<slug>/
3. .claude/skills/choice-cliffhanger/scripts/render_episode.sh <slug>      → shorts/<slug>/final_short.mp4  (about 90 s; run it in the background)
4. .claude/skills/choice-cliffhanger/scripts/check_episode.py <slug>      → fix what it reports, then look at the sheets
5. Verify (see the checklist), commit, push
```

A full 48 s episode renders in about 1 minute on 4 cores. TTS plus alignment takes about 20 s.

### One-time setup (skip what's already there)
- `cd remotion && npm i`
- `pip install piper-tts faster-whisper numpy`
- Piper voices in `~/.cache/piper-voices/`: download `<voice>.onnx` and `<voice>.onnx.json` from `https://huggingface.co/rhasspy/piper-voices/resolve/main/en/<en_US|en_GB>/<name>/<quality>/`. Use **ryan/high** for Mike, **joe/medium** for Dev, **amy/medium** for Chloé, **en_GB vctk/medium speaker p226, pitch −2** for Dr. Max, **en_GB northern_english_male/medium** for Tony, **kathleen/medium** for Barb, **john/medium, pitch −1.5** for the captain.
- **Voice licences** (each voice's `MODEL_CARD` states one; read it before casting a voice, because the user publishes these): ryan is CC BY-NC-SA (**non-commercial**), and en_GB alan, Dr. Max's voice in Part 2, is **not licensed for commercial use**. amy's card doesn't name a licence. bryce is Handy Hank (Part 9). Free for any use: joe, mike and kathleen (CC0); john, norman, bryce, kristin and en_GB cori (public domain). Fine with credit: vctk and alba (CC BY), northern_english_male (CC BY-SA). Don't cast a new character with a non-commercial voice. Mike's voice only changes if the user says so.
- edge-tts uses WebSockets and fails behind proxies that block them. Don't depend on it.

---

## Rule 1: 2D cutout characters and backgrounds

### Character rig (`Character.tsx` + `Actor.tsx`)
Each character is a layered SVG puppet. Its feet are at local (0, 0), and it stands about 900 units tall at scale 1. The layers, from back to front:
long hair (back) → legs and shoes → torso (gradient shading, outfit details) → arms behind → neck, ears, head → face (eyes, lids, brows, nose, mouth, blush, stubble) → hair (front, with follow-through) → accessories (beret, glasses) → arms in front (facepalm, phone, hands on head) → FX (sweat drops, stink lines).

- **Outfits and designs** are data in `designs.ts`: `body` (slim / average / chubby), skin, eyes, hair style (messy / long / bob / short / bun / bald), top style (hoodie / tee / stripes / blazer / dress), bottoms, shoes and extras (stubble, stain, stink, beret, glasses, lipstick, lashes, earrings, freckles, chain). To make a new character, add a design. Give it a distinct silhouette and colour, so viewers can tell characters apart at a glance.
- **Expressions** (`EXPRESSIONS`): neutral, happy, grin (big open smile that shows the teeth), flirty, smug, panicked, shocked, tired, sad, angry. Each one is a point in a numeric face space (brow angle/height, eye openness, pupil size, smile, mouth width and rest opening, sweat, blush, eye bags, lid tilt). Changes blend over 6 frames, so they never pop.
  - *happy*: raised brows, crescent eyes, blush, wide smile.
  - *panicked*: worried brows, tiny pupils, sweat drops.
  - *shocked*: brows way up, wide eyes, O-mouth (pair it with `jump`).
  - *tired/messy*: heavy lids, eye bags, droopy frown.
- **Blinking:** automatic, deterministic per character, every 2–4.5 s, sometimes a double blink. Never keyed by hand. The builder picks each actor's blink `seed` so nobody blinks through a shocked or panicked moment or into the freeze; set `"seed"` on a scene's actor to override it.
- **Mouth flap and lip sync:** `Actor` reads the character's own track (`track_<id>.wav`) with `useAudioData`. Low-band energy opens the jaw, and the high/low ratio chooses a wide "E" or round "O" shape. The audio is gated to that character's word timings. Without a track, it falls back to syllable-timed flapping from `words`.
- **Arms:** a 2-bone IK chain (shoulder → elbow → hand), so a pose is just two hand targets. Pose changes interpolate the targets along a lifted arc over 9 frames, which reads as a real gesture instead of a slide. Hands: open, fist, point, phone, thumbsUp. Each arm target can set `bend` (1 = elbow out, −1 = tucked at the waist, which suits talking and explaining) and `upright` (held objects stay level).
- **Poses** (`POSES`): idle, talk, explain, wave, point, shrug, facepalm, panicHead, phone, thinking, armsUp, clutchChest, thumbsUp, hips, tantrum (flailing fists), touchJaw, lift (dumbbell curl), flex, wrenchWork, spray, drink, holdBurger, holdCash, holdPizza, holdPedal, holdWheel (a steering wheel with no car), drive (seated, side view), present ("ta-da"), salute, holdTablet, holdBroken, showOff, cutWire, zapped, fistPump, holdRocket, holdEarpiece. Hands also include `dumbbell`, `wrench`, `spray`, `shaker`, `burger`, `cash`, `pizza`, `pedal`, `steering`, `steerSide`, `tablet` / `tabletFlip` / `tabletCracked`, `hammer`, `cutters`, `rocket` and `earpiece`. `thinking`, `touchJaw` and `drink` cover the mouth, so don't use them on a speaking line in a close-up. `talk` and `explain` gesture in rhythm **only while the character is speaking**. `wave`, `panicHead` and `armsUp` loop while held.
- **Idle life (always on):** breathing, slow sway, a talk bob and nod, glance-aways, and hair follow-through. `jump` adds anticipation, stretch and a squash on landing.
- **Look changes mid-episode:** a scene's actor can override the cast design (`{"id": "mike", "design": "mikeJaw"}`), so a transformation lands on a scene cut. A one-off in-between stage can be an inline design object instead of a name. Design fields for glow-up steps: `body` (slim / average / chubby / muscular: V-taper with biceps), `jaw` (round / chiseled), `teeth` (colour; yellow `#e6cf4f`), `hair.greasy`, `top.style` (… / labcoat / tank), `bottom.style` (pants / shorts), and extras such as `stink`, `stubble`, `bandage`, `sparkleJaw`, `sweatband`, `whistle`, `cap`, `overalls`, `grease`, `teethGlow`, `eyeBags`, `shinyFace`, `noBlink`, `abs`, `mustache`, `headMirror`, `chain`, `watch`, `teethBeam` (a grin throws a lighthouse beam), `beard`, `captainHat`, `goldButtons`, `visor`, `apron`, `nameTag`, `sunglasses`, `soot`, `dizzy` (stars circling the head), `hardHat`, `toolBelt`, `plaid`, `smoke`, `xray` (flickers to a skeleton posed like the rig, slowly enough not to strobe); hair `fade` is Mike's proper haircut, `frizz` is after an electric shock. **Each new part adds a stage design** (copy the previous stage, then change what this episode fixes), so the glow-up is visible part by part.
- **Fourth wall:** set `"turn": 0, "look": [0, 0]` on a line, and the character talks straight to camera (use this for the "You guys picked A!" opener).
- **Facing:** `facing: -1` mirrors a character. Anything with writing on it (name tag, helmet, rocket) must be un-mirrored with the `facing` prop, as those are. Two characters in a scene face each other: the left one `1`, the right one `-1`. `turn` (default 0.35) slides the face toward the facing side for a 3/4 look.

### Backgrounds (`Backgrounds.tsx`)
These are clean, soft-shaded vector sets in a 1080x1920 world. The floor line is at y ≈ 1330 and feet at y ≈ 1730. Each set has light ambient animation (monitor flicker, steam, clouds, a passing plane):
`clinic` ("Looksmaxx Underground": flickering neon, JAWLINES ONLY sign, CASH ONLY, jaw poster, operating chair; `"variant": "trashed"` tips the chair, tears the poster, half-kills the neon and scatters tools, cash and glass), `bedroom` (messy bedroom, night city window, monitor glow, energy drinks, pizza box), `bathroom` (tiles, mirror, sink, flickering fluorescent light), `cafe` (Paris café, Eiffel Tower in the window, striped awning, checker floor), `street` (Haussmann buildings, Eiffel Tower, sunset), `airport` (arrivals board, plane outside; `"delayed"`: a storm and a departures board with TO MIKE · DELAYED), `gym`, `garage` (Tony's Auto), `burger` (Big Buns counter with a pile of crushed burgers), `harbor` (night pier, broken lighthouse, ships), `bedroom` with `"crashed"` (after the car came through the wall).
Three sets are for cars and have a high ground line (y ≈ 1090): `lot` (Cheap-O Cars), `bay` (Tony's shop; `"show"` is the reveal, lights down and spotlights on) and `nightDrive` (a street scrolling past at speed). Park the car at y 1395 and stand people *behind* it at y 1215–1270, scale 0.8, so the bodywork hides their feet. Put subtitles under the car with `"subY": 1500`.
`yard` is Mike's front lawn: the house stands on y 1240, and people stand at y 1650, scale 0.62, so the house stays the star (`"timelapse"` runs two days a second, `"evening"` is the lit-up version).
If an episode needs a new location, add a component with the same conventions, then add it to `BackgroundName`.

### Camera
Each scene has a default `shot`, and any line can set a new one: `wide`, `two`, `medium` (on a character), `close` (on a character) or `spot` (`x`, `y`, `zoom`: a cutaway to a prop). Shots ease over 14 frames, or hard-cut with `"cut": true`. There's a gentle constant drift, a 5% zoom punch on lines marked `punch`, and a soft white flash on scene changes. Use close-ups with a cut for punchlines and reactions, two-shots for back-and-forth, and medium shots for setups. When a prop is the punchline, give it its own scene with no actors, a `spot` shot and `"quiet": true` (a plain cut, no flash or whoosh), so no arm blocks it. In a medium shot, put stamps at `"y": 1080` if the face or hair is the point.

### Props that change mid-scene
Give a prop an `id` and a `state`, and any line can change it on a word: `"prop": [{"id": "car", "at": "flames", "set": {"flames": true}}]`. The prop knows how long ago each part changed, so parts slam on with sparks and a suspension dip, and set to `false` they fall off. Car state: `tarp`, `bumper`, `hubcap`, `door`, `tidy` (fallen parts picked up), `flames` (also repaints it), `rims`, `neon`, `spoiler` (Mike's skateboard), `rockets` (0–2), `blower`, `teeth`, `drive`, `hydro` (hops on the beat).
- **Sitting in something:** draw the car twice, `"layer": "back"` and `"layer": "front", "z": 2`, with the actor between them at `"z": 0.5` and `"cropY"` at floor height so their legs don't show underneath. Draw order: props 0, actors 1, `front` props 2.
- **House state:** `upside`, `rockets` (2 = strapped on), `flip` (the rockets fire, it does one and a half turns and lands 2.15 s later: cue `boom` and a big shake there), `lit`, `door` (`false` = falls off).
- **A scene that is a video:** give it `"player": {"title": ["line 1", "line 2"], "channel": "…", "comment": ["who", "what"], "state": {}}` and it plays on a tablet. Add `"ad": true` for an ad break. Frame it with a `spot` shot whose y is *world height + 398 / zoom* (a chest-up shot of someone standing at y 1730 is `{"x": 540, "y": 1517, "zoom": 0.92}`). The player's prop id is `player`: cue `smash` (a hammer hits the like button 0.27 s later, and it stays cracked) or `"upside": false` (turns an upside-down tablet round).
- **Shake:** `"shake": {"at": -1.2, "amp": 46, "dur": 0.95}` on a line; `"flat": true` for a steady rumble (amp ≈ 5).
- **Silent beats:** a scene with no lines needs `"hold": <seconds>`, plus enough `pauseBefore` on the next scene's first line. `"lead": <seconds>` starts a scene earlier than the usual 0.35 s before its first line (reveals, crashes).

---

## Rule 2: Corner series badge (on every frame)

`SeriesBadge` sits top-right (top 120 px, right 36 px):
- A **dark charcoal block** (`#232428`) with bold white uppercase series text in Anton, for example `OPERATION PARIS`.
- Directly beneath it, a **bright yellow block** (`#ffd400`) with bold black uppercase episode text, for example `PART 1`, aligned right.
- A subtle shine sweeps across it every 4 s. It shows on every frame, including the freeze.

Keep `series` the same across a series. `part` is `PART <n>`, and `nextPart` is `PART <n+1>`.

---

## Rule 3: Subtitles, story and cliffhanger

### Subtitles
- **Bold, rounded, white** text (Fredoka 700), uppercase, 88–100 px, with a thick black outline (`WebkitTextStroke 18px` + `paintOrder: stroke fill`) and a hard drop shadow.
- Placed in the **lower third**, centred at y ≈ 1430, with left 70 / right 140 margins (clear of the platform UI).
- Chunks of at most 3 words / 18 characters. A chunk never crosses a sentence end, a pause over 0.35 s or a change of speaker. Each chunk springs in (scale 0.82 → 1).
- Hidden during the freeze. The cards take over there.

### Story formula (40–50 s, about 110 words, 12–18 lines)
A dialogue-driven comedy or drama between 2–3 recurring characters, usually across 3–4 scenes.
1. **Hook (0–3 s):** the first line lands in under 0.5 s, and it's the most absurd fact in the episode ("She replied! The Paris model actually replied!").
2. **Setup:** why it's a problem. The lie, the deadline, the stakes.
3. **Escalation:** 3–5 quick roast beats. Each one is a joke plus a reaction (a cut to a close-up, a jump, a sting).
4. **Choice setup:** a side character lays out the two paths, in dialogue.
5. **Peak line:** the hero's biggest reaction (shocked + armsUp + jump), then **FREEZE**.

Write short, punchy, speakable lines (most under 10 words). Give every line an `expr` and a `pose`, and use `react` so listeners respond (one reaction per character, or a list of them with different `delay`s). Use specific, funny details ("Dorito dust", "a family-size pizza", "winded opening the fridge").

Option A is the safe or grind choice. Option B is the risky or cursed shortcut. Keep both card texts to 8 words or fewer. Emojis are fine.

### Opening a new part
Part N+1's first line names the viewers' pick, straight to camera, with a stamp: `"stamp": {"text": "YOU PICKED A ✅", "color": "#2f7cf6", "sfx": "ding"}`. Stamps (`text`, `color`, `at`, `offset`, `dur`, `sfx`, `x`, `y`, `size`; one or a list) also work for time jumps ("2 HOURS LATER") and punchlines ("BANNED 🚫"). A stamp must add something the subtitle doesn't say: in Part 8's build montage Tony says "Flames!" and the stamp says "$900 🔥". Keep them clear of the badge (`"x": 390, "y": 236, "size": 104` sits beside it; go down to 76–82 for more than 10 characters plus an emoji). `"soft": true` skips the slam, for quick runs such as a day counter. `"flash": <seconds into the line>` fires a blinding white flash with a choir "aah" (glowing-teeth reveals).

### Freeze-frame ending (the final 5 s, automatic)
`build_episode.py` puts the freeze exactly 5 s before the end. `CartoonCliffhanger` then:
- stops the world clock (characters, camera and background hold on the last frame);
- flashes white, then dims to about 55%;
- hits the **bass drop** right on the freeze frame, with music fading out over 4 frames;
- springs in a yellow title, "WHAT SHOULD <HERO> DO?";
- springs in two **bold choice cards** with tilt and staggered pop SFX: **OPTION A** (blue header) and **OPTION B** (red header), white bodies, black outlines and a glow pulse;
- shows the CTA **"COMMENT WHAT <HERO> SHOULD DO FOR PART <n+1>"**, with "PART <n+1>" in yellow, a bouncing 👇 and a ding.

The badge stays visible throughout.

---

## Rule 4: Audio and export

- **Voices:** one Piper voice per character (`cast.<id>.voice`, plus `speaker` for multi-speaker voices and `pitch` in semitones; `lengthScale` around 0.85–0.9 for a snappy comedic pace). Every line is levelled to the same loudness, its dead air is trimmed (pauses inside a line are capped at 0.2 s; `maxPause` overrides), and the builder listens back: a line speech recognition can't follow gets three more takes, and the clearest wins. If a line still scores low, reword it. Very short lines are the risky ones: a rushed "Oh no." was heard as a rude word until it was slowed down (`"tts": "Oh, no.", "lengthScale": 1.2`), and a ringing `ding` under it hid it completely. `tts` on a line changes what's spoken without changing the subtitle. Lines are rendered one by one and placed on the timeline with natural gaps: 0.28 s, or 0.55 s at a scene change, or `pauseBefore` per line. If the total is under 40 s, gaps stretch evenly. If the story would end after 44.7 s, the script stops and asks you to cut words or lower `lengthScale`.
- **Word timings:** faster-whisper (`base.en`), aligned to the script tokens with difflib, so subtitles keep the script's spelling. Audio is decoded through ffmpeg into numpy, because some PyAV builds break faster-whisper's own loader.
- **`my_voice.mp3` override:** if `shorts/<slug>/my_voice.mp3` or `<repo>/my_voice.mp3` exists, or `--voice` is passed, it's used as the whole dialogue track. It's transcribed, aligned to the script lines, and gated into per-character tracks for lip sync. The user should read the lines in script order.
- **Premade lines** (for example ElevenLabs, if the user wants it and accepts that it uses their credits): save them as `audio/lines/NN.wav`, then run with `--skip-tts`.
- **Music:** `make_audio_assets.py` synthesises a light, bouncy plucked-string loop (C–G–Am–F, 108 BPM) with soft bass, a shaker and a glockenspiel. It plays at `musicVolume` (default 0.1) under the dialogue.
- **Cartoon SFX** (synthesised): boing, pop, whoosh, slide_up, slide_down, scratch, ding, sparkle, thud, buzz, sting, crash, drill, choir, spray, horn, chaching, splat, waves, gull, rev, sputter, screech, clang, bolt, trombone, rocket, boom, groove (a two-bar drum loop for montages; add `"snap": true` so it lands on the music's beat), zap (keep it near 0.3), snip, build (2.5 s of hammering and sawing on the beat), jingle (an ad starts), crickets, clatter, bassdrop. An episode keeps the SFX it was built with: delete its `audio/sfx` to pick up new ones. `at` also takes an `offset` in seconds. **In a montage, the impact lands after its word, not on it** (`"at": "flames", "offset": 0.44`): with the hits on the words, Part 8's list was unintelligible (clarity 0.22, then 1.00 once moved). Use `dur` to stop a long effect running into the next line. Keep them off the first word of a line: cue them just before it (`"at": -0.4`) or in the pause after it, and keep ambience under 0.12. Cue them per line with `"sfx": [{"name": "boing", "at": "start" | "end" | <seconds> | "<word in the line>", "vol": 0.5}]`. Stamps take the same `at`, so land a stamp on its word (`"at": "hired"`). Scene-change whooshes, the freeze bass drop, the card pops and the CTA ding are added automatically.
- **Export:** `render_episode.sh` does it: H.264 (CRF 19) + AAC 192k, one gain to −14 LUFS and an oversampled limiter with headroom, because AAC overshoots on sudden hits (it warns if the true peak would distort). Add `--finish` to redo only the audio and export without rendering again. Don't use single-pass `loudnorm`, which rides the level and softens the bass drop.

---

## draft.json reference

```jsonc
{
  "slug": "2026-12-20-operation-paris-part-1",
  "series": "OPERATION PARIS", "part": "PART 1", "nextPart": "PART 2",
  "hero": "mike", "heroName": "Mike",
  "cast": {
    "mike":  {"design": "mike",  "voice": "en_US-ryan-high",  "lengthScale": 0.86, "expr": "happy", "pose": "phone"},
    "dev":   {"design": "dev",   "voice": "en_US-joe-medium", "lengthScale": 0.86},
    "chloe": {"design": "chloe", "voice": "en_US-amy-medium", "lengthScale": 0.88}
  },
  "scenes": [
    {"id": "room", "background": "bedroom", "variant": "normal", "shot": {"type": "two"},
     "actors": [{"id": "mike", "x": 320, "facing": 1}, {"id": "dev", "x": 790, "facing": -1, "scale": 0.97}]}
  ],
  "lines": [
    {"scene": "room", "speaker": "mike", "text": "Slightly edited.",
     "expr": "smug", "pose": "shrug",            // pose defaults to "talk"; it returns to idle after the line unless "hold": true
     "shot": {"type": "close", "on": "mike"}, "cut": true, "punch": true, "jump": false,
     "pauseBefore": 0.4, "after": "idle", "turn": 0.35, "look": [0.35, 0],
     "stamp": {"text": "BANNED 🚫", "color": "#ff3b4e", "at": "start", "dur": 1.6, "sfx": "thud"},
     "react": {"dev": {"expr": "shocked", "pose": "clutchChest", "jump": true, "delay": 0.3}},
     "sfx": [{"name": "boing", "at": "end", "vol": 0.5}]}
  ],
  "freeze": {"mike": {"expr": "shocked", "pose": "armsUp"}},   // hero's frozen state
  "optionA": "30 DAYS OF GYM + SALAD 🥗",
  "optionB": "BLOW THE RENT AT THE SHADY CLINIC 💉",
  "cta": "COMMENT WHAT MIKE SHOULD DO FOR PART 2",
  "musicVolume": 0.1
}
```
Staging: in a two-shot, put the characters at x ≈ 320 and x ≈ 790. Put a solo character at x ≈ 540–560. Scale 0.95–1.0. A working example is `shorts/2026-12-20-operation-paris-part-1/draft.json`.

## Series continuity
- Never put kissing in the series (the user's rule). End the date beats on other choices (handshake vs hug, walk her to the hotel vs call a cab, and so on).
- **Count the days.** Part 7 ended with Chloé's flight delayed, so she lands 7 days after it. Part 8's mods took 2 and Part 9's building took the other 5: **Chloé has landed**. Every upgrade on the user's list is done, so from Part 10 on it's the date, and the choices are about how Mike acts.
- Keep the same `series`, character designs and voices across parts. Increase `part` and `nextPart`.
- **Part N+1 opens by resolving the option** the user says won (or the one they name). Recap it in the first line ("Okay. I chose the clinic."). Then escalate to a new choice.
- A transformation goes through a new design entry (for example `mikeGlowUp`), not by editing the original.

---

## Verification (always, before reporting done)
1. `npx tsc -p remotion` is clean.
2. Before the full render, look at every scene with `stills.cjs <slug> OUT.png <frame> …` (8 frames take about 6 s, and it can run during a render). If you changed the rig or added a design, use its `--lineup` mode at a scale where a face is at least 300 px wide. For fast action, extract every third or fourth frame of the video: that's where props pop in or a cut-off arm shows. Problems that hide in thumbnails (stray lines, ball-like biceps, eyebrows with the angle flipped) shipped in Parts 1–6 because only thumbnails were checked.
3. `ffprobe final_short.mp4` shows 1080x1920, 30 fps, 40–50 s, and both h264 and aac streams.
4. Run `check_episode.py`, then look at every contact sheet it writes. Check:
   - the badge is on every frame;
   - subtitles sit in the lower third and are readable;
   - mouths are open on speech frames;
   - shots frame the speaker;
   - the freeze is static, with title, both cards and CTA inside the safe zones (top 220, bottom 380, right 140).
5. Audio: integrated loudness is about −14 LUFS (`ebur128`), and sub-bass RMS below 90 Hz jumps by more than 15 dB at the freeze.
6. Report to the user: the script (with word count), the duration, the two options, the voices used (TTS or `my_voice.mp3`), and the path to `final_short.mp4`.

## Quick checklist
- [ ] Layered SVG cartoon characters with outfits, expressions, blinks, lip sync and IK arm gestures
- [ ] Soft-shaded cartoon background for each scene
- [ ] Top-right charcoal series block over a yellow PART block, on every frame
- [ ] Bold rounded white subtitles with a thick black outline, in the lower third
- [ ] 40–50 s, about 110 words of dialogue, hook in under 0.5 s
- [ ] Final 5 s frozen: bass drop, OPTION A / OPTION B cards, "COMMENT WHAT <HERO> SHOULD DO FOR PART <n+1>"
- [ ] Character voices (or `my_voice.mp3`), light music, cartoon SFX
- [ ] Exported as `final_short.mp4` (H.264/AAC, −14 LUFS)
