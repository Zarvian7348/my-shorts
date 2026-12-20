---
name: choice-cliffhanger
description: Make a comedic, high-retention first-person POV "Glow-Up / Catfish" choice-cliffhanger vertical short (1080x1920, 9:16, ~40s) with Remotion and FFmpeg. It has Pollinations.ai meme-style character art, handheld mirror/phone/door POV camera work, a ~105-word panic script, word-by-word outlined captions, a fast voiceover (or the user's my_voice.mp3), and a frozen final 5 seconds with a bass drop and two glowing OPTION A / OPTION B buttons. Output is final_short.mp4. Use whenever the user triggers choice-cliffhanger or asks for a glow-up, catfish, POV or "comment your choice" short.
---

# Choice-Cliffhanger: First-Person POV "Glow-Up / Catfish" Shorts

Every run makes **one finished vertical short**: `final_short.mp4`, 1080x1920, 30 fps, H.264 + AAC, about 40 s long.
The viewer *is* the guy. They look into his bathroom mirror, his phone and his bedroom door while he panics about a deadline. It ends on a frozen two-option cliffhanger that asks viewers to comment.

Follow every rule below on every run. If the user gives a premise, names or options, use them. Otherwise make up a new premise that fits the formula in Rule 3.

---

## Pipeline overview

```
1. script.json         → write the ~105-word script, shot list, and the two options
2. images/             → generate 5–7 Pollinations.ai images (no API key)
3. audio/vo.mp3        → TTS voiceover (edge-tts), OR use my_voice.mp3 if it exists
4. audio/words.json    → word-level timestamps for the captions
5. audio/sfx_*.wav     → bass drop + whoosh + phone buzz, made with FFmpeg
6. Remotion render     → out/raw.mp4 (video + mixed audio)
7. FFmpeg finish       → final_short.mp4 (loudness normalised, faststart)
```

Work directory: `shorts/<YYYY-MM-DD>-<slug>/`. The Remotion project lives in `remotion/` at the repo root. Create it once (see "Remotion project setup") and reuse it on later runs.

---

## Rule 1: First-person mirror / selfie POV

Every scene is shot **from the guy's eyes**. Never use a third-person establishing shot. Use these three framings:

| Framing | What's on screen | When to use |
|---|---|---|
| **MIRROR** | His own reflection in a grimy bathroom mirror, his hand or phone sometimes in frame | Hook, self-roast beats, "Day 1" reveal |
| **PHONE** | A phone held in his hand, with her chat or photos on screen, built in Remotion over a blurred background image | The catfish setup, her texts, the countdown |
| **DOOR** | His bedroom door seen from the bed or the floor, light leaking under it, shown as a looming threat | The deadline panic and the "she's coming" beats |

### Camera motion (every scene, in Remotion)
- **Handheld shake:** layered `noise2D` from `@remotion/noise`, about ±6 px of translate and ±0.6° of rotate at a slow frequency, plus a fast micro-jitter of ±1.5 px. Raise the amplitude to about 2.5× during panic lines.
- **Zoom punches:** on each punchline word and each scene cut, scale 1.00 → 1.12 over 4 frames with a spring, then ease back to about 1.04 over 10 frames. Plan 6–10 punches per video.
- **Slow push-in:** a base scale that creeps from 1.04 to 1.10 across each scene, so the frame never sits still.
- **Dramatic lighting** (overlay layers above the image):
  - Harsh fluorescent bathroom light: a green-white top-down radial gradient, plus a random 2-frame flicker (opacity dips to 0.7) every 2–4 s.
  - A heavy vignette (radial black, 55% at the edges).
  - Phone glow: a cool blue light on the background during PHONE scenes.
  - Door scenes: a warm orange strip of light under the door that pulses gently.
  - Glow-up or luxury cutaways: a gold bloom and a soft lens-flare sweep.
- **Scene cuts:** a hard cut with a 2-frame white flash, or a whip pan (40 px motion blur, about 6 frames) with a whoosh SFX.

---

## Rule 2: Expressive "chud / glow-up" character art (Pollinations.ai)

Generate all art from the **free Pollinations.ai image endpoint**. It needs no API key and no sign-up.

```
https://image.pollinations.ai/prompt/{URL_ENCODED_PROMPT}?width=1080&height=1920&model=flux&nologo=true&enhance=false&seed={SEED}
```

- Use one fixed `SEED` for every "chud" shot, so the guy looks consistent from shot to shot. Use different seeds for the glow-up and luxury shots.
- Download with retries: `curl -fL --retry 4 --retry-delay 3 --max-time 120 -o images/NN_name.jpg "$URL"`. Check that each file is a real image larger than 20 KB (`file` / `ffprobe`). If it isn't, retry with `seed+1`.
- **Free tier limits:** without a key, Pollinations allows **1 image every 45 s per network**. Parallel requests get HTTP 402 `FREE_LIMIT`. So generate **one at a time, with a 50 s sleep between requests**, in a background job, and write the Remotion code meanwhile. Free images come back at 576x1024 with a small "pollinations.ai" mark in the corner. The camera's cover crop and push-in scale them up fine.
- **With a paid key:** if the user has one, ask for it with the secure credential form (never in chat), for host `image.pollinations.ai`. Then `nologo=true` and the full 1080x1920 size apply, and there's no wait between requests.
- **Look at every image** (make a contact sheet with `ffmpeg … hstack`) before you render. If a "chud" shot comes out as the wrong body type or age, regenerate it with a more specific prompt (for example "heavyset 30-year-old man, double chin, stained tank top").
- If Pollinations can't be reached after the retries (for example, the network policy blocks it), **don't stop**. Make a moody gradient placeholder with FFmpeg, finish the render, and tell the user which shots are placeholders.
- Keep the comedy self-deprecating and aimed at the narrator himself. Never base the character on a real person, a celebrity or a recognisable creator.

### Style anchor (append to every prompt)
```
exaggerated semi-realistic internet meme art, dark comedy, expressive caricature,
first-person POV, vertical 9:16 composition, cinematic harsh lighting, film grain,
high detail, no text, no watermark
```

### Shot prompts (adapt them to the premise)
1. **MIRROR, the chud reveal:** `first-person POV looking into a grimy cracked bathroom mirror, reflection of a disheveled greasy-haired slumped-posture chubby young man in a stained hoodie, patchy neckbeard, dark eye bags, shocked horrified expression, harsh flickering green fluorescent bathroom light, toothpaste splatter on mirror`
2. **MIRROR, the panic close-up:** `extreme close-up reflection in bathroom mirror, sweaty greasy man pulling at his double chin in despair, bloodshot wide eyes, harsh overhead light, dramatic shadows`
3. **PHONE background:** `first-person POV lying in a messy dark bedroom at night, energy drink cans, pizza boxes, hand holding glowing smartphone, blue screen glow on face` (draw the phone UI in Remotion, not in the image)
4. **The catfish photo** (shown inside the phone): `sleek chiseled male model with perfect jawline and luxury watch, yacht deck at golden hour, magazine photoshoot quality`
5. **DOOR, the deadline dread:** `first-person POV from a messy bed staring at a closed bedroom door in a dark room, ominous warm light glowing under the door, horror movie tension`
6. **Glow-up / luxury contrast:** `sleek luxury glow-up aesthetic, confident sharp-dressed man silhouette in a marble penthouse, gold accents, perfect skin, Paris skyline at dusk, high fashion editorial`
7. **Option B "cursed" visual** (optional, used behind the end card): `sketchy neon-lit back-alley glow-up clinic, suspicious doctor holding a giant syringe, cursed internet meme energy, dark comedy`

---

## Rule 3: Story arc and cliffhanger (~40 s, ~105 words)

### Formula
A guy is on a **hard deadline** to look presentable, because of a lie he told. The default premise: he catfished a girl who is flying in from France, and he has 30 days before she lands. Write him as cocky in his lie and pathetic in reality. Every line should be a joke or raise the stakes.

### Beat timing (30 fps, 1200 frames)

| Time | Frames | Beat | Framing |
|---|---|---|---|
| 0.0–3.0 s | 0–90 | **Hook**: the lie, stated with confidence. Its first word must land in under 0.5 s. | PHONE (the catfish pic) |
| 3.0–8.0 s | 90–240 | **Reality reveal**: the mirror shows the truth | MIRROR |
| 8.0–22.0 s | 240–660 | **Escalation**: 3–4 fast failed attempts, one joke each, getting worse | MIRROR / close-up / PHONE |
| 22.0–30.0 s | 660–900 | **Deadline hits**: she texts, the countdown ticks, the door looms | PHONE → DOOR |
| 30.0–35.0 s | 900–1050 | **Peak panic + the choice**: "I have two options." | MIRROR close-up, shake at 2.5× |
| **35.0–40.0 s** | **1050–1200** | **FREEZE + bass drop + two glowing buttons + CTA** | Frozen last frame |

### Script rules
- 100–110 words in total. Check with `wc -w`. Use short sentences, and keep most of them under 9 words.
- Start in the middle of the action. No "hey guys" or "so basically".
- Put a specific, funny number or detail every few lines ("29 days", "Dorito dust", "my posture is a question mark").
- She texts at least once. The text is shown on the PHONE UI and read in the VO.
- The last VO line reads both options and then says "Comment your choice for Day 2."
- **Option A** is the safe, grinding choice (gym at 5 AM, chicken and rice, discipline).
  **Option B** is the risky, cursed shortcut (a sketchy glow-up clinic, a mystery jawline injection, a "trust me bro" supplement from a Facebook ad).
- Keep each button label to 6 words or fewer, so it fits on two lines.

### Example script (106 words)
> I told a French girl I look like a Calvin Klein model. Her name's Camille. She lands in thirty days.
> This is me. Day one.
> My skincare routine is Dorito dust. My posture is a question mark.
> I tried mewing. Bit my own tongue.
> I tried a cold shower. Neighbours called the cops.
> I googled "how to get a jawline fast." Google said "sir."
> Then she texts: "Can't wait to see you, mon amour."
> Twenty-nine days. I can hear the plane.
> So I have two options.
> Option A: five AM gym, chicken and rice, pure suffering.
> Option B: the back-alley glow-up clinic from a Facebook ad.
> Comment your choice for Day 2.

### `script.json` shape
```json
{
  "title": "I catfished a French girl. 30 days.",
  "fps": 30, "durationInFrames": 1200, "freezeFrame": 1050,
  "vo": "full voiceover text …",
  "scenes": [
    {"id":"hook","from":0,"to":90,"framing":"PHONE","image":"03_phone_bg.jpg","inset":"04_catfish.jpg","phoneText":null},
    {"id":"reveal","from":90,"to":240,"framing":"MIRROR","image":"01_mirror.jpg"}
  ],
  "punchFrames": [12, 95, 260, 330, 410, 520, 690, 905],
  "herText": "Can't wait to see you, mon amour 😘",
  "countdown": "29 DAYS",
  "optionA": "OPTION A: 5AM GYM GRIND",
  "optionB": "OPTION B: SKETCHY GLOW-UP CLINIC",
  "cta": "COMMENT YOUR CHOICE FOR DAY 2"
}
```

### Freeze-frame end card (frames 1050–1200, required)
- At frame 1050, **stop all camera motion** and hold the exact last frame, so it reads as a pause. Flash white for 2 frames, then drop to 60% saturation with a slight blur and darken it to about 55% brightness.
- **Bass drop SFX** hits exactly at 35.0 s. Duck the music to −18 dB at the same moment.
- **Two glowing buttons**, stacked vertically and centred at about y = 1000 and y = 1260:
  - OPTION A: green/cyan glow (`#00ffa3`) with a dark glass pill shape.
  - OPTION B: red/magenta glow (`#ff2d55`) with a slight shaky jitter, so it looks "cursed".
  - Each one springs in (scale 0 → 1.08 → 1, staggered by 8 frames). After that they pulse their `box-shadow` glow (0 0 30px → 0 0 70px, at 1.2 s per cycle).
  - Use the same caption font with a 10 px black outline. Text size is about 64 px.
- **CTA** "COMMENT YOUR CHOICE FOR DAY 2" sits at about y = 1560 in white with a yellow (`#ffe600`) highlight on "DAY 2", with a bouncing 👇 arrow. A small "DAY 1/30" badge goes at the top.
- Hide the word-by-word captions during the freeze, except while the VO reads the options. Then the matching button flashes brighter instead of showing a caption.

---

## Rule 4: Captions, audio and export

### Voiceover
1. **Override:** if `my_voice.mp3` exists in the work dir or the repo root, use it as the VO. Don't generate TTS. Fit the script timing to it.
2. **Otherwise, generate a fast-paced TTS** with `edge-tts` (free, no key): `pip install edge-tts`.
   - Voice: `en-US-AndrewMultilingualNeural` or `en-US-GuyNeural`, at rate `+22%` and pitch `+0Hz`.
   - Generate it in Python, so word boundaries come out too:
     ```python
     import asyncio, json, edge_tts
     async def main(text):
         c = edge_tts.Communicate(text, "en-US-GuyNeural", rate="+22%", boundary="WordBoundary")
         words = []
         with open("audio/vo.mp3", "wb") as f:
             async for ch in c.stream():
                 if ch["type"] == "audio": f.write(ch["data"])
                 elif ch["type"] == "WordBoundary":
                     s = ch["offset"] / 1e7; d = ch["duration"] / 1e7
                     words.append({"word": ch["text"], "start": s, "end": s + d})
         json.dump(words, open("audio/words.json", "w"), indent=1)
     asyncio.run(main(open("vo.txt").read()))
     ```
   - edge-tts streams over a **WebSocket**. Behind HTTPS proxies that don't allow WebSocket upgrades, it fails with a certificate or connection error. Then use **Piper** (free, local, neural): `pip install piper-tts`, download `en_US-ryan-high.onnx` and its `.onnx.json` from `huggingface.co/rhasspy/piper-voices` (`en/en_US/ryan/high/`), and run `python3 -m piper -m en_US-ryan-high.onnx --length-scale 0.95 -f line.wav`. Piper gives no word timings, so get them with faster-whisper (step 4). If ElevenLabs is connected and the user wants it, it's the most expressive option, but it uses their credits.
   - Only if neither works, fall back to `espeak-ng -s 190`, and tell the user.
   - **Render one line per sentence beat**, then place each line at a start time with `adelay` + `amix` into a 40 s `vo.wav`. That way the pauses land on the visual beats (cuts, the phone buzz, the plane rumble), not wherever the TTS happened to stop.
3. **Fit it to the time:** the VO must end by **39.0 s**. The story should end with "I have two options." at about 33–34 s. The freeze VO starts at about 35.25 s, just after the bass drop. It must be a **short form of the options (about 15 words, ≤ 4 s)**, for example "A: gym and diet. B: rent money, shady clinic. Comment your choice for Day 2." The buttons carry the full labels.
   Measure with `ffprobe`. If it runs too long, speed it up with `atempo` (at most 1.15×) or tighten the script. If it runs short, add silence before the option lines, so the freeze lands at the right moment.
4. **Word timestamps for `my_voice.mp3` (and for Piper):** use `faster-whisper` (`pip install faster-whisper`, model `base.en`, `word_timestamps=True`) to write `audio/words.json`. Decode the audio yourself with `ffmpeg -f s16le -ac 1 -ar 16000 -` into a float32 numpy array, because some PyAV versions break faster-whisper's own decoder. Align the whisper words to the script tokens with `difflib.SequenceMatcher`, so captions keep the script's spelling (for example "Chloé"). If whisper isn't available, spread the script words across the audio, weighting each by its character length.

### SFX (generate with FFmpeg, no downloads needed)
```bash
# Bass drop: a deep 808-style sine that dives 70→35 Hz, with distortion and a sub tail (2.5 s)
ffmpeg -y -f lavfi -i "aevalsrc='0.9*sin(2*PI*(70-35*t/2.5)*t)*exp(-1.1*t)':s=48000:d=2.5" \
  -af "acrusher=bits=8:mix=0.25,bass=g=8,alimiter=limit=0.95" audio/sfx_bassdrop.wav
# Whoosh for cuts (0.35 s of filtered noise)
ffmpeg -y -f lavfi -i "anoisesrc=d=0.35:c=pink:a=0.6" -af "highpass=f=600,lowpass=f=5000,afade=t=in:d=0.12,afade=t=out:st=0.15:d=0.2" audio/sfx_whoosh.wav
# Phone buzz for her text (0.5 s)
ffmpeg -y -f lavfi -i "aevalsrc='0.5*sin(2*PI*180*t)*gt(sin(2*PI*25*t),0)':s=48000:d=0.5" audio/sfx_buzz.wav
```
Optional background bed: a low, tense synth pulse. Use only royalty-free or generated audio. Keep it at −22 dB under the VO and duck it at the freeze.

### Captions (Remotion, word by word)
- **One word at a time** (two only if a word is 3 letters or shorter), driven by `words.json`.
- Centred horizontally, at about **y = 1150** (lower-middle, clear of the UI safe zones: top 220 px, bottom 380 px, right 140 px). In PHONE scenes, put the chat bubbles at the top of the screen and move the captions down to about **y = 1400**, so they never cover the messages.
- Font: **Anton** (captions) and **Inter** (phone UI), 110–130 px for captions, uppercase, white. **Bundle the fonts locally:** download the `.woff2` files with curl into `remotion/public/fonts/`, then load them with `@remotion/fonts` `loadFont({family, url: staticFile(...)})`. Headless Chrome may not trust the network proxy's certificate, and then `@remotion/google-fonts` fails during rendering.
- Don't join two words into one caption across a sentence break ("GUT. PULLED").
- **Thick black outline:** `WebkitTextStroke: '16px black'` with `paintOrder: 'stroke fill'`, plus a drop shadow of `0 8px 0 rgba(0,0,0,0.6)`.
- **Pop-up animation:** each word springs from scale 0.55 → 1.12 → 1.0 over about 6 frames (`spring({damping: 12, stiffness: 220})`), with a slight upward translate.
- Show punch and keyword words (numbers, "catfished", "France", the deadline, "Option A/B") in **yellow `#ffe600`**, with a matching zoom punch on the camera.
- Never leave a caption on screen through a gap longer than 0.4 s.

### Remotion project setup (first run only)
```bash
# reuse remotion/ if it exists (src/ChoiceCliffhanger.tsx is the reusable composition: it's driven entirely by script.json)
cd remotion && npm i   # remotion, @remotion/cli, @remotion/noise, @remotion/fonts, react 18
```
Composition: `id="ChoiceCliffhanger"`, `width=1080`, `height=1920`, `fps=30`, `durationInFrames=1200`. It takes its props from `script.json`.
Copy `images/`, `audio/vo.mp3`, `audio/words.json` and the SFX into `remotion/public/<slug>/`, and load them with `staticFile()`.

Component tree:
```
<ChoiceCliffhanger>
  <Sequence per scene>
    <POVCamera shake={…} punches={punchFrames} frozen={frame>=freezeFrame}>
      <Img/> (+ <PhoneUI/> for PHONE scenes: chat bubbles, typing dots, countdown)
    </POVCamera>
    <Lighting type="bathroom|phone|door|luxury"/>
  </Sequence>
  <FreezeEndCard from={1050}/>        // flash, desaturate, buttons, CTA, Day badge
  <Captions words={words} hideDuringFreeze/>
  <Audio src="vo.mp3"/>  <Audio src="sfx_bassdrop.wav" startFrom… at frame 1050/>
  <Audio whoosh at each cut/>  <Audio buzz at the text frame/>
  <FilmGrain opacity={0.07}/>
</ChoiceCliffhanger>
```
For the **freeze**, keep rendering the last scene's image with the camera transform locked to its value at frame 1049, worked out with `interpolate`/noise at frame 1049. Don't let motion continue.

### Render and export
```bash
cd remotion
npx remotion render ChoiceCliffhanger ../shorts/<slug>/out/raw.mp4 \
  --props=../shorts/<slug>/script.json --codec=h264 --crf=18 --concurrency=50%

cd ../shorts/<slug>
ffmpeg -y -i out/raw.mp4 \
  -vf "scale=1080:1920:flags=lanczos,format=yuv420p" -r 30 \
  -c:v libx264 -preset slow -crf 19 -profile:v high \
  -af "loudnorm=I=-14:TP=-1.0:LRA=9" -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart final_short.mp4
```

### Verification (always run before reporting done)
- `ffprobe` shows 1080x1920, 30 fps, a length of 39.5–40.5 s, and both video and audio streams.
- Pull frames at 1 s, 5 s, 20 s, 34 s, 36 s and 39 s (`ffmpeg -ss T -i final_short.mp4 -frames:v 1 check_T.png`) and look at them. Check that captions are readable, the POV framing is right, the freeze is static at 36 s vs 39 s, both buttons and the CTA are visible, and nothing sits inside the UI safe zones.
- Check that the bass drop is audible at 35 s (`ffmpeg -ss 34.8 -t 1 … -af astats` shows a jump in peak level).
- Report to the user: the final script, the word count, the two options, whether the VO was TTS or `my_voice.mp3`, any placeholder images, and the path to `final_short.mp4`.

---

## Quick checklist
- [ ] Every shot is first-person (MIRROR / PHONE / DOOR), with shake, zoom punches and dramatic light
- [ ] The chud art (consistent seed) and the luxury glow-up art come from Pollinations.ai, with no key
- [ ] The script is 100–110 words, the hook lands in under 0.5 s, the deadline escalates, and she texts at least once
- [ ] Freeze at 35.0 s, a bass drop, glowing OPTION A (safe) and OPTION B (cursed), and "COMMENT YOUR CHOICE FOR DAY 2"
- [ ] Bold, centred, word-by-word pop-up captions with a thick black outline
- [ ] Fast TTS VO, or `my_voice.mp3` if it's there
- [ ] Exported as `final_short.mp4` (1080x1920, H.264/AAC, −14 LUFS)
