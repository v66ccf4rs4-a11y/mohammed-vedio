# سير العمل الموحد — Cinematic Production Studio

هذا الملف هو المرجع الأعلى لكل الوكلاء. إذا تعارض مع تعليمات أي وكيل، يُقدَّم هذا الملف.

## المنهجية الإخراجية (ملزمة)

1. **التصوير الحقيقي أولًا.**
   - كل مشهد هو لقطة فيديو حقيقية، عالية الجودة، ومرخّصة للاستخدام.
   - لا مشاهد تجريدية، ولا مجسمات، ولا رسومات برمجية تحل محل التصوير.
2. **Remotion وHyperFrames أدوات مونتاج وتحريك ومؤثرات فوق التصوير، لا بديل عنه.**
   - استخداماتها: القص، وإعادة التأطير، والحركة الدقيقة داخل اللقطة، والنص العربي، والتراكب، والانتقالات.
3. **كل لقطة مرتبطة بمعنى الجملة التي تُقال فوقها وبالشعور الذي تحمله.** لا توجد لقطة «للتزيين».
4. **لغة الفيلم الوثائقي والإعلان الاحترافي:**
   - تكوين مدروس.
   - عمق ميدان حقيقي.
   - إضاءة لها مصدر منطقي.
   - حركة كاميرا لها دافع.
5. **الكتابة العربية جزء من التكوين:**
   - تُوضع في المساحة السلبية للقطة.
   - تتبع خطوط التكوين.
   - يتناسق لونها وإضاءتها مع اللقطة.
   - لا تُلصق فوق الصورة كأنها شريط ترجمة.
6. **لا مؤثر ولا انتقال لاستعراض القدرة البرمجية.**
   - الانتقال الافتراضي هو القطع المباشر.
   - أي انتقال آخر يحتاج مبررًا مكتوبًا في لوحة المشاهد.
7. **الهوية اللونية مستخرجة من الفيديو المرجعي ومن موضوع الفيلم.** لا توجد لوحة افتراضية، والذهبي والبرتقالي ليسا خيارًا تلقائيًا.
8. **التعليق الصوتي هو تسجيل المستخدم الأصلي دائمًا.** لا صوت اصطناعي ولا استنساخ صوت.
9. **المعايير الفنية الدائمة** في `.claude/skills/cinematic-production/references/artistic-standards.md`. تغطي:
   - الرؤية الإخراجية المستقلة.
   - تحليل المرجع.
   - اختيار المشاهد.
   - الخط العربي.
   - الصوت.
   - المراجعة الفنية.

   هي ملزمة لكل الوكلاء.
10. **اجتياز الاختبارات التقنية ليس دليلًا على نجاح الإخراج الفني.** التسليم يحتاج بوابتين منفصلتين: فحص `tools/qc.py`، ومراجعة فنية مستقلة.
11. **بوابة الموافقة:** لا تصيير نهائي قبل موافقة المستخدم الصريحة على لوحة المشاهد والهوية البصرية، مسجّلة في `STATUS.md`.

> المشهدان `src/scenes/DesertScene.tsx` و`CosmicScene.tsx` كانا اختبارًا تقنيًا للأدوات فقط. **لا يُستخدمان قوالب، ولا يُبنى عليهما.**

## مبادئ منع التكرار والتعارض

1. **مالك واحد لكل ملف.** لا يكتب وكيل في ملف لا يملكه، ويطلب التعديل من مالكه عبر `STATUS.md`.
2. **التسليم عبر الملفات فقط.** المرحلة التالية لا تبدأ إلا عند وجود مخرجات المرحلة السابقة.
3. **مصدر واحد للتوقيت:** الملف `cues.json` يقود الصورة والصوت معًا.

## جدول الملكية

| الملف أو المجلد | المالك |
|---|---|
| `production/<slug>/brief.md`، `STATUS.md`، `visual_identity.md`، `reference/style_notes.md` | creative-director |
| `production/<slug>/reference/reference.json`، `contact_sheet.jpg` | creative-director (يشغّل `tools/analyze_reference.py`) |
| `production/<slug>/cues.json`، `audio_report.md`، `music_analysis.json` | audio-analyst |
| `assets/library/**`، `CREDITS.md`، `production/<slug>/footage/**`، عمود «المصدر» في `storyboard.md` | visual-researcher |
| أعمدة الكاميرا والتكوين في `storyboard.md` | cinematographer |
| `src/scenes/**`، `src/components/**` (عدا مكونات النص)، `hyperframes-*/**` | motion-graphics-designer |
| `Captions.tsx`، `ArabicWords.tsx`، `fonts.ts`، `public/fonts/**`، عمود «النص» في `storyboard.md`، حقول `type` و`typeReason` في cues | arabic-typography-specialist |
| `src/timing.ts`، `CinematicTeaser.tsx`، `Root.tsx`، حقلا `cut` و`durationInFrames`، `out/picture_*.mp4` | video-editor |
| حقل `music` في cues، `tools/sound.py`، `out/sound.wav` | sound-designer |
| `tools/finish.sh`، `out/<slug>_*.mp4`، قسم الألوان في `visual_identity.md` | colorist |
| `production/<slug>/qc_report.md`، `artistic_review.md` | quality-control-supervisor |

## المراحل

### أولًا: ما قبل الإنتاج (لا تصيير نهائي في هذه المرحلة)

