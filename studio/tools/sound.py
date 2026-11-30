"""Sound design + mix from src/cues.json — the same cue sheet that drives the picture.

Layers: music bed (licensed, trimmed to its analysed window) · riser into the cut (synthesised) ·
whoosh and impact peak-aligned on the cut · soft accents on Ruqaa (emphasis) lines and the credit ·
narrator's own recording (if cues.voice) with a light dialogue chain; music and SFX duck under it.
Master: two-pass loudnorm to -14 LUFS integrated, -1 dBTP (social platforms).

Usage: python3 tools/sound.py [out.wav] [--cues src/cues.json]
"""
import json, os, subprocess, sys, tempfile

import librosa
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..")
SFX = os.path.join(ROOT, "assets/library/sfx")
WHOOSH = f"{SFX}/eab8a6e2_Deep_Whoosh__1.mp3"
IMPACT = f"{SFX}/4eefa3d1_Deep_Cinematic_Impact.mp3"
ACCENT = f"{SFX}/10342426_Soft_Cinematic_Impact.mp3"
R = 48000


def peak(path):
    y, sr = librosa.load(path, sr=22050)
    r = librosa.feature.rms(y=y)[0]
    return float(librosa.times_like(r, sr=sr)[r.argmax()])


def ff(*args):
    return subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True, capture_output=True, text=True)


def main():
    out = next((a for a in sys.argv[1:] if not a.startswith("--") and a.endswith(".wav")), os.path.join(ROOT, "out/sound.wav"))
    cues_path = sys.argv[sys.argv.index("--cues") + 1] if "--cues" in sys.argv else os.path.join(ROOT, "src/cues.json")
    c = json.load(open(cues_path))
    fps, dur = c["fps"], c["durationInFrames"] / c["fps"]
    lines = c["lines"]
    mid = lines[(len(lines) + 1) // 2] if lines else None
    cut = (c.get("cut") or (mid["start"] - 6 if mid else c["durationInFrames"] // 2)) / fps

    tmp = tempfile.mkdtemp()
    riser = f"{tmp}/riser.wav"  # synthesised: no licence needed
    subprocess.run(["sox", "-n", "-r", str(R), "-c", "2", riser, "synth", "1.6", "sine", "160-1200", "synth", "1.6",
                    "pinknoise", "amod", "0.6", "fade", "p", "1.6", "0", "0", "vol", "0.18"], check=True)

    inputs, chains = [], []

    def add(path, at, gain_db=0.0, pre=""):
        inputs.extend(["-i", path]); i = len(inputs) // 2 - 1
        ms = max(0, int(at * 1000))
        chains.append(f"[{i}]{pre}aresample={R},aformat=channel_layouts=stereo,volume={gain_db}dB,adelay={ms}|{ms}[s{i}]")

    m = c.get("music")
    if m:
        mpath = os.path.join(ROOT, m["file"])
        add(mpath, 0, -3, f"atrim={m.get('start', 0)}:{m.get('start', 0) + dur},asetpts=PTS-STARTPTS,"
                         f"afade=t=in:d=1.0,afade=t=out:st={dur - 1.5}:d=1.5,")
    add(riser, cut - 1.6)
    add(WHOOSH, cut - peak(WHOOSH), -2)
    add(IMPACT, cut - peak(IMPACT), -1)
    last = -9
    for l in lines:  # accents on emphasis lines, at most one per 3 s
        t = l["start"] / fps
        if (l.get("style") or "").startswith("ruqaa") and t - last >= 3 and abs(t - cut) > 1:
            add(ACCENT, t - peak(ACCENT), -9); last = t
    if c.get("credit"):
        add(ACCENT, c["credit"]["start"] / fps - peak(ACCENT), -8)

    n_fx = len(inputs) // 2
    graph = ";".join(chains) + ";" + "".join(f"[s{i}]" for i in range(n_fx)) + \
        f"amix=inputs={n_fx}:normalize=0:duration=longest,apad,atrim=0:{dur}[fx]"
    if c.get("voice"):
        add(c["voice"], c.get("voOffset", 0), 0,
            "highpass=f=70,equalizer=f=3000:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=10:release=150,")
        v = len(inputs) // 2 - 1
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
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", pre, "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json",
                           "-f", "null", "-"], check=True, capture_output=True, text=True).stderr
    j = json.loads(meas[meas.rindex("{"):])
    ff("-i", pre, "-af", f"loudnorm=I=-14:TP=-1:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}"
       f":measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}", "-ar", str(R), out)
    print(f"sound: {out}  ({dur:.2f}s, cut at {cut:.2f}s, {n_fx} fx layers, voice={'yes' if c.get('voice') else 'no'})")


if __name__ == "__main__":
    main()
