"""Arabic text helpers: normalization for matching, tokenization, kashida-safe positions."""
import re

TASHKEEL = re.compile(r"[ؐ-ًؚ-ٰٟۖ-ۭ]")
TATWEEL = "ـ"
# Letters that never connect to the following letter; kashida may not follow them.
NON_JOINING = set("اأإآٱدذرزوؤةءى")


def strip_marks(s: str) -> str:
    return TASHKEEL.sub("", s).replace(TATWEEL, "")


def normalize(s: str) -> str:
    """Matching form: no diacritics, unified alef/yaa/taa-marbuta/hamza seats."""
    s = strip_marks(s)
    s = re.sub("[أإآٱ]", "ا", s)
    s = s.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub(r"[^ء-ي0-9a-zA-Z ]", "", s).strip()


def words(line: str) -> list[str]:
    """Display tokens: split on whitespace, keep original spelling and diacritics."""
    return [w for w in line.split() if strip_marks(w)]


PREFIXES = ("وال", "بال", "فال", "كال", "لل", "ال", "و", "ف", "ب", "ل", "ك")
SUFFIXES = ("هما", "كما", "تين", "ات", "ون", "ين", "ها", "هم", "هن", "كم", "كن", "نا", "ني", "ك", "ه", "ي", "ت")


def stem(word: str) -> str:
    """Light stemmer: strip one clitic prefix and one suffix while >=3 letters remain."""
    w = normalize(word)
    for p in PREFIXES:
        if w.startswith(p) and len(w) - len(p) >= 3:
            w = w[len(p):]
            break
    for suf in SUFFIXES:
        if w.endswith(suf) and len(w) - len(suf) >= 3:
            w = w[: -len(suf)]
            break
    return w


def kashida_slots(word: str) -> list[int]:
    """Indices i (in the raw word) after which a tatweel may be inserted without breaking shaping."""
    base = [i for i, c in enumerate(word) if not TASHKEEL.match(c)]
    slots = []
    for n, i in enumerate(base[:-1]):
        c, nxt = word[i], word[base[n + 1]]
        if c in NON_JOINING or c == TATWEEL or not ("ء" <= c <= "ي"):
            continue
        if nxt == "ء" or not ("ء" <= nxt <= "ي"):
            continue
        # slot goes after any diacritics that sit on c
        j = i
        while j + 1 < len(word) and TASHKEEL.match(word[j + 1]):
            j += 1
        slots.append(j)
    return slots
