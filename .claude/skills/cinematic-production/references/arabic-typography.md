# Arabic typography — verified in this studio (Chrome headless shell 1254, HarfBuzz)

| Finding | Evidence | Rule |
|---|---|---|
| Ruqaa/Naskh/Kufi shape correctly: joining, lam-alef, Allah ligature, harakat, Arabic-Indic digits | `TypeLab` still | Use any of: Ruqaa, Ruqaa Ink, Amiri, Reem Kufi, Rakkas, Cairo |
| Per-letter `inline-block` spans break joining (ال ح ك ا ي ة) | `TypeLab` still | Animate whole words only |
| `letter-spacing` has no effect on Arabic in Chrome | `TypeLab` still | Never animate tracking; use scale/blur/mask |
| Kashida (ـ) stretches in Amiri, not drawn in Aref Ruqaa | `TypeLab` still | Stretch words only in Naskh |
| Aref Ruqaa and Rakkas draw final/isolated ق without dots (عمق looks like عمو) | glyph outlines via fontTools + HarfBuzz shaping; `QafTest` | Keep Ruqaa off lines with a word ending in ق, or ask the user to rephrase; `tools/qc.py` flags it |
| @fontsource Ruqaa Ink shows no colour; the full google/fonts TTF shows the red ink | `QafTest` still | Load Ruqaa from `public/fonts/*.ttf` (fonts.ts) |

## Kinetic type recipe (ArabicWords.tsx)
- Reveal right-to-left: `clip-path: inset(-20% 0 -20% X%)` with X 100→0, plus blur 12→0 px, rise 40→0 px, scale 1.15→1, easing bezier(0.16,1,0.3,1), 14 frames per word, each word starting on its Whisper timestamp.
- No glow by default. Legibility comes from placing the line in clean negative space; add a soft shadow only when the shot needs it, and a glow only when a real light source in the shot motivates it. Sample the text colour from the shot.
- Hierarchy: Ruqaa 150 px for emotional lines, Amiri 104 px for narrative lines, Cairo 44/26 px for credits. One Ruqaa line on screen at a time.
- Safe zones (1080x1920): upper block from y≈430, lower block with ≥400 px bottom padding (platform UI).
