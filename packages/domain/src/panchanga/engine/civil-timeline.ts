// The civil day (midnight to midnight) timeline: `patro::civil_timeline` (`services/panchanga/civil_timeline.py`).
// A civil day overlaps two vedic days (sunrise to sunrise); this stitches the previous and current day payloads and
// re-projects every band onto minutes from local midnight (0 to 1440). No astronomy is recomputed.
import { civilFromJdn, civilJdn, utcOffsetMinutes } from "../../astronomy/lunar-month";
import type { Sky } from "../../astronomy/sky";
import type {
  CivilTimeline,
  CivilTimelineBand,
  CivilTimelineHora,
  CivilTimelineLagna,
  CivilTimelineSeg,
  LagnaSpan,
  PanchangaAnga,
  PanchangaDayDetail,
} from "../../api-types";
import { buildDay, type DayInput } from "./day";
import { pyRound } from "./py";

const DAY_MIN = 1440;
type Block = PanchangaAnga | null | undefined;
type Name = string | null | undefined;

/** `_hhmm_to_min`: "HH:MM" to minutes from that day's midnight. */
function hhmmToMin(short: string | undefined): number | null {
  if (typeof short !== "string" || !short) return null;
  const parts = short.trim().split(":");
  if (parts.length < 2) return null;
  const h = Number.parseInt(parts[0]!.trim(), 10);
  const m = Number.parseInt(parts[1]!.trim(), 10);
  return Number.isNaN(h) || Number.isNaN(m) ? null : h * 60 + m;
}

const shortOf = (payload: PanchangaDayDetail, key: "sunrise" | "sunset" | "moonrise" | "moonset"): string | undefined => payload[key]?.local_time_short;

/** `_ghati_clock_to_ghati`: "G:P:V" to ghati. */
function ghatiClockToGhati(clock: string | undefined): number | null {
  if (typeof clock !== "string" || !clock) return null;
  const parts = clock.split(":");
  const gh = Number(parts[0]!.trim());
  const pa = parts[1] === undefined ? 0 : Number(parts[1].trim());
  return Number.isNaN(gh) || Number.isNaN(pa) ? null : gh + pa / 60;
}

/** `_clip`: clamp to [lo, hi], dropping a slice that collapses. */
function clip(start: number, end: number, lo: number, hi: number): [number, number] | null {
  const s = start >= lo ? start : lo;
  const e = end <= hi ? end : hi;
  return e - s > 0.05 ? [s, e] : null;
}

const round2 = (x: number) => pyRound(x, 2);

/** Re-projects ghati-timed slots (choghadiya, hora) onto minutes from midnight; `make` keeps each slot's own fields. */
function projectGhatiSegments<S extends { start_g: number; end_g: number }, R>(
  out: R[],
  segments: S[] | undefined,
  sunriseMin: number,
  dayOffset: number,
  lo: number,
  hi: number,
  make: (seg: S, startMin: number, endMin: number) => R,
): void {
  for (const seg of segments ?? []) {
    const c = clip(sunriseMin + seg.start_g * 24 - dayOffset, sunriseMin + seg.end_g * 24 - dayOffset, lo, hi);
    if (c) out.push(make(seg, round2(c[0]), round2(c[1])));
  }
}

type Link = [Name, Name, string | undefined, string | undefined];

const named = (a: PanchangaAnga | undefined): a is PanchangaAnga => Boolean(a && (a.name || a.name_ne));

/** `_anga_chain`: (name_ne, name, start, end) for the block and its `next` chain. */
function angaChain(block: Block): Link[] {
  if (!block || !named(block)) return [];
  const end = block.end_time;
  const chain: Link[] = [[block.name_ne, block.name, block.start_time, end]];
  const nxt = block.next;
  if (named(nxt)) {
    chain.push([nxt.name_ne, nxt.name, end, nxt.end_time]);
    const third = nxt.next;
    if (named(third)) chain.push([third.name_ne, third.name, nxt.end_time, third.end_time]);
  }
  return chain;
}

/** `_iso_to_civil_min`: minutes from the civil day's local midnight, on the zone's wall clock. */
function isoToCivilMin(iso: string | undefined, zone: string, midnightWallMs: number): number | null {
  if (typeof iso !== "string" || !iso) return null;
  const ms = Date.parse(iso.replace("Z", "+00:00"));
  if (Number.isNaN(ms)) return null;
  const offset = utcOffsetMinutes(zone, ms / 86_400_000 + 2_440_587.5);
  return (ms + offset * 60_000 - midnightWallMs) / 60_000;
}

/** `_row_segments`: the ordered {name_ne, name, end_min} anga sequence. */
function rowSegments(prev: Block, cur: Block, zone: string, midnightWallMs: number): CivilTimelineSeg[] {
  const intervals: [number, number, string | null, string | null][] = [];
  for (const chain of [angaChain(prev), angaChain(cur)]) {
    for (const [nameNe, name, sIso, eIso] of chain) {
      const s = isoToCivilMin(sIso, zone, midnightWallMs) ?? -1e9;
      const e = isoToCivilMin(eIso, zone, midnightWallMs) ?? 1e9;
      if (e > 0 && s < DAY_MIN) intervals.push([s, e, nameNe ?? null, name ?? null]);
    }
  }
  intervals.sort((a, b) => a[0] - b[0]);
  const result: CivilTimelineSeg[] = [];
  let t = 0;
  for (const [, e, nameNe, name] of intervals) {
    if (e <= t + 0.05) continue;
    const endMin = Math.min(e, DAY_MIN);
    const last = result[result.length - 1];
    if (last && last.name_ne === nameNe) last.end_min = round2(endMin);
    else result.push({ name_ne: nameNe, name, end_min: round2(endMin) });
    t = endMin;
    if (t >= DAY_MIN) break;
  }
  return result;
}

