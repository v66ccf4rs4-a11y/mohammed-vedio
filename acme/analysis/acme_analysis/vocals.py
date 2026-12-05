"""Vocal stem (Demucs) and vocal activity / pauses / vocal onsets."""
import hashlib, subprocess, sys
from pathlib import Path
import numpy as np
import librosa

MODELS = Path(__file__).resolve().parents[3] / "models"
VAD_HZ = 100


def file_hash(path: str) -> str:
    return hashlib.sha1(Path(path).read_bytes()).hexdigest()[:16]


def separate(audio: str, cache: Path) -> Path:
    """Return path of the isolated vocal stem; runs htdemucs_ft once per audio file."""
    out = cache / f"vocals_{file_hash(audio)}.wav"
    if out.exists():
        return out
    tmp = cache / "demucs"
    repo = MODELS / "htdemucs_ft"
    if not (repo / "htdemucs_ft.yaml").exists():
        raise FileNotFoundError(f"Demucs weights missing in {repo}; run scripts/setup_models.sh")
    subprocess.run([sys.executable, "-m", "demucs", "-n", "htdemucs_ft", "--repo", str(repo), "--two-stems", "vocals",
                    "-o", str(tmp), "--filename", "{stem}.{ext}", audio], check=True, capture_output=True)
    (tmp / "htdemucs_ft" / "vocals.wav").rename(out)
    return out


def activity(vocals: np.ndarray, sr: int) -> dict:
    """Voiced segments (hysteresis on vocal RMS), pauses between them, and vocal onsets."""
    hop = sr // VAD_HZ
    rms = librosa.feature.rms(y=vocals, frame_length=hop * 4, hop_length=hop)[0]
    db = librosa.amplitude_to_db(rms + 1e-9, ref=np.max)
    floor = np.percentile(db, 10)
    on_th, off_th = max(floor + 18, -32), max(floor + 12, -38)
    voiced, state = np.zeros(db.size, bool), False
    for i, v in enumerate(db):
        state = v > (off_th if state else on_th)
        voiced[i] = state
    segs, i = [], 0
    while i < voiced.size:
        if voiced[i]:
            j = i
            while j < voiced.size and voiced[j]:
                j += 1
            segs.append([i / VAD_HZ, j / VAD_HZ])
            i = j
        else:
            i += 1
    merged = []
    for s in segs:  # bridge consonant gaps shorter than 180 ms
        if merged and s[0] - merged[-1][1] < 0.18:
            merged[-1][1] = s[1]
        else:
            merged.append(s)
    merged = [s for s in merged if s[1] - s[0] >= 0.12]
    pauses = [[a[1], b[0]] for a, b in zip(merged, merged[1:])]
    onsets = librosa.onset.onset_detect(y=vocals, sr=sr, units="time", backtrack=True)
    return {"segments": [[round(a, 3), round(b, 3)] for a, b in merged],
            "pauses": [[round(a, 3), round(b, 3)] for a, b in pauses],
            "onsets": [round(float(t), 3) for t in onsets]}
