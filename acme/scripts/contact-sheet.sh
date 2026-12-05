#!/usr/bin/env bash
# Render a grid of frames from a composition for visual review.
# usage: scripts/contact-sheet.sh COMPOSITION OUT.jpg "f1,f2,..." [extra remotion args]
set -euo pipefail
cd "$(dirname "$0")/.."
comp=$1; out=$2; frames=$3; shift 3
tmp=$(mktemp -d)
npx remotion render "$comp" "$tmp/f" --frames="$frames" --image-format=jpeg "$@" >/dev/null 2>&1 || { echo "render failed"; exit 1; }
n=$(ls "$tmp/f" | wc -l)
cols=$(( n < 6 ? n : 6 )); rows=$(( (n + cols - 1) / cols ))
ffmpeg -v error -y -pattern_type glob -i "$tmp/f/*.jpeg" -vf "scale=360:-1,tile=${cols}x${rows}:padding=6:color=0x222222" -frames:v 1 "$out"
rm -rf "$tmp"
echo "$out ($n frames)"
