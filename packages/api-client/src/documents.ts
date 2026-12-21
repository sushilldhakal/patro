/**
 * Documents (स्तोत्र / शास्त्र): Sanskrit scripture text, meanings and per-verse
 * audio, and the Veda mantra of the day. One client for both apps; requests go
 * through the app's transport (`get`), so the app's offline download answers
 * them too.
 */
import { get } from "./client";
import { ApiError, fetchWithDeadline } from "./http";
import { staticChapterPage, staticVedaDaily, staticVerseDetailPage } from "./static-data";
import type { DocumentCategoryId } from "@vedic-patro/domain/learn/document-categories";

/**
 * Scripture text and meanings don't change under a reader's feet — the backend
 * only re-seeds on a content edit + redeploy — so cached data stays fresh for
 * an hour.
 */
export const DOCUMENTS_STALE_TIME = 60 * 60 * 1000;

export type DocumentCategory = DocumentCategoryId;

export interface DocumentSummary {
  slug: string;
  order_index: number;
  category: DocumentCategory;
  /** Topic id inside `category` — see `DOCUMENT_CATEGORY_GROUPS`. Null until a text is filed. */
  subcategory?: string | null;
  title_sa: string;
  title_ne: string;
  title_en: string;
  subtitle_ne?: string | null;
  subtitle_en?: string | null;
  description_ne?: string | null;
  description_en?: string | null;
  cover_image_url?: string | null;
  has_chapters: boolean;
  /**
   * When true with `has_chapters`, every chapter's verses are embedded on the
   * document detail response and the UI renders them as sections of one page
   * instead of linking out to `/documents/$slug/$chapter`.
   */
  inline_chapters?: boolean;
  chapter_count: number;
  shloka_count: number;
  /** One continuous recording of the whole document, separate from the per-verse clips. */
  full_audio_url?: string | null;
}

/** One book's commentary on a verse, in Nepali and English. */
export interface ShlokaCommentary {
  /** "ranganatha" | "pandey" | "kapileshwar" | "mishra" | "padya" (a Nepali verse rendering) | "shankara" (Shankara's bhashya) | "ramatirtha" | "shankarananda" | "narayana" (their Dipikas) */
  key: string;
  ne?: string | null;
  en?: string | null;
  /** "example" only: the birth chart the example describes, rashis 1-12 (planet keys sun … ketu). */
  chart?: { lagna: number; planets: [key: string, rashi: number][] } | null;
}

