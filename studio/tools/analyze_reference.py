"""Reference film analysis: extract the director's grammar before designing anything.

Transitions: hard cut, dissolve (mid-frame is a blend of the frames around it) and fade through
black, each with its time and duration. Per shot: start/length, camera move (push-in, pull-out,
pan, tilt, roll, locked-off, handheld), exposure key, contrast, saturation, palette, framing weight.
Whole film: shot-length rhythm and pace change, transition mix, colour identity (palette weighted
by screen time, warm/cool, tint), and the sound-picture relation (share of cuts on audio onsets,
level jumps at cuts, tempo, quiet passages).
Not automated (no model available without new installs): shot size, camera angle, on-screen text
and typography — judge them by eye from contact_sheet.jpg and --frames dumps.

Usage: python3 tools/analyze_reference.py <reference.mp4> <outdir> [--threshold 27]
       python3 tools/analyze_reference.py <reference.mp4> <outdir> --frames 12.0 14.5   # every frame of a passage
Tools: PySceneDetect (cuts), OpenCV (flow, colour), librosa (audio), FFmpeg (frames). CPU-only.
"""
import argparse, json, os, subprocess

import cv2
import numpy as np
from scenedetect import ContentDetector, detect


def palette(img, k=5):
    px = cv2.resize(img, (96, 96)).reshape(-1, 3).astype(np.float32)
    _, labels, centers = cv2.kmeans(px, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 3,
                                    cv2.KMEANS_PP_CENTERS)
    share = np.bincount(labels.ravel(), minlength=k) / len(labels)
    order = np.argsort(-share)
    return [{"hex": "#%02x%02x%02x" % tuple(int(c) for c in centers[i][::-1]), "share": round(float(share[i]), 2)} for i in order]


def frame_at(cap, t):
    cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
    ok, f = cap.read()
    return f if ok else None


def motion(cap, a, b, step=5):
    """Optical-flow magnitude in px/frame at 320 px width (75th percentile, so zooms count) and its jitter.
    Frames are read sequentially after one seek: time-seeking twice on H.264 can return the same frame."""
    ts = np.linspace(a + 0.1 * (b - a), max(a, b - 0.1 * (b - a) - step / 30), 5)
    mags, dirs = [], []
    for t in ts:
        f1 = frame_at(cap, t)
        f2 = None
        for _ in range(step):
            ok, f2 = cap.read()
            if not ok:
                f2 = None; break
        if f1 is None or f2 is None:
            continue
        g1, g2 = (cv2.cvtColor(cv2.resize(f, (320, int(320 * f.shape[0] / f.shape[1]))), cv2.COLOR_BGR2GRAY) for f in (f1, f2))
        flow = cv2.calcOpticalFlowFarneback(g1, g2, None, 0.5, 3, 15, 3, 5, 1.2, 0) / step
        mags.append(float(np.percentile(np.linalg.norm(flow, axis=2), 75)))
        dirs.append(np.median(flow.reshape(-1, 2), axis=0))
    if not mags:
        return 0.0, 0.0
    return float(np.median(mags)), float(np.std(np.array(dirs), axis=0).sum()) if len(dirs) > 1 else 0.0


