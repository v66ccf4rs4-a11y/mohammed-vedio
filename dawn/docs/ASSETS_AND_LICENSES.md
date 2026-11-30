# Assets and licences

| Asset | Path | Source | Licence |
|---|---|---|---|
| Narration (original, untouched, read-only) | `source/narration-original.mp3` | Supplied by the user (artist tag: MOhAMMED, Studio One 7.2, 2025) | The user's own material |
| Narration (trimmed and gain-matched) | `assets/audio/narration.wav` | Derived from the above with `ffmpeg -ss 1.6 -t 35.4 -af volume=6.6dB,afade=t=in:d=0.02` | Same as source |
| Embedded cover art (reference only, not used in the film) | `source/cover-art-embedded.jpg` | Extracted from the MP3 | Same as source |
| Amiri Bold, Arabic subset | `assets/fonts/amiri-arabic-700-normal.woff2` | npm `@fontsource/amiri` | SIL OFL 1.1 (`assets/fonts/OFL-Amiri.txt`) |
| Aref Ruqaa Bold, Arabic subset | `assets/fonts/aref-ruqaa-arabic-700-normal.woff2` | npm `@fontsource/aref-ruqaa` | SIL OFL 1.1 (`assets/fonts/OFL-ArefRuqaa.txt`) |
| EB Garamond | bundled with HyperFrames | Google Fonts | SIL OFL 1.1 |
| GSAP 3.15 | CDN | GreenSock | Standard "no charge" GSAP licence |
| Score: ambient section | `assets/audio/score-gen/s1_seed1.wav` | Generated locally with Meta MusicGen (`facebook/musicgen-medium`), seed 1, by `scripts/score_gen.py` | **Model weights are CC-BY-NC 4.0 (non-commercial).** See the note below. |
| Score: string continuation (take 1 used, take 2 rejected) | `assets/audio/score-gen/s2_seed{1,2}.wav` | MusicGen continuation of the last 8 s of section 1 | Same as above |
| Score: arranged, automated and ducked mix | `assets/audio/score.wav` | `scripts/score_mix.py` (settings in `data/score_mix.json`) | Same as above |

All imagery (the sky, stars, clouds, sun, dunes, glass, light beams and grain) is procedural, drawn in code from seeded random numbers. The film contains no stock footage, no AI-generated imagery and no third-party images.

The Pexels API was tried for footage but returned `401 Invalid API key`, so the film uses no footage.

**Music licence note:** the score was generated locally because the HeyGen music library needs a sign-in that couldn't be completed here. Meta publishes MusicGen's weights under CC-BY-NC 4.0. That is fine for personal and non-commercial posting. For **commercial use** (monetised channels, ads, clients), replace `assets/audio/score.wav` with a track you hold a licence for, re-run `scripts/score_mix.py` (or ask for it to be re-mixed), and re-render. Everything else in the film is cleared for commercial use.
