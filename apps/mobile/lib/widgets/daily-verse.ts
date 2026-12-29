import { useEffect, useState } from "react";
import type { DocumentDetail, Shloka } from "@vedic-patro/api-client";
import { formatDigits } from "@vedic-patro/domain/calendar/bs-calendar";
import { fetchDocumentChapterPage, fetchDocumentDetail } from "@/lib/documents/api";
import type { WidgetVerse } from "@/widgets/today-widget-props";

/** What the verse widget prints: the verse itself (Sanskrit) or its meaning in the reader's language. */
export const VERSE_TEXTS = ["verse", "meaning"] as const;
export type VerseText = (typeof VERSE_TEXTS)[number];

const details = new Map<string, Promise<DocumentDetail>>();
/** A paged chapter's verses read so far from its start, and the cursor for the rest (null: all read). */
const chapters = new Map<string, { verses: Shloka[]; next: number | null | undefined }>();

/** The chapter's verse at `offset`, read in pages of 100 from the chapter's start (kept for the session). */
async function chapterVerse(slug: string, chapter: number, offset: number): Promise<Shloka | null> {
  const key = `${slug}/${chapter}`;
  let got = chapters.get(key) ?? { verses: [], next: undefined };
  while (got.verses.length <= offset && got.next !== null) {
    const page = await fetchDocumentChapterPage(slug, chapter, { cursor: got.next ?? undefined, limit: 100 });
    // An API from before paging answers with the whole chapter.
    const list = page.verses ?? page.chapter.shlokas ?? [];
    got = { verses: [...got.verses, ...list], next: page.verses && list.length ? page.next_cursor : null };
  }
  chapters.set(key, got);
  return got.verses[offset] ?? null;
}

/** The document's verse at `index` (0-based, reading order across chapters). */
async function verseAt(doc: DocumentDetail, index: number): Promise<Shloka | null> {
  let i = index;
  for (const ch of doc.chapters) {
    const n = ch.shlokas?.length ?? ch.shloka_count ?? 0;
    if (i >= n) {
      i -= n;
      continue;
    }
    if (ch.shlokas) return ch.shlokas[i] ?? null;
    return ch.number == null ? null : chapterVerse(doc.slug, ch.number, i);
  }
  return null;
}

const count = (doc: DocumentDetail) => doc.chapters.reduce((n, ch) => n + (ch.shlokas?.length ?? ch.shloka_count ?? 0), 0);
const tidy = (s: string) => s.replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

/** Which verse a day gets: the first on the day the document was picked, the next each day after, from the top
 *  again after the last. `from` and `day` are ISO dates. */
function verseIndex(from: string, day: string, total: number): number {
  if (total <= 0) return 0;
  const days = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
  // Before `from` (picked in another time zone a day ahead): the first verse.
  return Number.isFinite(days) && days > 0 ? days % total : 0;
}

/**
 * The verses of `days` days from `day` on (today, tomorrow…): "भगवद्गीता ४.११" and the verse or its meaning (the
 * verse itself where the meaning is missing). Throws when the document cannot be read (offline, removed).
 */
export async function dailyVerses(slug: string, from: string, day: string, text: VerseText, lang: "ne" | "en", days = 2): Promise<WidgetVerse[]> {
  let detail = details.get(slug);
  if (!detail) {
    detail = fetchDocumentDetail(slug);
    details.set(slug, detail);
    detail.catch(() => details.delete(slug));
  }
  const doc = await detail;
  const total = count(doc);
  const name = (lang === "en" ? doc.title_en : doc.title_ne) || doc.title_sa;
  const first = verseIndex(from, day, total);
  const out: WidgetVerse[] = [];
  for (let k = 0; k < days; k += 1) {
    const v = await verseAt(doc, (first + k) % Math.max(total, 1));
    if (!v) break;
    const meaning = lang === "en" ? v.meaning_en || v.meaning_ne : v.meaning_ne || v.meaning_en;
    out.push({ title: `${name} ${formatDigits(v.verse_label, lang)}`, text: tidy(text === "meaning" && meaning ? meaning : v.sanskrit), label: formatDigits(v.verse_label, lang) });
  }
  return out;
}

/** Today's verse for the editor's preview; null while it loads, or when none is picked or it cannot be read. */
export function useDailyVerse(slug: string | null, from: string, day: string, text: VerseText, lang: "ne" | "en"): WidgetVerse | null {
  const [verse, setVerse] = useState<WidgetVerse | null>(null);
  useEffect(() => {
    let live = true;
    setVerse(null);
    if (slug)
      dailyVerses(slug, from, day, text, lang, 1)
        .then((v) => live && setVerse(v[0] ?? null))
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [slug, from, day, text, lang]);
  return verse;
}