export interface Shloka {
  id: number;
  /** Reading order inside the document. Omitted on a scrolled chapter page (the cursors carry it). */
  global_order?: number;
  /** Running number inside the chapter. Omitted on a scrolled chapter page. */
  verse_number?: number;
  /** Human-facing verse reference, e.g. "1.1" or "12" — matches the audio filenames. */
  verse_label: string;
  /**
   * Groups a chapter's shlokas one level below "chapter" — e.g. the Rigveda,
   * where a chapter is a Mandala and this is the Sukta a rik belongs to.
   * null for documents with no such sub-grouping (most of them).
   */
  sukta_number?: number | null;
  /**
   * Name of the group this verse belongs to (a Mahabharata upaparva, such as
   * अनुक्रमणीपर्व). The word अध्याय means the source only numbers the section.
   */
  group_title?: string | null;
  /** Traditional Anukramani attribution for this Sukta — null until sourced. */
  sukta_rishi?: string | null;
  sukta_devata?: string | null;
  sukta_chhanda?: string | null;
  /**
   * Samhita verse this shloka quotes, `rigveda:1.1.3`. Null when the line is
   * not from the four Vedas. The card shows it as a small source caption.
   */
  veda_cite?: string | null;
  /** The mantra's own details from the Ved Portal (वेद.com), in Devanagari: "अग्निः",
   *  "मधुच्छन्दाः वैश्वामित्रः", "गायत्री", "षड्जः". null where not collected. */
  devata?: string | null;
  rishi?: string | null;
  chhanda?: string | null;
  svara?: string | null;
  padapatha?: string | null;
  /** Swami Dayananda Saraswati's Hindi भावार्थ (the source of meaning_ne for the Vedas). */
  meaning_hi?: string | null;
  /**
   * The same mantra with Samaveda pitch digits (1, 2, 3) written above the
   * syllables. Null for every text that is not chanted that way.
   */
  sanskrit_swara?: string | null;
  sanskrit: string;
  transliteration?: string | null;
  meaning_ne?: string | null;
  meaning_en?: string | null;
  /** Pandey's worked sum for this verse. Empty when the commentary does not calculate. */
  working_ne?: string | null;
  working_en?: string | null;
  /** Ranganatha's word-commentary for this verse. Empty when the tika adds nothing. */
  commentary_ne?: string | null;
  commentary_en?: string | null;
  /** Each printed commentary on this verse, in its book's order. Absent for texts without one. */
  commentaries?: ShlokaCommentary[] | null;
  /** null until the matching file is uploaded to R2. */
  audio_url?: string | null;
  /** Rigveda: the whole sukta's recording this verse belongs to (a signed link, like `audio_url`). */
  sukta_audio_url?: string | null;
  audio_duration_seconds?: number | null;
  /**
   * Where this verse sits inside the document's `full_audio_url`, seconds —
   * measured by cross-correlating this verse's own clip against the full
   * recording's waveform. null until that's been run for this document.
   */
  full_audio_start?: number | null;
  full_audio_end?: number | null;
}

export interface DocumentChapter {
  /** null for a document with no chapters (has_chapters: false). */
  number: number | null;
  title_ne?: string | null;
  title_en?: string | null;
  /**
   * Present when verses are small enough to embed on the document page —
   * either a document with no chapter routes, or one with `inline_chapters`.
   * A paginated chaptered document's chapters carry `shloka_count` instead,
   * and its verses are fetched per chapter via `fetchDocumentChapter`.
   */
  shlokas?: Shloka[];
  /** Present only for a chaptered document's chapter entries (see above). */
  shloka_count?: number;
  /** What this chapter's verse labels start with when it is more than the chapter number
   *  (Samaveda adhyaya pages: "2.5" for Uttararchika adhyaya 5, page 13). */
  verse_prefix?: string | null;
  /** Ritual diagrams / mandalas shown above this chapter's verses. */
  image_urls?: string[];
}

export interface DocumentDetail extends DocumentSummary {
  source_ne?: string | null;
  source_en?: string | null;
  chapters: DocumentChapter[];
}

export interface DocumentChapterDetail extends DocumentSummary {
  source_ne?: string | null;
  source_en?: string | null;
  chapter: {
    number: number | null;
    title_ne?: string | null;
    title_en?: string | null;
    shlokas: Shloka[];
    image_urls?: string[];
  };
}

// `?v=` is a one-off cache-buster: the list URL never changes when a document is
// added, so copies cached by browsers/Cloudflare under the old headers would
// hide a newly filed text. Bump the value to force every client to refetch.
const DOCUMENTS_LIST_CACHE_VERSION = "42";

/** Verses requested per scroll. The server clamps anything outside 1..100. */
export const CHAPTER_PAGE_SIZE = 25;

export const documentsKeys = {
  list: () => ["documents", "list", DOCUMENTS_LIST_CACHE_VERSION] as const,
  detail: (slug: string) => ["documents", "detail", slug, DOCUMENTS_LIST_CACHE_VERSION] as const,
  chapter: (slug: string, chapterNumber: number) =>
    ["documents", "detail", slug, "chapter", chapterNumber, DOCUMENTS_LIST_CACHE_VERSION] as const,
  /** One infinite query per chapter, keyed by the verse the reader opened on (or "" from the start). */
  chapterPages: (slug: string, chapterNumber: number, entryVerse: string | null) =>
    ["documents", "detail", slug, "chapter-pages", chapterNumber, entryVerse ?? "", DOCUMENTS_LIST_CACHE_VERSION] as const,
};

