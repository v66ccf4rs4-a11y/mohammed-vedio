#!/usr/bin/env bash
# Colorist + finishing pass, then mux with the sound mix. CPU-only (libx264).
# Grade: teal shadows / warm highlights, gentle S-curve, halation-like glow, vignette, animated film grain.
# Usage: tools/finish.sh <picture.mp4> <sound.wav> <out.mp4> [WxH]   (WxH upscales with lanczos, e.g. 2160x3840)
set -euo pipefail
IN=$1; SND=$2; OUT=$3; SIZE=${4:-}
SCALE=""; [ -n "$SIZE" ] && SCALE="scale=${SIZE/x/:}:flags=lanczos,"
GRAIN=4; RATE=24M; BUF=36M
H=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$IN")
if [ -n "$SIZE" ] || [ "$H" -gt 1920 ]; then GRAIN=3; RATE=50M; BUF=75M; fi   # 4K: finer grain, higher ceiling (QC cap 60 Mb/s)

ffmpeg -v error -stats -y -i "$IN" -i "$SND" -filter_complex "[0:v]${SCALE}format=gbrp,\
colorbalance=rs=-0.06:gs=-0.01:bs=0.08:rm=0.02:bm=-0.02:rh=0.07:gh=0.02:bh=-0.07,\
curves=master='0/0.03 0.25/0.21 0.5/0.5 0.75/0.8 1/0.97',\
eq=saturation=1.08:contrast=1.04,split[a][b];\
[b]gblur=sigma=18,colorchannelmixer=rr=1:gg=0.55:bb=0.25[glow];\
[a][glow]blend=all_mode=screen:all_opacity=0.12,\
vignette=angle=PI/4.5,noise=alls=${GRAIN}:allf=t,format=yuv420p[v]" \
  -map "[v]" -map 1:a -c:v libx264 -preset slow -crf 17 -maxrate $RATE -bufsize $BUF -profile:v high -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$OUT"
echo "finished: $OUT"
