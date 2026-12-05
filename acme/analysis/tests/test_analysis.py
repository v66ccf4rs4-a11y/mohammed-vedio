import json, subprocess, sys
from pathlib import Path
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from acme_analysis import arabic, semantics, align  # noqa: E402

FIX = Path(__file__).parent / "fixtures"


def test_normalize_unifies_forms():
    assert arabic.normalize("أَحِبُّكِ") == arabic.normalize("احبك")
    assert arabic.normalize("الذكرى") == "الذكري"


def test_kashida_never_after_non_joining_letter():
    w = "المسافات"
    for i in arabic.kashida_slots(w):
        assert w[i] not in arabic.NON_JOINING
        assert i < len(w) - 1
    assert arabic.kashida_slots("ورد") == []  # و ر د never join forward


def test_semantics_finds_meaning_through_clitics():
    s = semantics.analyse_line("وصوتك نور يضيء لي الدرب")
    assert "light" in s["themes"] and "voice" in s["themes"]
    assert semantics.word_theme("والقمر") == "moon"
    assert semantics.word_theme("في") is None


def test_match_tolerates_whisper_spelling():
    heard = [{"w": w, "start": i, "end": i + 1, "p": 1} for i, w in enumerate(["يا", "ليلي", "طال", "السهر"])]
    assert align.match(["يا", "ليل", "طال", "السهر"], heard) == [0, 1, 2, 3]


def test_word_never_starts_inside_a_pause():
    segs = [[2.0, 5.9], [6.7, 10.3]]
    assert align.clamp_to_voice([5.95, 7.4], segs) == [6.7, 7.4]   # whisper's early start
    assert align.clamp_to_voice([0.0, 2.5], segs) == [2.0, 2.5]    # leading silence
    assert align.clamp_to_voice([9.9, 12.0], segs) == [9.9, 10.3]  # runs into the outro


def test_vad_only_alignment_without_whisper():
    vad = {"segments": [[1.0, 3.0], [4.0, 6.0]], "onsets": [], "pauses": [[3.0, 4.0]]}
    out = align.align("كلمة اولى\nكلمة ثانية", [], vad)
    assert [l["source"] for l in out["lines"]] == ["vad", "vad"]
    assert out["lines"][1]["start"] == pytest.approx(4.0)


@pytest.mark.slow
def test_full_pipeline_on_fixture(tmp_path):
    subprocess.run([sys.executable, "-m", "acme_analysis.cli", str(FIX / "test_song.wav"), str(FIX / "lyrics.txt"), str(tmp_path)],
                   check=True, cwd=Path(__file__).resolve().parents[1], capture_output=True)
    a = json.loads((tmp_path / "analysis.json").read_text())
    truth = json.loads((FIX / "truth.json").read_text())
    for line, t in zip(a["lines"], truth):
        assert abs(line["start"] - t["start"]) < 0.25, (line["text"], line["start"], t["start"])
        assert abs(line["end"] - t["end"]) < 0.25
    kinds = {s["kind"] for s in a["sections"]}
    assert "climax" in kinds  # fixture lifts at 19.5 s
    assert len(a["curves"]["energy"]) == int(a["duration"] * a["curves_hz"])