export const fetchDocuments = () =>
  get<{ count: number; documents: DocumentSummary[] }>(
    `/documents?v=${DOCUMENTS_LIST_CACHE_VERSION}`,
  );

export const fetchDocumentDetail = (slug: string) =>
  get<DocumentDetail>(`/documents/${encodeURIComponent(slug)}`);

export const fetchDocumentChapter = (slug: string, chapterNumber: number) =>
  get<DocumentChapterDetail>(
    `/documents/${encodeURIComponent(slug)}/chapters/${chapterNumber}`,
  );

export type ChapterPageDirection = "next" | "prev";

export interface ChapterPageQuery {
  /** global_order of the edge verse already on screen. */
  cursor?: number;
  direction?: ChapterPageDirection;
  limit?: number;
  /** verse_label to centre this page on. Devanagari or Latin digits. */
  verse?: string;
}

/** A scrolled chapter: the same document/chapter header, one page of verses, and keyset cursors. */
export interface DocumentChapterPage extends DocumentSummary {
  source_ne?: string | null;
  source_en?: string | null;
  chapter: {
    number: number | null;
    title_ne?: string | null;
    title_en?: string | null;
    image_urls?: string[];
    /** Only on an API that predates paging, which answers with the whole chapter here. */
    shlokas?: Shloka[];
  };
  verses: Shloka[];
  /** global_order to pass back for the following page. Null on the last page. */
  next_cursor: number | null;
  /** global_order to pass back for the preceding page. Null on the first page. */
  prev_cursor: number | null;
  /** Verse count of the whole chapter, not of this page. */
  total: number;
}

/** One page of a chapter. `limit` defaults to {@link CHAPTER_PAGE_SIZE}. */
export const fetchDocumentChapterPage = (
  slug: string,
  chapterNumber: number,
  { cursor, direction, limit = CHAPTER_PAGE_SIZE, verse }: ChapterPageQuery = {},
) => {
  const params = new URLSearchParams();
  if (cursor != null) params.set("cursor", String(cursor));
  if (direction) params.set("direction", direction);
  params.set("limit", String(limit));
  if (verse) params.set("verse", verse);
  params.set("v", DOCUMENTS_LIST_CACHE_VERSION);
  return staticChapterPage(slug, chapterNumber, { cursor, direction, limit, verse }).then(
    (r) => r ?? get<DocumentChapterPage>(`/documents/${encodeURIComponent(slug)}/chapters/${chapterNumber}?${params}`),
  );
};

/**
 * Every shloka in a document, in reading order, across chapter boundaries.
 * Empty for a paginated chaptered document (those chapters carry no inline
 * `shlokas`); read a chapter's verses via `fetchDocumentChapter` instead.
 */
export function flattenShlokas(doc: DocumentDetail): Shloka[] {
  return doc.chapters.flatMap((c) => c.shlokas ?? []);
}

// ─── Veda mantra of the day ──────────────────────────────────────────────────

export interface VedaDaily {
  date: string;
  veda: { slug: string; name_ne: string; name_en: string };
  source_ne?: string | null;
  source_en?: string | null;
  /** Citation trail, e.g. मण्डल 3 » सूक्त 27 » मन्त्र 1 — the first part has no value (its label is the chapter). */
  source_parts: { label_ne: string | null; label_en: string | null; value: string | number | null }[];
  read_slug: string;
  read_chapter: number;
  read_verse: string;
  shloka: Shloka;
}

/** A mantra detail every verse of the Vedas carries, each a link to all mantras sharing it. */
export const VERSE_DETAIL_KINDS = ["devata", "rishi", "chhanda", "svara"] as const;
export type VerseDetailKind = (typeof VERSE_DETAIL_KINDS)[number];

