import { readerClock } from "@vedic-patro/domain/calendar/clock-style";
/**
 * Panchanga element page — the parts that need no React: one card per span
 * (tithi, nakshatra, …: begins → ends), and the rows of a per-day table
 * (choghadiya, hora, lagna, chandrabala/tarabala tables, …). Both apps draw these.
 */
import type { ApiHoraSlot, ChoghadiyaSlot, ElementData, ElementSpan, ElementTableRow, PanchakaSegment, PushkaraLagnaRow, PushkaraNavamshaHit, UdayaLagnaRow } from "@vedic-patro/api-client";
import { choghadiyaBoard, horaBoard, lagnaBoard, panchakaBoard, pushkaraBoard, type BoardInput, type MuhurtaBoard } from "./muhurta-board";

export * from "./muhurta-board";
import { formatElementStampDisplay } from "@vedic-patro/read-models/panchanga/panchanga-format";
import { formatEventDate } from "@vedic-patro/domain/panchanga/panchanga-format";
import { formatChandraHouse } from "@vedic-patro/domain/panchanga/navatara-bala";
import { clockFromGhati, parseHHMM } from "@vedic-patro/domain/panchanga/time-format";
import type { TFunction } from "@vedic-patro/i18n/react";
import type { CalendarSystem } from "@vedic-patro/domain/calendar/calendar-system";

type Text = { t: TFunction; lang: string; digits: (v: string | number) => string; calendar?: CalendarSystem };

/** Auspicious / inauspicious, as the API writes a row's quality (Nepali). */
const SHUBHA = "\u0936\u0941\u092d"; // copy-ok: API value
const ASHUBHA = "\u0905\u0936\u0941\u092d"; // copy-ok: API value

const pick = (lang: string, ne: string | undefined, en: string | undefined) => (lang === "en" ? en : ne) ?? "";

export type SpanBoundaryView = { label: string; time: string; when: string };
export type SpanCard = {
  key: string;
  span: ElementSpan;
  name: string;
  paksha?: string;
  /** Tithi only: the patro day(s) it names — one, two (adhik) or none (kshaya). */
  days?: { label: string; list: string[]; empty?: string };
  /** "Adhik tithi" / "Kshaya tithi" badge, with a one-line why. */
  udaya?: { kind: "vriddhi" | "kshaya"; label: string; note: string };
  begins: SpanBoundaryView;
  ends: SpanBoundaryView;
  /** `21 घण्टा 40 मिनेट`. */
  length: string;
  /** Before, at or after the clock. */
  state: "past" | "now" | "next";
};

/** The span the clock is in, how far through it is, and the one after. */
export type SpanNow = { label: string; card: SpanCard; progress: number; left: string; endsAt: string; next?: { label: string; card: SpanCard } };

/** Adhik and kshaya tithis of the browsed month, for the summary above the cards. */
export type UdayaSummary = { title: string; groups: { kind: "vriddhi" | "kshaya"; label: string; items: string[] }[] };

function patroDay(iso: string | undefined, text: Text): string | null {
  if (!iso) return null;
  try {
    return formatEventDate(iso, text.lang, text.calendar);
  } catch {
    return null;
  }
}

function joinDays(days: string[], t: TFunction): string {
  return days.join(t("common.tithi_day_join"));
}

