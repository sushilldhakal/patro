#!/usr/bin/env python3
"""Build documents_source/brihat-jataka.json from the scraped brihat-jataka-sanskrit.json.

    python3 apps/api/scripts/ingest_brihat_jataka.py ../brihat-jataka-sanskrit.json

Sanskrit + IAST per verse, English from Swami Vijnanananda's 1912 translation (public domain).
No Nepali meanings yet.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "data/documents_source/brihat-jataka.json"

# Sanskrit chapter names of the Brihajjataka, in order.
CHAPTERS_SA = [
    "राशिप्रभेदाध्यायः", "ग्रहयोनिप्रभेदाध्यायः", "वियोनिजन्माध्यायः", "निषेकाध्यायः", "जन्मविध्यध्यायः",
    "अरिष्टाध्यायः", "आयुर्दायाध्यायः", "दशान्तर्दशाध्यायः", "अष्टकवर्गाध्यायः", "कर्माजीवाध्यायः",
    "राजयोगाध्यायः", "नाभसयोगाध्यायः", "चन्द्रयोगाध्यायः", "द्विग्रहयोगाध्यायः", "प्रव्रज्यायोगाध्यायः",
    "नक्षत्रफलाध्यायः", "चन्द्रराशिशीलाध्यायः", "राशिशीलाध्यायः", "दृष्टिफलाध्यायः", "भावफलाध्यायः",
    "आश्रययोगाध्यायः", "प्रकीर्णकाध्यायः", "अनिष्टाध्यायः", "स्त्रीजातकाध्यायः", "निर्याणाध्यायः",
    "नष्टजातकाध्यायः", "द्रेष्काणस्वरूपाध्यायः",
]
DEV = str.maketrans("0123456789", "०१२३४५६७८९")
END_NUM = re.compile(r"\s*॥\s*[०-९0-9]+\s*॥\s*$")


def main(src: str) -> None:
    raw = json.loads(Path(src).read_text(encoding="utf-8"))
    assert len(raw["chapters"]) == len(CHAPTERS_SA), "chapter count changed"
    chapters = []
    for n, (ch, sa) in enumerate(zip(raw["chapters"], CHAPTERS_SA), 1):
        shlokas = []
        for v in ch["verses"]:
            c, num = v["id"].split(".")
            assert int(c) == n, v["id"]
            shlokas.append({
                "verse_number": int(num),
                "verse_label": v["id"],
                "sanskrit": "\n".join(END_NUM.sub("", line).rstrip() for line in v["sanskrit"].split("\n")),
                "transliteration": v["iast"],
                "meaning_en": re.sub(r"\s+([;,.:])", r"\1", v["english"]).strip(),
                "audio_file": None,
            })
        chapters.append({"number": n, "title_sa": sa, "title_ne": sa,
                         "title_en": ch["title"].split(" - ", 1)[1], "shlokas": shlokas})
    total = sum(len(c["shlokas"]) for c in chapters)
    doc = {
        "slug": "brihat-jataka", "order_index": 117, "category": "shastra", "subcategory": "hora",
        "title_sa": "बृहज्जातकम्", "title_ne": "बृहज्जातक", "title_en": "Brihat Jataka",
        "subtitle_ne": f"{str(len(chapters)).translate(DEV)} अध्याय · {str(total).translate(DEV)} श्लोक · संस्कृत र अङ्ग्रेजी",
        "subtitle_en": f"{len(chapters)} chapters · {total} verses · Sanskrit & English",
        "description_ne": "आचार्य वराहमिहिरको होराग्रन्थ: राशि, ग्रह, आयु, दशा, अष्टकवर्ग, योग र भावफल। संस्कृत श्लोक, अङ्ग्रेजी अनुवादसहित।",
        "description_en": "Varahamihira's classic of hora: signs, grahas, longevity, dashas, ashtakavarga, yogas and house results. Sanskrit verses with English translation.",
        "source_ne": "बृहज्जातकम्, आचार्य वराहमिहिर। अङ्ग्रेजी: स्वामी विज्ञानानन्द (१९१२)।",
        "source_en": "Brihajjatakam of Varahamihira. English: Swami Vijnanananda, The Brihajjatakam of Varaha Mihira, Allahabad, 1912.",
        "cover_image": "", "has_chapters": True, "inline_chapters": False,
        "chapters": chapters,
    }
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{OUT.name}: {len(chapters)} chapters, {total} verses")


if __name__ == "__main__":
    main(sys.argv[1])
