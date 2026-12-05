"""Musical analysis with librosa: tempo, beats, bands, energy arc, sections, key/mode."""
import numpy as np
import librosa

FEAT_HZ = 60  # feature curves are sampled at 60 Hz so 30 and 60 fps renders both index them directly


def _norm(x: np.ndarray) -> np.ndarray:
    lo, hi = np.percentile(x, 2), np.percentile(x, 98)
    return np.clip((x - lo) / (hi - lo + 1e-9), 0, 1)


def _resample(curve: np.ndarray, sr: int, hop: int, duration: float) -> np.ndarray:
    src_t = librosa.frames_to_time(np.arange(curve.size), sr=sr, hop_length=hop)
    dst_t = np.arange(int(duration * FEAT_HZ)) / FEAT_HZ
    return np.interp(dst_t, src_t, curve)


def _smooth(x: np.ndarray, seconds: float) -> np.ndarray:
    n = max(1, int(seconds * FEAT_HZ))
    k = np.hanning(n * 2 + 1); k /= k.sum()
    return np.convolve(np.pad(x, n, mode="edge"), k, mode="valid")


MAJOR = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
NOTES = "C C# D D# E F F# G G# A A# B".split()


def key_mode(y, sr) -> dict:
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr).mean(axis=1)
    best = max(((np.corrcoef(np.roll(p, k), chroma)[0, 1], k, m) for m, p in (("major", MAJOR), ("minor", MINOR)) for k in range(12)))
    return {"key": NOTES[best[1]], "mode": best[2], "confidence": round(float(best[0]), 3)}


def analyse(path: str, vocals: np.ndarray | None = None, vocals_sr: int | None = None) -> dict:
    y, sr = librosa.load(path, sr=22050, mono=True)
    duration = y.size / sr
    hop = 256
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop))
    freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)

    def band(lo, hi):
        return S[(freqs >= lo) & (freqs < hi)].sum(axis=0)

    rms = librosa.feature.rms(S=S, frame_length=2048)[0]
    onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
    tempo, beats = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=hop)
    tempo = float(np.atleast_1d(tempo)[0])
    if tempo > 135 and beats.size > 4:  # double-time lock: keep the stronger half of the beats
        ph = int(np.argmax([onset_env[beats[p::2]].mean() for p in (0, 1)]))
        beats, tempo = beats[ph::2], tempo / 2
    beat_t = librosa.frames_to_time(beats, sr=sr, hop_length=hop)
    # downbeat phase: the beat phase (mod 4) with the strongest low-band hits
    low = band(20, 150)
    if beats.size >= 8:
        strength = [low[beats[p::4]].mean() for p in range(4)]
        phase = int(np.argmax(strength))
        downbeats = beat_t[phase::4]
    else:
        downbeats = beat_t[::4]
    onsets = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, hop_length=hop, units="time")

    curves = {
        "energy": _norm(_resample(rms, sr, hop, duration)),
        "bass": _norm(_resample(low, sr, hop, duration)),
        "mid": _norm(_resample(band(150, 2000), sr, hop, duration)),
        "high": _norm(_resample(band(4000, 11000), sr, hop, duration)),
        "onset": _norm(_resample(onset_env, sr, hop, duration)),
        "brightness": _norm(_resample(librosa.feature.spectral_centroid(S=S, sr=sr)[0], sr, hop, duration)),
    }
    if vocals is not None:
        vr = librosa.feature.rms(y=vocals, frame_length=2048, hop_length=hop)[0]
        curves["vocal"] = _norm(_resample(vr, vocals_sr, hop, duration))
    edges = np.geomspace(40, 12000, 13)  # 12 log bands for spectrum-style visuals
    spectrum = [_norm(_resample(band(lo, hi), sr, hop, duration)) for lo, hi in zip(edges, edges[1:])]
    arc = _smooth(curves["energy"], 1.5)
    curves["arc"] = _norm(arc)

    return {
        "duration": round(duration, 3),
        "tempo": round(float(np.atleast_1d(tempo)[0]), 2),
        "beats": [round(float(t), 3) for t in beat_t],
        "downbeats": [round(float(t), 3) for t in downbeats],
        "onsets": [round(float(t), 3) for t in onsets],
        "key": key_mode(y, sr),
        "sections": sections(curves["arc"], [float(t) for t in downbeats], duration),
        "curves_hz": FEAT_HZ,
        "curves": {k: [round(float(v), 3) for v in c] for k, c in curves.items()},
        "spectrum": [[round(float(v), 2) for v in b] for b in spectrum],
    }


def sections(arc: np.ndarray, downbeats: list[float], duration: float) -> list[dict]:
    """Split the energy arc into calm / build / climax / release blocks, cut on downbeats."""
    t = np.arange(arc.size) / FEAT_HZ
    grid = downbeats if len(downbeats) > 2 else list(np.arange(0, duration, 2.0))
    grid = [0.0] + [g for g in grid if 0.5 < g < duration - 0.5] + [duration]
    level = lambda a, b: float(arc[int(a * FEAT_HZ): max(int(a * FEAT_HZ) + 1, int(b * FEAT_HZ))].mean())
    cls_of = lambda lv: 0 if lv < 0.33 else (1 if lv < 0.62 else 2)
    cuts, cur = [0.0], None
    for a, b in zip(grid, grid[1:]):
        c = cls_of(level(a, b))
        if cur is None:
            cur = c
        elif c != cur and a - cuts[-1] >= 3.0:
            cuts.append(a)
            cur = c
    cuts.append(duration)
    out = []
    for a, b in zip(cuts, cuts[1:]):
        if b - a < 0.5:
            continue
        seg = arc[int(a * FEAT_HZ): max(int(a * FEAT_HZ) + 2, int(b * FEAT_HZ))]
        lv, slope = float(seg.mean()), float(seg[-1] - seg[0])
        if lv >= 0.62:
            kind = "climax"
        elif slope > 0.2:
            kind = "build"
        elif lv < 0.33:
            kind = "calm"
        else:
            kind = "release" if slope < -0.15 else "verse"
        out.append({"start": round(a, 3), "end": round(b, 3), "kind": kind, "energy": round(lv, 3)})
    return out
