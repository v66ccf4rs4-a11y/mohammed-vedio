#!/bin/sh
# One command: voice → events → picture → mix → master. Needs the Lemo-Opuscar library (LIB) and ffmpeg 7+ first on PATH.
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
"$LIB/.venv/bin/python" "$HERE/tts.py" "$HERE/lines.json" "$HERE/out/voice" --voice ar-SA-HamedNeural --rate +4%
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --size 1080x1920 --workers 4 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
"$LIB/.venv/bin/python" "$HERE/srt.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/new-tools.mp4" 24 0
