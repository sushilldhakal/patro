"""Reseed single documents in documents.db from documents_source/<slug>.json.

    python3 apps/api/scripts/reseed_document.py <documents.db> <documents_source dir> <slug>...

For a new document, or one whose verses no longer line up (scripts/sync-document-text.mjs
refuses it). Only these slugs' rows are replaced, so every other document keeps its verse ids;
the reseeded ones get new ids. Back up first (scripts/publish-documents.sh does).
"""

from __future__ import annotations

import json
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from services.scripture.documents_db import _migrate_added_columns, _seed_from_manifest  # noqa: E402
from services.scripture.shloka_sources import fill_sources  # noqa: E402


def main() -> None:
    if len(sys.argv) < 4:
        raise SystemExit("usage: reseed_document.py <documents.db> <documents_source dir> <slug>...")
    db_path, source_dir, *slugs = sys.argv[1:]
    conn = sqlite3.connect(db_path, timeout=30)
    conn.row_factory = sqlite3.Row
    with conn:
        _migrate_added_columns(conn)
        for slug in slugs:
            manifest = json.loads((Path(source_dir) / f"{slug}.json").read_text(encoding="utf-8"))
            if manifest.get("slug") != slug:
                raise SystemExit(f"{slug}.json names slug {manifest.get('slug')!r}")
            _seed_from_manifest(conn, manifest)
            print(f"{slug}: reseeded")
        fill_sources(conn)
    conn.close()


if __name__ == "__main__":
    main()
