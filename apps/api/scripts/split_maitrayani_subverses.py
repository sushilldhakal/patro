"""Split the two Maitrayani shlokas that carry numbered sub-verses.

6.34 and 7.11 each run a prose passage and then a string of numbered verses
(``१ … २ … ३ …``) as one shloka. On the page that is a wall of text, and the
chant renderer has nothing to break it on. Each sub-verse becomes its own
shloka labelled ``6.34.1``, ``7.11.1`` and so on — the form Katha and the other
Upanishads already use. ``verse_number`` stays the traditional number, so
links and everything after these two are unchanged.

6.34 closes with a prose sentence after its eleventh verse; it stays with
6.34.11 rather than inventing a twelfth.

    python scripts/split_maitrayani_subverses.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "data/documents_source/maitrayani-upanishad.json"

DEVA_DIGITS = "०१२३४५६७८९"


def deva(n: int) -> str:
    return "".join(DEVA_DIGITS[int(d)] for d in str(n))


def split_numbered(text: str, count: int, digits) -> list[str]:
    """Cut ``text`` before each sub-verse number 1..count. Returns count + 1 parts."""
    parts, rest = [], text
    for n in range(1, count + 1):
        mark = re.search(rf"(?:(?<=\s)|^){re.escape(digits(n))}\s", rest)
        if not mark:
            raise ValueError(f"sub-verse {n} not found")
        parts.append(rest[: mark.start()])
        rest = rest[mark.end():]
    parts.append(rest)
    return [p.strip() for p in parts]


def split_at(text: str, anchors: list[str]) -> list[str]:
    """Cut ``text`` before each anchor, in order. Returns len(anchors) + 1 parts."""
    parts, rest = [], text
    for a in anchors:
        i = rest.find(a)
        if i < 0:
            raise ValueError(f"anchor not found: {a[:40]}")
        parts.append(rest[:i])
        rest = rest[i:]
    parts.append(rest)
    return [p.strip() for p in parts]


def tidy_verse(s: str) -> str:
    """Drop the closing shloka number a sub-verse inherited (``॥ ११ ॥``)."""
    s = re.sub(r"[।॥|]+\s*[०-९0-9]+\s*[।॥|]+\s*$", "॥", s.strip())
    s = re.sub(r"\s*।$", " ॥", s)
    return re.sub(r"\s*\n\s*", "\n", s).strip()


def tidy_roman(s: str) -> str:
    s = re.sub(r"\|+\s*\d+\s*\|+\s*$", "||", s.strip())
    return re.sub(r"(?<!\|)\|$", "||", s)


def strip_marks(s: str) -> str:
    return s.replace("«", "").replace("»", "").strip()


# English and Nepali meanings: where each sub-verse begins.
MEANING_6_34_EN = [
    "As fire, of fuel destitute,",
    "Becomes extinct in its own source, Because",
    "Saṃsāra is just one’s own thought;",
    "For by tranquillity (prasāda) of thought,",
    "As firmly as the thought of man",
    "The mind is said to be twofold:",
    "By making mind all motionless,",
    "So long the mind should be confined,",
    "With mind’s stains washed away",
    "In water, water; fire in fire;",
    "The mind, in truth, is for mankind",
]
MEANING_6_34_NE = [
    "«इन्धनविनाको आगो",
    "सत्य चाहने,",
    "चित्त नै संसार हो,",
    "चित्तको प्रसन्नताले",
    "विषयमा झैँ ब्रह्ममा",
    "मन दुई प्रकारको छ:",
    "आलस्य र विक्षेपरहित",
    "हृदयमा क्षय नहुँदासम्म",
    "समाधिले शुद्ध,",
    "जलमा जल,",
    "मन नै बन्धन र मोक्षको",
]


def split_shloka(shloka: dict, chapter: int, count: int, en_anchors, ne_anchors) -> list[dict]:
    verse = shloka["verse_number"]
    sa = split_numbered(shloka["sanskrit"], count, deva)
    tr = split_numbered(shloka["transliteration"], count, str)
    if en_anchors:
        en = split_at(shloka["meaning_en"], en_anchors)
        ne = split_at(shloka["meaning_ne"], ne_anchors)
    else:
        en = split_at(shloka["meaning_en"], [f"({n})" for n in range(1, count + 1)])
        ne = split_at(shloka["meaning_ne"], [f"«({deva(1)})"] + [f"({deva(n)})" for n in range(2, count + 1)])
        en = [en[0]] + [re.sub(r"^\(\d+\)\s*", "", p) for p in en[1:]]
        ne = [ne[0]] + [re.sub(r"^«?\([०-९]+\)\s*", "", p) for p in ne[1:]]

    rows = []
    head = dict(shloka)
    head.update(sanskrit=sa[0], transliteration=tr[0], meaning_en=en[0], meaning_ne=strip_marks(ne[0]))
    rows.append(head)
    for n in range(1, count + 1):
        rows.append({
            "verse_number": verse,
            "verse_label": f"{chapter}.{verse}.{n}",
            "sanskrit": tidy_verse(sa[n]),
            "transliteration": tidy_roman(tr[n]),
            "meaning_ne": strip_marks(ne[n]),
            "meaning_en": en[n].strip(),
            "audio_file": None,
        })
    return rows


def main() -> None:
    doc = json.loads(SRC.read_text(encoding="utf-8"))
    plan = {(6, 34): (11, MEANING_6_34_EN, MEANING_6_34_NE), (7, 11): (8, None, None)}
    for ch in doc["chapters"]:
        out = []
        labels = {str(s.get("verse_label")) for s in ch["shlokas"]}
        for s in ch["shlokas"]:
            key = (ch["number"], s["verse_number"])
            label = str(s.get("verse_label") or "")
            if key in plan and label.count(".") == 1 and f"{label}.1" not in labels:
                count, en, ne = plan[key]
                rows = split_shloka(s, ch["number"], count, en, ne)
                out.extend(rows)
                print(f"{label}: split into {len(rows)} shlokas")
            else:
                out.append(s)
        ch["shlokas"] = out
    SRC.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
