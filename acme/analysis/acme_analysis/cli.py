"""acme-analyze: song + lyrics -> analysis.json for the Remotion engine.

usage: python -m acme_analysis.cli AUDIO LYRICS.txt OUT_DIR [--overrides overrides.json] [--whisper MODEL] [--no-whisper]
"""
import argparse, json
from pathlib import Path
import numpy as np
import librosa

from . import music, vocals, align, semantics
from .arabic import kashida_slots


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("audio"); ap.add_argument("lyrics"); ap.add_argument("out")
    ap.add_argument("--overrides"); ap.add_argument("--whisper", default="large-v3-turbo")
    ap.add_argument("--no-whisper", action="store_true")
    a = ap.parse_args(argv)
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    lyrics = Path(a.lyrics).read_text(encoding="utf-8")

    stem_path = vocals.separate(a.audio, out)
    v, vsr = librosa.load(stem_path, sr=22050, mono=True)
    vad = vocals.activity(v, vsr)
    m = music.analyse(a.audio, v, vsr)

    heard_cache = out / f"whisper_{vocals.file_hash(a.audio)}_{a.whisper}.json"
    if a.no_whisper:
        heard = []
    elif heard_cache.exists():
        heard = json.loads(heard_cache.read_text())
    else:
        heard = align.transcribe(str(stem_path), lyrics.replace("\n", " "), a.whisper)
        heard_cache.write_text(json.dumps(heard, ensure_ascii=False))
    overrides = json.loads(Path(a.overrides).read_text()) if a.overrides else None
    al = align.align(lyrics, heard, vad, overrides)

    arc, hz = np.array(m["curves"]["arc"]), m["curves_hz"]
    for ln in al["lines"]:
        sem = semantics.analyse_line(ln["text"])
        ln.update({k: sem[k] for k in ("themes", "valence", "arousal")})
        ln["energy"] = round(float(arc[int(ln["start"] * hz): max(int(ln["start"] * hz) + 1, int(ln["end"] * hz))].mean()), 3)
        durs = [w["end"] - w["start"] for w in ln["words"]]
        med = float(np.median(durs)) if durs else 0.3
        for w, wt, th, d in zip(ln["words"], sem["word_weight"], sem["word_theme"], durs):
            held = min(1.0, max(0.0, (d / med - 1.0) / 1.5))  # sung longer than usual -> stress
            w["theme"] = th
            w["weight"] = round(min(1.0, 0.75 * wt + 0.4 * held), 3)
            w["kashida"] = kashida_slots(w["text"])
        ln["hero"] = int(np.argmax([w["weight"] for w in ln["words"]]))

    analysis = {**{k: m[k] for k in ("duration", "tempo", "beats", "downbeats", "onsets", "key", "sections", "curves_hz", "curves", "spectrum")},
                "vocal_activity": vad, "lines": al["lines"], "review": al["review"],
                "whisper_words": len(heard)}
    (out / "analysis.json").write_text(json.dumps(analysis, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"tempo": m["tempo"], "key": m["key"], "sections": m["sections"],
                      "lines": [(l["text"], l["start"], l["end"], l["source"], list(l["themes"])) for l in al["lines"]],
                      "review": al["review"]}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
