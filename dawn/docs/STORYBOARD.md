# الفجرُ آتٍ — The Dawn Is Coming

A 37-second vertical film (1080×1920, 30 fps) for a recited four-couplet poem, voiced by MOHAMMED.

## The poem (all of it is spoken, all of it is on screen)

> أما تدري بأنّ الفجرَ آتٍ ... ليمحوَ عنكَ آثارَ الشتاتِ
> تفاءلْ يا فؤادي لا تبالِ ... ودعْ عنكَ انكسارَ الذكرياتِ
> سيمضي الكربُ مهما اشتدّ يومٌ ... ويأتي الخيرُ من كلّ الجهاتِ
> هي الدنيا سرورٌ وانكسارٌ ... وربُّ الكونِ ربُّ المكرماتِ

## Three concepts, one chosen

| Concept | Idea | Score (orig / emotion / craft / narrative / retention / feasibility) | Verdict |
|---|---|---|---|
| **A. One sky** | The whole film is one continuous sky going from night to sunrise, so the sky works as the poem's clock. The camera slowly tilts from the stars down to the land. Each couplet brings its own light event. | 88 / 92 / 90 / 95 / 86 / 90 | **Chosen** |
| B. Shattered glass | Broken glass slowly reassembles into a window that has light behind it. | 85 / 80 / 88 / 70 / 84 / 75 | Its metaphor fits only couplets 2 and 4. Kept as a motif inside A (the pane in bayt2, the crack in bayt4). |
| C. Ink calligraphy | The verses are written stroke by stroke on paper. | 60 / 75 / 80 / 80 / 70 / 65 | Generic for Arabic poetry, and it fights "never disconnect letters". Rejected. |

## Design system

- **Palette:** night `#03040f → #0b1030`, dusk violet `#3a2c5c`, ember `#d98a66`, dawn gold `#f2c27b`, sun `#fffdf6`, cold shard blue `#a9bde0`, ivory ink `#f4ebdd`. Gold always means hope or light (الفجر, الخير, سرور, المكرمات). Cold blue always means breaking (انكسار ×2).
- **Type:** Amiri Bold (classical Naskh with full tashkeel) for the verses, Aref Ruqaa for the end mark, and EB Garamond spaced capitals for the credit. Each word is one inline-block span, so letters stay joined inside every word. Each hemistich (شطر) is one line, with the صدر above the عجز. The only exceptions are couplet 4, which splits on the reciter's own pauses, and تفاءلْ, which is set alone as a hero word.
- **Grid:** the axis is at x = 504, the centre of the shorts/reels safe band (120–888). Verses sit between y = 540 and 1060. The horizon falls from y = 1240 to 1080 across the film as the camera tilts down.
- **Light:** a single source sits at the horizon, centre axis. It grows from a hairline to a full sun.
- **Texture:** seeded film grain at 13% overlay and an edge vignette.
- **Motion language:** arrivals use long-tailed ease-outs (expo/power4), weight uses power3.in followed by a squash, departures accelerate (power3.in), and the camera and sky ease both ways. Text lands and then holds still. The world behind it keeps moving.
- **Transitions:** each one is caused by something on screen, and there are five kinds: light collapse to a point, object becomes the world, foreground occlusion, light flood, and blur swap.

## Shot list (film seconds; voice = narration onset)

| # | Time | Voice | Purpose / emotion | Frame | Entry | Exit / transition |
|---|---|---|---|---|---|---|
| 1 | 0–3.9 | أما تدري بأنّ الفجرَ آتٍ (1.0) | Hook: a question asked in the dark | Wide night, stars, low horizon (1240). The verse sits faint on screen from frame 0. | Each word inks from dim to light on its syllable. الفجرَ turns gold. | On آتٍ (3.55) the horizon ignites outward from the centre. |
| 2 | 3.9–8.6 | ليمحوَ عنكَ آثارَ الشتاتِ (5.65) | Scatter swept away | Star-dust drifts where the line will appear. | A right-to-left blade of light reveals the line at the pace of the recitation. Each mote dies as the light front passes it. | The horizon collapses into a single point of light. |
| 3 | 8.6–12.6 | تفاءلْ يا فؤادي لا تبالِ (9.7) | Intimate: speaking to the heart | That point rises to centre and becomes the heart. | تفاءلْ (212 px) is born from it in a blur-in. The rest follows word by word. | Blur-out upward. |
| 4 | 12.6–16 | ودعْ عنكَ انكسارَ الذكرياتِ (13.15) | Letting the broken go | A glass pane holds the verse. | انكسارَ turns cold, cracks fan from the impact point, and the pane recoils. On الذكرياتِ the shards fall under gravity while the words stay. | A huge dark shard sweeps past the lens (occlusion), and the storm is behind it. |
| 5 | 16–20.2 | سيمضي الكربُ مهما اشتدّ يومٌ (16.9) | Weight, then passing | A storm sky, with stars and glow gone. | Each word drops and squashes, and اشتدّ squashes hardest. | سيمضي ("it will pass"): the line accelerates out in the direction of reading. |
| 6 | 20.2–23.2 | ويأتي الخيرُ من كلّ الجهاتِ (20.6) | Good comes from everywhere | The clouds part. | Each word enters from a different side on its own beam of light. On الجهاتِ the four diagonals arrive at once. | The beams converge into a bloom (light flood). |
| 7 | 23.2–28.2 | هي الدنيا … سرورٌ وانكسارٌ (24.0 / 25.8) | Stillness, worldly duality | Wide dawn over the dunes, with plenty of sky (visual silence). | هي الدنيا goes from mist to ink. سرورٌ opens warm. وانكسارٌ arrives cold, a hairline crack runs through it, and the word gives way slightly (a visual rhyme with shot 4). | Blur-out. |
| 8 | 28.2–32.9 | وربُّ الكونِ ربُّ المكرماتِ (28.55 / 30.65) | Climax: majesty | The sun rises from behind the dunes. | The words rise out of a mask, the same way the sun rises. المكرمات is set at 110 px in gold. | Blur swap onto the mark. |
| 9 | 32.9–37 | (voice tail) | Memorable end | The sun is up. | "الفجرُ آتٍ" appears in Ruqaa, then the gold rule and the credit. It holds for 3 s or more. | — |

## Sound

The original recitation is the only sound in the film: dry, intimate and unaccompanied. No music source was available in this environment, and the reading carries itself. See `QC_REPORT.md` for how to add a bed.
