#!/usr/bin/env python3
"""Add a worked chart example ("Example in a chart") to Brihat Parashara Hora Shastra verses.

    python3 apps/api/scripts/bphs_examples.py [--chapters 4,24] [--workers 4] [--apply]

Each chapter goes to Haiku in batches of verses (with their meanings). Where a verse states a
rule that can be shown on a birth chart, the model writes a short example in English and
Nepali; narrative, salutation and name-list verses get none. Answers are cached in the
scratch file, so a rerun only asks for what is missing. --apply writes them into the source
JSON as a commentaries entry {"key": "example", "en", "ne"}; the reader shows it as a card.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from bphs_example_chart import chart_from

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "data/documents_source/brihat-parashara-hora-shastra.json"
CACHE = Path(os.environ.get("BPHS_EXAMPLES_CACHE", Path.home() / ".cache/patro/bphs_examples.json"))
URL = "https://openrouter.ai/api/v1/chat/completions"
MODEL = "anthropic/claude-haiku-5.5"
BATCH = 8

SYSTEM = """You write short, practical examples for verses of Brihat Parashara Hora Shastra in a Nepali jyotish app,
so a reader can see the verse's rule on a real birth chart.

For each verse you are given (label + meaning), decide whether its rule can be shown on a chart.
- YES (planet/sign/house/yoga/dasha/varga/strength/ashtakavarga/longevity/remedy-condition rules): write a concrete example.
  Pick a specific lagna and specific placements, count the houses aloud, name the lords, then say what the verse predicts
  for that person. 2-4 short sentences. Example style: "Say the lagna is Karka. Its 9th house is Meena, ruled by Guru.
  If Guru sits in the 10th (Mesha) with the 10th lord Mangal, the 9th and 10th lords are together: by this verse it is a
  raja yoga, so the person rises to authority, most of all in Guru's dasha."
  For a calculation verse (dasha years, varga division, special lagna, strengths), work one small sum with real numbers.
- NO (creation stories, incarnations, praise, salutations, chapter openings, Maitreya's questions, lists of names with no
  rule, rituals with nothing to show on a chart): null.

Hard rules (Parashari, whole-sign houses, count inclusively from the lagna or the given sign):
- Sign lords: Mesha Mangal, Vrisha Shukra, Mithuna Budha, Karka Chandra, Simha Surya, Kanya Budha, Tula Shukra,
  Vrischika Mangal, Dhanu Guru, Makara Shani, Kumbha Shani, Meena Guru.
- Exaltation/debilitation: Surya Mesha/Tula, Chandra Vrisha/Vrischika, Mangal Makara/Karka, Budha Kanya/Meena,
  Guru Karka/Makara, Shukra Meena/Kanya, Shani Tula/Mesha, Rahu Vrisha/Vrischika, Ketu Vrischika/Vrisha.
- Kendras 1,4,7,10; trikonas 1,5,9; dusthanas 6,8,12; upachayas 3,6,10,11. Full aspect on the 7th for all; Mangal also
  4th and 8th, Guru 5th and 9th, Shani 3rd and 10th.
