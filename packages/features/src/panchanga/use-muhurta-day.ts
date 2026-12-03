import type { PanchangaDay } from "@vedic-patro/api-client";
import { dualTimeAtGhati } from "@vedic-patro/domain/panchanga/day-timeline-data";
import { useLocale } from "@vedic-patro/i18n/react";
import { buildDayTimelineData } from "@vedic-patro/read-models/panchanga/day-timeline-data";

export type MuhurtaDayRow = {
  id: string;
  kind: "shubh" | "ashubh";
  key?: string;
  ne: string;
  en: string;
  /** The name in the reader's language. */
  name: string;
  /** "9:30 am – 11:19 am" on the reader's clock. */
  time: string;
  startG: number;
  endG: number;
  now: boolean;
  past: boolean;
  /** "1 h 28 min left", while it is on. */
  left?: string;
};

/**
 * The day's शुभ / अशुभ windows in time order, sunrise to the next sunrise, each marked on now or
 * already over. `nowMin` is the place's clock; it counts only when this Vedic day is the one we are in.
 */
export function useMuhurtaDay(p: PanchangaDay | undefined, nowMin: number | undefined, isVedicToday: boolean) {
  const { t, pick, digits } = useLocale();
  const d = p ? buildDayTimelineData(p) : null;
  if (!d) return null;
  const clock = (g: number) => digits(dualTimeAtGhati(g, d.sunriseMin).clock);
  // 1 ghati = 24 minutes.
  const nowG = isVedicToday && nowMin != null ? ((((nowMin - d.sunriseMin) % 1440) + 1440) % 1440) / 24 : null;
  // "4 h 23 min left" past the hour: a bare 263 minutes means nothing at a glance.
  const leftLabel = (m: number) =>
    m >= 60 ? t("ui.panchanga.hm_left", { h: digits(Math.floor(m / 60)), m: digits(m % 60) }) : t("ui.panchanga.min_left", { n: digits(m) });
  const raw = [
    ...d.ashubhaAll.map((a, i) => ({ id: `a${i}`, kind: "ashubh" as const, key: a.key, ne: a.detailNe, en: a.detailEn, startG: a.startG, endG: a.endG })),
    ...d.shubha.map((s, i) => ({ id: `s${i}`, kind: "shubh" as const, key: s.key, ne: s.name, en: s.nameEn, startG: s.startG, endG: s.endG })),
  ].sort((a, b) => a.startG - b.startG || a.endG - b.endG);
  const rows: MuhurtaDayRow[] = raw.map((r) => {
    const now = nowG != null && nowG >= r.startG && nowG < r.endG;
    return {
      ...r,
      name: pick(r.ne, r.en),
      time: `${clock(r.startG)} – ${clock(r.endG)}`,
      now,
      past: nowG != null && r.endG <= nowG,
      left: now && nowG != null ? leftLabel(Math.max(0, Math.round((r.endG - nowG) * 24))) : undefined,
    };
  });
  return {
    /** Whether the live time is in this day: the "right now" card shows only then. */
    live: nowG != null,
    rows,
    current: rows.filter((r) => r.now),
    nextGood: nowG != null ? rows.find((r) => r.kind === "shubh" && r.startG > nowG) : undefined,
  };
}
