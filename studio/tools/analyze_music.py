"""Music analysis for editing: tempo, beats, strongest onsets, and the best window for a cut.

Picks the window of --dur seconds whose energy rises the most (builds toward the end), which
suits a title reveal; prints cut candidates (strong onsets) inside it relative to the window start.
Usage: python3 tools/analyze_music.py <music> [--dur 10] [--json out.json]
"""
import argparse, json
import numpy as np
import librosa


def analyze(path, dur):
    y, sr = librosa.load(path, sr=22050, mono=True)
    tempo, beats = librosa.beat.beat_track(y=y, sr=sr)
    env = librosa.onset.onset_strength(y=y, sr=sr)
    on = librosa.onset.onset_detect(onset_envelope=env, sr=sr, units="time")
    rms = librosa.feature.rms(y=y)[0]
    t = librosa.times_like(rms, sr=sr)
    per_s = np.array([rms[(t >= s) & (t < s + 1)].mean() for s in range(int(t[-1]))])
    best, start = -1e9, 0
    for s in range(0, max(1, len(per_s) - dur)):
        w = per_s[s:s + dur]
        score = w[-3:].mean() - w[:3].mean() + 0.5 * w.mean()  # rising + not too quiet
        if score > best:
            best, start = score, s
    strengths = env[librosa.time_to_frames(on, sr=sr)]
    inside = [(float(o - start), float(st)) for o, st in zip(on, strengths) if start + 0.5 <= o <= start + dur - 0.5]
    cuts = sorted(sorted(inside, key=lambda x: -x[1])[:5])
    return {"file": path, "duration": float(len(y) / sr), "tempo": float(np.atleast_1d(tempo)[0]),
            "beats": len(beats), "window_start": start, "window_dur": dur,
            "energy_db": [round(float(20 * np.log10(e + 1e-9)), 1) for e in per_s[start:start + dur]],
            "cut_candidates": [round(c, 2) for c, _ in cuts]}


if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("music"); a.add_argument("--dur", type=int, default=10)
    a.add_argument("--json"); o = a.parse_args()
    r = analyze(o.music, o.dur)
    print(json.dumps(r, ensure_ascii=False))
    if o.json: json.dump(r, open(o.json, "w"), indent=1)
