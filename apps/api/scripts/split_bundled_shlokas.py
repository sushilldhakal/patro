"""Split shlokas that carry several numbered verses in one entry.

- Griha Pravesh Vidhi 7.2 runs nine abhisheka verses (``… ॥ १ ॥ … ॥ ९ ॥``).
- Brahma Purana 65.49 runs the eight-stanza "jaya jaya" stuti, each stanza
  closed by its number; the ``८`` closing the last one leaked onto 65.50.

Each verse becomes its own shloka labelled ``7.2.1``, ``49.1`` and so on.
``verse_number`` stays the same, so later shlokas keep their numbers and links.
Maitrayani has its own script (split_maitrayani_subverses.py) because its
meanings have to be cut too.

    python scripts/split_bundled_shlokas.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "data/documents_source"

DEVA_DIGITS = "०१२३४५६७८९"


def deva(n: int) -> str:
    return "".join(DEVA_DIGITS[int(d)] for d in str(n))


def by_closing_marks(text: str, count: int) -> list[str]:
    """Verses that end in ``॥ N ॥``; the mark is replaced by a plain ``॥``."""
    parts = re.split(r"\s*॥\s*[०-९]+\s*॥\s*", text.strip())
    parts = [p.strip() for p in parts if p.strip()]
    if len(parts) != count:
        raise ValueError(f"expected {count} verses, found {len(parts)}")
    return [p + " ॥" for p in parts]


def by_trailing_numbers(text: str, count: int, digits) -> list[str]:
    """Stanzas each followed by their number; the last one may have lost it."""
    parts = re.split(r"\s+[" + ("०-९" if digits is deva else "0-9") + r"]+(?=\s|$)", text.strip())
    parts = [p.strip() for p in parts if p.strip()]
    if len(parts) != count:
        raise ValueError(f"expected {count} stanzas, found {len(parts)}")
    return parts


def split_rows(shloka: dict, prefix: str, sanskrit: list[str], roman: list[str] | None) -> list[dict]:
    rows = []
    for n, sa in enumerate(sanskrit, start=1):
        row = {k: v for k, v in shloka.items() if k not in ("commentaries",)} if n == 1 else {
            "verse_number": shloka["verse_number"],
        }
        row["verse_label"] = f"{prefix}.{n}"
        row["sanskrit"] = sa
        if roman is not None:
            row["transliteration"] = roman[n - 1]
        if "audio_file" in shloka:
            row["audio_file"] = None
        rows.append(row)
    if "commentaries" in shloka:
        rows[0]["commentaries"] = shloka["commentaries"]
    return rows


def rewrite(slug: str, edit) -> None:
    path = SRC / f"{slug}.json"
    doc = json.loads(path.read_text(encoding="utf-8"))
    if edit(doc):
        path.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def chapter(doc: dict, number: int) -> dict:
    return next(c for c in doc["chapters"] if c["number"] == number)


def griha_pravesh(doc: dict) -> bool:
    ch = chapter(doc, 7)
    if any(s.get("verse_label") == "7.2.1" for s in ch["shlokas"]):
        return False
    i = next(i for i, s in enumerate(ch["shlokas"]) if s.get("verse_label") == "7.2")
    s = ch["shlokas"][i]
    ch["shlokas"][i:i + 1] = split_rows(s, "7.2", by_closing_marks(s["sanskrit"], 9), None)
    print("griha-pravesh-vidhi 7.2: split into 9 shlokas")
    return True


def brahma_purana(doc: dict) -> bool:
    ch = chapter(doc, 65)
    if any(s.get("verse_label") == "49.1" for s in ch["shlokas"]):
        return False
    i = next(i for i, s in enumerate(ch["shlokas"]) if s.get("verse_label") == "49")
    s = ch["shlokas"][i]
    sa = by_trailing_numbers(s["sanskrit"], 8, deva)
    tr = by_trailing_numbers(s["transliteration"], 8, str) if s.get("transliteration") else None
    ch["shlokas"][i:i + 1] = split_rows(s, "49", sa, tr)
    nxt = ch["shlokas"][i + 8]
    nxt["sanskrit"] = re.sub(r"^[०-९]+\s+", "", nxt["sanskrit"])
    if nxt.get("transliteration"):
        nxt["transliteration"] = re.sub(r"^\d+\s+", "", nxt["transliteration"])
    print("brahma-purana 65.49: split into 8 shlokas")
    return True


def main() -> None:
    rewrite("griha-pravesh-vidhi", griha_pravesh)
    rewrite("brahma-purana", brahma_purana)


if __name__ == "__main__":
    main()
