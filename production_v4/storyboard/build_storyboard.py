"""Stage 06-07: scores (documented, from visual + literary review) and storyboard_v4.json.
score_shot weights: semantic .40, emotion .25, continuity .15, composition .10, technical .10 (inputs 0-100).
Scores were assigned after looking at the 8-frame CV contact sheets of every candidate; they are judgements,
not automatic. Shots 3 and 9 are re-scored after the built frames are reviewed (see qc report).
"""
import json, glob, os, sys

sys.path.insert(0, "/home/user/mohammed-vedio/studio/tools")
import find_media as fm

R = "/home/user/mohammed-vedio/production_v4"


def score_shot(semantic, emotion, continuity, composition, technical):
    for v in (semantic, emotion, continuity, composition, technical):
        assert 0 <= v <= 100
    return round(semantic * .40 + emotion * .25 + continuity * .15 + composition * .10 + technical * .10, 2)


cues = json.load(open(f"{R}/analysis/cues_v4.json")); fps, off = cues["fps"], cues["voOffset"]
END = cues["durationInFrames"] / fps
st = [l["start"] / fps for l in cues["lines"]]                    # film time
cut = lambda i: round(st[i] - 0.35, 2)                            # cut in the pause before phrase i
cache = fm._cache(); cv = json.load(open(f"{R}/analysis/cv_report.json"))

