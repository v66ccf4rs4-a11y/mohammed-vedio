"""Word timing for known lyrics.

Three independent sources are fused, so Whisper is never trusted alone:
  1. Whisper word timestamps on the vocal stem, matched to the given lyrics (DP alignment).
  2. Vocal activity on the Demucs stem: a whisper-free line placement from the pauses.
  3. Vocal onsets: word starts snap to a nearby sung attack.
Lines where (1) and (2) disagree are flagged for review; a JSON overrides file fixes them.
"""
from difflib import SequenceMatcher
from .arabic import normalize, words

SNAP_ONSET = 0.10
LINE_DISAGREE = 0.45


def transcribe(vocals_path: str, prompt: str, model: str = "large-v3-turbo") -> list[dict]:
    from faster_whisper import WhisperModel
    import librosa
    m = WhisperModel(model, device="cpu", compute_type="int8")
    audio, _ = librosa.load(vocals_path, sr=16000, mono=True)  # array input avoids PyAV version issues
    segs, _ = m.transcribe(audio, language="ar", word_timestamps=True, initial_prompt=prompt,
                           vad_filter=False, beam_size=5, condition_on_previous_text=False)
    return [{"w": w.word.strip(), "start": w.start, "end": w.end, "p": w.probability}
            for s in segs for w in (s.words or []) if normalize(w.word)]


def _sim(a: str, b: str) -> float:
    return SequenceMatcher(None, a, b).ratio()


