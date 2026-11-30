---
name: cinematic-production
description: "Cinematic Production Studio (استوديو الإنتاج السينمائي) — documentary/commercial-grade vertical films from the user's own Arabic voice-over and REAL licensed footage. Pre-production first: analyse the reference film, analyse the recording (Faster Whisper sync), storyboard, visual identity, then wait for the user's approval before any final render. Remotion/HyperFrames are editing, motion and effects tools on top of footage, never a substitute for it. Use when the user sends a reference video, a voice recording, footage, or asks for a video, reel, promo or documentary short, or types /cinematic-production. Never synthesises voice."
---

# Cinematic Production

Talk to the user in Arabic throughout. Read `studio/WORKFLOW.md` first: its doctrine, ownership table, stages and approval gate are binding. Specialist agents per stage are in `.claude/agents/`.

## Doctrine (from the user)
- Real, high-quality, licensed footage for every shot. No abstract scenes, 3D objects or code-drawn graphics as a substitute for cinematography.
- Every shot carries the meaning and emotion of the line spoken over it. Documentary / premium-commercial realism: composition, depth of field, motivated light and camera movement.
- Arabic text is part of the composition (negative space, light and colour matched to the shot).
- No transition or effect for show; the default is a straight cut. No default gold/orange palette — the identity comes from the reference and the subject.
- The narrator is the user: their recording is the master. No TTS, no cloning.
- No paid service or API key without the user's approval. No final render before the user approves the storyboard.

## Pre-production (always, before any final render)
```bash
cd studio
[ -d node_modules ] || npm ci
python3 tools/analyze_reference.py <reference.mp4> ../production/<slug>/reference   # cut rhythm, camera moves, light, palette, contact sheet
python3 tools/sync.py <voice.wav> --offset 0.8                                       # Whisper large-v3-turbo -> src/cues.json; proofread every word
python3 tools/analyze_music.py assets/library/music/<track> --dur <seconds>          # if music is used
```
Then: look at the contact sheet and key frames → `style_notes.md`; collect 2-3 licensed candidate shots per line → `storyboard.md` + a visual board (one frame per shot, Arabic text placed) → `visual_identity.md` → present to the user and STOP until they approve (`APPROVED by user: <date>` in STATUS.md).

## Production (after approval)
```bash
npx tsc && npx remotion still src/index.ts <Comp> out/check.jpg --frame=<N>    # stills at every shot midpoint and cut; look at them
npx remotion render src/index.ts <Comp> out/picture_1080x1920.mp4 --codec=h264 --crf=12
python3 tools/sound.py out/sound.wav                                           # voice-led mix, -14 LUFS
tools/finish.sh out/picture_1080x1920.mp4 out/sound.wav out/<slug>_1080x1920.mp4                 # grade per visual_identity.md
tools/finish.sh out/picture_1080x1920.mp4 out/sound.wav out/<slug>_2160x3840.mp4 2160x3840       # optional 4K
python3 tools/qc.py out/<slug>_1080x1920.mp4 --size 1080x1920
```
Send the video itself with SendUserFile, with credits for CC BY media.

## References
- `references/arabic-typography.md` — verified Ruqaa/Naskh rules.
- `references/sourcing.md` — licensed footage/music sources that work here and their limits.
- The scenes in `studio/src/scenes/` (DesertScene, CosmicScene) were a tool test only — never a template.
