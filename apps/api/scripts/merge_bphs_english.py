#!/usr/bin/env python3
"""Merge English translation from hora-sastra.txt into brihat-parashara-hora-shastra.json.

    python3 apps/api/scripts/merge_bphs_english.py [path/to/hora-sastra.txt]

Default source: ../../../../hora-sastra.txt (repo sibling) or ./hora-sastra.txt.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOC_PATH = ROOT / "data/documents_source/brihat-parashara-hora-shastra.json"

heading_re = re.compile(r"(?m)^(?:[*\u00a2\u00b0]?\s*)?Ch\.\s*(\d+)\.\s+([A-Za-z].+?)\s*$")
marker_re = re.compile(r"(?m)^(\d{1,3})(?:-(\d{1,3}))?[^A-Za-z\n]{1,12}(?=[\"“‘A-Z])")

OCR_FIXES = (
    ("Stirya", "Surya"), ("Strya", "Surya"), ("Siirya", "Surya"), ("Sirya", "Surya"),
    ("Candr", "Chandra"), ("ParaSar", "Parashar"), ("Parasar", "Parashar"),
    ("Sr1 ", "Sri "), ("RAsi", "Rasi"), ("R&Si", "Rasi"), ("R&asi", "Rasi"),
    ("R4si", "Rasi"), ("AnSas", "Amsas"), ("Ans ", "Amsa "),
    ("Karakans", "Karakamsa"), ("Karakané", "Karakamsa"), ("Karakansg", "Karakamsa"),
    ("Navans", "Navamsa"), ("Navané", "Navamsa"), ("Multrikon", "Moolatrikona"),
    ("Pariatans", "Parijatamsa"), ("Uttamans", "Uttamamsa"), ("Gopurans", "Gopuramsa"),
    ("Simhasanans", "Simhasanamsa"), ("Paravatans", "Paravatamsa"),
    ("Devalokans", "Devalokamsa"), ("Brahmalokans", "Brahmalokamsa"),
    ("Iravatans", "Iravatamsa"), ("AshtakaVarg", "Ashtaka Varga"),
)


def clean(s: str) -> str:
    s = s.replace("\u00a0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n+", " ", s)
    s = re.sub(r" +", " ", s).strip()
    for a, b in OCR_FIXES:
        s = s.replace(a, b)
    return s


def looks_like_name_list(following: str) -> bool:
    head = following[:120]
    return bool(re.search(r"^[A-Za-z][A-Za-z`\'-]{0,24},\s*\d{1,2}[^A-Za-z\n]{1,6}[A-Za-z]", head))


def normalize_b(a: int, b_raw: str | None, max_verse: int) -> int:
    if not b_raw:
        return a
    b = int(b_raw)
    if b <= max_verse:
        return max(b, a)
    # OCR fractions: 15-164 → 15-16½, 26-267 → 26-26½
    for width in range(len(str(max_verse)), 0, -1):
        if len(b_raw) > width:
            trial = int(b_raw[:width])
            if a <= trial <= max_verse:
                return trial
    return max_verse


def parse_source(text: str) -> dict[int, str]:
    first = text.find("Ch. 1. The Creation")
    start = text.find("Ch. 1. The Creation", first + 1)
    body = text[start if start > 0 else first :]
    heads: list[re.Match[str]] = []
    seen: set[int] = set()
    for m in heading_re.finditer(body):
        n = int(m.group(1))
        title = m.group(2).strip()
        if n in seen or len(title) > 80 or title.lower().startswith("the drishtis"):
            continue
        seen.add(n)
        heads.append(m)
    out: dict[int, str] = {}
    for i, m in enumerate(heads):
        n = int(m.group(1))
        end = heads[i + 1].start() if i + 1 < len(heads) else len(body)
        out[n] = body[m.end() : end]
    return out


def parse_chapter(chunk: str, max_verse: int):
    mangala = None
    first = marker_re.search(chunk)
    if first and first.start() > 0:
        pre = clean(chunk[: first.start()])
        if pre and len(pre) > 30:
            mangala = pre
    cands = []
    for m in marker_re.finditer(chunk):
        a = int(m.group(1))
        b = normalize_b(a, m.group(2), max_verse)
        if a < 1 or a > max_verse or b < a:
            continue
        if looks_like_name_list(chunk[m.end() :]):
            continue
        cands.append((m.start(), m.end(), a, b))
    accepted = []
    expect = 1
    for start_i, end_i, a, b in cands:
        if a < expect:
            continue
        accepted.append((start_i, end_i, a, b))
        expect = b + 1
        if expect > max_verse:
            break
    blocks = []
    for i, (start_i, end_i, a, b) in enumerate(accepted):
        stop = accepted[i + 1][0] if i + 1 < len(accepted) else len(chunk)
        t = clean(chunk[end_i:stop])
        if t:
            blocks.append((a, b, t))
    return mangala, blocks


def merge(doc: dict, chapters_en: dict[int, str]) -> dict:
    filled = missing = mangala_n = 0
    missing_by_ch: dict[int, list[int]] = {}
    for ch in doc["chapters"]:
        n = ch["number"]
        maxv = max((s["verse_number"] for s in ch["shlokas"]), default=0)
        by_num = {s["verse_number"]: s for s in ch["shlokas"]}
        for s in ch["shlokas"]:
            s["meaning_en"] = None
        if n not in chapters_en:
            miss = [s["verse_number"] for s in ch["shlokas"] if s["verse_number"] > 0]
            missing += len(miss)
            if miss:
                missing_by_ch[n] = miss
            continue
        mang, blocks = parse_chapter(chapters_en[n], maxv)
        if mang and 0 in by_num:
            by_num[0]["meaning_en"] = mang
            mangala_n += 1
        covered: set[int] = set()
        for a, b, t in blocks:
            eng = t if a == b else f"Verses {a}–{b}. {t}"
            for v in range(a, b + 1):
                if v in by_num:
                    by_num[v]["meaning_en"] = eng
                    covered.add(v)
        json_vs = {vn for vn in by_num if vn > 0}
        miss = sorted(json_vs - covered)
        filled += len(covered & json_vs)
        missing += len(miss)
        if miss:
            missing_by_ch[n] = miss

    doc["description_en"] = (
        "Maharshi Parashara's hora shastra. The Sanskrit verses of the 97-chapter recension, "
        "with English translation where available. The Sudha commentary is not included."
    )
    doc["description_ne"] = (
        "महर्षि पराशरको होराशास्त्र। ९७ अध्यायका संस्कृत श्लोक, उपलब्ध अङ्ग्रेजी अनुवादसहित। "
        "सुधा टीका अहिले राखिएको छैन।"
    )
    doc["source_en"] = (
        "Brihat Parashara Hora Shastra, the 97-chapter recension. Sanskrit: Sanskrit Documents "
        "(sanskritdocuments.org). English: classical translation (Santhanam et al. tradition); "
        "chapters 87–97 are incomplete in the source text used here."
    )
    doc["source_ne"] = (
        "बृहत्पाराशरहोराशास्त्रम्, ९७ अध्यायको पाठ। संस्कृत: Sanskrit Documents। "
        "अङ्ग्रेजी: परम्परागत अनुवाद; अध्याय ८७–९७ स्रोतमा अपूर्ण।"
    )
    doc["subtitle_en"] = "97 chapters · 3933 verses · Sanskrit & English"
    doc["subtitle_ne"] = "९७ अध्याय · 3933 श्लोक · संस्कृत र अङ्ग्रेजी"
    return {"filled": filled, "missing": missing, "mangala": mangala_n, "missing_by_ch": missing_by_ch}


def main() -> None:
    candidates = []
    if len(sys.argv) > 1:
        candidates.append(Path(sys.argv[1]))
    candidates.extend(
        [
            ROOT.parents[1] / "hora-sastra.txt",  # calender-patro/hora-sastra.txt
            ROOT / "hora-sastra.txt",
            Path.cwd() / "hora-sastra.txt",
        ]
    )
    src = next((p for p in candidates if p.is_file()), None)
    if src is None:
        raise SystemExit("hora-sastra.txt not found; pass its path as the first argument")

    chapters_en = parse_source(src.read_text(encoding="utf-8", errors="replace"))
    doc = json.loads(DOC_PATH.read_text(encoding="utf-8"))
    stats = merge(doc, chapters_en)
    DOC_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    core = sum(len(v) for k, v in stats["missing_by_ch"].items() if k <= 86)
    print(f"wrote {DOC_PATH}")
    print(f"filled={stats['filled']} missing={stats['missing']} (of which {core} in ch.1–86; rest mostly ch.87–97)")
    print(f"mangala={stats['mangala']} english_chapters={len(chapters_en)}")
    for n, miss in sorted(stats["missing_by_ch"].items()):
        if n <= 86:
            print(f"  ch{n}: missing {miss}")


if __name__ == "__main__":
    main()
