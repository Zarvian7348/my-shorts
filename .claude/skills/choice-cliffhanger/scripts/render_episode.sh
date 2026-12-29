#!/bin/bash
# Render + finish + measure one episode.   usage: render_episode.sh <slug> [--finish]      (run build_episode.py first)
# --finish: keep the last render (out/raw.mp4) and only redo the loudness, export and measurements.
set -e
ROOT=$(cd "$(dirname "$0")/../../../.." && pwd); slug=$1; ep="$ROOT/shorts/$slug"; cd "$ROOT/remotion"
mkdir -p "$ep/out"
if [ "$2" != "--finish" ]; then
rm -rf out/pub; mkdir -p out/pub
cp -rl public/fonts out/pub/; cp -rl "public/$slug" out/pub/          # bundle only this episode's assets
npx remotion render CartoonCliffhanger "$ep/out/raw.mp4" --public-dir=out/pub --props="$ep/episode.json" --codec=h264 --crf=18 --concurrency=4 --log=error
fi
cd "$ep"
# Loudness: one clean gain to -14 LUFS plus a limiter. (Single-pass loudnorm rides the level and softens the bass drop.)
# The limiter runs oversampled with some headroom, because AAC overshoots on sudden hits (Part 8's crash reached +3.7 dB).
I=$(ffmpeg -nostats -i out/raw.mp4 -af ebur128 -f null - 2>&1 | grep -E '^\s+I:' | tail -1 | grep -oE '[-0-9.]+' | head -1)
G=$(python3 -c "print(round(-14.0-($I),2))")
ffmpeg -v error -y -i out/raw.mp4 -vf format=yuv420p -r 30 -c:v libx264 -preset medium -crf 19 -profile:v high \
  -af "volume=${G}dB,aresample=192000,alimiter=limit=0.84:level=disabled:attack=2:release=60,aresample=48000" -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/final.mp4
mv out/final.mp4 final_short.mp4
echo "--- $slug (gain ${G} dB)"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of compact final_short.mp4
M=$(ffmpeg -nostats -i final_short.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):' | tail -2 | tr '\n' ' '); echo "$M"
python3 -c "import sys;p=float('$M'.split('Peak:')[1].split()[0]);print('true peak OK' if p<-0.3 else f'TOO HOT: true peak {p} dBFS will distort; lower the loudest SFX')"
F=$(python3 -c "import json;print(json.load(open('episode.json'))['freezeFrame']/30)")
sub(){ ffmpeg -nostats -ss "$1" -t 0.5 -i final_short.mp4 -af lowpass=f=90,astats=measure_overall=RMS_level:measure_perchannel=0 -f null - 2>&1 | grep 'RMS level' | tail -1 | grep -oE '[-0-9.]+$'; }
echo "bass drop: sub-bass $(sub "$(python3 -c "print($F-0.8)")") dB -> $(sub "$(python3 -c "print($F+0.1)")") dB at ${F}s"