export function spanCards(spans: readonly ElementSpan[], text: Text, nowMs: number = Date.now()): SpanCard[] {
  const { t, lang, digits, calendar } = text;
  const boundary = (label: string, stamp: ElementSpan["begins"]): SpanBoundaryView => ({
    label,
    time: digits(stamp.time_label),
    when: formatElementStampDisplay(stamp, lang, calendar),
  });
  return spans.map((s, i) => {
    const days = s.udaya_days?.map((d) => patroDay(d, text)).filter((d): d is string => Boolean(d));
    const inside = patroDay(s.kshaya_day, text);
    return {
      key: `${s.name}-${i}`,
      span: s,
      name: pick(lang, s.name_ne || s.name, s.name || s.name_ne),
      paksha: s.paksha ? t(s.paksha === "shukla" ? "common.paksha_shukla" : "common.paksha_krishna") : undefined,
      days: days
        ? { label: t("common.tithi_patro_day"), list: days, empty: days.length ? undefined : t("common.tithi_no_day") }
        : undefined,
      udaya: s.udaya
        ? {
            kind: s.udaya,
            label: t(`common.tithi_${s.udaya}`),
            note:
              s.udaya === "kshaya"
                ? t("common.tithi_kshaya_note", { day: inside ?? "—" })
                : t("common.tithi_vriddhi_note", { days: joinDays(days ?? [], t) }),
          }
        : undefined,
      begins: boundary(t("common.begins"), s.begins),
      ends: boundary(t("common.ends"), s.ends),
      length: spanLength(Date.parse(s.ends.iso) - Date.parse(s.begins.iso), t, digits),
      state: nowMs >= Date.parse(s.ends.iso) ? "past" : nowMs >= Date.parse(s.begins.iso) ? "now" : "next",
    };
  });
}

function spanLength(ms: number, t: TFunction, digits: Text["digits"]): string {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const total = Math.round(ms / 60_000);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return t("choghadiya.minutes", { m: digits(m) });
  if (m === 0) return t("choghadiya.hours", { h: digits(h) });
  return t("choghadiya.hours_minutes", { h: digits(h), m: digits(m) });
}

/** The current span of the browsed month, when the clock falls inside it. */
export function spanNow(cards: readonly SpanCard[], text: Text, nowMs: number = Date.now()): SpanNow | null {
  const { t, digits } = text;
  const at = cards.findIndex((c) => c.state === "now");
  if (at < 0) return null;
  const card = cards[at]!;
  const start = Date.parse(card.span.begins.iso);
  const end = Date.parse(card.span.ends.iso);
  const next = cards[at + 1];
  return {
    label: t("choghadiya.now"),
    card,
    progress: Math.min(1, Math.max(0, (nowMs - start) / (end - start || 1))),
    left: t("choghadiya.left", { time: spanLength(end - nowMs, t, digits) }),
    endsAt: card.ends.when,
    next: next ? { label: t("muhurta_board.then", { time: spanLength(end - nowMs, t, digits) }), card: next } : undefined,
  };
}

export function udayaSummary(cards: readonly SpanCard[], text: Text): UdayaSummary | null {
  const { t } = text;
  const groups = (["vriddhi", "kshaya"] as const)
    .map((kind) => ({
      kind,
      label: t(`common.tithi_${kind}`),
      items: cards
        .filter((c) => c.udaya?.kind === kind)
        .map((c) =>
          kind === "vriddhi"
            ? t("common.tithi_summary_vriddhi", { name: c.name, days: joinDays(c.days?.list ?? [], t) })
            : t("common.tithi_summary_kshaya", { name: c.name, day: patroDay(c.span.kshaya_day, text) ?? "—" }),
        ),
    }))
    .filter((g) => g.items.length > 0);
  return groups.length ? { title: t("common.tithi_summary_title"), groups } : null;
}

export type ToneRowView = {
  key: string;
  label: string;
  trailing?: string;
  good: boolean;
  bad: boolean;
  /** "Pushkara" badge. */
  badge?: string;
  /** Glyph for moon/star strength rows. */
  glyph?: { kind: "rashi" | "nakshatra"; name: string; number: number };
  /** The raw API row (each app's row icon reads it). */
  raw: ElementTableRow;
};

export type ElementTableView =
  | { kind: "strength"; anchor?: { label: string; value: string }; rows: ToneRowView[] }
  | { kind: "board"; board: MuhurtaBoard }
  | { kind: "segments"; rows: ToneRowView[] }
  | { kind: "message"; text: string };

function segmentTime(it: SegmentRow, sunriseMin: number | null, digits: Text["digits"]): string | undefined {
  if (it.start_local_time_short) return `${digits(readerClock(it.start_local_time_short))}–${digits(readerClock(it.end_local_time_short ?? ""))}`;
  if (typeof it.start_g === "number" && typeof it.end_g === "number") {
    const a = clockFromGhati(sunriseMin, it.start_g);
    const b = clockFromGhati(sunriseMin, it.end_g);
    if (a && b) return `${digits(readerClock(a))}–${digits(readerClock(b))}`;
  }
  return undefined;
}

