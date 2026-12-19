// The day route's response (`GET /panchanga/{date}`): the day payload mapped to the shape the apps read
// (`patro::day::build_daily_state`), slimmed, and rendered for the era (`patro::era`).
import type { Sky } from "../../astronomy/sky";
import { buildDay, type DayInput } from "./day";
import { eraLanguage, renderForEra } from "./era-render";
import type { JsonNode } from "./blocks";
import type { DayAnga, PanchangaAnga, PanchangaDay, PanchangaDayDetail } from "../../api-types";
import { jdOfIso, wallIn } from "./instant";
import { civilDayExists, civilJdn, GREGORIAN_CUTOVER_JDN } from "../../astronomy/lunar-month";
import { dayFestivals } from "../../festivals/day-festivals";
import { midnightOverlay } from "./midnight";
import { civilTimeline } from "./civil-timeline";

export interface DayOptions {
  /** `detail=` (default true). */
  detail?: boolean;
  /** `slim=`. */
  slim?: boolean;
  /** The era the request names (`era=`); the response is rendered for it. */
  era: string;
  language?: string;
  /** `festivals=`: the day's festivals, their details and the sait windows (needs the Surya sky). */
  festivals?: { surya: Sky };
  /** `reference=midnight`: the moving angas re-read at local midnight. */
  midnight?: boolean;
  /** `civil=true`: attach the midnight to midnight `civil_timeline`. */
  civil?: boolean;
  /** Only the blocks the year wheel keeps (see buildDay's `lean`); needs `detail: false`. */
  lean?: boolean;
  /** The plain festival rows only (at-time): no details, no `festival_saits`. */
  plainFestivals?: boolean;
  /** The Surya sky, needed for the festival rows the midnight state keeps in its detail. */
  surya?: Sky;
}

function localStamp(iso: string | undefined, zone: string): string | null {
  if (typeof iso !== "string") return null;
  const w = wallIn(jdOfIso(iso), zone);
  return `${w.iso.slice(0, w.iso.indexOf("T"))} ${w.hm}`;
}

function elementState(block: PanchangaAnga, zone: string): DayAnga {
  const next = block.next ?? null;
  const out: DayAnga = {
    name: block.name ?? null,
    name_ne: block.name_ne ?? null,
    start: localStamp(block.start_time, zone),
    end: localStamp(block.end_time, zone),
    next: next?.name ?? null,
    next_ne: next?.name_ne ?? null,
    end_ghati_clock: block.end_ghati_clock ?? null,
    end_hours_clock: block.end_hours_clock ?? null,
    progress: block.progress ?? null,
  };
  if (next && typeof next.end_time === "string" && next.end_time) {
    out.next_end = localStamp(next.end_time, zone);
    out.next_end_ghati_clock = next.end_ghati_clock ?? null;
    out.next_end_hours_clock = next.end_hours_clock ?? null;
  }
  const third = next?.next;
  if (third && typeof third === "object") {
    out.next_next = third.name ?? null;
    out.next_next_ne = third.name_ne ?? null;
    out.next_next_end_ghati_clock = third.end_ghati_clock ?? null;
    out.next_next_end_hours_clock = third.end_hours_clock ?? null;
  }
  return out;
}

const same = (a: JsonNode, b: JsonNode) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The day response, or null when the engine cannot answer (no sunrise, a day outside the BS tables). `festivals` is not
 * part of it yet: the caller must not use this for a request with `festivals=true`.
 */
