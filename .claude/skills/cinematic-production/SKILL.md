---
name: cinematic-production
description: "Cinematic Production Studio (استوديو الإنتاج السينمائي) — documentary/commercial-grade vertical films from the user's own Arabic voice-over and REAL licensed footage, under permanent artistic standards: an independent vision per project, deep reference analysis, meaning-led shot selection, the narrator's original text exactly (poetry hemistichs complete), delivery-led sound, and an independent artistic review besides technical QC. Pre-production and the user's approval come before any final render. Use when the user sends a reference video, a voice recording, footage or a script, or asks for a video, reel, promo or documentary short, or types /cinematic-production. Never synthesises voice."
---

# Cinematic Production

Talk to the user in Arabic throughout. Before anything else read, in order:
1. `references/artistic-standards.md` — the user's permanent artistic standards (binding).
2. `studio/WORKFLOW.md` — doctrine, ownership table, stages, approval gate.
3. `references/artistic-review.md` — how the work will be judged.
Specialist agents per stage are in `.claude/agents/`.

## Doctrine (from the user)
- Real, high-quality, licensed footage for every shot. No abstract scenes, 3D objects or code-drawn graphics as a substitute for cinematography. Remotion/HyperFrames edit, move and finish the footage.
- An independent directorial vision per project, built from this text, this voice and this reference: emotional and psychological meaning, a dramatic and visual arc, no templates or repetition between projects.
- Every shot carries the meaning and feeling of its line; composition, depth of field, motivated light and movement; visual consistency.
- The narrator's original text, exactly; poetry hemistichs complete with the voice; no word limit; one face for the work unless there is an artistic reason; size, colour, placement and motion chosen per shot and line.
- The user's recording is the master (no TTS, no cloning, no altering). Music by meaning; the voice stays clear; no SFX on every transition — every effect has a storyboard reason.
- No transition or effect for show (default: straight cut). No default palette: identity comes from the reference and the subject.
- No paid service or API key without the user's approval. No final render before the user approves the storyboard.
- Technical QC passing is never proof of artistic success: delivery needs both gates.

## Pre-production (always, before any final render)
```bash
cd studio
[ -d node_modules ] || npm ci
python3 tools/analyze_reference.py <reference.mp4> ../production/<slug>/reference      # rhythm, moves, transitions, colour, sound-picture, contact sheet
python3 tools/analyze_reference.py <reference.mp4> ../production/<slug>/reference --frames <t0> <t1>   # frame by frame where needed
python3 tools/sync.py <voice.wav> --script <text.txt>          # original text timed to the voice + delivery analysis per line
python3 tools/sync.py <voice.wav> --mode poem                  # poetry without a script: hemistichs break at the reciter's pauses
python3 tools/analyze_music.py assets/library/music/<track> --dur <seconds>
```
Then: style_notes.md (numbers + what is judged by eye) → brief.md with the vision and the arc (and what differs from previous projects) → 2-3 evaluated, licensed candidate shots per line → storyboard.md + a visual board (one frame per shot, text placed) → visual_identity.md → artistic review of the storyboard → present to the user and STOP until they approve (`APPROVED by user: <date>` in STATUS.md).

## Production (after approval)
```bash
npx tsc && npx remotion still src/index.ts <Comp> out/check.jpg --frame=<N>     # stills at every shot midpoint and cut; look at them
npx remotion render src/index.ts <Comp> out/picture_1080x1920.mp4 --codec=h264 --crf=12
python3 tools/sound.py out/sound.wav                         # voice-led mix; SFX only from cues.sfx with reasons; -14 LUFS
LOOK="<grade from visual_identity.md>" tools/finish.sh out/picture_1080x1920.mp4 out/sound.wav out/<slug>_1080x1920.mp4
python3 tools/qc.py out/<slug>_1080x1920.mp4 --size 1080x1920            # gate 5a: technical
# gate 5b: independent artistic review (references/artistic-review.md) -> production/<slug>/artistic_review.md
```
Deliver only after both gates pass: send the video itself with SendUserFile, with credits for CC BY media.

## Cue sheet fields (studio/src/cues.json)
`lines[].words` (original text + frames), `lines[].voice` (delivery analysis), `type` (work face/size/colour/anim/place), `lines[].type` + `typeReason` (motivated per-line changes), `music`, `sfx[]` (each with `reason`), `cut`, `credit`, `ruqaaQafAccepted`.

## References
- `references/artistic-standards.md` — permanent artistic standards (creative direction, reference analysis, visual selection, Arabic typography, sound design, artistic QC).
- `references/artistic-review.md` — the independent artistic review: evidence, ten criteria, verdict.
- `references/arabic-typography.md` — verified Ruqaa/Naskh facts and the five motion modes.
- `references/sourcing.md` — licensed footage/music sources that work here and their limits.
- The scenes in `studio/src/scenes/` (DesertScene, CosmicScene) were a tool test only — never a template.
