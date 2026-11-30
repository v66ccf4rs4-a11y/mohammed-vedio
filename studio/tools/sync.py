"""Voice-over -> cue sheet. The narrator's own recording drives every on-screen word.

Transcribes with faster-whisper (large-v3-turbo, CPU int8), splits into on-screen lines at
punctuation or pauses, and writes src/cues.json, which the Remotion composition reads.
Review the transcript: names and rare words may need correcting in cues.json (keep the times).

Usage: python3 tools/sync.py <voice.wav|mp3> [--offset 0.8] [--fps 30] [--model large-v3-turbo] [--max-words 4]
"""
import argparse, json, os, re, subprocess, sys

sys.path.insert(0, os.path.dirname(__file__))
from transcribe import transcribe  # noqa: E402

PAUSE = 0.45  # seconds of silence that starts a new line


def lines_from(segments, max_words):
    words = [dict(w, last=(i == len(s["words"]) - 1)) for s in segments for i, w in enumerate(s["words"])]
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        end_punct = re.search(r"[.!؟?،,:؛]$", w["w"])
        if not nxt or end_punct or w["last"] or len(cur) >= max_words or nxt["s"] - w["e"] > PAUSE:
            out.append(cur); cur = []
    return out


def main():
    a = argparse.ArgumentParser()
    a.add_argument("voice"); a.add_argument("--offset", type=float, default=0.8)
    a.add_argument("--fps", type=int, default=30); a.add_argument("--model", default="large-v3-turbo")
    a.add_argument("--max-words", type=int, default=4)
    a.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "src", "cues.json"))
    o = a.parse_args()
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", o.voice],
                               capture_output=True, text=True, check=True).stdout)
    segs = transcribe(o.voice, o.model)
    f = lambda t: round((t + o.offset) * o.fps)
    lines = [{"start": f(l[0]["s"]), "end": f(l[-1]["e"]),
              "words": [{"w": re.sub(r"[.!؟?،,:؛]+$", "", w["w"]), "f": f(w["s"])} for w in l]}
             for l in lines_from(segs, o.max_words)]
    cues = {"fps": o.fps, "voice": os.path.abspath(o.voice), "voOffset": o.offset,
            "durationInFrames": f(dur) + o.fps * 2, "lines": lines}
    json.dump(cues, open(o.out, "w"), ensure_ascii=False, indent=1)
    for l in lines:
        print(f"{l['start']/o.fps:6.2f}s  {' '.join(w['w'] for w in l['words'])}")
    print(f"-> {os.path.normpath(o.out)}  ({len(lines)} lines, {cues['durationInFrames']} frames)")


if __name__ == "__main__":
    main()
