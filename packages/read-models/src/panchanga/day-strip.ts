/**
 * The daily panchanga strip (a weather-style table that slides sideways, days end to end) as data:
 * where every band sits, its name and end time, which lane it takes. Drawn by the app
 * (PanchangaDayStrip) and the website alike.
 */
import type { PanchangaDay } from "@vedic-patro/api-client";
import { getClockStyle } from "@vedic-patro/domain/calendar/clock-style";
import { choghadiyaName } from "@vedic-patro/domain/panchanga/choghadiya-display";
import { dualTimeAtGhati, type DayTimelineData } from "@vedic-patro/domain/panchanga/day-timeline-data";
import { horaShortName } from "@vedic-patro/domain/panchanga/hora-short-name";

/** Points per ghati (24 minutes): an hour is 35pt, so a phone shows about ten. */
export const GHATI_W = 14;
export const DAY_W = 60 * GHATI_W;
export const BAND_H = 22;
export const TIMED_BAND_H = 22;
export const LANE_H = 17;
/** Karana sits in the tithi row, in a slimmer lane under the tithi it belongs to (two karanas to a tithi). */
export const KARANA_H = 16;
/** A lane window's name may run past it, up to this far (longer names shrink). */
export const REACH_MAX = 140;
export const HOUR_ROW_H = 42;
/** A band at least this wide keeps its name in view while the strip scrolls; narrower ones fit theirs. */
export const STICKY_MIN_W = 120;
/** Label sizes: Devanagari reads small beside Latin at one size. */
export const nameSize = (lang: string) => (lang === "en" ? 11 : 12);
/** Rough drawn width of a label, a little generous so it is never clipped. */
export const textWidth = (text: string, size: number) => text.length * size * 0.7 + 6;

/** Two-letter hora lords for an hour-wide band. */
const HORA_TINY: Record<string, [ne: string, en: string]> = {
  Sun: ["सू", "Su"], Moon: ["चं", "Mo"], Mars: ["मं", "Ma"], Mercury: ["बु", "Me"],
  Jupiter: ["बृ", "Ju"], Venus: ["शु", "Ve"], Saturn: ["श", "Sa"],
};

export type Tone = "tithi" | "nak" | "yoga" | "karana" | "lagna" | "good" | "bad" | "plain";
export type Band = {
  key: string;
  x: number;
  w: number;
  name: string;
  /** "until 9:33" and its bare clock, for when only the clock fits. */
  time?: string;
  clock?: string;
  /** A quiet band: its clock is drawn smaller (the nakshatra row's padas). */
  compact?: boolean;
  tone: Tone;
  alt?: boolean;
  lane?: number;
  /** Drawn at this top and height instead of the row's own (the karana lane under the tithi bands). */
  top?: number;
  h?: number;
  /** Lane rows: how far the name reaches (it may run past a short window). */
  reach?: number;
  /** A new tithi / nakshatra / yoga / karana / lagna starts here: drawn as a bold line. */
  changeover?: boolean;
};
/** `dayLabels`: the row's name per day, where it differs (the tithi row adds that day's month and paksha). */
export type StripRow = { key: string; label: string; dayLabels?: string[]; height: number; bands: Band[] };

const ANGA_TONES: Record<string, Tone> = { Tithi: "tithi", Nakshatra: "nak", Yoga: "yoga", Karana: "karana", Lagna: "lagna" };

/** Puts overlapping windows on separate lanes; returns how many lanes it took. */
function laneUp(bands: Band[]): number {
  const ends: number[] = [];
  for (const b of bands) {
    const end = b.x + Math.max(b.w, b.reach ?? 0) + 4;
    let lane = ends.findIndex((e) => b.x >= e);
    if (lane === -1) {
      lane = ends.length;
      ends.push(end);
    } else ends[lane] = end;
    b.lane = lane;
  }
  return Math.max(1, ends.length);
}

/**
 * A span still running at sunrise is the next day's first span too: one band, not two with the
 * same name either side of the day line. The later part's end time is the span's.
 */
function mergeAcrossDays(bands: Band[]): Band[] {
  const out: Band[] = [];
  for (const b of bands) {
    const prev = out[out.length - 1];
    if (prev && prev.name === b.name && Math.abs(prev.x + prev.w - b.x) < 0.5 && !prev.time) {
      prev.w = b.x + b.w - prev.x;
      prev.time = b.time;
      prev.clock = b.clock;
    } else out.push({ ...b });
  }
  return out;
}

