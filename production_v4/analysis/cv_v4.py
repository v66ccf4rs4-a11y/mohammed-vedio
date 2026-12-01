"""Stage 05: computer-vision inspection of candidate footage.
Downloads each candidate's review rendition (Pixabay 'small', ~1080p) into footage/review/, measures
duration, resolution, fps, sharpness (Laplacian variance), brightness, motion (Farneback optical flow) and
contrast, and writes an 8-frame contact sheet per clip for visual review. Writes analysis/cv_report.json.
"""
import json, os, subprocess, sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, "/home/user/mohammed-vedio/studio/tools")
import find_media as fm

ROOT = Path("/home/user/mohammed-vedio/production_v4")
REV = ROOT / "footage/review"; REV.mkdir(parents=True, exist_ok=True)
SHEETS = ROOT / "candidates/cv"; SHEETS.mkdir(parents=True, exist_ok=True)


def inspect_video(path):
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise RuntimeError("Cannot open video")
    fps = cap.get(cv2.CAP_PROP_FPS); count = cap.get(cv2.CAP_PROP_FRAME_COUNT)
    width = cap.get(cv2.CAP_PROP_FRAME_WIDTH); height = cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
    duration = count / fps if fps > 0 else 0
    samples, sharpness, brightness, contrast, flow = [], [], [], [], []
    for fraction in np.linspace(0.05, 0.95, 8):
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(count * fraction))
        ok, frame = cap.read()
        if not ok:
            continue
        ok2, nxt = cap.read()
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        sharpness.append(cv2.Laplacian(gray, cv2.CV_64F).var())
        brightness.append(float(gray.mean())); contrast.append(float(gray.std()))
        if ok2:
            g1 = cv2.resize(gray, (320, int(320 * gray.shape[0] / gray.shape[1])))
            g2 = cv2.resize(cv2.cvtColor(nxt, cv2.COLOR_BGR2GRAY), g1.shape[::-1])
            f = cv2.calcOpticalFlowFarneback(g1, g2, None, 0.5, 3, 15, 3, 5, 1.2, 0)
            flow.append(float(np.median(np.linalg.norm(f, axis=2))))
        samples.append(frame)
    cap.release()
    return {"duration": duration, "width": int(width), "height": int(height), "fps": fps,
            "sharpness": float(np.mean(sharpness)) if sharpness else None,
            "brightness": float(np.mean(brightness)) if brightness else None,
            "contrast": float(np.mean(contrast)) if contrast else None,
            "motion": float(np.median(flow)) if flow else None, "samples": samples}


def main(ids):
    cache = fm._cache()
    rep = json.load(open(ROOT / "analysis/cv_report.json")) if (ROOT / "analysis/cv_report.json").exists() else {}
    for k in ids:
        h = cache[k]; v = h["videos"]["small"] if h["videos"]["small"].get("url") else h["videos"]["medium"]
        path = REV / f"{k}.mp4"
        if not path.exists():
            fm.fetch(v["url"], str(path))
        r = inspect_video(path)
        thumbs = []
        for i, fr in enumerate(r.pop("samples")):
            t = cv2.resize(fr, (240, int(240 * fr.shape[0] / fr.shape[1])))
            cv2.putText(t, f"{(0.05 + i * 0.9 / 7) * r['duration']:.1f}s", (5, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)
            thumbs.append(t)
        if thumbs:
            hmax = max(t.shape[0] for t in thumbs)
            row = np.hstack([cv2.copyMakeBorder(t, 0, hmax - t.shape[0], 0, 2, cv2.BORDER_CONSTANT) for t in thumbs])
            cv2.imwrite(str(SHEETS / f"{k}.jpg"), row)
        b = fm.best(h)
        rep[k] = {**{x: (round(y, 2) if isinstance(y, float) else y) for x, y in r.items()},
                  "source_best": f"{b['width']}x{b['height']}", "user": h["user"], "page": h["pageURL"], "tags": h["tags"]}
        print(f"{k:9s} {r['width']}x{r['height']} {r['duration']:5.1f}s sharp={r['sharpness']:7.1f} "
              f"bright={r['brightness']:5.1f} motion={r['motion']:.2f}  best={b['width']}x{b['height']}")
    json.dump(rep, open(ROOT / "analysis/cv_report.json", "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1:])
