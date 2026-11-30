#!/usr/bin/env bash
# Finishing pass: grade, optional texture, mux with the sound mix. CPU-only (libx264).
# There is NO house look. The grade comes from the project's visual identity (derived from the reference):
#   LOOK   FFmpeg filter chain for the grade, e.g. "colorbalance=...,curves=...,eq=saturation=0.95"  (default: none)
#   GRAIN  temporal grain strength, 0 = off (default 0; set only if the reference has grain)
#   VIGNETTE  e.g. "PI/5" (default off; only if the reference uses one)
# Usage: [LOOK=...] [GRAIN=n] [VIGNETTE=a] tools/finish.sh <picture.mp4> <sound.wav> <out.mp4> [WxH]
#        WxH upscales with lanczos, e.g. 2160x3840
set -euo pipefail
IN=$1; SND=$2; OUT=$3; SIZE=${4:-}
LOOK=${LOOK:-}; GRAIN=${GRAIN:-0}; VIGNETTE=${VIGNETTE:-}
SCALE=""; [ -n "$SIZE" ] && SCALE="scale=${SIZE/x/:}:flags=lanczos,"
RATE=24M; BUF=36M
H=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$IN")
if [ -n "$SIZE" ] || [ "$H" -gt 1920 ]; then RATE=50M; BUF=75M; fi   # 4K ceiling (QC cap 60 Mb/s)

CHAIN="${SCALE}format=gbrp"
[ -n "$LOOK" ] && CHAIN="$CHAIN,$LOOK"
[ -n "$VIGNETTE" ] && CHAIN="$CHAIN,vignette=angle=$VIGNETTE"
[ "$GRAIN" != "0" ] && CHAIN="$CHAIN,noise=alls=${GRAIN}:allf=t"
CHAIN="$CHAIN,format=yuv420p"

ffmpeg -v error -stats -y -i "$IN" -i "$SND" -filter_complex "[0:v]${CHAIN}[v]" \
  -map "[v]" -map 1:a -c:v libx264 -preset slow -crf 17 -maxrate $RATE -bufsize $BUF -profile:v high -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$OUT"
echo "finished: $OUT  (look: ${LOOK:-none}; grain: $GRAIN; vignette: ${VIGNETTE:-off})"
