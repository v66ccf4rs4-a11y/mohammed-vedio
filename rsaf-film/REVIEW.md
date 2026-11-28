# REVIEW — «قرنٌ من الطيران»

## Creative calls
- Merged storyline (user asked to merge): C's hook (04:30 clock before dawn) → A's horizon spine (the clock digits roll into the year counter; one horizon line holds while the sky goes from night to dawn) → B's Saudi Hawks climax cut on the music's beats → finale smoke trail in green and white across the horizon.
- Unbuilt alternatives stay in STORYLINES.md (A, B and C as separate films).
- Arabic on screen, no voiceover. Noto Kufi Arabic (fontsource, shipped in assets/fonts).
- Photos are real (Wikimedia Commons, free licences). The 1920s and 1950 beats have no photo: the dunes and sky are drawn, the text carries the fact.
- No official emblem as a signature; the credits say it is a tribute, not an official production.

## Facts on screen (sourced)
roots in the 1920s; modern founding 1950; first F-15C/D deliveries 1982 (GlobalSecurity); first Typhoons June 2009 (UK MoD/AFP); first F-15SA December 2016 (USAF); Saudi Hawks formed 1998, 7 Hawks, green and white, Hawk Mk 165 from 2024 (Wikipedia/Saudipedia). No fleet counts (sources conflict).

## Measured vs looked at
- `check`: ok, 0 errors. Kept warnings: `timeline_track_too_dense` on hawks.html (10 cuts in one scene is the point of the beat sequence); `container_overflow` info on photos (the 1.00→1.05 push).
- The rolling-digit strips are marked `data-layout-ignore`: their off-slot digits are hidden by design and confused the occlusion/contrast audit.
- Frames looked at: hook, every year beat, every Hawks cut, smoke, claim, end title, credits, phone sheet.
- Music drop measured at 62.645 s in the file (RMS jump −46 → −18 dB) and placed on 32.0 s; Hawks cuts sit on the track's measured beats (~110 BPM). Jet sounds are placed so their measured peaks land on each photo wipe. **The sound was measured, not heard.** Rendered mix (round 2): −17.1 LUFS integrated, true peak −1.5 dBTP; strongest drum hit measured at 31.98 s, no clipping (slightly under the −16 to −14 social target).

## Round 2 — «كل شي سعودي» (user request)
- Photos now taken in Saudi Arabia: F-15 during Desert Shield; Typhoon at the 95th Saudi National Day display (Vision 2030 livery, crowd in thobes); F-15SA escort over Riyadh (May 2025, wing of the escorted plane cropped out with object-position).
- Hawks: green and white smoke only. Shots 1–2 are close crops of the Thumamah photo and the green-smoke climb (no free Saudi-located alternatives found). The location of Meshari Alawfi's photos is not stated ("inside and outside Saudi Arabia").
- Saudi musical character: real Arabic drums ("arab-drums-5", xserra, CC BY 4.0) layered over the orchestra from the Hawks drop (rate 1.008 to lock 109.1 → 110 BPM), plus one drum hit on each year change in the spine.

## Weakest shot / with more time
- 10–15 s (1950) is the quietest shot: only the sky lifts and the digits roll. A period photo of the early RSAF would make it stronger (none with a clear free licence was found).
- Lines in the land band are 54 px: readable on a phone but small.

## Licences to respect when sharing
CC BY / CC BY-SA photos and the CC BY music need credit (on the last 4 s card). "Saudi Hawks over Thumamah" is CC BY-SA 4.0: if the film is published, share it under compatible terms or swap that photo.
