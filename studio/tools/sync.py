"""Voice-over -> cue sheet. The narrator's own recording drives every on-screen word.

Text: if --script is given, the on-screen text is the narrator's ORIGINAL text, word for word
(spelling, diacritics, punctuation kept); Whisper only supplies the timing (words are aligned to it).
Each non-empty script line becomes one on-screen line, so a poem written one hemistich (شطر) per
line shows each hemistich complete while it is recited. Without --script the Whisper transcript is
used and must be proofread against the recording; it is never to be rephrased.
Line breaks without a script: punctuation, Whisper sentence ends, or pauses. No word limit by default.
  --mode poem   break only at the reciter's pauses (hemistich boundaries), never by count.

Delivery analysis (per line, written to cues.json and printed): pause before, duration, words/s,
loudness, pitch median and range, breaths heard in the gaps (estimate), and a delivery label.

Usage: python3 tools/sync.py <voice.wav|mp3> [--script text.txt] [--mode prose|poem] [--offset 0.8]
                             [--fps 30] [--model large-v3-turbo] [--max-words N] [--out src/cues.json]
"""
import argparse, difflib, json, os, re, subprocess, sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from transcribe import load, transcribe  # noqa: E402

PUNCT = r"[.!؟?،,:؛…\"«»()\-–—]"
HARAKAT = re.compile(r"[ً-ْٰـ]")  # tashkeel + superscript alef + tatweel


def norm(w):
    """Comparison form only (never displayed): no diacritics/punctuation, unified alef/ya/ta marbuta/hamza."""
    w = HARAKAT.sub("", re.sub(PUNCT, "", w))
    for a, b in (("[إأآٱ]", "ا"), ("ى", "ي"), ("ة", "ه"), ("ؤ", "و"), ("ئ", "ي")):
        w = re.sub(a, b, w)
    return w


def align_script(script_lines, words):
    """Give every script word a time from the Whisper words (difflib on normalised forms);
    unmatched script words are interpolated between their matched neighbours."""
    flat = [(li, w) for li, line in enumerate(script_lines) for w in line.split()]
    sm = difflib.SequenceMatcher(a=[norm(w) for _, w in flat], b=[norm(w["w"]) for w in words], autojunk=False)
    t = [None] * len(flat)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            ww = words[blk.b + k]; t[blk.a + k] = (ww["s"], ww["e"])
    for op, a0, a1, b0, b1 in sm.get_opcodes():  # replaced spans: spread the Whisper span over the script words
        if op == "replace" and b1 > b0:
            s, e = words[b0]["s"], words[b1 - 1]["e"]
            for k in range(a0, a1):
                x = (k - a0) / (a1 - a0)
                t[k] = (s + x * (e - s), s + (x + 1 / (a1 - a0)) * (e - s))
    known = [i for i, v in enumerate(t) if v]
    if not known:
        raise SystemExit("script and recording share no words: wrong script or wrong recording?")
    for i, v in enumerate(t):
        if v is None:
            p = max([k for k in known if k < i], default=None); n = min([k for k in known if k > i], default=None)
            s = t[p][1] if p is not None else t[n][0]; e = t[n][0] if n is not None else t[p][1]
            t[i] = (s, max(e, s))
    matched = sum(b.size for b in sm.get_matching_blocks())
    lines = [[] for _ in script_lines]
    for (li, w), (s, e) in zip(flat, t):
        lines[li].append({"w": w, "s": s, "e": e})
    return [l for l in lines if l], matched / max(1, len(flat))


class Silence:
    """Silence map from the recording's own energy (10 ms frames). Whisper stretches word ends to the
    next word, so its timestamps cannot show pauses; this can."""
    def __init__(self, audio, sr=16000, hop=160):
        import librosa
        self.hop, self.sr = hop, sr
        rms = librosa.feature.rms(y=audio, frame_length=400, hop_length=hop)[0]
        self.db = 20 * np.log10(rms + 1e-9)
        floor = np.percentile(self.db, 5)
        self.speech = float(np.median(self.db[self.db > floor + 15])) if np.any(self.db > floor + 15) else float(np.median(self.db))
        self.silent = self.db < max(floor + 6, self.speech - 25)
        self.flat = librosa.feature.spectral_flatness(y=audio, n_fft=400, hop_length=hop)[0]

    def _idx(self, t):
        return int(np.clip(t * self.sr / self.hop, 0, len(self.db)))

    def pause(self, t0, t1):
        """Longest silent run (s) between t0 and t1."""
        run = best = 0
        for v in self.silent[self._idx(t0):self._idx(t1)]:
            run = run + 1 if v else 0; best = max(best, run)
        return best * self.hop / self.sr

    def runs(self, min_dur):
        """Midpoints (s) of silent runs at least min_dur long."""
        out, r = [], 0
        for i, v in enumerate(np.append(self.silent, False)):
            if v: r += 1
            else:
                if r * self.hop / self.sr >= min_dur: out.append((i - r / 2) * self.hop / self.sr)
                r = 0
        return out

    def breaths(self, t0, t1):
        """Audible breaths (estimate): >=150 ms of quiet, noise-like sound between t0 and t1."""
        a, b = self._idx(t0), self._idx(t1)
        q = (~self.silent[a:b]) & (self.db[a:b] < self.speech - 12) & (self.flat[a:b] > 0.15)
        n = run = 0
        for v in q:
            run = run + 1 if v else 0
            if run == 15: n += 1
        return n


