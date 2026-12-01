"""Sound mix from src/cues.json — the same cue sheet that drives the picture.

The narrator's recording leads. Nothing is added automatically: there is no default whoosh,
impact or riser on cuts. Every sound effect is listed in cues.sfx with a reason from the storyboard:
  "sfx": [{"file": "assets/library/sfx/x.mp3", "f": 128, "align": "peak", "gain": -6, "reason": "door closes on the cut"}]
Music (optional, chosen for meaning and emotion): "music": {"file": ..., "start": 8, "gain": -3}.
Voice clarity: light dialogue chain on the voice (high-pass, presence, gentle compression), a 3 kHz
dip in the music while a voice exists, and sidechain ducking of music + SFX under the voice.
Master: two-pass loudnorm to -14 LUFS integrated, -1 dBTP.

Usage: python3 tools/sound.py [out.wav] [--cues src/cues.json]
"""
import json, os, subprocess, sys, tempfile

import librosa
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..")
R = 48000


def peak(path):
    y, sr = librosa.load(path, sr=22050)
    r = librosa.feature.rms(y=y)[0]
    return float(librosa.times_like(r, sr=sr)[r.argmax()])


def automation(points):
    """Music level over time from [[t, dB], ...] (linear in dB between points), as an FFmpeg volume filter.
    Lets the score follow the delivery: silent under a line, rising at the climax, withdrawing at the quietest line."""
    if not points:
        return ""
    pts = sorted(points)
    expr = f"{pts[-1][1]}"
    for (t0, a0), (t1, a1) in reversed(list(zip(pts, pts[1:]))):
        expr = f"if(lt(t,{t1}),{a0}+({a1}-({a0}))*(t-{t0})/{max(t1 - t0, 1e-3)},{expr})"
    expr = f"if(lt(t,{pts[0][0]}),{pts[0][1]},{expr})"
    return f"volume='pow(10,({expr})/20)':eval=frame,"


def ff(*args):
    return subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True, capture_output=True, text=True)


def main():
    out = next((a for a in sys.argv[1:] if not a.startswith("--") and a.endswith(".wav")), os.path.join(ROOT, "out/sound.wav"))
    cues_path = sys.argv[sys.argv.index("--cues") + 1] if "--cues" in sys.argv else os.path.join(ROOT, "src/cues.json")
    LUFS = float(sys.argv[sys.argv.index("--lufs") + 1]) if "--lufs" in sys.argv else -14.0
    TP = float(sys.argv[sys.argv.index("--tp") + 1]) if "--tp" in sys.argv else -1.0
    c = json.load(open(cues_path))
    fps, dur = c["fps"], c["durationInFrames"] / c["fps"]
    tmp = tempfile.mkdtemp()
    inputs, chains, n = [], [], [0]  # n[0] counts inputs: argv length is not 2 per input (lavfi needs more)

    def add(path, at, gain_db=0.0, pre=""):
        inputs.extend(["-i", path]); i = n[0]; n[0] += 1
        ms = max(0, int(at * 1000))
        chains.append(f"[{i}]{pre}aresample={R},aformat=channel_layouts=stereo,volume={gain_db}dB,adelay={ms}|{ms}[s{i}]")

    m = c.get("music")
    if m:
        dip = "equalizer=f=3000:t=q:w=1.0:g=-3," if c.get("voice") else ""  # leave the voice's presence band clear
        add(os.path.join(ROOT, m["file"]), 0, m.get("gain", -3),
            f"atrim={m.get('start', 0)}:{m.get('start', 0) + dur},asetpts=PTS-STARTPTS,{dip}{automation(m.get('automation'))}"
            f"afade=t=in:d={m.get('fadeIn', 1.0)},afade=t=out:st={dur - 1.5}:d=1.5,")
    for x in c.get("sfx", []):
        if not x.get("reason"):
            raise SystemExit(f"sfx {x.get('file')} has no 'reason': every effect must be motivated by the storyboard")
        path = os.path.join(ROOT, x["file"])
        t = x["f"] / fps if "f" in x else x["at"]
        add(path, t - (peak(path) if x.get("align", "peak") == "peak" else 0), x.get("gain", -6))

    n_fx = n[0]
    if n_fx == 0 and not c.get("voice"):
        raise SystemExit("nothing to mix: no voice, music or sfx in cues")
    if n_fx == 0:  # voice only: a silent bed keeps the graph identical
        inputs.extend(["-f", "lavfi", "-t", str(dur), "-i", f"anullsrc=r={R}:cl=stereo"]); chains.append("[0]anull[s0]"); n[0] = n_fx = 1
    graph = ";".join(chains) + ";" + "".join(f"[s{i}]" for i in range(n_fx)) + \
        f"amix=inputs={n_fx}:normalize=0:duration=longest,apad,atrim=0:{dur}[fx]"
    if c.get("voice"):
        add(c["voice"], c.get("voOffset", 0), 0,
            "highpass=f=70,equalizer=f=3000:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=10:release=150,")
        v = n[0] - 1
        graph = ";".join(chains) + ";" + "".join(f"[s{i}]" for i in range(n_fx)) + \
            f"amix=inputs={n_fx}:normalize=0:duration=longest,apad,atrim=0:{dur}[fx];" \
            f"[s{v}]apad,atrim=0:{dur},asplit[vo][key];" \
            f"[fx][key]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=350[duck];" \
            f"[duck][vo]amix=inputs=2:normalize=0[mix]"
    else:
        graph += ";[fx]anull[mix]"
    graph += f";[mix]afade=t=out:st={dur - 0.6}:d=0.6"

    pre = f"{tmp}/premaster.wav"
    ff(*inputs, "-filter_complex", graph + "[pm]", "-map", "[pm]", "-ar", str(R), pre)
    # two-pass loudness: measure, then apply linear normalisation
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", pre, "-af", f"loudnorm=I={LUFS}:TP={TP}:LRA=11:print_format=json",
                           "-f", "null", "-"], check=True, capture_output=True, text=True).stderr
    j = json.loads(meas[meas.rindex("{"):])
    ff("-i", pre, "-af", f"loudnorm=I={LUFS}:TP={TP}:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}"
       f":measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}", "-ar", str(R), out)
    print(f"sound: {out}  ({dur:.2f}s, music={'yes' if m else 'no'}, sfx={len(c.get('sfx', []))}, voice={'yes' if c.get('voice') else 'no'})")


if __name__ == "__main__":
    main()
