# STATUS — p01 («أنا الذاكرة»)

| # | المرحلة | المالك | الحالة | ملاحظات |
|---|---|---|---|---|
| P1 | Reference analysis | creative-director | done | `reference/style_notes.md`. 46 لقطة، والوسيط 1.04 ثانية. فيلم أفقي مدار |
| P2 | Voice analysis + cues | audio-analyst | **blocked** | مسودة في `cues_draft.json` و`audio_report.md`. ينقصها **النص الأصلي** من المستخدم |
| P3 | Candidate footage | visual-researcher | done | Pixabay (4,692 لقطة بالإنجليزية والفرنسية، وفلتر الذكاء الاصطناعي بالوسوم واللغتين والفحص البصري)، وWikimedia، وYouTube محجوب |
| P4 | Storyboard | cinematographer | done v3 | إخراج دلالي: `literary_analysis.md` و`storyboard_v3.md`، وكل المشاهد 85 فأكثر |
| P5 | Visual identity | creative-director | done v1 | `visual_identity.md` |
| P6 | User approval | user | done | 2026-12-01: رفض المستخدم الإصدار الأول، ثم طلب الإصدار الثاني وفوّض القرارات الإخراجية حتى تسليم MP4 (رسالته المكتوبة) |
| 1 | Edit on real footage | video-editor | done | `src/Film.tsx` |
| 2 | Arabic type in composition | arabic-typography-specialist | done | الرقعة، وكل شطر على سطر واحد |
| 3 | Picture lock | video-editor | done | `out/p01_picture.mp4` |
| 4a | Grade + masters | colorist | done | `out/ana_al_thakira_v3_1080x1920.mp4` |
| 4b | Final mix | sound-designer | done | −14 LUFS، ومنحنى الموسيقى مقيس |
| 5a | Technical QC (qc.py) | quality-control-supervisor | done | 12/12 (v3) |
| 5b | Artistic review (10 criteria) | quality-control-supervisor | done | لا يجتاز بالقاعدة الصارمة (4=3، 8=3، 10=2) لقيد المصادر. سُلّم بتعليمات المستخدم. انظر `artistic_review.md` |

## Decisions
- 2026-11-30 (اختيار المستخدم): **إطار عمودي حقيقي 9:16** بدقة 1080×1920.
- 2026-11-30 (اختيار المستخدم): **عالم الصورة هو عالم المرجع**: الصحراء، والرمل، والوجوه، والأمكنة، والأشياء، وكل لقطة تحمل معنى سطرها.
- 2026-11-30 (اختيار المستخدم): **الصوت يقود والإيقاع يتصاعد.** لقطات أطول تحترم الوقفات، وتسارع في الذروة فقط، ثم تمهل في الخاتمة.
- 2026-11-30 (اختيار المستخدم): **موسيقى هادئة ومقتصدة** تحت الصوت، تنسحب عند «والرسائل التي لم تُرسَل»، ولا تصعيد في الخاتمة.

## Requests (from → to: what)
- creative-director → user: **النص الأصلي**، و**مصدر اللقطات الحقيقية**. الصيغة والعالم والإيقاع والموسيقى حُسمت.