def match(lyric: list[str], heard: list[dict]) -> list[int | None]:
    """Needleman-Wunsch over normalized tokens. Returns, per lyric word, the index of its heard word."""
    A, B = [normalize(w) for w in lyric], [normalize(h["w"]) for h in heard]
    n, m, gap = len(A), len(B), -0.4
    S = [[0.0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        S[i][0] = i * gap
    for j in range(1, m + 1):
        S[0][j] = j * gap
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            s = _sim(A[i - 1], B[j - 1])
            S[i][j] = max(S[i - 1][j - 1] + (s if s >= 0.5 else s - 1.0), S[i - 1][j] + gap, S[i][j - 1] + gap)
    out: list[int | None] = [None] * n
    i, j = n, m
    while i > 0 and j > 0:
        s = _sim(A[i - 1], B[j - 1])
        if S[i][j] == S[i - 1][j - 1] + (s if s >= 0.5 else s - 1.0):
            if s >= 0.5:
                out[i - 1] = j - 1
            i, j = i - 1, j - 1
        elif S[i][j] == S[i - 1][j] + gap:
            i -= 1
        else:
            j -= 1
    return out


def vad_lines(lines: list[list[str]], segments: list[list[float]]) -> list[tuple[float, float]]:
    """Whisper-free placement: cut voiced regions at the (n_lines-1) widest pauses."""
    if not segments:
        return []
    gaps = sorted(range(len(segments) - 1), key=lambda k: segments[k + 1][0] - segments[k][1], reverse=True)
    cuts = sorted(gaps[: len(lines) - 1])
    groups, start = [], 0
    for c in cuts + [len(segments) - 1]:
        groups.append((segments[start][0], segments[c][1]))
        start = c + 1
    return groups if len(groups) == len(lines) else []


def _spread(ws: list[str], a: float, b: float, segments: list[list[float]]) -> list[tuple[float, float]]:
    """Distribute words over the voiced time inside [a, b] by letter count."""
    voiced = [[max(s, a), min(e, b)] for s, e in segments if e > a and s < b] or [[a, b]]
    total = sum(e - s for s, e in voiced)
    weights = [max(2, len(normalize(w))) for w in ws]
    out, acc, wsum = [], 0.0, sum(weights)

    def at(x):  # map voiced-time offset to clock time
        for s, e in voiced:
            if x <= e - s:
                return s + x
            x -= e - s
        return voiced[-1][1]

    for w in weights:
        s = at(acc); acc += total * w / wsum
        out.append((s, at(acc)))
    return out


def clamp_to_voice(t: list[float], segments: list[list[float]], min_pause: float = 0.25) -> list[float]:
    """A sung word does not straddle a real pause. Whisper often starts a line's first word at the end of
    the preceding silence (or ends a word deep into the next rest): move the edge across the pause to
    whichever side holds most of the word."""
    s, e = t
    padded = [[-1e9, -1e9]] + segments + [[1e9, 1e9]]  # leading and trailing silence count as pauses
    for (_, pa), (pb, _) in zip(padded, padded[1:]):
        if pb - pa < min_pause or not (s < pb and e > pa):
            continue
        before, after = max(0.0, min(pa, e) - s), max(0.0, e - max(pb, s))
        if after >= before and pb < e:
            s = max(s, pb)
        elif pa > s:
            e = min(e, pa)
    return [s, e]


def align(lyrics_text: str, heard: list[dict], vad: dict, overrides: dict | None = None) -> dict:
    lines = [words(l) for l in lyrics_text.splitlines() if words(l)]
    flat = [(li, wi, w) for li, ws in enumerate(lines) for wi, w in enumerate(ws)]
    idx = match([w for *_, w in flat], heard) if heard else [None] * len(flat)
    times: list[list[float] | None] = [None] * len(flat)
    conf = [0.0] * len(flat)
    for k, j in enumerate(idx):
        if j is not None:
            h = heard[j]
            times[k] = [h["start"], h["end"]]
            conf[k] = round(h["p"] * _sim(normalize(flat[k][2]), normalize(h["w"])), 3)

    for k, t in enumerate(times):
        if t:
            times[k] = clamp_to_voice(t, vad["segments"])
    vl = vad_lines(lines, vad["segments"])
    report = []
    # per line: decide whether whisper anchors are trustworthy; otherwise fall back to the VAD placement
    k0 = 0
    out_lines = []
    for li, ws in enumerate(lines):
        ks = list(range(k0, k0 + len(ws))); k0 += len(ws)
        anchored = [k for k in ks if times[k]]
        w_start = times[anchored[0]][0] if anchored else None
        v_span = vl[li] if vl else None
        source = "whisper"
        if len(anchored) < max(1, 0.4 * len(ws)):
            source = "vad"
        elif v_span and abs(w_start - v_span[0]) > LINE_DISAGREE:
            report.append({"line": li, "issue": "whisper/vad disagree", "whisper_start": round(w_start, 2), "vad_start": v_span[0]})
            source = "whisper"  # keep whisper, but the line is flagged for review
        if source == "vad":
            if not v_span:
                raise RuntimeError(f"line {li}: no whisper anchors and no vocal activity to place it")
            for k, (s, e) in zip(ks, _spread(ws, v_span[0], v_span[1], vad["segments"])):
                times[k], conf[k] = [s, e], 0.3
            report.append({"line": li, "issue": "placed from vocal activity (whisper missed it)"})
        else:
            # fill unmatched words between anchors by letter count
            i = 0
            while i < len(ks):
                if times[ks[i]]:
                    i += 1; continue
                j = i
                while j < len(ks) and not times[ks[j]]:
                    j += 1
                a = times[ks[i - 1]][1] if i > 0 else (times[ks[j]][0] - 0.4 * (j - i) if j < len(ks) else v_span[0])
                b = times[ks[j]][0] if j < len(ks) else (v_span[1] if v_span else a + 0.4 * (j - i))
                for k, se in zip(ks[i:j], _spread([flat[k][2] for k in ks[i:j]], a, max(b, a + 0.1), vad["segments"])):
                    times[k], conf[k] = list(se), 0.4
                i = j
        out_lines.append({"words": ks, "source": source})

    # snap starts to vocal onsets, enforce order and minimum length
    onsets = vad["onsets"]
    for k in range(len(flat)):
        s, e = times[k]
        near = min(onsets, key=lambda o: abs(o - s), default=None)
        if near is not None and abs(near - s) <= SNAP_ONSET:
            s = near
        if k > 0:
            s = max(s, times[k - 1][0] + 0.06)
        times[k] = [s, max(e, s + 0.12)]
    for k in range(len(flat) - 1):
        times[k][1] = min(times[k][1], times[k + 1][0]) if flat[k][0] == flat[k + 1][0] else times[k][1]

    for key, v in (overrides or {}).items():  # "line.word" -> {"start": s, "end": e}
        li, wi = map(int, key.split("."))
        k = next(n for n, (a, b, _) in enumerate(flat) if a == li and b == wi)
        times[k] = [v.get("start", times[k][0]), v.get("end", times[k][1])]
        conf[k] = 1.0

    result = []
    for li, ln in enumerate(out_lines):
        ws = [{"text": flat[k][2], "start": round(times[k][0], 3), "end": round(times[k][1], 3), "conf": conf[k]} for k in ln["words"]]
        result.append({"text": " ".join(lines[li]), "start": ws[0]["start"], "end": ws[-1]["end"], "source": ln["source"], "words": ws})
    for k in range(len(flat)):
        if conf[k] < 0.35:
            report.append({"line": flat[k][0], "word": flat[k][1], "text": flat[k][2], "issue": "low confidence"})
    return {"lines": result, "review": report}
