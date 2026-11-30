# Artistic standards — binding for every project

Set by the user (director of this studio). They override convenience, defaults and earlier habits.
Passing technical tests (`tools/qc.py`) is never evidence of artistic success.

## 1. Creative Direction
- Build an **independent directorial vision for each project**, starting from this text, this voice and this reference. Write it in `brief.md` before any shot is chosen: what the film is really about, what the viewer should feel, and how that feeling should develop.
- Read the **emotional and psychological meaning** of the text, not just its literal content: the speaker's stance, what is unsaid, the tension, the turn. Note it per line in the storyboard's "meaning and feeling" column.
- Build a **dramatic and visual arc**: opening, development, turn, resolution. The image must escalate with the text: scale, distance, light, movement, rhythm and colour intensity change on purpose across the film.
- **No templates and no repetition between projects.** Do not reuse a previous project's palette, opening, transition grammar, type treatment or music. Before writing the brief, read the previous projects' `visual_identity.md` files in `production/` and state in the brief what this film does differently.

## 2. Reference Analysis
Run `python3 studio/tools/analyze_reference.py <ref> production/<slug>/reference`, then look. Write `style_notes.md` covering:
- **Shot length:** median and mean, cuts per 10 s, pace change across the film (from reference.json).
- **Shot types and camera angles:** judged by eye from contact_sheet.jpg and extracted frames (wide/medium/close/insert; eye level/high/low/top). Not automated.
- **Camera movement:** push-in, pull-out, pan, tilt, roll, locked-off, handheld (move_mix and per shot), and *when* each is used in relation to the text.
- **Transitions and their timing:** cut / dissolve / fade, where and how long (transitions[]). Dissolve timing is approximate (±0.5 s): confirm on exact frames.
- **Colour identity:** palette weighted by screen time, warm/cool, tint, contrast and saturation (colour, key_mix).
- **Typography and text motion:** fonts or styles, size relative to frame, position, colour, how lines enter and leave, timing against the voice. Judged by eye from frames. Not automated.
- **Sound, picture and music:** cuts on audio onsets, level jumps at cuts, tempo, quiet passages (sound_picture), plus listening: where music rises, where it stops, how the voice sits in it.
- **Frame by frame when needed:** `--frames <start> <end>` dumps every frame of a passage, named by absolute frame number, to study a transition, a text entrance or a camera move exactly.

## 3. Visual Selection
- Choose shots by **meaning and feeling**, not by keyword. For each line write what it means and how it should feel, then choose an image that carries that, literally or metaphorically. A keyword match is not enough.
- **Evaluate every candidate before use:** resolution (≥1080p, prefer 4K for reframing), sharpness, exposure, noise, compression artefacts, stable or intentional camera, real light and depth, room for the Arabic text, no watermark, no brand, licence recorded. Reject weak shots and say why.
- **Avoid repeated and clichéd shots:** no stock clichés (handshakes, typing hands, generic city timelapse, drone over clouds, lens flares, glowing particles); no shot reused within a film; no shot reused from a previous project unless the user asks.
- **Keep visual consistency across shots:** light logic (time of day, direction), colour temperature, lens feel, texture and grain match within a sequence unless the story turns on purpose. Check shots side by side on the storyboard before approval.

## 4. Arabic Typography
- **The narrator's original text is sacred.** Never rephrase, shorten, correct style or "improve" it. Spelling, diacritics and punctuation are displayed exactly as the user wrote them (`tools/sync.py --script`). Without a script, the Whisper transcript is proofread against the recording, never edited for style. Any change needs the user's explicit approval.
- **Poetry:** each hemistich (شطر) appears **complete** with the voice. Use `--script` with one hemistich per line (or `--mode poem` to break at the reciter's pauses) and a whole-line animation (`line-fade`, `line-reveal`, `rise` or `cut`). Never split a hemistich, never reveal a verse word by word unless the storyboard justifies it.
- **No fixed word limit per line** (the old four-word rule is removed). Line length follows meaning, breath and verse structure.
- **Face, size and colour follow the nature of the scene**: chosen in `visual_identity.md` for the work, set in `cues.type`; sized to the shot and its negative space; colour sampled from the shot.
- **No single animation for all text.** Choose per line from `words`, `line-fade`, `line-reveal`, `rise`, `cut` according to the line's feeling and the shot's movement, and note the choice in the storyboard.
- **Do not change the face within a work without an artistic reason.** One face for the work (`cues.type.face`). A line-level change needs `typeReason`, and `tools/qc.py` fails it otherwise.
- Ruqaa faces draw final/isolated ق without dots. Decide the face for the whole work at the identity stage; never rephrase to avoid it.

## 5. Sound Design
- **The user's original recording is the master:** no TTS, cloning, pitch or time manipulation, no noise reduction that changes the voice's character. Only gentle high-pass, presence EQ and light compression.
- **Analyse the delivery** before cutting: pauses, breaths, emphasis, pace and emotional shifts per line (`tools/sync.py` writes `voice` per line: pause_before, rate, loudness, pitch range, breaths (estimate), label). Then listen and annotate what the numbers miss. Cuts, text entrances and music changes follow the delivery: a dramatic pause can hold a shot; an emphatic line can carry the turn.
- **Choose music by meaning and emotion**, not by genre label: what the film should feel at each beat, where the music must rise, where it should stop. Music can be absent.
- **Keep the voice clear:** music dipped in the presence band and ducked under speech (`tools/sound.py`); check by listening, not only by loudness numbers.
- **No sound effect on every transition.** Nothing is added automatically: every SFX is listed in `cues.sfx` with a storyboard reason, or it does not exist. Silence and real ambience are valid choices.

## 6. Artistic Quality Control
An independent artistic review (`references/artistic-review.md`) is required before delivery, separate from and in addition to `tools/qc.py`. A film that passes every technical check and fails the artistic review is not delivered.
