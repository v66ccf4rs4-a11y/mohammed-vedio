"""Delivery QC gate. Exit code 0 only if every check passes.

Usage: python3 tools/qc.py <final.mp4> [--cues src/cues.json] [--size 1080x1920]
"""
import json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(__file__), "..")


def run(*a):
    return subprocess.run(a, capture_output=True, text=True)


def main():
    vid = sys.argv[1]
    cues = json.load(open(sys.argv[sys.argv.index("--cues") + 1] if "--cues" in sys.argv else os.path.join(ROOT, "src/cues.json")))
    want = sys.argv[sys.argv.index("--size") + 1] if "--size" in sys.argv else None
    p = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", vid).stdout)
    v = next(s for s in p["streams"] if s["codec_type"] == "video")
    a = next((s for s in p["streams"] if s["codec_type"] == "audio"), None)
    fmt = p["format"]
    res = []

    def check(name, ok, val):
        res.append((ok, name, val))

    size = f"{v['width']}x{v['height']}"
    check("resolution", (size == want) if want else size in ("1080x1920", "2160x3840"), size)
    fps = eval(v["r_frame_rate"])  # e.g. "30/1"
    check("fps", abs(fps - cues["fps"]) < 0.01, f"{fps:g}")
    dur, exp = float(fmt["duration"]), cues["durationInFrames"] / cues["fps"]
    check("duration matches cues", abs(dur - exp) <= 1 / cues["fps"] + 0.03, f"{dur:.3f}s (expected {exp:.3f}s)")
    check("video codec H.264 High yuv420p", v["codec_name"] == "h264" and v.get("profile") == "High" and v["pix_fmt"] == "yuv420p",
          f"{v['codec_name']} {v.get('profile')} {v['pix_fmt']}")
    cap = 30e6 if v["height"] <= 1920 else 60e6
    br = float(fmt["bit_rate"])
    check("bitrate within cap", br <= cap, f"{br / 1e6:.1f} Mb/s (cap {cap / 1e6:.0f})")
    check("audio AAC 48 kHz stereo", bool(a) and a["codec_name"] == "aac" and a["sample_rate"] == "48000" and a["channels"] == 2,
          f"{a['codec_name']} {a['sample_rate']} {a['channels']}ch" if a else "no audio")
    if a:
        e = run("ffmpeg", "-hide_banner", "-nostats", "-i", vid, "-af", "ebur128=peak=true", "-f", "null", "-").stderr
        s = e[e.rindex("Summary:"):]
        lufs = float(re.search(r"I:\s+(-?[\d.]+) LUFS", s).group(1))
        tp = float(re.search(r"Peak:\s+(-?[\d.inf]+) dBFS", s).group(1))
        check("loudness -14 ±1 LUFS", abs(lufs + 14) <= 1, f"{lufs} LUFS")
        check("true peak ≤ -1 dBTP", tp <= -0.9, f"{tp} dBTP")
    # black frames only inside the opening/closing fades
    bd = run("ffmpeg", "-hide_banner", "-nostats", "-i", vid, "-vf", "blackdetect=d=0.15:pix_th=0.08", "-an", "-f", "null", "-").stderr
    spans = [(float(x), float(y)) for x, y in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bd)]
    bad = [s for s in spans if s[0] > 0.5 and s[1] < dur - 0.7]
    check("no black gaps mid-film", not bad, f"{len(spans)} black spans, {len(bad)} mid-film")
    # typography: Ruqaa faces draw final/isolated qaf without dots (عمق reads عمو). Never rephrase the
    # narrator's text: report it so the visual identity decides the face for the WHOLE work.
    work_face = (cues.get("type") or {}).get("face", "naskh")
    qaf = [" ".join(w["w"] for w in l["words"]) for l in cues["lines"]
           if ((l.get("type") or {}).get("face", work_face)).startswith("ruqaa")
           and any(re.sub(r"[\u064B-\u0652.،!؟:؛]+$", "", w["w"]).endswith("ق") for w in l["words"])]
    check("Ruqaa final-ق reviewed", not qaf or cues.get("ruqaaQafAccepted", False),
          ("; ".join(qaf) + " — decide the face for the whole work, or set ruqaaQafAccepted after the user agrees") if qaf else "ok")
    # one face for the work: a per-line face change needs a written artistic reason
    faces = {(l.get("type") or {}).get("face", work_face) for l in cues["lines"]}
    unexplained = [i + 1 for i, l in enumerate(cues["lines"]) if (l.get("type") or {}).get("face", work_face) != work_face and not l.get("typeReason")]
    check("face changes are motivated", not unexplained, f"faces {sorted(faces)}" + (f"; lines without typeReason: {unexplained}" if unexplained else ""))
    # licences: every library file referenced in cues must be in a CREDITS.md
    used = [cues["music"]["file"]] if cues.get("music") else []
    credits = "".join(open(os.path.join(dp, f)).read() for dp, _, fs in os.walk(os.path.join(ROOT, "assets/library")) for f in fs if f == "CREDITS.md")
    missing = [u for u in used if os.path.basename(u) not in credits]
    check("credits for library media", not missing, ", ".join(missing) or "ok")

    for ok, name, val in res:
        print(f"{'PASS' if ok else 'FAIL'}  {name:34s} {val}")
    failed = sum(not ok for ok, *_ in res)
    print(f"\n{len(res) - failed}/{len(res)} passed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
