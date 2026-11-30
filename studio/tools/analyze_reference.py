"""Reference film analysis: extract the director's grammar before designing anything.

Per shot: start/length, camera behaviour (static / slow move / handheld-fast from optical flow),
exposure key (low/mid/high), contrast, saturation, dominant palette, framing weight (where the
brightness mass sits in a 3x3 grid). Whole film: cut rhythm (median/mean shot length, cuts per
10 s, acceleration), palette, average look. Writes <out>/reference.json and <out>/contact_sheet.jpg
(one mid-frame per shot, labelled) for the storyboard.

Usage: python3 tools/analyze_reference.py <reference.mp4> <outdir> [--threshold 27]
Tools: PySceneDetect (cuts), OpenCV (flow, colour), FFmpeg (frames). CPU-only.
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
    moves = []
    if sc > 1.0008: moves.append("push-in")
    if sc < 0.9992: moves.append("pull-out")
    if abs(tx) > 0.25: moves.append("pan " + ("left" if tx > 0 else "right"))
    if abs(ty) > 0.25: moves.append("tilt " + ("up" if ty > 0 else "down"))
    if abs(r) > 0.03: moves.append("roll")
    return " + ".join(moves) or "locked-off"


def describe(mag, jitter):
    if mag < 0.06:
        return "static"
    if jitter > 0.6 * mag:
        return "handheld"
    return "slow move" if mag < 1.5 else "fast move"


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("video"); ap.add_argument("out")
    ap.add_argument("--threshold", type=float, default=27.0); o = ap.parse_args()
    os.makedirs(o.out, exist_ok=True)
    scenes = detect(o.video, ContentDetector(threshold=o.threshold))
    cap = cv2.VideoCapture(o.video)
    dur = cap.get(cv2.CAP_PROP_FRAME_COUNT) / (cap.get(cv2.CAP_PROP_FPS) or 30)
    spans = [(s.get_seconds(), e.get_seconds()) for s, e in scenes] or [(0.0, dur)]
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