# (phrases, clip, source_in, reverse, size, motion, zoom, ffmpeg grade, text y, anim, transition_in,
#  semantic reason, emotional reason, scores(sem, emo, cont, comp, tech), rejected alternatives)
S = [
 ([1], "px79395", 5.0, False, "قريبة للوجه", "اقتراب بطيء (اقتراب من الذاكرة)", [1.0, 1.05], "", 0.13, "line-reveal", "fade-in",
  "الذاكرة مشخّصة: وجه نصفه في عتمة تامة. «أنا» كيان له حضور، نصفه ظاهر ونصفه مخفي", "حضور مهيب غامض",
  (85, 85, 90, 90, 85), "px111281 كتاب على ضوء شمعة: أرشيف لا كيان (78)"),
 ([2], "px253997", 0.3, False, "متوسطة قريبة (عمودية أصلية)", "حركة الأشخاص الطبيعية", [1.0, 1.0],
  "eq=brightness=-0.06:saturation=0.82,colorbalance=rs=0.03:bs=-0.03", 0.78, "line-fade", "motivated-cut",
  "عناق أب وطفلته: ما يُحفظ في القلب لحظة محبة لا فكرة", "دفء حقيقي غير مُمثَّل",
  (82, 92, 72, 85, 82), "لا يوجد «يد على القلب» حقيقي في المصادر؛ العناق نهاري يكسر العتمة قليلًا (الاستمرارية 72)"),
 ([3], "px111280", 1.3, True, "قريبة (يد وكتاب)", "حركة اليد الأصلية معكوسة: الكتاب يُغلق", [1.0, 1.0], "eq=saturation=0.9", 0.13, "line-fade", "motivated-cut",
  "كتاب يُغلق على ضوء شمعة: إخفاء ما لا يُقال فعلٌ لا وجه", "ثقل وصمت",
  (88, 82, 88, 85, 82), "px122354 ستائر بلا إنسان (70). أُعيد التقييم من الإطارات المبنية: الإغلاق المعكوس طبيعي ويكتمل قبل القطع"),
 ([4], "px110492", 0.8, False, "متوسطة (ظلّ امرأة)", "حركة اليدين الأصلية: الستارة تنفتح", [1.0, 1.0], "eq=saturation=0.9", 0.13, "line-reveal", "match-cut",
  "امرأة تفتح الستائر فيغمر الضوء الغرفة: الإظهار. قطع مطابق مع الكتاب المغلق (عتمة ← ضوء)", "انكشاف",
  (90, 85, 85, 90, 82), "-"),
 ([5], "px57307", 2.0, False, "تفصيلية", "دوران الأسطوانة الأصلي", [1.0, 1.0], "eq=saturation=0.9", 0.78, "line-fade", "motivated-cut",
  "أسطوانة تدور: الذاكرة «تُعيد» الصوت كما تعيده الإبرة", "حنين",
  (90, 80, 85, 85, 90), "px38388 أسطوانة ضد نافذة: أجمل لكن ضبابية (حدة 7.6)"),
 ([6], "px78736", 1.0, False, "قريبة (امرأة)", "ثابتة", [1.0, 1.0], "eq=brightness=-0.07:saturation=0.82", 0.78, "line-fade", "soft-dissolve",
  "امرأة تستنشق بخار فنجانها مغمضة العينين: الرائحة تستدعي الغائب", "حنين جسدي",
  (85, 85, 80, 80, 80), "px140897 بخار بلا إنسان (78)؛ لا عطر/وشاح حقيقي في المصادر"),
 ([7], "px217105", 5.0, False, "متوسطة (نافذة، عمودية أصلية)", "ثابتة، والمطر يسيل", [1.0, 1.0], "eq=saturation=0.85:brightness=-0.04,colorbalance=bs=0.02", 0.78, "line-fade", "motivated-cut",
  "مطر يسيل على زجاج كالدموع، وخلفه منظر مُغبَّش: زمن لا يعود يُرى من وراء دمعة", "حزن صامت",
  (88, 88, 85, 85, 88), "px94680 قطرات بلا عمق (75)"),
 ([8], "px83546", 0.5, False, "قريبة (يد)", "انسياب الرمل الأصلي", [1.0, 1.0], "", 0.13, "words", "motivated-cut",
  "رمل يتسرّب من اليد مهما حاولت: الذاكرة تراوغ وتفلت", "توتر وإفلات",
  (95, 85, 85, 88, 88), "-"),
 ([9, 10], "px241800", 4.0, False, "مرآة على الأرض تعكس إنسانًا (عمودية أصلية)", "ثابتة؛ المرآة تتشقق على «مكسورة» ثم تتشظى على «شظايا»", [1.0, 1.0],
  "eq=saturation=0.8:brightness=-0.05", 0.13, "cut", "motivated-cut",
  "مرآة تعكس إنسانًا ثم تنكسر فعلًا، فتتوزع صورته شظايا: تشبيه الشطرين مجسَّدًا في لقطة واحدة متصلة", "تصدّع ثم تشتت",
  (90, 84, 92, 85, 82), "لا مرآة مكسورة حقيقية في المصادر؛ px86014 قطرات (72). أُعيد التقييم من الإطارات: الشرخ داخل الزجاج فقط ويقع على الكلمة"),
 ([11], "px63970", 12.0, False, "واسعة (شارع ليلي)", "حركة الكاميرا الأصلية (مشي)", [1.0, 1.0], "eq=saturation=0.85", 0.13, "line-fade", "motivated-cut",
  "شارع مدينة ليلًا بأضوائه، والكاميرا تمشي فيه كمن يعود إلى مدينة أحبها", "حنين للأمكنة",
  (88, 85, 82, 85, 90), "px128300 جامع الفنا: سياحي ثابت (80)"),
 ([12], "px202753", 3.0, False, "متوسطة (رجل من الخلف، عمودية أصلية)", "الرجل يمضي مبتعدًا", [1.0, 1.0], "eq=saturation=0.72,colorbalance=rs=-0.02:bs=0.02", 0.13, "line-fade", "soft-dissolve",
  "رجل يمضي مبتعدًا ظهره إلينا: الوجه الذي خذل لا يلتفت", "مرارة الفقد",
  (85, 85, 85, 90, 88), "px329674 ثلج ساطع يكسر الاستمرارية (84.1)"),
 ([13], "px107240", 3.0, False, "تفصيلية (ريشة)", "حركة اليد الأصلية", [1.0, 1.0], "", 0.13, "line-fade", "motivated-cut",
  "ريشة تكتب على ضوء شمعة: القصيدة التي بدأت ولم تكتمل", "أسى",
  (90, 82, 90, 88, 80), "-"),
 ([14], "px36888", 1.0, False, "قريبة (صفحات مكتوبة)", "ثابتة", [1.0, 1.0], "eq=saturation=0.8", 0.13, "line-fade", "motivated-cut",
  "صفحات مكتوبة بخط اليد متروكة على الطاولة: كلام كُتب ولم يُرسل", "ندم صامت",
  (82, 85, 90, 85, 82), "لا ظرف/رسالة حقيقية في المصادر (البحث 3 جولات)"),
 ([15], "px79395", 30.0, False, "قريبة للوجه (أقرب من الافتتاح)", "اقتراب بطيء", [1.06, 1.10], "", 0.13, "line-reveal", "fade-through-black",
  "اللازمة «أنا الذاكرة» تعود بالوجه نفسه: الدائرة تُغلق، والذاكرة تعيد تأكيد ذاتها قبل إعلان سلطتها", "عودة مهيبة",
  (90, 88, 95, 90, 85), "-"),
 ([16], "px388064", 6.0, False, "منخفضة على الشاطئ", "حركة الموج الأصلية", [1.0, 1.0], "eq=saturation=0.7,colorbalance=bs=0.03", 0.13, "cut", "motivated-cut",
  "موج يعود إلى الشاطئ دائمًا دون استئذان", "اقتحام",
  (92, 85, 82, 88, 88), "px201417 لقطة جوية لامعة (80)"),
 ([17], "px40797", 4.0, False, "متوسطة (ظلّ إنسان أمام نافذة)", "اقتراب بطيء جدًا", [1.0, 1.04], "", 0.78, "cut", "motivated-cut",
  "إنسان وحيد أمام نافذة ليلية يضع يده على الزجاج: الألم يُتلقى بصمت ولا اعتذار", "قسوة هادئة",
  (88, 90, 88, 90, 82), "-"),
 ([], "px175213", 2.7, False, "قريبة (شمعة)", "الشمعة تنطفئ", [1.0, 1.0], "", None, None, "soft-dissolve",
  "خاتمة: الضوء ينطفئ بعد آخر كلمة، كما يبدأ الفيلم من العتمة", "سكون",
  (85, 85, 90, 85, 80), "-"),
]

