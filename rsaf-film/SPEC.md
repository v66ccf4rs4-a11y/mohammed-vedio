# SPEC — «قرنٌ من الطيران» (Merged storyline: C hook + A horizon spine + B Saudi Hawks climax)

GOAL:    The viewer feels a century of Saudi aviation pass in one dawn, and remembers the green smoke of the Saudi Hawks drawn across the horizon.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps. Tribute film — not an official RSAF production; no official emblem used as a signature.
TIME:    60 s x 30 = 1800 frames. Beat grid 120 BPM = 15 frames per beat (music can be laid on later and the climax cuts already sit on the grid).

LOOK:
  ground   a sky that is one continuous dawn across the film, never a void:
           night #0B1626 → pre-dawn #1D3452 → dawn band #E89A55 at the horizon → day #7FB2DC.
           Below the horizon: land, #20160F at night warming to #B98A57 at day. Grain 3% (none on photos).
  horizon  one 2 px line at y = 702 (65% height), colour #F3E3C3 at 85% opacity. It is on screen in every shot except the Hawks beat cuts.
  ink      #F7F1E6 for every word. Accent green #0A8F4A only on: the Hawks smoke, the "7", the end title rule.
  type     Noto Kufi Arabic (assets/fonts). Year: 900, 300 px, tracking 0. Lines: 700, 64 px. Labels: 400, 30 px. RTL, right-aligned at x = 1728 (90% safe edge).
  medium   real photographs (Wikimedia Commons, free licences) shown in the SKY: each photo fills x 0–1920, y 0–702 and is revealed by a right-to-left wipe, the direction the jets fly and Arabic reads.
           The land band below the horizon carries the year and the line.
  light    no glow, no flares. Vignette 0. Photos untouched.

OBJECTS: a digital clock (04:30) built from the same year digits; the horizon; dunes silhouette (two SVG curves) for the roots; a sun disc #F6C177 that rises behind the horizon at 2016; the green smoke trail (SVG stroke, 26 px, round caps, slight wobble).

MOTION:
  enter   power3.out, 18 f.   wipe   expo.inOut, 20 f (clip-path inset from left 100% → 0 so it opens from the right).
  digits  each digit is a vertical slot that rolls: power2.inOut, 14 f, stagger 3 f, right-most first.
  camera  photos push 1.00 → 1.05 scale across their shot, linear (secondary move, 50% of hero).
  exit    a shot leaves only when the next wipe covers it — no fades out.
  smoke   stroke-dashoffset draw, power1.inOut, 45 f.

SHOTS (seconds):
  S1 0.0–5.0   HOOK  frame 0: night sky, horizon, clock "04:30" in the land band at 300 px, line «قبل الفجر يبدأ كل شيء». Seconds tick colon. → the clock digits roll into the year.
  S2 5.0–10.0  ROOTS digits roll 04:30 → 1920s, dunes silhouette draws along the horizon, line «الجذور: عشرينيات القرن الماضي».
  S3 10.0–15.0 1950  digits roll → 1950, sky lifts to pre-dawn, line «التأسيس الحديث للقوات الجوية».
  S4 15.0–21.0 1982  F-15 photo wipes in over the sky; digits → 1982; line «وصول أولى طائرات F-15». whoosh/jet on the wipe.
  S5 21.0–26.5 2009  Typhoon photo wipes in; digits → 2009; line «يوروفايتر تايفون تنضم للأسطول». jet.
  S6 26.5–32.0 2016  F-15SA photo wipes in; sun disc rises behind the horizon; digits → 2016; line «F-15SA النسر السعودي المتقدم». jet.
  S7 32.0–47.0 HAWKS beat cuts every 2 beats (1.0 s): green field «1998» → photo → white field «الصقور السعودية» → photo → green field «7» «طائرات» → photo → white «أخضر وأبيض» → photo → green «2024» «هوك Mk 165» → photo (formation) held 2 s → back to the horizon: green smoke trail draws across it (PAYOFF, riser into impact).
  S8 47.0–56.0 CLAIM «قرنٌ من الطيران» lands over the smoked horizon (2.5 s), then the end title «القوات الجوية الملكية السعودية» with the green rule; holds 3 s.
  S9 56.0–60.0 CREDITS photo credits list (30 px), required by CC BY / BY-SA licences.

SOUND: no music source yet (HeyGen not signed in) — effects only: jet flyby on each photo wipe (rotated takes), cinematic whoosh on the Hawks cuts (alternating two takes), riser into bass impact on the smoke trail. Music bed to be added when available.

BANNED: dark void with floating small things; glow/bloom/particles/lens flares; purple/blue mesh gradients; glass cards; everything centred; fade-and-slide-up entrances; text moving while read; corner labels/HUD; three cards in a row; docked logo; the official RSAF emblem as a signature; fleet counts (sources conflict).

FACTS (sourced): roots mid-1920s; modern founding 1950; first F-15C/D deliveries 1982; first Typhoons June 2009; first F-15SA Dec 2016; Saudi Hawks formed 1998, 7 Hawks in green & white, Hawk Mk 165 from 2024.

QA: f0 (hook reads as a thumbnail), 7.5 s (dunes + 1920s), 17 s (F-15 + 1982), 29 s (sun + F-15SA), 33/36/39 s (Hawks cuts), 45 s (smoke mid-draw), 50 s (claim), 54 s (end title), 58 s (credits legible).
