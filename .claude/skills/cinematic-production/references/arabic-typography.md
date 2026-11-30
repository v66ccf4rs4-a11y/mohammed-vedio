# Arabic typography — verified in this studio (Chrome headless shell 1254, HarfBuzz)

| Finding | Evidence | Rule |
|---|---|---|
| Ruqaa/Naskh/Kufi shape correctly: joining, lam-alef, Allah ligature, harakat, Arabic-Indic digits | `TypeLab` still | Use any of: Ruqaa, Ruqaa Ink, Amiri, Reem Kufi, Rakkas, Cairo |
| Per-letter `inline-block` spans break joining (ال ح ك ا ي ة) | `TypeLab` still | Animate whole words only |
| `letter-spacing` has no effect on Arabic in Chrome | `TypeLab` still | Never animate tracking; use scale/blur/mask |
| Kashida (ـ) stretches in Amiri, not drawn in Aref Ruqaa | `TypeLab` still | Stretch words only in Naskh |
| Aref Ruqaa and Rakkas draw final/isolated ق without dots (عمق looks like عمو) | glyph outlines via fontTools + HarfBuzz shaping; `QafTest` | Decide the face for the whole work at the identity stage and raise it with the user; never rephrase; `tools/qc.py` flags it |
| @fontsource Ruqaa Ink shows no colour; the full google/fonts TTF shows the red ink | `QafTest` still | Load Ruqaa from `public/fonts/*.ttf` (fonts.ts) |

## Kinetic type (ArabicWords.tsx) — chosen per line, never one for all
| Mode | Motion | Use for |
|---|---|---|
| `words` | each word wipes in right-to-left on its spoken timestamp (blur 8→0, rise 20 px) | narration that builds word by word |
| `line-fade` | whole line: fade + focus pull (blur 6→0) | poetry hemistichs, reflective lines |
| `line-reveal` | whole line revealed right-to-left by a mask (~0.7 s) | statements, titles |
| `rise` | whole line rises 24 px while fading in | gentle, hopeful lines |
| `cut` | on screen at once | facts, weight, documentary titles |
Verified on stills (AnimLab, frames 3/10/50): all five keep letters joined and diacritics intact.

- One face for the work (`cues.type.face`); a line-level change needs `typeReason`.
- Size, colour and placement come from the shot (`type.size`, `type.color`, `type.place`), not from a fixed hierarchy.
- No glow by default. Legibility comes from placing the line in clean negative space; a soft shadow only when the shot needs it; a glow only when a real light source in the shot motivates it. Sample the text colour from the shot.
- Safe zones (1080x1920): keep text clear of the top ~250 px and bottom ~400 px (platform UI).