- Vimshottari years: Ketu 7, Shukra 20, Surya 6, Chandra 10, Mangal 7, Rahu 18, Guru 16, Budha 17, Shani 19 (total 120).
- Do not count houses in your head: read them from the HOUSE TABLE below (the same table counts from a planet's sign).
- Never contradict the verse or add effects it does not state. Check every house count and lordship twice.
- No real people, no dates in the Gregorian calendar, no names of websites, books or authors.

Nepali: natural, standard Nepali in Devanagari (not Hindi: use छ, हो, र, गर्छ). Sign names मेष वृष मिथुन कर्कट सिंह कन्या तुला
वृश्चिक धनु मकर कुम्भ मीन; planets सूर्य चन्द्र मङ्गल बुध बृहस्पति शुक्र शनि राहु केतु; लग्न, भाव, भावेश, दशा. A nakshatra quarter is पद, never पाद.
Numbers in Nepali digits. The Nepali says the same as the English.

Reply with only a JSON object mapping each verse label to {"en": "...", "ne": "..."} or null.

HOUSE TABLE (house 1..12 counted from the sign on the left):
"""
SIGNS = ["Mesha", "Vrisha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"]
SYSTEM += "\n".join(
    f"from {s}: " + ", ".join(f"{h + 1} {SIGNS[(i + h) % 12]}" for h in range(12)) for i, s in enumerate(SIGNS)
)


def load_key() -> str:
    for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip().strip("\"'")
    sys.exit("OPENROUTER_API_KEY is missing from apps/api/.env")


def devanagari_share(s: str) -> float:
    letters = [c for c in s if c.isalpha()]
    return sum("ऀ" <= c <= "ॿ" for c in letters) / max(1, len(letters))


def ask(key: str, chapter: dict, batch: list[dict]) -> dict[str, dict | None]:
    verses = "\n\n".join(f"[{s['verse_label']}] {s['meaning_en'].strip()}" for s in batch)
    user = f"Chapter {chapter['number']}: {chapter['title_en']}\n\n{verses}"
    body = {
        "model": MODEL,
        "temperature": 0.2,
        "max_tokens": 12000,
        "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": user}],
    }
    req = urllib.request.Request(
        URL,
        data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json", "X-Title": "vedic-patro"},
    )
    err = "unknown"
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=240) as r:
                text = json.load(r)["choices"][0]["message"]["content"].strip()
            text = re.sub(r"^```(?:json)?|```$", "", text).strip()
            out = json.loads(text)
            result: dict[str, dict | None] = {}
            for s in batch:
                v = out.get(s["verse_label"])
                if v is None:
                    result[s["verse_label"]] = None
                    continue
                en, ne = v["en"].strip(), v["ne"].strip()
                if len(en) < 40 or len(ne) < 30 or devanagari_share(ne) < 0.8:
                    raise ValueError(f"bad example for {s['verse_label']}: {en[:80]}")
                result[s["verse_label"]] = {"en": en, "ne": ne}
            return result
        except urllib.error.HTTPError as e:
            if e.code == 402:
                sys.exit("OpenRouter credits ran out; rerun after topping up, progress is kept")
            err = f"HTTP {e.code}"
        except (ValueError, KeyError, TypeError, AttributeError, json.JSONDecodeError, urllib.error.URLError, TimeoutError) as e:
            err = str(e)
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"ch {chapter['number']}: {err}")


def group_ends(shlokas: list[dict]) -> list[dict]:
    """The last verse of each run sharing one meaning ("Verses 6-7"): the example goes there, once."""
    out = []
    for i, s in enumerate(shlokas):
        m = (s.get("meaning_en") or "").strip()
        nxt = (shlokas[i + 1].get("meaning_en") or "").strip() if i + 1 < len(shlokas) else None
        if m and m != nxt:
            out.append(s)
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--chapters", help="comma list of chapter numbers (default: all)")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--apply", action="store_true", help="write cached examples into the source JSON")
    args = ap.parse_args()

    doc = json.loads(DOC.read_text(encoding="utf-8"))
    wanted = {int(n) for n in args.chapters.split(",")} if args.chapters else None
    cache: dict[str, dict | None] = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}

    if not args.apply:
        key = load_key()
        jobs = []
        for ch in doc["chapters"]:
            if wanted and ch["number"] not in wanted:
                continue
            todo = [s for s in group_ends(ch["shlokas"]) if f"{ch['number']}|{s['verse_label']}" not in cache]
            jobs += [(ch, todo[i : i + BATCH]) for i in range(0, len(todo), BATCH)]
        print(f"{len(jobs)} batches to ask", flush=True)
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        with ThreadPoolExecutor(args.workers) as pool:
            futs = {pool.submit(ask, key, ch, b): ch for ch, b in jobs}
            for n, fut in enumerate(as_completed(futs), 1):
                ch = futs[fut]
                try:
                    for label, ex in fut.result().items():
                        cache[f"{ch['number']}|{label}"] = ex
                except RuntimeError as e:
                    print("FAILED", e, flush=True)
                    continue
                CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=0), encoding="utf-8")
                print(f"{n}/{len(jobs)}", flush=True)
        return

    added = charts = 0
    for ch in doc["chapters"]:
        ends = {id(s) for s in group_ends(ch["shlokas"])}
        for s in ch["shlokas"]:
            ex = cache.get(f"{ch['number']}|{s['verse_label']}") if id(s) in ends else None
            rest = [c for c in s.get("commentaries") or [] if c.get("key") != "example"]
            if ex:
                entry = {"key": "example", "ne": ex["ne"], "en": ex["en"]}
                chart = chart_from(ex["en"])
                if chart:
                    entry["chart"] = chart
                    charts += 1
                rest.append(entry)
                added += 1
            if rest:
                s["commentaries"] = rest
            else:
                s.pop("commentaries", None)
    DOC.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{added} verses carry an example, {charts} with a chart")


if __name__ == "__main__":
    main()
