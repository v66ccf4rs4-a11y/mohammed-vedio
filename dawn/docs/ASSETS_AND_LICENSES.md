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

All imagery (the sky, stars, clouds, sun, dunes, glass, light beams and grain) is procedural, drawn in code from seeded random numbers. The film contains no stock footage, no AI-generated imagery and no third-party images.

The Pexels API was tried for footage but returned `401 Invalid API key`, so the film uses no footage.