/** The per-day tables drawn as a muhurta board; the element id says which table the rows are. */
function boardFor(elementId: string, rows: ElementTableRow[], input: Omit<BoardInput<never>, "rows">, text: Text): MuhurtaBoard | null {
  switch (elementId) {
    case "choghadiya":
      return choghadiyaBoard({ ...input, rows: rows as ChoghadiyaSlot[] }, text);
    case "hora":
      return horaBoard({ ...input, rows: rows as ApiHoraSlot[] }, text);
    case "lagna":
      return lagnaBoard({ ...input, rows: rows as UdayaLagnaRow[] }, text);
    case "panchaka-rahita":
      return panchakaBoard({ ...input, rows: rows as PanchakaSegment[] }, text);
    case "pushkara":
      return pushkaraBoard({ ...input, rows: rows as PushkaraLagnaRow[] }, text);
    default:
      return null;
  }
}

/** What the plain segment list reads from a row of any table. */
type SegmentRow = {
  name?: string;
  name_ne?: string;
  planet_ne?: string;
  planet_en?: string;
  lagna?: string;
  lagna_ne?: string;
  good?: boolean;
  bad?: boolean;
  tone?: string;
  pushkara_navamsha?: PushkaraNavamshaHit[];
  start_local_time_short?: string;
  end_local_time_short?: string;
  start_g?: number;
  end_g?: number;
};

/** One element's per-day payload as rows. */
/** `nowMin` is the clock (minutes after midnight) when the browsed day is today: the boards mark the slot it falls in. */
export function elementTable(
  data: ElementData,
  sunrise: string | undefined,
  elementId: string,
  text: Text,
  nowMin?: number,
  sunset?: string,
): ElementTableView {
  const { t, lang, digits } = text;
  const sunriseMin = parseHHMM(sunrise);

  // Object with a `rows` array → moon/star strength table (chandrabala/tarabala).
  if (data && "rows" in data) {
    const anchor = pick(lang, data.moon_label, data.moon_label_en);
    return {
      kind: "strength",
      anchor: anchor ? { label: t("common.moon_sign"), value: anchor } : undefined,
      rows: data.rows.map((r, i) => ({
        key: String(i),
        label: pick(lang, r.name, r.name_en ?? r.name),
        trailing: `${r.house != null ? formatChandraHouse(r.house, lang) : (r.tara ?? "")}${r.quality ? ` · ${r.quality}` : ""}`.trim() || undefined,
        good: r.tone === "good" || r.quality === SHUBHA,
        bad: r.tone === "bad" || r.quality === ASHUBHA,
        glyph: { kind: elementId === "tarabala" ? "nakshatra" : "rashi", name: r.name, number: i + 1 },
        raw: r,
      })),
    };
  }

  // Array of time segments (choghadiya / hora / lagna / panchaka / pushkara).
  if (Array.isArray(data)) {
    const rows: ElementTableRow[] = data;
    if (rows.length === 0) return { kind: "message", text: t("element_page.no_entries_day") };
    const board = boardFor(elementId, rows, { sunrise, sunset, nowMin }, text);
    if (board) return { kind: "board", board };
    return {
      kind: "segments",
      rows: rows.map((row, i) => {
        const it: SegmentRow = row;
        return {
          key: String(i),
          label: pick(
            lang,
            it.name_ne ?? it.planet_ne ?? it.lagna_ne ?? it.name ?? it.lagna ?? "—",
            it.name ?? it.planet_en ?? it.lagna ?? it.name_ne ?? "—",
          ),
          trailing: segmentTime(it, sunriseMin, digits),
          good: it.good === true || it.tone === "good",
          bad: it.bad === true || it.good === false,
          badge: it.pushkara_navamsha?.length ? t("common.pushkara") : undefined,
          raw: row,
        };
      }),
    };
  }

  return { kind: "message", text: t("common.no_data") };
}