export function dayState(sky: Sky, input: DayInput, options: DayOptions): PanchangaDay | null {
  // A day the zone's clock skipped has no panchanga of its own; the server says so.
  if (!civilDayExists(civilJdn(input.year, input.month, input.day), input.timeZone)) return null;
  const base = buildDay(sky, input, options.lean);
  if (!base) return null;
  let f = base;
  let overlay: PanchangaDayDetail | null = null;
  if (options.midnight) {
    overlay = midnightOverlay(sky, civilJdn(input.year, input.month, input.day), input, base.lunar_month!, base.vaara!.number!);
    if (!overlay) return null;
    f = { ...base, ...overlay };
  }
  const zone = input.timeZone;
  const bs = f.bs_date!;
  const hora = f.hora ?? [];
  const out: PanchangaDay = {};
  out.date_bs = `${bs.year}-${String(bs.month).padStart(2, "0")}-${String(bs.day).padStart(2, "0")}`;
  out.date_ad = f.date_ad;
  out.jd_ut = f.jd_ut;
  out.weekday = f.vaara?.name_ne ?? null;
  out.weekday_en = f.vaara?.name_english ?? null;
  out.sun = { sunrise: f.sunrise?.local_time_short ?? null, sunset: f.sunset?.local_time_short ?? null, noon: f.muhurta?.abhijit?.solar_noon ?? null };
  out.moon = { rise: f.moonrise?.local_time_short ?? null, set: f.moonset?.local_time_short ?? null };
  out.tithi = elementState(f.tithi!, zone);
  out.nakshatra = elementState(f.nakshatra!, zone);
  out.yoga = elementState(f.yoga!, zone);
  out.karana = elementState(f.karana!, zone);
  out.paksha = f.paksha?.label_en ?? null;
  out.paksha_ne = f.paksha?.label_ne ?? null;
  out.chandra_rashi = f.chandra_rashi?.name ?? null;
  out.chandra_rashi_ne = f.chandra_rashi?.name_ne ?? null;
  out.chandra_rashi_spans = base.chandra_rashi_spans ?? [];
  out.surya_rashi = f.surya_rashi?.name ?? null;
  out.surya_rashi_ne = f.surya_rashi?.name_ne ?? null;
  out.ritu = f.ritu?.name ?? null;
  out.ritu_ne = f.ritu?.name_ne ?? null;
  out.ritu_vedic = f.ritu_vedic?.name ?? null;
  out.ritu_vedic_ne = f.ritu_vedic?.name_ne ?? null;
  out.aayan = f.aayan?.name ?? null;
  out.aayan_ne = f.aayan?.name_ne ?? null;
  out.aayan_vedic = f.aayan_vedic?.name ?? null;
  out.aayan_vedic_ne = f.aayan_vedic?.name_ne ?? null;
  out.ayana_mark = f.aayan?.kranti_mark ?? null;
  out.lagna = f.lagna?.name ?? null;
  out.lagna_ne = f.lagna?.name_ne ?? null;
  out.lagna_spans = f.lagna_spans ?? [];
  out.udaya_lagna = f.udaya_lagna ?? [];
  out.planets = f.planets ?? null;
  out.planets_anchor = f.planets_anchor ?? null;
  out.solar_corrections = f.solar_corrections ?? null;
  out.dinamaan = f.dinamaan?.label_en ?? null;
  out.muhurta = f.muhurta ?? null;
  out.nivas_shool = f.nivas_shool ?? null;
  out.location = f.location ?? null;
  out.lunar_calendar = f.lunar_calendar ?? null;
  out.lunar_month = f.lunar_month ?? null;
  out.bs_date = bs;
  out.from_cache = false;
  // The server lists no festivals before the Gregorian cutover (its Julian-day path has no rule book).
  const surya = civilJdn(input.year, input.month, input.day) >= GREGORIAN_CUTOVER_JDN ? (options.festivals?.surya ?? options.surya) : undefined;
  const bundle = surya && (options.festivals || options.midnight || options.plainFestivals) ? dayFestivals(sky, surya, civilJdn(input.year, input.month, input.day), input.year, input, Boolean(options.festivals)) : null;
  if (bundle && (options.festivals || options.plainFestivals)) out.festivals = bundle.slim;
  const detailOn = options.detail !== false;
  if (detailOn) out.detail = { ...f, ...(bundle ? { festivals: bundle.detail } : {}) };
  out.hora = hora;
  out.hora_day = hora.filter((s) => s.phase === "day");
  out.choghadiya = f.choghadiya ?? [];
  out.tarabala_table = f.tarabala_table ?? null;
  out.chandrabala_table = f.chandrabala_table ?? null;
  out.rashifal = f.rashifal ?? null;
  if (overlay) {
    out.mode = "civil";
    out.boundary = "midnight";
    out.anchor = "midnight";
    out.panchanga_date_ad = f.date_ad;
  }
  if (bundle?.saits) out.festival_saits = bundle.saits;
  if (options.slim) {
    delete out.rashifal;
    const detail = out.detail;
    if (detail) {
      const kept: PanchangaDayDetail = {};
      const shared: string[] = [];
      const top = out as Record<string, JsonNode>;
      const keep = <K extends keyof PanchangaDayDetail>(key: K) => {
        kept[key] = detail[key];
      };
      for (const key of Object.keys(detail) as (keyof PanchangaDayDetail)[]) {
        if (key === "rashifal") continue;
        if (key in out && same(top[key], detail[key])) shared.push(key);
        else keep(key);
      }
      out.detail = kept;
      out.detail_shared = shared;
    }
  }
  out.jd_ut = f.jd_ut;
  out.date_ad = f.date_ad;
  // The server attaches the civil timeline only from the Gregorian cutover (1582-10-15) on.
  if (options.civil && civilJdn(input.year, input.month, input.day) >= 2299161) {
    const timeline = civilTimeline(sky, input);
    if (!timeline) return null;
    out.civil_timeline = timeline;
  }
  return out;
}

export function dayResponse(sky: Sky, input: DayInput, options: DayOptions): PanchangaDay | null {
  const out = dayState(sky, input, options);
  return out && renderForEra(out, options.era, options.language ?? eraLanguage(options.era));
}
