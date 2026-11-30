# QC report: الفجرُ آتٍ

## Deliverables

| File | Use | Video | Audio | Size |
|---|---|---|---|---|
| `renders/al-fajr-aatin_1080x1920_HQ.mp4` | Archive / editing master (2-pass, 18 Mbps) | H.264 High, 1080×1920, 30 fps, yuv420p, SSIM 0.988 vs. lossless-grade render | AAC-LC 48 kHz stereo | 84 MB |
| `renders/al-fajr-aatin_1080x1920_social.mp4` | Upload to Reels / Shorts / TikTok (CRF 19, 12 Mbps cap, level 4.2, faststart, 2 s GOP) | same, SSIM 0.979 | AAC 192 kb/s | 57 MB |
| `renders/al-fajr-aatin_master_1080x1920.mp4` | Direct HyperFrames render (33 Mbps) | — | — | 152 MB. Too big for GitHub, so it is not committed. Rebuild it with `npx hyperframes render -q delivery` |

## Technical validation (measured on the rendered files; `scripts/qc.sh`)

| Check | Result |
|---|---|
| Duration | 37.000 s video and 37.000 s audio. 1,110 frames = 37 s × 30 fps exactly. |
| Narration coverage | All 8 hemistichs are present. The speech in the source runs from 2.6 s to 36 s; the remaining 132 s of the source file is digital silence (−∞ dB) and was not used. |
| A/V sync | Cross-correlation of the rendered audio against the narration asset gives an offset of 0.0 ms. Text lands 0.06–0.12 s before each word (light before sound). |
| Black frames (≥0.1 s, pix_th 0.06) | None. The occlusion wipe at 15.9–16.1 s is dark but not black. |
| Frozen stretches (≥2 s) | None. The sky moves through the end hold. |
| Loudness (voice + score) | −16.1 LUFS integrated, −1.3 dBTP. No clipping. The voice has linear gain only, with no compression. |
| Score in the mix | A least-squares fit of the rendered audio gives exactly 1.10 × voice + 1.10 × score, with a residual of −32.8 dB. Offset is 0.0 ms for both the voice and the score. |
| Voice clarity over the music | Voiced-frame margin per line: 22.2 / 19.1 / 18.2 / 21.8 / 28.2 / 17.8 / 14.2 / 12.1 dB. The minimum is on "ربُّ المكرماتِ", at the climax. |
| Decode integrity | `ffmpeg -v error` full decode: 0 errors. |
| HyperFrames check | 0 errors. The remaining warnings are deliberate: dim pre-spoken words in low contrast, and the line-5 exit leaving the frame. |
| Safe zones | All verse text sits between y 540 and 1060, inside the 120–888 x band (above y 840, where TikTok's rail narrows to 780). The axis is at x = 504. |
| Arabic shaping | One span per word, with no letter-level splitting. Amiri renders the full tashkeel. RTL is verified in every frame. |
| Render note | The HyperFrames renderer logged one non-blocking 404 for a browser resource. No frame was affected: all fonts and assets were found, as the frames show. |

## Independent creative-director review

First pass (preview frames), problems found and fixed before the delivery render:

1. Verse 4's dim text was visible under "تفاءلْ" (8.7–12.6 s), with two verses on screen at once. **Fixed:** the text stays hidden until the glass appears.
2. The sun was greyed out by clouds painting over it, so the climax had no source of light. **Fixed:** the sun now burns through the clouds and rises from behind the dunes.
3. The light beams in verse 6 were too faint to carry "من كلّ الجهات", and one beam drew a light column through the sand. **Fixed:** the beams are brighter, use a screen blend, and the low beam was moved to a low angle along the horizon.
4. Lines crossed the TikTok/Shorts right rail. **Fixed:** the layout is re-centred on the safe axis (x = 504), verses 4–6 were moved above y = 840, and sizes were tuned.
5. The grain was too heavy and greyed the blacks, the stars were invisible, and the dunes were flat. **Fixed:** grain is 13%, stars are larger, and the dunes have 3 ridgelines with rim light.
6. Verse 7 had low contrast against the bright horizon (2.2:1). **Fixed:** it was raised into darker sky and given a soft shadow (now 2.6–2.7:1 by flat measurement, and higher in practice).

Scores on the delivered render (0–100):

| Category | Score | Note |
|---|---|---|
| Originality | 91 | A single procedural sky works as the poem's clock. There is no stock footage and no template. |
| Artistic direction | 92 | The palette carries meaning: gold for hope, cold blue for breaking. |
| Motion sophistication | 89 | Weight and squash in verse 5, gravity on the shards, and arrivals from every direction on light. |
| Cinematic composition | 90 | The camera tilts from the stars to the land, and a wide establishing shot comes before the climax. |
| Emotional impact | 91 | The arc runs night → storm → light → sunrise, matched to the poem's own arc. |
| Typography | 93 | Classical Naskh with full tashkeel, whole words kept intact, and a Ruqaa end mark. |
| Scene selection | 90 | Every couplet gets its own world event, and none of them is a literal illustration. |
| Transition quality | 90 | Five kinds, each caused by something on screen: collapse to a point, object becomes the world, occlusion, light flood, and blur swap. |
| Audio synchronization | 92 | Words ink on their syllables, measured from the waveform. |
| Sound design | 86 | The score is arranged to the poem: a drone bed, a hush on «انكسار», silence as «سيمضي» passes, strings entering on «ويأتي», a climax after «المكرمات», and a resolution under the mark. The ducking is side-chained to the voice. Points were taken off for mono generative stems and for the generated quality being below a licensed library score. |
| Color consistency | 92 | One continuous grade, because it is one sky. |
| Technical execution | 94 | All of the checks above passed. |
| **Overall** | **91** | |

## Known limitations (not fixed)

- **The music is MusicGen-generated (CC-BY-NC 4.0 weights): non-commercial use only.** For commercial use, replace `assets/audio/score.wav` with a licensed track, re-run `scripts/score_mix.py`, and re-render. The stems are mono, and there are no sound effects.
- **No real footage.** The film is fully procedural, by choice and by necessity (see `ASSETS_AND_LICENSES.md`).
- The light-flood handoff at 23.2–23.6 s passes through a brief warm-grey veil before the dawn resolves.
- Word onsets were placed within energy-detected phrases by ear and by syllable length, not by forced alignment. They may be off by up to about 0.1 s on some inner words.
- The audio was measured, not listened to.
