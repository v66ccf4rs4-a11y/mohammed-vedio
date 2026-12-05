"""Build a 30 s test song: original Arabic lyrics voiced by Piper TTS over a synthesized bed.

shortcut: spoken TTS stands in for singing; replace with the user's real song for art-direction review.
Writes fixtures/test_song.wav, fixtures/lyrics.txt and fixtures/truth.json (true line start/end).
"""
import json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np, soundfile as sf

SR = 44100
HERE = Path(__file__).parent / "fixtures"
VOICE = Path(__file__).resolve().parents[3] / "models/piper/ar_JO-kareem-medium.onnx"
LINES = [  # (start seconds, text)
    (2.2, "يا ليل طال السهر والقلب مشتاق"),
    (6.6, "والقمر يحكي عنك في كل الآفاق"),
    (11.0, "دموعي مطر على نافذة الذكرى"),
    (15.4, "وصوتك نور يضيء لي الدرب"),
    (20.0, "نار الشوق في صدري لا تهدأ"),
    (24.6, "وأنا أحبك رغم كل المسافات"),
]
BPM = 84
DUR = 30.0

def tone(freqs, dur, kind="saw"):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for f in freqs:
        for det in (-0.12, 0.0, 0.12):  # detuned unison for a pad
            ph = 2 * np.pi * f * (1 + det / 100) * t
            out += np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    env = np.minimum(1, t / 0.8) * np.minimum(1, (dur - t) / 0.6)
    return out * env / (len(freqs) * 3)

def kick():
    t = np.arange(int(0.35 * SR)) / SR
    return np.sin(2 * np.pi * (50 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 9)

def snare(rng):
    t = np.arange(int(0.25 * SR)) / SR
    return (rng.standard_normal(t.size) * 0.6 + np.sin(2 * np.pi * 190 * t) * 0.4) * np.exp(-t * 16)

def hat(rng):
    t = np.arange(int(0.05 * SR)) / SR
    n = rng.standard_normal(t.size)
    return np.diff(n, prepend=0) * np.exp(-t * 80) * 0.5

def main():
    rng = np.random.default_rng(7)
    mix = np.zeros(int(DUR * SR))
    beat = 60 / BPM
    bar = beat * 4
    chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]]  # Am F C G
    for i in range(int(DUR / bar) + 1):
        s = int(i * bar * SR); seg = tone(chords[i % 4], bar)
        lvl = 0.10 if i * bar < 19.5 else 0.16  # pad lifts at the climax
        mix[s:s + seg.size] += seg[: max(0, mix.size - s)] * lvl
        bass = tone([chords[i % 4][0] / 2], bar) * (0.0 if i * bar < 11 else 0.22)
        mix[s:s + bass.size] += bass[: max(0, mix.size - s)]
    k, sn = kick(), snare(rng)
    n_beats = int(DUR / beat)
    for b in range(n_beats):
        t = b * beat; s = int(t * SR)
        if t >= 11.0 and (b % 2 == 0 or t >= 19.5):
            mix[s:s + k.size] += k[: max(0, mix.size - s)] * (0.5 if t < 19.5 else 0.75)
        if t >= 15.0 and b % 4 in (1, 3):
            mix[s:s + sn.size] += sn[: max(0, mix.size - s)] * (0.18 if t < 19.5 else 0.3)
        if t >= 19.5:
            for h in (0, 0.5):
                hs = int((t + h * beat) * SR); hh = hat(rng)
                mix[hs:hs + hh.size] += hh[: max(0, mix.size - hs)] * 0.25
    truth = []
    with tempfile.TemporaryDirectory() as td:
        for i, (start, text) in enumerate(LINES):
            raw, slow = Path(td) / f"{i}.wav", Path(td) / f"{i}s.wav"
            subprocess.run([sys.executable, "-m", "piper", "-m", str(VOICE), "-f", str(raw)], input=text.encode(), check=True, capture_output=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", "atempo=0.82,aecho=0.8:0.6:60|120:0.25|0.15", "-ar", str(SR), "-ac", "1", str(slow)], check=True)
            v, _ = sf.read(slow)
            s = int(start * SR); v = v[: mix.size - s]
            mix[s:s + v.size] += v * 0.9
            nz = np.flatnonzero(np.abs(v) > 0.02)
            truth.append({"text": text, "start": round(start + nz[0] / SR, 3), "end": round(start + nz[-1] / SR, 3)})
    mix /= np.abs(mix).max() * 1.12
    HERE.mkdir(exist_ok=True)
    sf.write(HERE / "test_song.wav", np.stack([mix, mix], 1), SR, subtype="PCM_16")
    (HERE / "lyrics.txt").write_text("\n".join(t for _, t in LINES) + "\n", encoding="utf-8")
    (HERE / "truth.json").write_text(json.dumps(truth, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(truth, ensure_ascii=False))

if __name__ == "__main__":
    main()