bounds = [0.0] + [cut(p[0][0] - 1) for p in S[1:16]] + [round(st[16] + 5.3, 2), END]
shots = []
for i, (ph, clip, sin, rev, size, motion, zoom, grade, ty, anim, tin, sem_r, emo_r, sc, rej) in enumerate(S):
    h = cache[clip]; src = glob.glob(f"{R}/footage/master/{clip}_*.mp4")[0]
    tout = shots and None
    shots.append({
        "shot_id": f"S{i+1:02d}", "source_file": os.path.relpath(src, R), "source_url": h["pageURL"], "source_id": clip,
        "source_author": h["user"], "license": "Pixabay Content License", "source_in": sin, "reverse": rev,
        "timeline_in": bounds[i], "timeline_out": bounds[i + 1], "associated_phrase_ids": ph,
        "semantic_reason": sem_r, "emotional_reason": emo_r, "shot_size": size, "camera_motion": motion, "zoom": zoom,
        "crop_strategy": "native 9:16" if h["videos"]["large"]["height"] > h["videos"]["large"]["width"] or "1080x1920" in src else "centre 9:16 crop of 16:9",
        "transition_in": tin, "transition_out": None,
        "color_grade": {"ffmpeg": grade, "arc": "warm" if i < 7 else ("neutral" if i < 11 else "cool")},
        "text_position": {"y": ty, "anim": anim} if ty is not None else None,
        "scores": dict(zip(["semantic", "emotion", "continuity", "composition", "technical"], sc)),
        "quality_score": score_shot(*sc), "rejected_alternatives": rej,
        "cv": {k: cv.get(clip, {}).get(k) for k in ("sharpness", "brightness", "motion", "source_best")},
    })
for a, b in zip(shots, shots[1:]):
    a["transition_out"] = b["transition_in"]
shots[-1]["transition_out"] = "fade-through-black"
json.dump({"version": 4, "fps": fps, "duration_s": END, "voice_offset_s": off, "shots": shots},
          open(f"{R}/storyboard/storyboard_v4.json", "w"), ensure_ascii=False, indent=1)
for s in shots:
    flag = "" if s["quality_score"] >= 85 else "  <85 (documented limitation)"
    print(f"{s['shot_id']} {s['timeline_in']:6.2f}-{s['timeline_out']:6.2f} {s['source_id']:9s} {s['transition_in']:18s} score {s['quality_score']:6.2f}{flag}")
print("mean", round(sum(s["quality_score"] for s in shots) / len(shots), 2))