| # | المرحلة | المالك | المخرجات | الأداة |
|---|---|---|---|---|
| P1 | تحليل الفيديو المرجعي | creative-director | `reference/reference.json`، `contact_sheet.jpg`، `style_notes.md` | `python3 tools/analyze_reference.py ref.mp4 production/<slug>/reference`، ثم `--frames` إطارًا بإطار عند الحاجة، ثم المشاهدة والتعليق |
| P2 | تحليل التسجيل الصوتي والإلقاء | audio-analyst | `cues.json` (النص الأصلي وتحليل الإلقاء لكل سطر)، `audio_report.md` | `python3 tools/sync.py voice.wav --script text.txt` (وللشعر: شطر في كل سطر، أو `--mode poem`) |
| P3 | جمع اللقطات المرشحة | visual-researcher | `footage/**` و`CREDITS.md`، بلقطتين أو ثلاث مرشحة لكل جملة | مصادر مرخّصة فقط (انظر `references/sourcing.md`) |
| P4 | لوحة المشاهد | cinematographer + arabic-typography-specialist + visual-researcher | `storyboard.md` ولوحة مصورة (`storyboard.jpg` أو صفحة Artifact) | صورة من كل لقطة مرشحة، مع النص في موضعه |
| P5 | الهوية البصرية | creative-director + colorist | `visual_identity.md`: لوحة الألوان والتباين والخطوط ولغة الكاميرا والإيقاع، مستخرجة من المرجع | — |
| P6 | **عرض لوحة المشاهد والهوية على المستخدم وانتظار موافقته** | creative-director | السطر `APPROVED by user: <date>` في `STATUS.md` | — |

### ثانيًا: الإنتاج (بعد الموافقة فقط)

| # | المرحلة | المالك | المخرجات |
|---|---|---|---|
| 1 | المونتاج على التصوير الحقيقي | video-editor + motion-graphics-designer | `src/**`، ومعاينات بصور ثابتة |
| 2 | النص العربي في التكوين | arabic-typography-specialist | `Captions` والأنماط |
| 3 | قفل الصورة | video-editor | `out/picture_*.mp4` |
| 4أ | التلوين حسب الهوية المعتمدة | colorist | `out/<slug>_*.mp4` |
| 4ب | المكس النهائي | sound-designer | `out/sound.wav` |
| 5أ | الجودة التقنية | quality-control-supervisor | `qc_report.md` من `tools/qc.py` |
| 5ب | **المراجعة الفنية المستقلة** | quality-control-supervisor، في مراجعة منفصلة | `artistic_review.md`: عشرة معايير بالدرجات والأدلة، حسب `references/artistic-review.md` |

لا تسليم قبل اجتياز البوابتين 5أ و5ب معًا. وتُجرى المراجعة الفنية أيضًا على لوحة المشاهد قبل التصيير، في المعايير 1 إلى 4 و7 و10.

أي تعديل بعد الموافقة يغيّر لوحة المشاهد يعيد المشروع إلى المرحلة P6.

## محتوى storyboard.md

| # | النص المنطوق (من cues) | المعنى والشعور | اللقطة (المصدر والترخيص) | التكوين وعمق الميدان | الإضاءة | حركة الكاميرا ودافعها | موضع النص العربي وخطه | الانتقال ومبرره | المدة |
|---|---|---|---|---|---|---|---|---|---|

## قالب STATUS.md

```markdown
# STATUS — <slug>
| # | المرحلة | المالك | الحالة (pending/in-progress/done/blocked) | ملاحظات |
|---|---|---|---|---|
| P1 | Reference analysis | creative-director | pending | |
| P2 | Voice analysis + cues | audio-analyst | pending | |
| P3 | Candidate footage | visual-researcher | pending | |
| P4 | Storyboard | cinematographer | pending | |
| P5 | Visual identity | creative-director | pending | |
| P6 | User approval | user | pending | APPROVED by user: — |
| 1 | Edit on real footage | video-editor | pending | |
| 2 | Arabic type in composition | arabic-typography-specialist | pending | |
| 3 | Picture lock | video-editor | pending | |
| 4a | Grade + masters | colorist | pending | |
| 4b | Final mix | sound-designer | pending | |
| 5a | Technical QC (qc.py) | quality-control-supervisor | pending | |
| 5b | Artistic review (10 criteria) | quality-control-supervisor | pending | |

## Decisions
## Requests (from → to: what)
```

## حدود البيئة (مقيسة فعليًا)

- المعالج 4 أنوية دون GPU.
  - تصيير Remotion حوالي 1.5 إطار في الثانية بدقة 1080×1920 للمشاهد الثقيلة.
  - مونتاج اللقطات الحقيقية أخف بكثير من المشاهد ثلاثية الأبعاد.
- Faster Whisper بنموذج large-v3-turbo أسرع قليلًا من الزمن الحقيقي.
- **مصادر التصوير الحقيقي حاليًا:**
  - مفتاح Pexels غير صالح (401).
  - Pixabay يحتاج مفتاحًا مجانيًا.
  - Wikimedia متاح، بجودة متفاوتة.
  - المصدر الأفضل: لقطات يزودك بها المستخدم أو مفتاح Pexels صالح.
- لا خدمات مدفوعة ولا مفاتيح API إلا بموافقة المستخدم.