def camera_move(cap, a, b, step=5):
    """Name the move from a similarity transform fitted to ORB matches between frames `step` apart:
    push-in / pull-out (scale), pan / tilt (translation), roll. 'undetermined' when the frame has too little texture."""
    orb, bf = cv2.ORB_create(800), cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
    S, TX, TY, R = [], [], [], []
    for t in np.linspace(a + 0.15 * (b - a), max(a, b - 0.15 * (b - a) - step / 30), 4):
        f1 = frame_at(cap, t); f2 = None
        for _ in range(step):
            ok, f2 = cap.read()
            if not ok:
                f2 = None; break
        if f1 is None or f2 is None:
            continue
        g1, g2 = (cv2.cvtColor(cv2.resize(f, (480, int(480 * f.shape[0] / f.shape[1]))), cv2.COLOR_BGR2GRAY) for f in (f1, f2))
        k1, d1 = orb.detectAndCompute(g1, None); k2, d2 = orb.detectAndCompute(g2, None)
        if d1 is None or d2 is None or len(k1) < 40 or len(k2) < 40:
            continue
        m = bf.match(d1, d2)
        if len(m) < 30:
            continue
        M, inl = cv2.estimateAffinePartial2D(np.float32([k1[x.queryIdx].pt for x in m]), np.float32([k2[x.trainIdx].pt for x in m]))
        if M is None or inl.sum() < 20:
            continue
        S.append(np.hypot(M[0, 0], M[1, 0]) ** (1 / step)); R.append(np.degrees(np.arctan2(M[1, 0], M[0, 0])) / step)
        c = np.array([g1.shape[1] / 2, g1.shape[0] / 2])  # translation of the frame centre, so a zoom is not read as a pan
        d = M[:, :2] @ c + M[:, 2] - c
        TX.append(d[0] / step); TY.append(d[1] / step)
    if not S:
        return "undetermined"
    sc, tx, ty, r = np.median(S), np.median(TX), np.median(TY), np.median(R)
    # perceptual thresholds per frame at 480 px width: ~0.15 % zoom, ~0.6 px drift, ~0.08 deg roll.
    # Lower values are gimbal/handheld drift, not a camera move. Components sorted, dominant first.
    comp = [(abs(sc - 1) / 0.0015, "push-in" if sc > 1 else "pull-out"),
            (abs(tx) / 0.6, "pan " + ("left" if tx > 0 else "right")),
            (abs(ty) / 0.6, "tilt " + ("up" if ty > 0 else "down")),
            (abs(r) / 0.08, "roll")]
    moves = [n for k, n in sorted(comp, reverse=True) if k >= 1]
    return " + ".join(moves) or "locked-off"


def describe(mag, jitter):
    if mag < 0.06:
        return "static"
    if jitter > 0.6 * mag:
        return "handheld"
    return "slow move" if mag < 1.5 else "fast move"


