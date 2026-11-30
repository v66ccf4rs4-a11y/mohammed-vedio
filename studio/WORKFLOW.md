# سير العمل الموحد — Cinematic Production Studio

هذا الملف هو المرجع الأعلى لكل الوكلاء. إذا تعارض مع تعليمات أي وكيل، يُقدَّم هذا الملف.

## المبادئ الثلاثة التي تمنع التكرار والتعارض

1. **مالك واحد لكل ملف.** لا يكتب وكيل في ملف لا يملكه، ويطلب التعديل من مالكه عبر `STATUS.md`.
2. **التسليم عبر الملفات فقط.** كل مرحلة تُنتج ملفًا بالاسم المحدد في الجدول، والمرحلة التالية لا تبدأ إلا عند وجوده.
3. **مصدر واحد للتوقيت.** الملف `cues.json` يقود الصورة (`src/timing.ts`) والصوت (`tools/sound.py`) معًا، فلا يمكن أن يختلف توقيت النص عن توقيت الصوت.

## قاعدة ثابتة

**التعليق الصوتي هو تسجيل المستخدم الأصلي دائمًا.** لا يُولَّد صوت اصطناعي، ولا يُستنسخ صوت، ولا يُستخدم أي محرك TTS.

## جدول الملكية

| الملف أو المجلد | المالك |
|---|---|
| `production/<slug>/brief.md`، `STATUS.md` | creative-director |
| `production/<slug>/cues.json`، `audio_report.md`، `music_analysis.json` | audio-analyst |
| `assets/library/**`، `CREDITS.md`، عمود «المصدر» في `shotlist.md` | visual-researcher |
| أعمدة الكاميرا في `shotlist.md` | cinematographer |
| `src/scenes/**`، `src/components/**` (عدا مكونات النص)، `hyperframes-*/**` | motion-graphics-designer |
| `src/components/Captions.tsx`، `ArabicWords.tsx`، `src/fonts.ts`، `public/fonts/**`، `TypeLab`، `QafTest`، حقل `style` في cues | arabic-typography-specialist |
| `src/timing.ts`، `CinematicTeaser.tsx`، `Root.tsx`، حقلا `cut` و`durationInFrames`، `out/picture_*.mp4` | video-editor |
| حقل `music` في cues، `tools/sound.py`، `out/sound.wav` | sound-designer |
| `tools/finish.sh`، الملفات النهائية `out/<slug>_*.mp4` | colorist |
| `production/<slug>/qc_report.md` | quality-control-supervisor |

## المراحل

```
1 creative-director ──► 2 audio-analyst ──► 3 (بالتوازي) visual-researcher · arabic-typography-specialist · sound-designer (اختيار الموسيقى)
                                          ──► 4 cinematographer ──► 5 motion-graphics-designer
                                          ──► 6 video-editor (قفل الصورة) ──► 7 (بالتوازي) colorist · sound-designer (المكس النهائي)
                                          ──► 8 quality-control-supervisor ──► التسليم
```

| # | المرحلة | المدخلات | المخرجات | أمر التنفيذ |
|---|---|---|---|---|
| 1 | الفكرة | طلب المستخدم | `brief.md`، `STATUS.md` | — |
| 2 | تفريغ التسجيل ومزامنته | تسجيل المستخدم | `cues.json`، `audio_report.md` | `python3 tools/sync.py voice.wav` |
| 3أ | المواد المرخّصة | `brief.md` | `assets/library/**`، `CREDITS.md` | `python3 tools/find_media.py …` |
| 3ب | الخطوط وأنماط الأسطر | `cues.json` | حقل `style` لكل سطر | `npx remotion still src/index.ts TypeLab` |
| 3ج | اختيار الموسيقى | المكتبة | حقل `music` | `python3 tools/analyze_music.py` |
| 4 | تصميم اللقطات | `brief.md`، `cues.json` | `shotlist.md` | — |
| 5 | بناء المشاهد | `shotlist.md` | `src/scenes/**` | `npx tsc`، ثم `remotion still` |
| 6 | قفل الصورة | كل ما سبق | `out/picture_1080x1920.mp4` | `npx remotion render …` |
| 7أ | التلوين والتصدير | الصورة + الصوت | `out/<slug>_1080x1920.mp4` | `tools/finish.sh` |
| 7ب | المكس | `cues.json` | `out/sound.wav` | `python3 tools/sound.py` |
| 8 | الجودة | الملف النهائي | `qc_report.md` | `python3 tools/qc.py` |

أي تعديل على التوقيت بعد قفل الصورة يعيد فتح المرحلتين 7أ و7ب، ويجب أن يُسجَّل في `STATUS.md`.

## قالب STATUS.md

```markdown
# STATUS — <slug>
| # | المرحلة | المالك | الحالة (pending/in-progress/done/blocked) | ملاحظات |
|---|---|---|---|---|
| 1 | Brief | creative-director | pending | |
| 2 | Cues | audio-analyst | pending | |
| 3a | Library | visual-researcher | pending | |
| 3b | Type styles | arabic-typography-specialist | pending | |
| 3c | Music pick | sound-designer | pending | |
| 4 | Shot list | cinematographer | pending | |
| 5 | Scenes | motion-graphics-designer | pending | |
| 6 | Picture lock | video-editor | pending | |
| 7a | Grade + masters | colorist | pending | |
| 7b | Final mix | sound-designer | pending | |
| 8 | QC | quality-control-supervisor | pending | |

## Decisions
## Requests (from → to: what)
```

## حدود البيئة (مقيسة فعليًا)

- المعالج 4 أنوية، دون GPU.
  - Remotion مع مشهد ثلاثي الأبعاد: حوالي 1.5 إطار في الثانية بدقة 1080×1920، أي قرابة 3.3 دقيقة لعشر ثوانٍ.
  - HyperFrames: حوالي 10 إطارات في الثانية للمشاهد ثنائية الأبعاد.
- Faster Whisper بنموذج large-v3-turbo: أسرع قليلًا من الزمن الحقيقي.
- الحاوية مؤقتة: يجب دفع المشروع إلى git، وما عدا ذلك يعيد سكربت الإعداد تثبيته.
- الخدمات المدفوعة ومفاتيح API لا تُستخدم إلا بموافقة المستخدم.