def lines_from(segments, mode, max_words, pause, sil):
    words = [dict(w, last=(i == len(s["words"]) - 1)) for s in segments for i, w in enumerate(s["words"])]
    stops = sil.runs(pause)
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        # a real silence (from the audio) whose midpoint falls between the two words' midpoints;
        # word midpoints are robust to Whisper starting a word inside the silence or stretching its end.
        mid = lambda x: (x["s"] + x["e"]) / 2
        gap = nxt is not None and any(mid(w) < m <= mid(nxt) for m in stops)
        if mode == "poem":
            brk = not nxt or gap
        else:
            brk = not nxt or re.search(PUNCT + "$", w["w"]) or w["last"] or gap
        if brk or (max_words and len(cur) >= max_words):
            out.append(cur); cur = []
    return out


def delivery(lines, audio, sil, sr=16000):
    """Per-line voice profile from the recording itself. Labels are relative to this narrator's own medians."""
    import librosa
    rms_db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    prof, prev = [], None
    for l in lines:
        s, e = l[0]["s"], l[-1]["e"]
        x = audio[int(s * sr):int(e * sr)]
        f0 = librosa.pyin(x, fmin=65, fmax=450, sr=sr, frame_length=1024)[0] if len(x) > 2048 else np.array([])
        f0 = f0[~np.isnan(f0)]
        gap0 = (prev["s"] + prev["e"]) / 2 if prev else 0.0
        prof.append({"pause_before": round(sil.pause(gap0, (s + l[0]["e"]) / 2), 2), "dur": round(e - s, 2),
                     "rate_wps": round(len(l) / max(e - s, 0.1), 2), "loudness_db": round(float(rms_db(x)), 1),
                     "pitch_hz": round(float(np.median(f0))) if len(f0) else None,
                     "pitch_range_st": round(float(12 * np.log2(np.percentile(f0, 95) / np.percentile(f0, 5))), 1) if len(f0) > 10 else None,
                     "breaths": sil.breaths(gap0, s + 0.1)})
        prev = l[-1]
    med = lambda k: float(np.median([p[k] for p in prof if p[k] is not None] or [0]))
    m_db, m_rate, m_rng = med("loudness_db"), med("rate_wps"), med("pitch_range_st")
    for p in prof:
        tags = []
        if p["pause_before"] >= 0.8: tags.append("dramatic pause before")
        if p["loudness_db"] >= m_db + 3 or (p["pitch_range_st"] or 0) >= m_rng + 4: tags.append("emphatic")
        if p["loudness_db"] <= m_db - 3 or (p["pitch_range_st"] or 99) <= m_rng - 4: tags.append("soft/restrained")
        if p["rate_wps"] >= m_rate * 1.25: tags.append("urgent")
        if p["rate_wps"] <= m_rate * 0.75: tags.append("slow/weighty")
        p["label"] = ", ".join(tags) or "even"
    return prof


def main():
    a = argparse.ArgumentParser()
    a.add_argument("voice"); a.add_argument("--script"); a.add_argument("--mode", choices=["prose", "poem"], default="prose")
    a.add_argument("--offset", type=float, default=0.8); a.add_argument("--fps", type=int, default=30)
    a.add_argument("--model", default="large-v3-turbo"); a.add_argument("--max-words", type=int, default=0)
    a.add_argument("--pause", type=float); a.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "src", "cues.json"))
    o = a.parse_args()
    pause = o.pause or (0.35 if o.mode == "poem" else 0.45)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", o.voice],
                               capture_output=True, text=True, check=True).stdout)
    segs = transcribe(o.voice, o.model)
    audio = load(o.voice); sil = Silence(audio)
    words = [w for s in segs for w in s["words"]]
    if o.script:
        script = [l.strip() for l in open(o.script, encoding="utf-8") if l.strip()]
        lines, cover = align_script(script, words)
        source = f"script ({cover:.0%} of script words matched the recording)"
    else:
        lines = lines_from(segs, o.mode, o.max_words, pause, sil)
        source = "whisper transcript — PROOFREAD against the recording, never rephrase"
    prof = delivery(lines, audio, sil)
    f = lambda t: round((t + o.offset) * o.fps)
    out = [{"start": f(l[0]["s"]), "end": f(l[-1]["e"]), "voice": p,
            "words": [{"w": w["w"] if o.script else re.sub(PUNCT + "+$", "", w["w"]), "f": f(w["s"])} for w in l]}
           for l, p in zip(lines, prof)]
    cues = {"fps": o.fps, "voice": os.path.abspath(o.voice), "voOffset": o.offset, "textSource": source, "mode": o.mode,
            "durationInFrames": f(dur) + o.fps * 2, "lines": out}
    if os.path.exists(o.out):  # keep the editor's and designers' fields (music, cut, type, credit, sfx)
        old = json.load(open(o.out))
        for k in ("music", "cut", "type", "credit", "sfx"):
            if k in old: cues[k] = old[k]
    json.dump(cues, open(o.out, "w"), ensure_ascii=False, indent=1)
    print(f"text: {source}")
    for l in out:
        v = l["voice"]
        print(f"{l['start'] / o.fps:6.2f}s  [{v['label']}; pause {v['pause_before']}s, {v['rate_wps']} w/s, "
              f"{v['loudness_db']} dB, pitch {v['pitch_hz']} Hz ±{v['pitch_range_st']} st, breaths {v['breaths']}]  "
              f"{' '.join(w['w'] for w in l['words'])}")
    print(f"-> {os.path.normpath(o.out)}  ({len(out)} lines, {cues['durationInFrames']} frames)")


if __name__ == "__main__":
    main()