def signals(path):
    """Decode every frame small: per-frame luma, frame difference, and the small frames themselves."""
    cap = cv2.VideoCapture(path); fps = cap.get(cv2.CAP_PROP_FPS) or 30
    small, luma = [], []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        g = cv2.cvtColor(cv2.resize(f, (96, int(96 * f.shape[0] / f.shape[1]))), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        small.append(g); luma.append(g.mean())
    diff = np.array([0.0] + [float(np.abs(b - a).mean()) for a, b in zip(small, small[1:])])
    return fps, np.array(small), np.array(luma), diff


def transitions(small, luma, diff, fps, cut_frames):
    """Classify boundaries. Returns [{type, start, end (frames)}] sorted, gradual ones first-class."""
    out, used = [], np.zeros(len(luma), bool)
    black = luma < 0.05
    i = 0
    while i < len(luma):  # fades through black
        if black[i]:
            j = i
            while j + 1 < len(luma) and black[j + 1]: j += 1
            a = i
            while a > 0 and luma[a - 1] > luma[a] + 0.002: a -= 1
            b = j
            while b + 1 < len(luma) and luma[b + 1] > luma[b] + 0.002: b += 1
            kind = "fade in" if a == 0 else "fade out" if b >= len(luma) - 1 else "fade through black"
            out.append({"type": kind, "start": a, "end": b}); used[max(0, a - 2):b + 3] = True
            i = j + 1
        else:
            i += 1
    # dissolves: at frame m the picture is the average of the frames k before and k after (tested for
    # k = 15/10/6). True inside a dissolve; false for pans (shifted texture), hard cuts and fades.
    hit = np.zeros(len(luma), int)
    for m in range(6, len(small) - 6):
        if used[m]: continue
        for k in (15, 10, 6):
            if m - k < 0 or m + k >= len(small): continue
            A, B, M = small[m - k], small[m + k], small[m]
            gap = np.abs(A - B).mean()
            if gap > 0.04 and np.abs(M - (A + B) / 2).mean() / gap < 0.3:
                hit[m] = k; break
    m = 0
    while m < len(hit):
        if hit[m]:
            e = m
            while e + 1 < len(hit) and (hit[e + 1] or (e + 2 < len(hit) and hit[e + 2])): e += 1
            k = int(hit[m:e + 1].max())
            if e - m + 1 >= 3:  # a few consecutive blend frames, not a single coincidence
                st, en = max(0, m - k), min(len(luma) - 1, e + k)
                out.append({"type": "dissolve", "start": st, "end": en}); used[st:en + 1] = True
            m = e + 1
        else:
            m += 1
    # structural hard cuts: an isolated spike in frame difference. Catches cuts between shots of the same
    # palette (sand to sand) that PySceneDetect's colour-based detector misses.
    med = np.median(diff[diff > 0]) if np.any(diff > 0) else 0
    spikes = [i for i in range(1, len(diff) - 1)
              if diff[i] > max(5 * med, 0.08) and diff[i] > 4 * max(diff[i - 1], diff[i + 1])]
    cut_frames = sorted(set(cut_frames) | {i for i in spikes if all(abs(i - c) > 3 for c in cut_frames)})
    for c in cut_frames:  # hard cuts (PySceneDetect + spikes), unless they sit inside a gradual transition
        if not used[max(0, c - 3):c + 4].any():
            out.append({"type": "cut", "start": c, "end": c})
    return sorted(out, key=lambda t: t["start"])


def colour_identity(frames_w):
    """Palette weighted by screen time + warm/cool and tint from mean Lab a*/b*."""
    px = np.vstack([cv2.resize(f, (48, 48)).reshape(-1, 3) for f, w in frames_w for _ in range(max(1, int(round(w))))]).astype(np.float32)
    lab = cv2.cvtColor(px.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
    a, b = lab[:, 1].mean() - 128, lab[:, 2].mean() - 128
    pal = palette(np.uint8(px).reshape(-1, 48, 3), 6)
    return {"palette": pal, "temperature": "warm" if b > 6 else "cool" if b < -4 else "neutral",
            "tint": "magenta" if a > 5 else "green" if a < -5 else "neutral", "lab_a": round(float(a), 1), "lab_b": round(float(b), 1)}


def sound_picture(path, cut_times, dur):
    """Sound-picture relation from the reference's own soundtrack (librosa)."""
    try:
        import librosa
        pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "22050", "-f", "f32le", "-"],
                             capture_output=True, check=True).stdout
        y = np.frombuffer(pcm, np.float32)
    except Exception:
        return {"audio": "none"}
    if len(y) < 22050:
        return {"audio": "none"}
    on = librosa.onset.onset_detect(y=y, sr=22050, units="time", backtrack=False)
    tempo = float(np.atleast_1d(librosa.beat.beat_track(y=y, sr=22050)[0])[0])
    rms = librosa.feature.rms(y=y)[0]; t = librosa.times_like(rms, sr=22050); db = 20 * np.log10(rms + 1e-9)
    on_cut = [c for c in cut_times if np.any(np.abs(on - c) <= 2.5 / 30)]
    jumps = [c for c in cut_times if abs(db[(t > c) & (t < c + 0.3)].mean() - db[(t > c - 0.3) & (t < c)].mean()) >= 6]
    quiet = db < np.percentile(db, 90) - 30
    runs, r = [], 0
    for i, v in enumerate(np.append(quiet, False)):
        if v: r += 1
        else:
            if r * (t[1] - t[0]) >= 0.5: runs.append(round(float(t[i - r]), 2))
            r = 0
    return {"tempo_bpm": round(tempo, 1), "onsets_per_s": round(len(on) / dur, 2),
            "cuts_on_audio_onset": f"{len(on_cut)}/{len(cut_times)}", "cuts_with_level_jump": f"{len(jumps)}/{len(cut_times)}",
            "quiet_passages_at": runs[:20]}


