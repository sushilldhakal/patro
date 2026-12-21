#!/usr/bin/env python3
"""Write Brihat Jataka's Nepali meanings and worked chart examples into documents_source/brihat-jataka.json.

    python3 apps/api/scripts/apply_brihat_jataka_meanings.py <dir with out_chNN.json>

Each out_chNN.json maps a verse label to {"ne": meaning, "example": null | {"en", "ne"}} (written by
Haiku from the 1912 English, checked before applying). The example becomes a commentaries entry
{"key": "example", "ne", "en", "chart"} like BPHS, the chart read from the English by bphs_example_chart.
An entry may also carry "en": a new English meaning, used where the 1912 English is not a translation of
that verse (11.3-11.16 print the translator's raja-yoga case list instead). Sanskrit and transliteration never change.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from bphs_example_chart import chart_from

DOC = Path(__file__).resolve().parents[1] / "data/documents_source/brihat-jataka.json"


def devanagari_share(s: str) -> float:
    letters = [c for c in s if c.isalpha()]
    return sum("ऀ" <= c <= "ॿ" for c in letters) / max(1, len(letters))


def main(out_dir: str) -> None:
    doc = json.loads(DOC.read_text(encoding="utf-8"))
    meanings = examples = charts = 0
    for ch in doc["chapters"]:
        path = Path(out_dir) / f"out_ch{ch['number']:02d}.json"
        if not path.exists():
            print(f"ch {ch['number']}: no {path.name}, skipped")
            continue
        out = json.loads(path.read_text(encoding="utf-8"))
        for s in ch["shlokas"]:
            got = out.get(s["verse_label"])
            if not got:
                raise SystemExit(f"{s['verse_label']}: missing")
            ne = got["ne"].strip()
            assert len(ne) > 20 and devanagari_share(ne) > 0.85, f"{s['verse_label']}: Nepali looks wrong: {ne[:80]}"
            s["meaning_ne"] = ne
            if got.get("en"):
                s["meaning_en"] = got["en"].strip()
            meanings += 1
            rest = [c for c in s.get("commentaries") or [] if c["key"] != "example"]
            ex = got.get("example")
            if ex and ex.get("en") and ex.get("ne"):
                chart = chart_from(ex["en"])
                rest.append({"key": "example", "ne": ex["ne"].strip(), "en": ex["en"].strip(), "chart": chart})
                examples += 1
                charts += chart is not None
            if rest:
                s["commentaries"] = rest
            else:
                s.pop("commentaries", None)
    if meanings:
        doc["subtitle_ne"] = doc["subtitle_ne"].replace("संस्कृत र अङ्ग्रेजी", "संस्कृत, नेपाली र अङ्ग्रेजी")
        doc["subtitle_en"] = doc["subtitle_en"].replace("Sanskrit & English", "Sanskrit, Nepali & English")
    DOC.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{meanings} Nepali meanings, {examples} examples, {charts} with a chart")


if __name__ == "__main__":
    main(sys.argv[1])
