"""Meaning layer: which images and emotions each lyric line carries.

The art director (src/director) turns these themes into scenes, palettes, fonts and motion.
Lexicon entries are written plainly and matched through arabic.stem(), so clitics
(و، ال، ـك، ـي ...) do not hide a word.
"""
from .arabic import normalize, stem, words

# theme -> (words, valence -1..1, arousal 0..1)
LEXICON: dict[str, tuple[list[str], float, float]] = {
    "night": (["ليل", "ليالي", "سهر", "ظلام", "عتمة", "الدجى", "مساء", "سهران", "نجوم", "نجمة", "سهرت"], -0.1, 0.25),
    "moon": (["قمر", "بدر", "هلال", "القمر"], 0.3, 0.25),
    "sea": (["بحر", "موج", "شاطئ", "مرسى", "شط", "سفينة", "غرق", "امواج"], 0.0, 0.45),
    "rain": (["مطر", "غيم", "سحاب", "دموع", "دمع", "دمعة", "بكاء", "بكيت", "ابكي", "نافذة"], -0.5, 0.3),
    "fire": (["نار", "جمر", "لهيب", "حريق", "احترق", "يحرق", "اشتعل", "لظى"], -0.1, 0.9),
    "light": (["نور", "ضوء", "شمس", "فجر", "صبح", "صباح", "يضيء", "ضياء", "امل", "شروق", "اشراق"], 0.7, 0.55),
    "love": (["حب", "احبك", "احب", "هوى", "غرام", "عشق", "عشقت", "حبيب", "حبيبي", "قلب", "قلبي", "روح", "روحي", "عيون", "عيونك"], 0.6, 0.55),
    "longing": (["شوق", "اشتاق", "مشتاق", "حنين", "انتظار", "انتظرت", "لهفة", "وحشة"], -0.2, 0.6),
    "sorrow": (["حزن", "جرح", "الم", "وجع", "فراق", "وداع", "اه", "ضاع", "ضياع", "وحيد", "وحدي", "غياب"], -0.8, 0.35),
    "memory": (["ذكرى", "ذكريات", "ماضي", "زمان", "امس", "تذكر", "صورة", "حكاية", "يحكي"], -0.2, 0.25),
    "distance": (["مسافات", "مسافة", "بعيد", "بعد", "غربة", "سفر", "رحيل", "الافاق", "افاق", "طريق", "الدرب", "درب"], -0.3, 0.4),
    "desert": (["صحراء", "رمل", "رمال", "بادية", "نخل", "نخيل", "خيمة", "ناقة", "سراب"], 0.1, 0.35),
    "pride": (["عز", "مجد", "فخر", "شموخ", "وطن", "ارض", "سيف", "فارس", "ابطال", "نصر", "راية"], 0.6, 0.85),
    "beauty": (["ورد", "وردة", "زهر", "جمال", "جميل", "عطر", "ياسمين", "فل", "حسن", "غزال"], 0.8, 0.4),
    "joy": (["فرح", "فرحة", "ضحك", "عيد", "رقص", "غني", "اغني", "سعادة", "بسمة", "ابتسامة"], 0.9, 0.85),
    "sky": (["سماء", "طير", "طيور", "جناح", "حرية", "ريح", "رياح", "نسيم", "هواء", "غيوم"], 0.5, 0.45),
    "time": (["عمر", "عمري", "سنين", "ايام", "وقت", "لحظة", "دهر", "طال", "ساعة"], -0.1, 0.3),
    "voice": (["صوت", "صوتك", "نغم", "لحن", "غناء", "همس", "كلام", "اسمع", "قصيدة"], 0.4, 0.4),
}

STOPWORDS = {normalize(w) for w in "في من على عن الى إلى إن أن لا لم لن ما يا و ثم أو هذا هذه ذلك التي الذي كل قد لي لك له مع أنا انت أنت هو هي نحن كان رغم عند حتى بين".split()}

_INDEX: dict[str, str] = {}
for _theme, (_words, _, _) in LEXICON.items():
    for _w in _words:
        _INDEX.setdefault(stem(_w), _theme)
        _INDEX.setdefault(normalize(_w), _theme)


def word_theme(w: str) -> str | None:
    n = normalize(w)
    if n in STOPWORDS:
        return None
    return _INDEX.get(n) or _INDEX.get(stem(w))


def analyse_line(line: str) -> dict:
    toks = words(line)
    hits = [(i, word_theme(t)) for i, t in enumerate(toks)]
    themes: dict[str, float] = {}
    for _, th in hits:
        if th:
            themes[th] = themes.get(th, 0) + 1.0
    total = sum(themes.values()) or 1.0
    themes = {k: round(v / total, 3) for k, v in sorted(themes.items(), key=lambda kv: -kv[1])}
    val = sum(LEXICON[k][1] * w for k, w in themes.items()) if themes else 0.0
    aro = sum(LEXICON[k][2] * w for k, w in themes.items()) if themes else 0.4
    # semantic weight per word: themed words carry meaning; stopwords carry none
    weight = []
    for i, t in enumerate(toks):
        n = normalize(t)
        if n in STOPWORDS:
            weight.append(0.1)
        elif hits[i][1]:
            weight.append(1.0)
        else:
            weight.append(0.35 + min(len(n), 7) / 20)
    return {"themes": themes, "valence": round(val, 3), "arousal": round(aro, 3), "word_weight": weight,
            "word_theme": [h for _, h in hits]}
