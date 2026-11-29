# تحليل فيديوهات الأدوات (5 فيديوهات)

فرّغت الصوت بـ faster-whisper واستخرجت لقطات من كل فيديو، ثم قارنت كل أداة ذُكرت بما هو مثبت مسبقًا في المشروع.

## ملخص كل فيديو

| # | المصدر | المحتوى |
|---|---|---|
| 1 | رسوم متحركة (مصري) | كلاود يمنتج الفيديوهات على 3 مستويات: (1) Claude Cowork: ترفع الفيديو فيقص السكتات ويضيف موسيقى ويضبطه للريلز، لكن أي تعديل يعيد الفيديو من البداية. (2) VS Code مع Claude Code: يبني المونتاج على تايملاين CapCut فتعدّل فيه بيدك. (3) "ليفل الوحش" لم يُكشف. |
| 2 | @malik.ai.tech | مهارة `find-skills` (من vercel-labs/skills) مربوطة بمكتبة فيها أكثر من 1.4 مليون مهارة، وتثبّت المهارة المناسبة بنفسها. ونصيحة: افحص أي مهارة قبل تثبيتها. |
| 3 | شرح بالمصري | خطوات جعل Claude Code يمنتج فيديوهاتك على جهازك: مجلد فيه 3 مجلدات فرعية (خام، مراجع، نهائي)، و4 أدوات (FFmpeg وWhisper وyt-dlp وHyperFrames)، وتعليمه أسلوبك من 3 إلى 5 فيديوهات مرجعية. ملاحظة: Remotion مجاني للأفراد والشركات الصغيرة فقط. |
| 4 | عرض توضيحي | "video-effects skill" فيه 7 أوامر: `/effects glass-widgets` و`orbit` و`spotlight` و`todo` و`timeline` و`match-cut` و`apple-toggles`. |
| 5 | أفضل 5 أدوات | FreeLLMAPI وLemo OpusCar وAgent-Reach وPonytail وNVIDIA SkillSpector. |

## القرار لكل أداة

| الأداة | الحالة | السبب |
|---|---|---|
| find-skills | مكرر، تخطيته | موجودة في `.claude/skills/find-skills` |
| NVIDIA SkillSpector | مكرر، تخطيته | مثبتة مسبقًا، واستخدمتها لفحص الأدوات الجديدة |
| HyperFrames | مكرر، تخطيته | plugin مثبت (ومعه media-use) |
| FFmpeg | مكرر، تخطيته | موجود في البيئة |
| Remotion | مكرر، تخطيته | مهارات Remotion متزامنة من الحساب |
| grill-me / brainstorming / frontend-design | مكرر، تخطيته | يقابلها `interview-me` و`superpowers:brainstorming` و`frontend-design` |
| Whisper | ثُبّت | `faster-whisper` (pip)، واستُخدم في تفريغ هذه الفيديوهات |
| yt-dlp | ثُبّت | pip، لتحميل الفيديوهات المرجعية |
| مجلدات العمل | أُنشئت | `videos/raw` و`videos/references` و`videos/final`، وملفات الفيديو مستثناة من git |
| Lemo OpusCar (`lemomo-ai/lemo-opuscar`) | بانتظار موافقتك | plugin فيه 99 أسلوب أفلام مصنوعة بالكود. نتيجة SkillSpector: MEDIUM. السطر الذي نبّه عليه سليم، فهو يعيد بناء venv معطوبة. |
| Ponytail (`DietrichGebert/ponytail`) | بانتظار موافقتك | plugin يقلل التكلفة بإجبار الحل الأبسط. SkillSpector أعطاه CRITICAL، لكن كل التنبيهات في benchmarks/tests، أو بسبب webhook اختياري فارغ افتراضيًا. الـ hooks تكتب ملف CSV محليًا فقط. |
| Agent-Reach (`Panniantong/Agent-Reach`) | بانتظار موافقتك | قراءة فقط من X وReddit وLinkedIn وInstagram وYouTube. المهارة: SAFE. تحذير: حزمة `agent-reach` على PyPI لمطوّر آخر، والتثبيت الصحيح بالأمر `uv tool install https://github.com/Panniantong/Agent-Reach/releases/latest/download/agent-reach.zip`. يستخدم جلسات متصفحك، فاستخدم حسابًا ثانويًا. |
| FreeLLMAPI | تخطيته | يوجّه الطلبات إلى نماذج مجانية من مزودين آخرين، ويحتاج مفاتيح مزودين كثيرة، وهو "للتجربة الشخصية فقط". لا يخدم Claude Code مباشرة. |
| أداة CapCut (فيديو 1) | لم تُحدَّد | الفيديو لم يذكر اسمها. أقرب البدائل: `JmsLdrn/capcut-mcp` و`mrbuslov/capcut-ai-editor`. تحتاج تطبيق CapCut على جهازك، فلا تعمل في السحابة. |
| video-effects `/effects` (فيديو 4) | لم يُعثر عليها | لا يوجد مستودع عام بهذا الاسم. يمكن صنع نفس المؤثرات بـ HyperFrames المثبت. |

## التغييرات التي تحتاج موافقتك

نظام الصلاحيات يمنع Claude من تعديل إعداداته بنفسه. لتفعيل الأدوات الثلاث أضف هذا إلى `.claude/settings.json`:

```json
"enabledPlugins": {
  "lemo-opuscar@lemolab": true,
  "ponytail@ponytail": true
},
"extraKnownMarketplaces": {
  "lemolab":  { "source": { "source": "github", "repo": "lemomo-ai/lemo-opuscar" } },
  "ponytail": { "source": { "source": "github", "repo": "DietrichGebert/ponytail" } }
}
```

وللمهارة Agent-Reach: انسخ `agent_reach/skill/` من مستودعها إلى `.claude/skills/agent-reach/`، ثم ثبّت الأداة بأمر `uv` المذكور أعلاه.

## سير عمل المونتاج (من فيديو 3)

1. ضع التصوير الخام في `videos/raw/`، والفيديوهات المرجعية (روابط تُحمَّل بـ yt-dlp) في `videos/references/`.
2. اطلب: "تعلّم الإيقاع وشكل الخطوط والترجمة من المراجع". Claude يأخذ الأسلوب لا الفيديو نفسه.
3. اطلب: "احذف السكتات وأضف ترجمة ورتّب الفيديو". يتم ذلك بـ FFmpeg وfaster-whisper وHyperFrames.
4. اطلب أي تعديل بالكلام، والناتج يُحفظ في `videos/final/`.
