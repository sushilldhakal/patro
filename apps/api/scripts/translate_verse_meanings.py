#!/usr/bin/env python3
"""Write ``meaning_en`` and ``meaning_ne`` for each verse of a library document, from its Sanskrit.

    python3 scripts/translate_verse_meanings.py isavasya-upanishad           # translate, then apply
    python3 scripts/translate_verse_meanings.py isavasya-upanishad --dry-run # show cost estimate only

Uses OpenRouter (OPENROUTER_API_KEY in apps/api/.env). Answers are kept in
``data/meanings_progress/<slug>.jsonl``, so a stopped run carries on and
verses that already have both meanings are skipped.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
URL = "https://openrouter.ai/api/v1/chat/completions"
MODEL = "anthropic/claude-haiku-5.5"  # got Sanskrit right where DeepSeek did not (Surya run)

SYSTEM = """You are a Sanskrit scholar writing the meaning of one verse for a Hindu scripture reader app.
Give the verse's meaning faithfully: first a plain translation, then one or two sentences on what it teaches,
in the traditional (Vedantic) reading. No headings, no markdown, no transliteration, no verse numbers.
Write the English in clear modern English. Write the Nepali in natural, standard Nepali (Devanagari), not Hindi.
Keep names and key Sanskrit terms (Brahman, Atman, karma) as they are.
Reply with only a JSON object: {"en": "...", "ne": "..."}"""


def load_key() -> str:
    for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip().strip("\"'")
    sys.exit("OPENROUTER_API_KEY is missing from apps/api/.env")


def ask(key: str, doc_title: str, label: str, sanskrit: str) -> dict[str, str]:
    body = {
        "model": MODEL,
        "temperature": 0.2,
        "max_tokens": 1500,
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": f"{doc_title}, verse {label}:\n{sanskrit}"},
        ],
    }
    req = urllib.request.Request(
        URL,
        data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json", "X-Title": "vedic-patro"},
    )
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                text = json.load(r)["choices"][0]["message"]["content"].strip()
            text = text.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
            out = json.loads(text)
            en, ne = out["en"].strip(), out["ne"].strip()
            dev = sum("ऀ" <= c <= "ॿ" for c in ne) / max(1, sum(c.isalpha() for c in ne))
            if len(en) < 20 or dev < 0.8:
                raise ValueError(f"bad answer: {text[:120]}")
            return {"en": en, "ne": ne}
        except urllib.error.HTTPError as e:
            if e.code == 402:
                sys.exit("OpenRouter credits ran out; rerun after topping up, progress is kept")
            err = f"HTTP {e.code}"
        except (ValueError, KeyError, json.JSONDecodeError, urllib.error.URLError, TimeoutError) as e:
            err = str(e)
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"{label}: {err}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--workers", type=int, default=4)
    args = ap.parse_args()

    path = ROOT / "data/documents_source" / f"{args.slug}.json"
    progress = ROOT / "data/meanings_progress" / f"{args.slug}.jsonl"
    doc = json.loads(path.read_text(encoding="utf-8"))
    done = {}
    if progress.exists():
        done = {r["label"]: r for r in map(json.loads, progress.read_text(encoding="utf-8").splitlines()) if r}
    shlokas = [s for c in doc["chapters"] for s in c["shlokas"] if (s.get("sanskrit") or "").strip()]
    todo = [s for s in shlokas if s["verse_label"] not in done and not (s.get("meaning_en") and s.get("meaning_ne"))]

    chars = sum(len(s["sanskrit"]) for s in todo)
    # ~1 token per 1.5 Devanagari chars in, ~600 tokens out per verse; Haiku 5.5 = $0.10 / $0.50 per M.
    print(f"{len(todo)} of {len(shlokas)} verses to do, est. ${(chars / 1.5 + 400 * len(todo)) * 1e-7 + 600 * len(todo) * 5e-7:.3f}")
    if args.dry_run:
        return

    key = load_key()
    progress.parent.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(args.workers) as pool, progress.open("a", encoding="utf-8") as fh:
        jobs = {s["verse_label"]: pool.submit(ask, key, doc["title_en"], s["verse_label"], s["sanskrit"]) for s in todo}
        for label, job in jobs.items():
            row = {"label": label, **job.result()}
            done[label] = row
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
            fh.flush()
            print("ok", label)

    applied = 0
    for s in shlokas:
        row = done.get(s["verse_label"])
        if row and not (s.get("meaning_en") and s.get("meaning_ne")):
            s["meaning_en"], s["meaning_ne"] = row["en"], row["ne"]
            applied += 1
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    tmp.replace(path)
    print(f"applied {applied} meanings to {path.name}")


if __name__ == "__main__":
    main()
