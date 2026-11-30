# Independent artistic review

Who: the quality-control-supervisor, in a separate pass with fresh eyes. It did not build the film and judges only the evidence below. It never fixes anything itself: each finding goes to its owner (WORKFLOW.md).
When: after picture lock and the final mix, before delivery; also on the approved storyboard (criteria 1-4, 7 and 10) before any final render.
Independence from the technical check: `tools/qc.py` passing is recorded separately and earns no points here.

## Evidence to gather first
- Stills at every shot's midpoint and at every cut, plus the first and last 3 seconds frame by frame (`analyze_reference.py <film> <dir> --frames`).
- `analyze_reference.py` run on the FINISHED film, compared with the reference's reference.json: shot length, move mix, transition mix, colour.
- The approved storyboard and visual identity, and `cues.json` (text and voice profile).
- A full listen with the picture, then a listen to the voice alone and the mix alone.

## Criteria (score 1-5, each with a written justification that cites frames or timestamps)
| # | Criterion | What a 5 looks like |
|---|---|---|
| 1 | Quality of direction | A clear, personal point of view; every choice serves the brief's feeling; nothing is generic |
| 2 | Visual composition | Each frame is composed (balance, leading lines, depth, negative space for text); horizons level; nothing cramped or accidental |
| 3 | Dramatic coherence | The film builds: opening, development, turn, resolution; image, rhythm and sound escalate with the text |
| 4 | Shot selection | Every shot carries the meaning and feeling of its line; no clichés, no repeats; technically clean footage |
| 5 | Sound-picture sync | Cuts, text entrances and music changes land on the delivery (pauses, emphasis, breaths), not just on the clock |
| 6 | Typography and its motion | The original text, exactly; the face suits the work; size, colour and placement belong to each shot; motion matches each line's feeling; poetry hemistichs complete |
| 7 | Colour consistency | Shots match within sequences; the grade follows the approved identity; changes are motivated |
| 8 | Music quality | Music serves meaning and emotion, supports and never masks the voice; rises and silences are placed with intent |
| 9 | Strength of opening and ending | The first 3 seconds hold attention with image and voice; the ending resolves and lands, with no limp fade |
| 10 | Match to the reference style | Rhythm, camera grammar, transitions, colour and text treatment follow the reference's style notes (numbers compared), adapted rather than copied |

## Verdict
- **Pass:** every criterion ≥ 4, and criteria 1, 3, 4 and 6 at 5 or with a recorded user waiver.
- **Otherwise fail.** List each failing criterion, the evidence, the owner agent and the concrete fix, in `production/<slug>/artistic_review.md` and STATUS.md. After the fixes, run the review again in full.
- The review states plainly what is weak. A soft verdict to finish faster is itself a failure of this review.