export interface VerseWithDocument extends Shloka {
  document_slug: string;
  document_title_ne: string | null;
  document_title_en: string | null;
  chapter_number: number | null;
}

export interface VerseDetailPage {
  kind: VerseDetailKind;
  value: string;
  total: number;
  offset: number;
  verses: VerseWithDocument[];
}

export const verseDetailKeys = {
  list: (kind: VerseDetailKind, value: string, slug: string | undefined) =>
    ["veda", "details", kind, value, slug ?? "all", DOCUMENTS_LIST_CACHE_VERSION] as const,
};

export const fetchVerseDetailPage = (
  kind: VerseDetailKind,
  value: string,
  { slug, offset = 0, limit = 50 }: { slug?: string; offset?: number; limit?: number } = {},
) =>
  staticVerseDetailPage(kind, value, { slug, offset, limit }).then(
    (r) =>
      r ??
      get<VerseDetailPage>(
        `/veda/details/${kind}?value=${encodeURIComponent(value)}${slug ? `&slug=${encodeURIComponent(slug)}` : ""}&offset=${offset}&limit=${limit}&v=${DOCUMENTS_LIST_CACHE_VERSION}`,
      ),
  );

export interface VerseDetailValue {
  value: string;
  count: number;
}

export const verseDetailValuesKeys = {
  list: (kind: VerseDetailKind, slug: string | undefined) =>
    ["veda", "detail-values", kind, slug ?? "all", DOCUMENTS_LIST_CACHE_VERSION] as const,
};

/** Every distinct देवता / ऋषि / छन्द / स्वर (with its mantra count), optionally within one Veda. */
export const fetchVerseDetailValues = (kind: VerseDetailKind, slug?: string) =>
  get<{ kind: VerseDetailKind; values: VerseDetailValue[] }>(
    `/veda/details/${kind}/values${slug ? `?slug=${encodeURIComponent(slug)}&` : "?"}v=${DOCUMENTS_LIST_CACHE_VERSION}`,
  );

export const vedaDailyKeys = {
  day: (dateAd: string) => ["veda", "daily", dateAd, DOCUMENTS_LIST_CACHE_VERSION] as const,
};

export const fetchVedaDaily = (dateAd: string) =>
  staticVedaDaily<VedaDaily>(dateAd).then(
    (r) => r ?? get<VedaDaily>(`/veda/daily?date=${encodeURIComponent(dateAd)}&v=${DOCUMENTS_LIST_CACHE_VERSION}`),
  );

/** True when a documents request failed because the text does not exist. */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

// ─── Recording availability ──────────────────────────────────────────────────

const audioAvailability = new Map<string, Promise<boolean>>();

/**
 * Whether a verse recording is actually in storage. Some verses carry an `audio_url`
 * whose file was never uploaded (a 404 from the bucket); a play button on one of those
 * did nothing at all. One one-byte ranged GET per URL, remembered for the session — not
 * HEAD: the links are signed for GET only (the bucket is private), so R2 refuses a HEAD
 * on them with 403 whether or not the file exists. When the
 * check itself cannot answer — offline, or a CORS refusal on a dev origin — it reports
 * `true`, so a working button is never hidden by a failed check.
 */
export function isAudioAvailable(url: string): Promise<boolean> {
  let known = audioAvailability.get(url);
  if (!known) {
    // A check that hangs answers true after 10 s, like any other failed check.
    known = fetchWithDeadline(
      url,
      10_000,
      async (res) => {
        void res.body?.cancel().catch(() => undefined);
        // 403 is an expired or refused signature, not a missing file: the bucket is private, so a
        // file that is not there answers 404. Hiding the button on 403 would hide it for good
        // (the answer is kept per verse) after a reader opened a cached chapter hours later.
        return res.status !== 404 && res.status !== 410;
      },
      { headers: { Range: "bytes=0-0" } },
    ).catch(() => true);
    audioAvailability.set(url, known);
  }
  return known;
}
