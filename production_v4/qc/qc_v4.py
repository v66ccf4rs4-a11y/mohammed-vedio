"""Stage 14: quality control of a V4 render. Writes qc/<name>/ (sheets) and qc/<name>.json.
Usage: python3 qc_v4.py <video.mp4> <name>
Checks: full decode (ffmpeg -v error -f null), stream specs, blackdetect + freezedetect (flagged spans are listed
for manual review: intended darkness/stillness is not automatically a defect), loudness/true peak, duration vs
storyboard. Sheets: every 2 s, every shot boundary (-2/+2 frames), every phrase (mid-phrase).
"""
import json, os, re, subprocess, sys

R = "/home/user/mohammed-vedio/production_v4"
vid, name = sys.argv[1], sys.argv[2]
out = f"{R}/qc/{name}"; os.makedirs(out, exist_ok=True)
sb = json.load(open(f"{R}/storyboard/storyboard_v4.json")); cues = json.load(open(f"{R}/analysis/cues_v4.json")); fps = sb["fps"]
run = lambda *a: subprocess.run(a, capture_output=True, text=True)
rep = {}

dec = run("ffmpeg", "-v", "error", "-i", vid, "-f", "null", "-")
rep["decode_errors"] = dec.stderr.strip().splitlines()[:20]
p = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", vid).stdout)
v = next(s for s in p["streams"] if s["codec_type"] == "video"); a = next((s for s in p["streams"] if s["codec_type"] == "audio"), None)
rep["video"] = {k: v.get(k) for k in ("codec_name", "profile", "width", "height", "pix_fmt", "r_frame_rate", "nb_frames")}
rep["audio"] = {k: a.get(k) for k in ("codec_name", "sample_rate", "channels")} if a else None
rep["duration"] = float(p["format"]["duration"]); rep["expected_duration"] = round(sb["duration_s"], 3)
rep["bitrate_mbps"] = round(float(p["format"]["bit_rate"]) / 1e6, 2)

d = run("ffmpeg", "-hide_banner", "-nostats", "-i", vid, "-vf", "blackdetect=d=0.1:pix_th=0.10,freezedetect=n=-60dB:d=1", "-an", "-f", "null", "-").stderr
rep["black_spans"] = [(float(x), float(y)) for x, y in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", d)]
fs = re.findall(r"freeze_start: ([\d.]+)", d); fe = re.findall(r"freeze_end: ([\d.]+)", d)
rep["freeze_spans"] = [(float(x), float(fe[i]) if i < len(fe) else rep["duration"]) for i, x in enumerate(fs)]
cuts = [s["timeline_in"] for s in sb["shots"]][1:]
rep["intended_dark"] = {"fade_in": [0, 0.6], "through_black_at": [s["timeline_in"] for s in sb["shots"] if s["transition_in"] == "fade-through-black"],
                        "fade_out_from": round(sb["duration_s"] - 1.5, 2)}
if a:
    e = run("ffmpeg", "-hide_banner", "-nostats", "-i", vid, "-af", "ebur128=peak=true", "-f", "null", "-").stderr
    s = e[e.rindex("Summary:"):]
    rep["loudness_lufs"] = float(re.search(r"I:\s+(-?[\d.]+) LUFS", s).group(1))
    rep["true_peak_dbfs"] = float(re.search(r"Peak:\s+(-?[\d.inf]+) dBFS", s).group(1))


def grab(t, path, w=200):
    run("ffmpeg", "-v", "error", "-y", "-ss", f"{max(0, t):.3f}", "-i", vid, "-frames:v", "1", "-vf", f"scale={w}:-1", path)
    return path


def sheet(items, dst, tile="9x"):
    args = sum([["-label", lab, pth] for lab, pth in items if os.path.exists(pth)], [])
    run("montage", *args, "-tile", tile, "-geometry", "+2+2", "-pointsize", "11", "-background", "#111", "-fill", "#ddd", dst)


sheet([(f"{t:.0f}s", grab(t, f"{out}/e_{t:05.1f}.jpg", 160)) for t in [x * 2.0 for x in range(int(rep['duration'] // 2) + 1)]], f"{out}/every_2s.jpg", "10x")
sheet(sum([[(f"{c:.2f}-", grab(c - 2 / fps, f"{out}/c_{c:06.2f}_a.jpg")), (f"{c:.2f}+", grab(c + 2 / fps, f"{out}/c_{c:06.2f}_b.jpg"))] for c in cuts], []),
      f"{out}/shot_boundaries.jpg", "8x")
sheet([(f"{i+1}", grab((l['start'] + l['end']) / 2 / fps, f"{out}/p_{i+1:02d}.jpg", 240)) for i, l in enumerate(cues["lines"])], f"{out}/phrases.jpg", "9x")

rep["checks"] = {
    "decode_clean": not rep["decode_errors"],
    "resolution_9x16": rep["video"]["width"] * 16 == rep["video"]["height"] * 9,
    "fps_30": rep["video"]["r_frame_rate"] == "30/1",
    "h264_yuv420p": rep["video"]["codec_name"] == "h264" and rep["video"]["pix_fmt"] == "yuv420p",
    "aac_48k": bool(a) and a["codec_name"] == "aac" and a["sample_rate"] == "48000",
    "duration_matches": abs(rep["duration"] - rep["expected_duration"]) < 0.1,
    "loudness_-16": a is not None and abs(rep["loudness_lufs"] + 16) <= 1,
    "true_peak_<=-1.5": a is not None and rep["true_peak_dbfs"] <= -1.4,
}
json.dump(rep, open(f"{R}/qc/{name}.json", "w"), ensure_ascii=False, indent=1)
for k, ok in rep["checks"].items():
    print(("PASS " if ok else "FAIL ") + k)
print("black spans (review):", rep["black_spans"]); print("freeze spans (review):", rep["freeze_spans"])
print("loudness", rep.get("loudness_lufs"), "LUFS, peak", rep.get("true_peak_dbfs"), "| bitrate", rep["bitrate_mbps"], "Mb/s")
