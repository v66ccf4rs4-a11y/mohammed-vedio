#!/usr/bin/env bash
# Technical QC of a rendered film: streams, durations, A/V sync, black frames, freezes, loudness, decode integrity.
set -euo pipefail
f="${1:?usage: qc.sh video.mp4}"
echo "== streams";   ffprobe -v error -show_entries stream=index,codec_type,codec_name,profile,width,height,r_frame_rate,pix_fmt,sample_rate,channels,duration,nb_frames -of compact "$f"
echo "== container"; ffprobe -v error -show_entries format=duration,size,bit_rate -of compact "$f"
echo "== black frames (>=0.1 s)"; ffmpeg -hide_banner -i "$f" -vf blackdetect=d=0.1:pix_th=0.06 -an -f null - 2>&1 | grep -o "black_start.*" || echo "none"
echo "== frozen stretches (>=2 s, motion expected everywhere except the end hold)"; ffmpeg -hide_banner -i "$f" -vf freezedetect=n=0.0005:d=2 -an -f null - 2>&1 | grep -o "freeze_[a-z]*: [0-9.]*" || echo "none"
echo "== loudness / true peak"; ffmpeg -hide_banner -i "$f" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
echo "== decode errors"; ffmpeg -v error -i "$f" -f null - 2>&1 | head -5; echo "(end)"
