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

def silence_mask(db):
    """Silent frames, judged against the speech level of audible frames only: digital silence (e.g. a
    file padded with -180 dB) must not drag the reference down, or room tone and pauses read as speech."""
    audible = db[db > -100]
    if not len(audible):
        return np.ones_like(db, bool), -100.0
    speech = float(np.percentile(audible, 75))
    floor = float(np.percentile(audible, 10))  # room tone / noise floor of the recording
    return db < min(floor + 8, speech - 10), speech


def chunks(a, sr=16000, max_s=25.0, min_gap=0.3):
    """Split at real pauses into windows <= max_s. Whisper's own long-form windowing ended a 70 s
    recording early (it decided the text was over at 56 s and dropped the last 14 s), while the same
    passage transcribed alone was complete; independent short windows avoid that."""
    hop = sr // 100
    db = 20 * np.log10(np.sqrt(np.convolve(a ** 2, np.ones(hop) / hop, "same")[::hop]) + 1e-9)
    silent, _ = silence_mask(db)
    if silent.all():
        return []
    cuts, run = [], 0  # midpoints of pauses >= min_gap (in frames of 10 ms)
    for i, v in enumerate(silent):
        if v: run += 1
        else:
            if run * 0.01 >= min_gap: cuts.append(i - run // 2)
            run = 0
    voiced = np.where(~silent)[0]
    start, end, out = max(0, voiced[0] - 20), min(len(silent), voiced[-1] + 30), []
    while start < end:
        lim = start + int(max_s * 100)
        if lim >= end:
            out.append((start, end)); break
        c = [x for x in cuts if start + 300 < x <= lim]  # at least 3 s per window
        cut = c[-1] if c else lim
        out.append((start, cut)); start = cut
    return [(s / 100, e / 100) for s, e in out]


def _run(m, a, t0, t1, sr=16000):
    segs, _ = m.transcribe(a[int(t0 * sr):int(t1 * sr)], language="ar", word_timestamps=True, vad_filter=True,
                           condition_on_previous_text=False)
    return [{"start": s.start + t0, "end": s.end + t0, "text": s.text.strip(),
             "words": [{"w": w.word.strip(), "s": w.start + t0, "e": w.end + t0} for w in s.words]} for s in segs]


def transcribe(path, model="small"):
    m = WhisperModel(model, device="cpu", compute_type="int8")
    a, sr = load(path), 16000
    hop = sr // 100
    db = 20 * np.log10(np.sqrt(np.convolve(a ** 2, np.ones(hop) / hop, "same")[::hop]) + 1e-9)
    silent, _ = silence_mask(db)
    loud = float(np.percentile(db[db > -100], 95))  # level real speech peaks reach in this recording
    span = lambda s: db[int(s["start"] * 100):max(int(s["start"] * 100) + 1, int(s["end"] * 100))]
    res = []
    for t0, t1 in chunks(a):
        for seg in _run(m, a, t0, t1):
            # a long segment with few words means Whisper skipped speech: transcribe that span on its own
            if seg["end"] - seg["start"] > 6 and len(seg["words"]) / (seg["end"] - seg["start"]) < 0.8:
                alone = _run(m, a, max(0, seg["start"] - 0.3), seg["end"] + 0.3)
                if sum(len(x["words"]) for x in alone) > len(seg["words"]):
                    res += alone; continue
            res.append(seg)
    # drop text invented over room tone or a reverb tail (Whisper may be confident: "موسيقى", "شكرا"):
    # a segment whose loudest moment stays 18 dB under this voice's speech peaks contains no speech
    return [s for s in res if span(s).max() >= loud - 18]


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    out = sys.argv[sys.argv.index("--json") + 1] if "--json" in sys.argv else None
    if out: args.remove(out)
    t = time.time(); segs = transcribe(args[0], args[1] if len(args) > 1 else "small")
    for s in segs: print(f"[{s['start']:6.2f}-{s['end']:6.2f}] {s['text']}")
    print(f"-- {time.time()-t:.1f}s", file=sys.stderr)
    if out: json.dump(segs, open(out, "w"), ensure_ascii=False, indent=1)
