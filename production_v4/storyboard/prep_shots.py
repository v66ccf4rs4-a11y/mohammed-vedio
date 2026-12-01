"""Prepare each storyboard shot from its ORIGINAL master: trim, optional reverse, 9:16 crop, scale, per-shot grade.
Usage: python3 prep_shots.py 1080|2160      -> studio/public/v4/<res>/Sxx.mp4
2160 renders straight from the master (no upscaled preview reused); where the master is smaller than the
target (1080x1920 sources, or a 9:16 crop of 16:9 4K = 1215x2160) the shot is upscaled and reported.
"""
import json, os, subprocess, sys

R = "/home/user/mohammed-vedio/production_v4"
res = sys.argv[1] if len(sys.argv) > 1 else "1080"
W, H = (1080, 1920) if res == "1080" else (2160, 3840)
OUT = f"/home/user/mohammed-vedio/studio/public/v4/{res}"; os.makedirs(OUT, exist_ok=True)
sb = json.load(open(f"{R}/storyboard/storyboard_v4.json"))
MARGIN = 1.5  # covers dissolve overlaps and the pre-roll
report = []
for s in sb["shots"]:
    src = os.path.join(R, s["source_file"])
    sw, sh = map(int, subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                                      "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip().split(","))
    if sh > sw: crop, cw, ch = "", sw, sh
    else:
        cw, ch = round(sh * 9 / 16), sh
        crop = f"crop={cw}:{ch}:{(sw - cw) // 2}:0,"
    dur = s["timeline_out"] - s["timeline_in"] + MARGIN
    start = max(0.0, s["source_in"] - 0.5)
    vf = f"{crop}scale={W}:{H}:flags=lanczos," + (s["color_grade"]["ffmpeg"] + "," if s["color_grade"]["ffmpeg"] else "")
    if s["reverse"]: vf = "reverse," + vf
    vf += "fps=30,format=yuv420p"
    out = f"{OUT}/{s['shot_id']}.mp4"
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{dur:.3f}", "-i", src, "-vf", vf, "-an",
                        "-c:v", "libx264", "-crf", "14" if res == "1080" else "16", "-preset", "medium", "-g", "15", out],
                       capture_output=True, text=True)
    up = round(H / ch, 2)
    report.append({"shot": s["shot_id"], "source": f"{sw}x{sh}", "crop": f"{cw}x{ch}", "scale_factor": up, "ok": r.returncode == 0})
    print(f"{s['shot_id']} {sw}x{sh} crop {cw}x{ch} -> {W}x{H} (x{up}) {'OK' if r.returncode == 0 else r.stderr[-200:]}")
json.dump(report, open(f"{R}/qc/prep_{res}.json", "w"), indent=1)
