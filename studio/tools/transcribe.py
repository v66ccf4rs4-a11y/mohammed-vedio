"""Arabic transcription with word timestamps. CPU-only.
Decodes with FFmpeg instead of PyAV: faster-whisper 1.2.1 breaks on PyAV>=15 (metadata_errors kwarg).
Usage: python3 tools/transcribe.py <audio> [model=small] [--json out.json]
"""
import json, subprocess, sys, time
import numpy as np
from faster_whisper import WhisperModel

def load(path):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32)

def transcribe(path, model="small"):
    m = WhisperModel(model, device="cpu", compute_type="int8")
    segs, info = m.transcribe(load(path), language="ar", word_timestamps=True, vad_filter=True)
    return [{"start": s.start, "end": s.end, "text": s.text.strip(),
             "words": [{"w": w.word.strip(), "s": w.start, "e": w.end} for w in s.words]} for s in segs]

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    out = sys.argv[sys.argv.index("--json") + 1] if "--json" in sys.argv else None
    if out: args.remove(out)
    t = time.time(); segs = transcribe(args[0], args[1] if len(args) > 1 else "small")
    for s in segs: print(f"[{s['start']:6.2f}-{s['end']:6.2f}] {s['text']}")
    print(f"-- {time.time()-t:.1f}s", file=sys.stderr)
    if out: json.dump(segs, open(out, "w"), ensure_ascii=False, indent=1)