/** The strip's rows for every day, each day's spans placed after the ones before it. */
export function buildStripRows(
  days: DayTimelineData[],
  pakshas: (string | undefined)[],
  lang: string,
  digits: (v: string | number) => string,
  untilLabel: (t: string) => string,
) {
  const pick = (ne: string, en?: string) => (lang === "en" ? (en ?? ne) : ne);
  const rows = new Map<string, StripRow>();
  const row = (key: string, label: string, height: number) => {
    let r = rows.get(key);
    if (!r) rows.set(key, (r = { key, label, height, bands: [] }));
    return r;
  };
  const pakshaShort = (label?: string) => label?.replace(/\s*(पक्ष|paksha)$/i, "").trim() || undefined;
  days.forEach((d, di) => {
    const at = (g: number) => di * DAY_W + Math.max(0, Math.min(60, g)) * GHATI_W;
    const clock = (g: number) => digits(dualTimeAtGhati(g, d.sunriseMin).clock);
    for (const r of d.rows) {
      if (r.kind === "graha") continue;
      if (r.kind === "ashubha") {
        const out = row("ashubha", pick(r.label, r.en), LANE_H);
        d.ashubhaAll.forEach((a, i) => out.bands.push({ key: `${di}-a${i}`, x: at(a.startG), w: at(a.endG) - at(a.startG), name: pick(a.detailNe, a.detailEn), tone: "bad" }));
        continue;
      }
      if (r.kind === "shubha") {
        const out = row("shubha", pick(r.label, r.en), LANE_H);
        d.shubha.forEach((s, i) => out.bands.push({ key: `${di}-s${i}`, x: at(s.startG), w: at(s.endG) - at(s.startG), name: pick(s.name, s.nameEn), tone: "good" }));
        continue;
      }
      if (r.kind === "choghadiya") {
        const out = row("cho", pick(r.label, r.en), BAND_H);
        d.choghadiya.forEach((c, i) => out.bands.push({ key: `${di}-c${i}`, x: at(c.startG), w: at(c.endG) - at(c.startG), name: pick(c.name, choghadiyaName(c.name, "en")), tone: c.bad ? "bad" : "good" }));
        continue;
      }
      if (r.kind === "hora") {
        const out = row("hora", pick(r.label, r.en), BAND_H);
        d.hora.forEach((h, i) => {
          const w = at(h.endG) - at(h.startG);
          // One form for the whole row: full names where some fit and some did not read as a jumble.
          const tiny = HORA_TINY[h.nameEn];
          const name = tiny ? pick(tiny[0], tiny[1]) : horaShortName(pick(h.name, h.nameEn));
          out.bands.push({ key: `${di}-h${i}`, x: at(h.startG), w, name, tone: h.bad ? "bad" : "good" });
        });
        continue;
      }
      const out = row(r.en, pick(r.label, r.en), TIMED_BAND_H);
      let from = 0;
      r.items.forEach((it, i) => {
        const to = it.endG != null ? Math.min(it.endG, 60) : 60;
        // The paksha is left to the sections below: beside the name it only got clipped.
        const full = pick(it.name, it.nameEn ?? it.name).split(", ")[0]!;
        // The nakshatra row's bands carry only the pada's number and the bare end clock (the names ride in the row label).
        const padaOnly = r.en === "Nakshatra" && /(?:पद|Pada)\s*(\S+)$/.exec(full);
        const name = padaOnly ? padaOnly[1]! : full;
        const cut = it.endG != null && it.endG < 59.97;
        const end = r.kind === "lagna" && it.transitionLocal ? digits(it.transitionLocal) : clock(to);
        out.bands.push({
          key: `${di}-${r.en}${i}`,
          x: at(from),
          w: at(to) - at(from),
          name,
          time: cut && !padaOnly ? untilLabel(end) : undefined,
          clock: cut ? end : undefined,
          tone: ANGA_TONES[r.en] ?? "plain",
          ...(padaOnly ? { compact: true } : {}),
        });
        from = to;
      });
      // The lunar month and paksha ride in the row's name (a paksha lasts a fortnight): "तिथि · मार्गशीर्ष कृष्ण".
      // Likewise the day's nakshatras: the bands name each once, then only its padas.
      if (r.en === "Nakshatra" && r.note) {
        out.dayLabels ??= [];
        out.dayLabels[di] = `${out.label} · ${pick(r.note, r.noteEn ?? r.note)}`;
      }
      if (r.en === "Tithi") {
        out.dayLabels ??= [];
        const sub = pakshaShort(pakshas[di]);
        out.dayLabels[di] = sub ? `${out.label} · ${sub}` : out.label;
      }
    }
  });
  for (const r of rows.values()) {
    // A window with no length (one that ends where the day starts) drew as a name with no bar.
    r.bands = r.bands.filter((b) => b.w >= 1);
    if (r.key === "ashubha" || r.key === "shubha") {
      r.bands.sort((a, b) => a.x - b.x);
      for (const b of r.bands) b.reach = Math.min(REACH_MAX, textWidth(b.name, nameSize(lang)));
      r.height = laneUp(r.bands) * LANE_H;
      continue;
    }
    r.bands = mergeAcrossDays(r.bands);
    const timed = r.bands.some((b) => b.time != null);
    r.bands.forEach((b, i) => {
      b.alt = i % 2 === 1;
      b.changeover = timed && i > 0;
    });
  }
  // One tithi holds two karanas: draw them as a slim lane under the tithi bands, on the same time axis.
  const tithi = rows.get("Tithi");
  const karana = rows.get("Karana");
  if (tithi && karana) {
    tithi.bands.forEach((b) => Object.assign(b, { top: 3, h: TIMED_BAND_H }));
    tithi.bands.push(...karana.bands.map((b) => ({ ...b, top: 3 + TIMED_BAND_H + 3, h: KARANA_H })));
    const label = `${tithi.label} · ${karana.label}`;
    tithi.dayLabels = tithi.dayLabels?.map((l) => l.replace(tithi.label, label));
    tithi.label = label;
    tithi.height = TIMED_BAND_H + 3 + KARANA_H;
    rows.delete("Karana");
  }
  return [...rows.values()].filter((r) => r.bands.length > 0);
}