def dump_frames(path, out, a, b):
    d = os.path.join(out, f"frames_{a:.2f}-{b:.2f}"); os.makedirs(d, exist_ok=True)
    fps = eval(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate",
                               "-of", "csv=p=0", path], capture_output=True, text=True, check=True).stdout.strip())
    # files are named by their absolute frame number in the film, so notes can cite them
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-to", str(b), "-i", path, "-vsync", "0",
                    "-start_number", str(round(a * fps)), os.path.join(d, "f_%06d.jpg")], check=True)
    print(f"{len(os.listdir(d))} frames -> {d}")


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("video"); ap.add_argument("out")
    ap.add_argument("--threshold", type=float, default=27.0); ap.add_argument("--frames", nargs=2, type=float)
    o = ap.parse_args()
    os.makedirs(o.out, exist_ok=True)
    if o.frames:
        return dump_frames(o.video, o.out, *o.frames)
    fps, small, luma, diff = signals(o.video)
    dur = len(luma) / fps
    cuts = [s.frame_num for s, _ in detect(o.video, ContentDetector(threshold=o.threshold))[1:]]
    trans = transitions(small, luma, diff, fps, cuts)
    # shots are the spans between transitions (gradual transitions belong to neither shot)
    edges, prev = [], 0
    for t in trans:
        if t["start"] > prev: edges.append((prev, t["start"]))
        prev = t["end"] + (0 if t["type"] == "cut" else 1)
    if prev < len(luma): edges.append((prev, len(luma)))
    spans = [(a / fps, b / fps) for a, b in edges if b - a >= 3] or [(0.0, dur)]
    cap = cv2.VideoCapture(o.video)
    shots, thumbs = [], []
    for i, (a, b) in enumerate(spans):
        mid = frame_at(cap, (a + b) / 2)
        if mid is None:
            continue
        hsv = cv2.cvtColor(mid, cv2.COLOR_BGR2HSV)
        y = cv2.cvtColor(mid, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        h, w = y.shape
        grid = np.array([[y[r * h // 3:(r + 1) * h // 3, c * w // 3:(c + 1) * w // 3].mean() for c in range(3)] for r in range(3)])
        mag, jit = motion(cap, a, b)
        shots.append({
            "shot": i + 1, "start": round(a, 2), "length": round(b - a, 2),
            "camera": describe(mag, jit), "move": camera_move(cap, a, b), "flow": round(mag, 2),
            "key": "low" if y.mean() < 0.3 else "high" if y.mean() > 0.6 else "mid",
            "luma": round(float(y.mean()), 2), "contrast": round(float(y.std()), 2),
            "saturation": round(float(hsv[..., 1].mean() / 255), 2),
            "weight": ["top", "middle", "bottom"][int(grid.mean(1).argmax())] + "-" + ["left", "centre", "right"][int(grid.mean(0).argmax())],
            "palette": palette(mid, 4),
        })
        t = cv2.resize(mid, (240, int(240 * h / w)))
        cv2.putText(t, f"{i + 1}  {b - a:.1f}s  {shots[-1]['move']}", (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)
        thumbs.append(t)
    lens = np.array([s["length"] for s in shots])
    half = len(lens) // 2
    film = {
        "file": o.video, "duration": round(dur, 2), "shots": len(shots),
        "median_shot": round(float(np.median(lens)), 2), "mean_shot": round(float(lens.mean()), 2),
        "cuts_per_10s": round(10 * (len(shots) - 1) / dur, 2) if dur else 0,
        "pace_change": "accelerates" if half and lens[half:].mean() < 0.8 * lens[:half].mean() else
                       "slows" if half and lens[half:].mean() > 1.25 * lens[:half].mean() else "steady",
        "camera_mix": {k: int(sum(s["camera"] == k for s in shots)) for k in ("static", "slow move", "handheld", "fast move")},
        "key_mix": {k: int(sum(s["key"] == k for s in shots)) for k in ("low", "mid", "high")},
        "avg_saturation": round(float(np.mean([s["saturation"] for s in shots])), 2),
        "avg_contrast": round(float(np.mean([s["contrast"] for s in shots])), 2),
        "move_mix": {k: int(sum(k in s["move"] for s in shots)) for k in ("locked-off", "push-in", "pull-out", "pan", "tilt", "roll", "undetermined")},
        "transitions": [{"type": t["type"], "at": round(t["start"] / fps, 2), "duration": round((t["end"] - t["start"] + 1) / fps, 2) if t["type"] != "cut" else 0}
                        for t in trans],
        "transition_mix": {k: sum(t["type"] == k for t in trans) for k in ("cut", "dissolve", "fade through black", "fade in", "fade out")},
        "colour": colour_identity([(frame_at(cap, (a + b) / 2), b - a) for a, b in spans if frame_at(cap, (a + b) / 2) is not None]),
        "sound_picture": sound_picture(o.video, [t["start"] / fps for t in trans if t["type"] == "cut"], dur),
        "not_automated": "shot size, camera angle, on-screen typography: judge from contact_sheet.jpg and --frames",
    }
    json.dump({"film": film, "shots": shots}, open(os.path.join(o.out, "reference.json"), "w"), indent=1)
    if thumbs:
        rows = [thumbs[i:i + 6] for i in range(0, len(thumbs), 6)]
        hmax = max(t.shape[0] for t in thumbs)
        pad = lambda t: cv2.copyMakeBorder(t, 0, hmax - t.shape[0], 0, 0, cv2.BORDER_CONSTANT)
        rows = [np.hstack([pad(t) for t in r] + [np.zeros((hmax, 240, 3), np.uint8)] * (6 - len(r))) for r in rows]
        cv2.imwrite(os.path.join(o.out, "contact_sheet.jpg"), np.vstack(rows))
    print(json.dumps(film, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