/** `_lagna_segments`: lagna spans projected through their ghati clocks. */
function lagnaSegments(prevSpans: LagnaSpan[] | undefined, curSpans: LagnaSpan[] | undefined, srPrev: number | null, srCur: number): CivilTimelineLagna[] {
  const out: [number, CivilTimelineLagna][] = [];
  const project = (spans: LagnaSpan[] | undefined, sunriseMin: number | null, offset: number, lo: number, hi: number) => {
    if (sunriseMin === null) return;
    for (const span of spans ?? []) {
      const gs = ghatiClockToGhati(span.start_ghati_clock);
      const ge = ghatiClockToGhati(span.end_ghati_clock);
      if (gs === null || ge === null) continue;
      const c = clip(sunriseMin + gs * 24 - offset, sunriseMin + ge * 24 - offset, lo, hi);
      if (!c) continue;
      const start = round2(c[0]);
      out.push([start, { name_ne: span.name_ne ?? null, name: span.name ?? null, start_min: start, end_min: round2(c[1]) }]);
    }
  };
  project(prevSpans, srPrev, DAY_MIN, 0, srCur);
  project(curSpans, srCur, 0, srCur, DAY_MIN);
  out.sort((a, b) => a[0] - b[0]);
  return out.map((o) => o[1]);
}

const clipMarker = (m: number | null): number | null => (m !== null && m >= 0 && m <= DAY_MIN ? round2(m) : null);

/** `build_civil_timeline(greg, location)`; null when either day's panchanga cannot be made here. */
export function civilTimeline(sky: Sky, input: DayInput): CivilTimeline | null {
  const cur = buildDay(sky, input);
  const jdn = civilJdn(input.year, input.month, input.day);
  const p = civilFromJdn(jdn - 1);
  const prev = buildDay(sky, { ...input, year: p.year, month: p.month, day: p.day });
  if (!cur || !prev) return null;
  const midnightWallMs = Date.UTC(input.year, input.month - 1, input.day);
  const sunriseCur = hhmmToMin(shortOf(cur, "sunrise")) ?? 0;
  const sunsetCur = hhmmToMin(shortOf(cur, "sunset"));
  const sunrisePrev = hhmmToMin(shortOf(prev, "sunrise"));
  const choghadiya: CivilTimelineBand[] = [];
  const hora: CivilTimelineHora[] = [];
  const band = (seg: { name_ne: string; bad?: boolean }, start_min: number, end_min: number): CivilTimelineBand => ({ start_min, end_min, name_ne: seg.name_ne ?? null, bad: seg.bad ?? null });
  const horaBand = (seg: { planet_ne: string; planet_en: string; bad: boolean }, start_min: number, end_min: number): CivilTimelineHora => ({ start_min, end_min, planet_ne: seg.planet_ne ?? null, planet_en: seg.planet_en ?? null, bad: seg.bad ?? null });
  projectGhatiSegments(choghadiya, prev.choghadiya, sunrisePrev ?? 0, DAY_MIN, 0, sunriseCur, band);
  projectGhatiSegments(choghadiya, cur.choghadiya, sunriseCur, 0, sunriseCur, DAY_MIN, band);
  projectGhatiSegments(hora, prev.hora, sunrisePrev ?? 0, DAY_MIN, 0, sunriseCur, horaBand);
  projectGhatiSegments(hora, cur.hora, sunriseCur, 0, sunriseCur, DAY_MIN, horaBand);
  const row = (key: "tithi" | "nakshatra" | "yoga" | "karana") => rowSegments(prev[key], cur[key], input.timeZone, midnightWallMs);
  const date = `${String(input.year).padStart(4, "0")}-${String(input.month).padStart(2, "0")}-${String(input.day).padStart(2, "0")}`;
  return {
    anchor: "civil",
    date_ad: date,
    sunrise_min: round2(sunriseCur),
    sunset_min: sunsetCur === null ? null : round2(sunsetCur),
    moonrise_min: clipMarker(hhmmToMin(shortOf(cur, "moonrise"))),
    moonset_min: clipMarker(hhmmToMin(shortOf(cur, "moonset"))),
    weekday_ne: cur.vaara?.name_ne ?? null,
    weekday_en: cur.vaara?.name_english ?? null,
    rows: { tithi: row("tithi"), nakshatra: row("nakshatra"), yoga: row("yoga"), karana: row("karana") },
    paksha_ne: cur.paksha?.label_ne ?? null,
    choghadiya,
    hora,
    lagna: lagnaSegments(prev.lagna_spans, cur.lagna_spans, sunrisePrev, sunriseCur),
    planets: cur.planets ?? null,
    planets_anchor: cur.planets_anchor ?? null,
  };
}