export type StripDay = { dateAd: string; p?: PanchangaDay };
export type StripReadyDay = { day: StripDay; data: DayTimelineData };

export type SkyEvent = { key: string; g: number; label: string; icon: "sunrise" | "sunset" | "moon-waxing-crescent" | "moon-waning-crescent"; sun: boolean };

/** Sunrise, sunset, moonrise and moonset on a day's part of the strip, with their Meteocons. */
export function stripSkyEvents(d: DayTimelineData): SkyEvent[] {
  const out: SkyEvent[] = [
    { key: "sunrise", g: 0, label: d.sunriseLabel, icon: "sunrise", sun: true },
    { key: "sunset", g: d.dayG, label: d.sunsetLabel, icon: "sunset", sun: true },
  ];
  if (d.moonriseG != null && d.moonriseLabel) out.push({ key: "moonrise", g: d.moonriseG, label: d.moonriseLabel, icon: "moon-waxing-crescent", sun: false });
  if (d.moonsetG != null && d.moonsetLabel) out.push({ key: "moonset", g: d.moonsetG, label: d.moonsetLabel, icon: "moon-waning-crescent", sun: false });
  return out;
}

/**
 * Where the live time falls. Each strip day runs sunrise to sunrise, so before today's sunrise
 * (00:48 on Thursday) the time is still yesterday's Vedic day, near that day's end.
 */
export function stripNow(ready: StripReadyDay[], todayAd: string, nowMin: number | undefined): { day: number; min: number; x: number } | null {
  const civilToday = ready.findIndex((r) => r.day.dateAd === todayAd);
  if (nowMin == null || civilToday < 0) return null;
  const rise = ready[civilToday]!.data.sunriseMin;
  const at = (day: number, min: number) => ({ day, min, x: day * DAY_W + (min / 24) * GHATI_W });
  if (nowMin >= rise) return at(civilToday, nowMin - rise);
  if (civilToday === 0) return null;
  return at(civilToday - 1, nowMin + 1440 - ready[civilToday - 1]!.data.sunriseMin);
}

/** The hour axis on the reader's clock: on a 12-hour clock 9a, 12p ("a" am, "p" pm): an hour is too narrow for "12 pm". */
export function stripHourLabel(hour: number, digits: (v: string | number) => string): string {
  const h = hour % 24;
  return getClockStyle() === "12" ? `${digits(h % 12 || 12)}${h < 12 ? "a" : "p"}` : digits(h);
}

