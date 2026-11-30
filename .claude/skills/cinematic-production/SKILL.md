---
name: cinematic-production
description: 'Cinematic Production Studio (استوديو الإنتاج السينمائي) — produce a finished cinematic vertical video from the user''s own Arabic voice-over recording: transcribe and sync with Faster Whisper, Ruqaa/Naskh kinetic typography, scenes with camera moves (Remotion + Three.js, HyperFrames + GSAP), licensed music and SFX synced to the voice, cinematic grade, QC-gated 1080x1920 / 4K delivery. Use when the user sends a voice recording or asks for a video, reel, promo, documentary short, or "/cinematic-production". Never synthesises voice.'
---

# Cinematic Production

Talk to the user in Arabic throughout. The studio lives in `studio/` of this repo; its rules are in `studio/WORKFLOW.md` (ownership table, stages, STATUS template) — read it first, then work stage by stage. Specialist agents for each stage are in `.claude/agents/`; use them for their stage, one owner per file.

## Hard rules
- The narrator is the user. Use their recording as the master. Never generate, clone or replace a voice (no Piper, Edge-TTS, ElevenLabs, HeyGen TTS…).
- No paid service or API key without the user's explicit approval. Licensed media only; keep `CREDITS.md` complete.
- Never claim a stage done without its check: stills looked at, `npx tsc` clean, `tools/qc.py` all PASS.
- CPU only (4 cores, no GPU): plan render time from the numbers in WORKFLOW.md and tell the user before long renders.

## One-command path (recording → master)
```bash
cd studio
[ -d node_modules ] || npm ci                              # first run in a fresh container
python3 tools/sync.py <voice.wav> --offset 0.8             # Whisper large-v3-turbo -> src/cues.json; then proofread the words
python3 tools/analyze_music.py assets/library/music/<track> --dur <seconds>   # set cues.music {file,start}, cues.cut
npx tsc && npx remotion still src/index.ts CinematicTeaser out/check.jpg --frame=<N>   # look at every line's midpoint
npx remotion render src/index.ts CinematicTeaser out/picture_1080x1920.mp4 --codec=h264 --crf=12
python3 tools/sound.py out/sound.wav                       # music + SFX synced to cues, ducked under the voice, -14 LUFS
tools/finish.sh out/picture_1080x1920.mp4 out/sound.wav out/<slug>_1080x1920.mp4              # grade, grain, mux
tools/finish.sh out/picture_1080x1920.mp4 out/sound.wav out/<slug>_2160x3840.mp4 2160x3840    # optional 4K
python3 tools/qc.py out/<slug>_1080x1920.mp4 --size 1080x1920                                 # gate
```
Then send the file with SendUserFile (the video itself, not a path), plus the credits for CC BY media.

## Where things are
| Need | File |
|---|---|
| Cue sheet (text + timing, music, cut, credit) | `studio/src/cues.json` |
| Captions / Arabic kinetic type | `studio/src/components/Captions.tsx`, `ArabicWords.tsx` |
| Scenes (2D parallax, 3D) | `studio/src/scenes/` |
| Transition, edit | `studio/src/CinematicTeaser.tsx`, `timing.ts` |
| Fonts (full TTFs) | `studio/public/fonts/` |
| Licensed library + credits | `studio/assets/library/{music,sfx}/CREDITS.md` |
| Fast 2D/GSAP alternative | `studio/hyperframes-test/` (HyperFrames CLI via the hyperframes plugin) |

## References
- `references/arabic-typography.md` — verified Ruqaa/Naskh rules (read before touching text).
- `references/sourcing.md` — licensed media sources that work in this environment and their limits.
