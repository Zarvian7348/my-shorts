#!/bin/bash
# Render + finish + measure one episode.   usage: render_episode.sh <slug>      (run build_episode.py first)
set -e
ROOT=$(cd "$(dirname "$0")/../../../.." && pwd); slug=$1; ep="$ROOT/shorts/$slug"; cd "$ROOT/remotion"
mkdir -p "$ep/out"; rm -rf out/pub; mkdir -p out/pub
cp -rl public/fonts out/pub/; cp -rl "public/$slug" out/pub/          # bundle only this episode's assets
npx remotion render CartoonCliffhanger "$ep/out/raw.mp4" --public-dir=out/pub --props="$ep/episode.json" --codec=h264 --crf=18 --concurrency=4 --log=error
cd "$ep"
# Loudness: one clean gain to -14 LUFS plus a limiter. (Single-pass loudnorm rides the level and softens the bass drop.)
I=$(ffmpeg -nostats -i out/raw.mp4 -af ebur128 -f null - 2>&1 | grep -E '^\s+I:' | tail -1 | grep -oE '[-0-9.]+' | head -1)
G=$(python3 -c "print(round(-14.0-($I),2))")
ffmpeg -v error -y -i out/raw.mp4 -vf format=yuv420p -r 30 -c:v libx264 -preset medium -crf 19 -profile:v high \
  -af "volume=${G}dB,alimiter=limit=0.89:level=disabled" -c:a aac -b:a 192k -ar 48000 -movflags +faststart final_short.mp4
echo "--- $slug (gain ${G} dB)"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of compact final_short.mp4
ffmpeg -nostats -i final_short.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):' | tail -2 | tr '\n' ' '; echo
F=$(python3 -c "import json;print(json.load(open('episode.json'))['freezeFrame']/30)")
sub(){ ffmpeg -nostats -ss "$1" -t 0.5 -i final_short.mp4 -af lowpass=f=90,astats=measure_overall=RMS_level:measure_perchannel=0 -f null - 2>&1 | grep 'RMS level' | tail -1 | grep -oE '[-0-9.]+$'; }
echo "bass drop: sub-bass $(sub "$(python3 -c "print($F-0.8)")") dB -> $(sub "$(python3 -c "print($F+0.1)")") dB at ${F}s"
