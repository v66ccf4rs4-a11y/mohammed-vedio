#!/bin/sh
# Voice (cloned) → pick takes → events → picture → mix → master. Needs LIB (Lemo-Opuscar), /root/xtts-venv, ffmpeg 7+ first on PATH.
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
/root/xtts-venv/bin/python -I "$HERE/clone.py"
/root/xtts-venv/bin/python -I "$HERE/takes.py" l1 l2 l3 l4 l5 l8 l10 l12
"$LIB/.venv/bin/python" "$HERE/pick.py" "$HERE"
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 30 --size 1080x1920 --workers 4 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
"$LIB/.venv/bin/python" "$HERE/srt.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/empty-quarter.mp4" 30 0.6
